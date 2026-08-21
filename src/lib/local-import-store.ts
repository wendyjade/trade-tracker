import { promises as fs } from "node:fs";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { importRequestSchema, type ColumnMapping, type ImportFormValues } from "@/lib/import-schema";

const dataDir = path.join(process.cwd(), "data");
const storePath = path.join(dataDir, "import-store.json");

export type StoredExecution = {
  id: string;
  accountId: string;
  importSessionId: string;
  rawExecutionRowId: string;
  brokerExecutionId: string | null;
  symbol: string;
  side: "BUY" | "SELL" | "SELL_SHORT" | "BUY_TO_COVER";
  quantity: string;
  price: string;
  fee: string;
  currency: string;
  executedAt: string;
  executionFingerprint: string;
  importedAt: string;
};

export type StoredImportSession = {
  id: string;
  accountId: string;
  accountName: string;
  brokerName: string;
  baseCurrency: string;
  timezone: string;
  fileName: string;
  fileHash: string;
  importedAt: string;
  rowCount: number;
  newExecutionCount: number;
  duplicateCount: number;
  mapping: ColumnMapping;
  headers: string[];
};

type StoredAccount = {
  id: string;
  name: string;
  brokerName: string;
  baseCurrency: string;
  timezone: string;
  createdAt: string;
  updatedAt: string;
};

type StoredImportMapping = {
  id: string;
  brokerName: string;
  accountName: string;
  mappingName: string;
  mapping: ColumnMapping;
  headers: string[];
  updatedAt: string;
};

type RawExecutionRow = {
  id: string;
  importSessionId: string;
  rowNumber: number;
  rawRow: Record<string, string>;
  rowHash: string;
  parseStatus: "PARSED" | "FAILED";
  parseError: string | null;
};

type ImportStore = {
  accounts: StoredAccount[];
  mappings: StoredImportMapping[];
  importSessions: StoredImportSession[];
  rawExecutionRows: RawExecutionRow[];
  normalizedExecutions: StoredExecution[];
};

const emptyStore: ImportStore = {
  accounts: [],
  mappings: [],
  importSessions: [],
  rawExecutionRows: [],
  normalizedExecutions: []
};

export type SaveImportInput = {
  form: ImportFormValues;
  fileName: string;
  headers: string[];
  mapping: ColumnMapping;
  rows: Record<string, string>[];
};

export type SaveImportResult = {
  importSession: StoredImportSession;
  savedExecutions: StoredExecution[];
  duplicateCount: number;
};

export async function getImportStoreSummary() {
  const store = await readStore();

  return {
    importSessions: store.importSessions
      .slice()
      .sort((left, right) => new Date(right.importedAt).getTime() - new Date(left.importedAt).getTime()),
    totalExecutions: store.normalizedExecutions.length,
    totalAccounts: store.accounts.length
  };
}

export async function getImportStoreData() {
  return readStore();
}

export async function saveImport(input: SaveImportInput): Promise<SaveImportResult> {
  const parsed = importRequestSchema.parse(input);
  const store = await readStore();
  const importedAt = new Date().toISOString();

  const account = upsertAccount(store.accounts, parsed.form, importedAt);
  upsertMapping(store.mappings, account.name, parsed.form.brokerName, parsed.mapping, parsed.headers, importedAt);
  const fileHash = hashValue(JSON.stringify({ fileName: parsed.fileName, rows: parsed.rows, mapping: parsed.mapping }));
  const importSessionId = randomUUID();

  const rawExecutionRows = parsed.rows.map((row, index) => {
    const rawRowString = JSON.stringify(row);

    return {
      id: randomUUID(),
      importSessionId,
      rowNumber: index + 1,
      rawRow: row,
      rowHash: hashValue(rawRowString),
      parseStatus: "PARSED" as const,
      parseError: null
    };
  });

  const existingFingerprints = new Set(store.normalizedExecutions.map((execution) => execution.executionFingerprint));
  const savedExecutions: StoredExecution[] = [];
  let duplicateCount = 0;

  for (const rawRow of rawExecutionRows) {
    const normalized = normalizeExecution({
      accountId: account.id,
      importSessionId,
      rawExecutionRowId: rawRow.id,
      mapping: parsed.mapping,
      row: rawRow.rawRow,
      fallbackCurrency: parsed.form.baseCurrency,
      importedAt
    });

    if (!normalized) {
      continue;
    }

    if (existingFingerprints.has(normalized.executionFingerprint)) {
      duplicateCount += 1;
      continue;
    }

    existingFingerprints.add(normalized.executionFingerprint);
    savedExecutions.push(normalized);
  }

  const importSession: StoredImportSession = {
    id: importSessionId,
    accountId: account.id,
    accountName: account.name,
    brokerName: account.brokerName,
    baseCurrency: account.baseCurrency,
    timezone: account.timezone,
    fileName: parsed.fileName,
    fileHash,
    importedAt,
    rowCount: parsed.rows.length,
    newExecutionCount: savedExecutions.length,
    duplicateCount,
    mapping: parsed.mapping,
    headers: parsed.headers
  };

  store.rawExecutionRows.push(...rawExecutionRows);
  store.normalizedExecutions.push(...savedExecutions);
  store.importSessions.push(importSession);

  await writeStore(store);

  return {
    importSession,
    savedExecutions,
    duplicateCount
  };
}

async function readStore(): Promise<ImportStore> {
  await fs.mkdir(dataDir, { recursive: true });

  try {
    const raw = await fs.readFile(storePath, "utf8");
    const parsed = { ...emptyStore, ...JSON.parse(raw) } as ImportStore;
    return repairStore(parsed);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return emptyStore;
    }

    throw error;
  }
}

async function writeStore(store: ImportStore) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(storePath, JSON.stringify(store, null, 2), "utf8");
}

function upsertAccount(accounts: StoredAccount[], form: ImportFormValues, timestamp: string) {
  const existingAccount = accounts.find(
    (account) =>
      account.name.toLowerCase() === form.accountName.toLowerCase() &&
      account.brokerName.toLowerCase() === form.brokerName.toLowerCase()
  );

  if (existingAccount) {
    existingAccount.baseCurrency = form.baseCurrency;
    existingAccount.timezone = form.timezone;
    existingAccount.updatedAt = timestamp;
    return existingAccount;
  }

  const brokerAccounts = accounts.filter((account) => account.brokerName.toLowerCase() === form.brokerName.toLowerCase());
  const placeholderReuseCandidate =
    isPlaceholderAccountName(form.accountName) && brokerAccounts.length === 1 ? brokerAccounts[0] : null;

  if (placeholderReuseCandidate) {
    placeholderReuseCandidate.baseCurrency = form.baseCurrency;
    placeholderReuseCandidate.timezone = form.timezone;
    placeholderReuseCandidate.updatedAt = timestamp;
    return placeholderReuseCandidate;
  }

  const account: StoredAccount = {
    id: randomUUID(),
    name: form.accountName,
    brokerName: form.brokerName,
    baseCurrency: form.baseCurrency,
    timezone: form.timezone,
    createdAt: timestamp,
    updatedAt: timestamp
  };

  accounts.push(account);
  return account;
}

function upsertMapping(
  mappings: StoredImportMapping[],
  accountName: string,
  brokerName: string,
  mapping: ColumnMapping,
  headers: string[],
  timestamp: string
) {
  const existingMapping = mappings.find(
    (entry) => entry.brokerName.toLowerCase() === brokerName.toLowerCase() && entry.accountName === accountName
  );

  if (existingMapping) {
    existingMapping.mapping = mapping;
    existingMapping.headers = headers;
    existingMapping.updatedAt = timestamp;
    return existingMapping;
  }

  const newMapping: StoredImportMapping = {
    id: randomUUID(),
    brokerName,
    accountName,
    mappingName: `${brokerName} default mapping`,
    mapping,
    headers,
    updatedAt: timestamp
  };

  mappings.push(newMapping);
  return newMapping;
}

function normalizeExecution({
  accountId,
  importSessionId,
  rawExecutionRowId,
  mapping,
  row,
  fallbackCurrency,
  importedAt
}: {
  accountId: string;
  importSessionId: string;
  rawExecutionRowId: string;
  mapping: ColumnMapping;
  row: Record<string, string>;
  fallbackCurrency: string;
  importedAt: string;
}): StoredExecution | null {
  const symbol = sanitizeCell(row[mapping.symbol]);
  const side = normalizeSide(sanitizeCell(row[mapping.side]));
  const quantity = normalizeNumberString(row[mapping.quantity], "");
  const price = normalizeNumberString(row[mapping.price], "");

  if (!side || !symbol || !quantity || !price) {
    return null;
  }

  const fee = mapping.fee ? normalizeNumberString(row[mapping.fee], "0") : "0";
  const currency = mapping.currency ? sanitizeCell(row[mapping.currency]) || fallbackCurrency : fallbackCurrency;
  const executedAt = normalizeDateString(row[mapping.executedAt], importedAt);
  const brokerExecutionId = mapping.brokerExecutionId ? sanitizeCell(row[mapping.brokerExecutionId]) : "";
  const fingerprintSource = [accountId, symbol, side, quantity, price, executedAt, brokerExecutionId || rawExecutionRowId].join("|");

  return {
    id: randomUUID(),
    accountId,
    importSessionId,
    rawExecutionRowId,
    brokerExecutionId: brokerExecutionId || null,
    symbol,
    side,
    quantity,
    price,
    fee,
    currency,
    executedAt,
    executionFingerprint: hashValue(fingerprintSource),
    importedAt
  };
}

function normalizeSide(value: string): StoredExecution["side"] | null {
  const normalized = value.trim().toLowerCase();

  if (!normalized) {
    return null;
  }

  if (normalized.includes("sell short") || normalized === "short") {
    return "SELL_SHORT";
  }

  if (normalized.includes("buy to cover") || normalized === "cover") {
    return "BUY_TO_COVER";
  }

  if (normalized.includes("sell")) {
    return "SELL";
  }

  if (normalized.includes("buy")) {
    return "BUY";
  }

  return null;
}

function normalizeNumberString(value: string | undefined, fallback: string) {
  if (!value) {
    return fallback;
  }

  const normalized = value.replace(/[,£$€]/g, "").trim();
  return normalized.length > 0 ? normalized : fallback;
}

function normalizeDateString(value: string | undefined, fallbackIso: string) {
  if (!value) {
    return fallbackIso;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallbackIso : date.toISOString();
}

function sanitizeCell(value: string | undefined) {
  return value?.trim() ?? "";
}

function hashValue(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function isPlaceholderAccountName(value: string) {
  return value.trim().toLowerCase() === "main trading account";
}

function repairStore(store: ImportStore): ImportStore {
  const rebuiltExecutions: StoredExecution[] = [];
  const fingerprints = new Set<string>();

  for (const rawRow of store.rawExecutionRows) {
    const importSession = store.importSessions.find((session) => session.id === rawRow.importSessionId);
    if (!importSession) {
      continue;
    }

    const account = store.accounts.find((entry) => entry.id === importSession.accountId);
    if (!account) {
      continue;
    }

    const normalized = normalizeExecution({
      accountId: importSession.accountId,
      importSessionId: importSession.id,
      rawExecutionRowId: rawRow.id,
      mapping: importSession.mapping,
      row: rawRow.rawRow,
      fallbackCurrency: account.baseCurrency,
      importedAt: importSession.importedAt
    });

    if (!normalized || fingerprints.has(normalized.executionFingerprint)) {
      continue;
    }

    fingerprints.add(normalized.executionFingerprint);
    rebuiltExecutions.push(normalized);
  }

  return {
    ...store,
    normalizedExecutions: rebuiltExecutions
  };
}
