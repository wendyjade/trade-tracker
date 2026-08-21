"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { buildPreviewRows, parseCsvFile } from "@/lib/csv";
import {
  columnMappingSchema,
  importFormSchema,
  type ColumnMapping,
  type ImportFormValues,
  type ParsedExecutionPreview
} from "@/lib/import-schema";
import { Sidebar } from "@/components/sidebar";

const defaultForm = {
  accountName: "",
  brokerName: "Trading 212",
  baseCurrency: "GBP",
  timezone: "Europe/London"
};

export function ImportWorkbench() {
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Partial<ColumnMapping>>({});
  const [rows, setRows] = useState<Record<string, string>[]>([]);
  const [previewRows, setPreviewRows] = useState<ParsedExecutionPreview[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [formValues, setFormValues] = useState<ImportFormValues>(defaultForm);
  const [error, setError] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const [importHistory, setImportHistory] = useState<ImportHistoryEntry[]>([]);
  const [historySummary, setHistorySummary] = useState({ totalExecutions: 0, totalAccounts: 0 });

  const requiredMapped = useMemo(
    () => ["symbol", "side", "quantity", "price", "executedAt"].every((key) => Boolean(mapping[key as keyof ColumnMapping])),
    [mapping]
  );

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    try {
      setError("");
      setSuccessMessage("");
      setFileName(file.name);
      const parsed = await parseCsvFile(file);
      setHeaders(parsed.headers);
      setRows(parsed.rows);

      if (parsed.headers.length >= 5) {
        const inferredMapping: Partial<ColumnMapping> = {
          symbol: findHeader(parsed.headers, ["symbol", "ticker", "instrument"]),
          side: findHeader(parsed.headers, ["side", "action", "type"]),
          quantity: findHeader(parsed.headers, ["quantity", "qty", "shares", "number of shares", "no. of shares"]),
          price: findHeader(parsed.headers, ["price", "fill price", "price / share", "price per share"]),
          executedAt: findHeader(parsed.headers, ["date/time", "datetime", "time", "executed at", "date", "created at"]),
          fee: findHeader(parsed.headers, ["fee", "commission", "charges"]),
          currency: findHeader(parsed.headers, ["currency", "result currency"]),
          brokerExecutionId: findHeader(parsed.headers, ["execution id", "exec id", "trade id", "id", "order id"])
        };

        setMapping(inferredMapping);

        const parsedMapping = columnMappingSchema.safeParse(inferredMapping);
        if (parsedMapping.success) {
          setPreviewRows(buildPreviewRows(parsed.rows, parsedMapping.data));
        } else {
          setPreviewRows([]);
        }
      }
    } catch {
      setError("The CSV could not be parsed. Please check the file format.");
      setSuccessMessage("");
      setHeaders([]);
      setRows([]);
      setPreviewRows([]);
    }
  }

  function handleMappingChange(field: keyof ColumnMapping, value: string) {
    const nextMapping = {
      ...mapping,
      [field]: value
    };

    setMapping(nextMapping);
  }

  function handleGeneratePreview() {
    const formResult = importFormSchema.safeParse(formValues);
    const mappingResult = columnMappingSchema.safeParse(mapping);

    if (!formResult.success || !mappingResult.success) {
      setError("Please complete the required import details and mapping fields.");
      setSuccessMessage("");
      return;
    }

    setError("");
    setSuccessMessage(
      `Mapping validated. ${rows.length} execution rows are ready to be saved.`
    );
  }

  useEffect(() => {
    void loadImportHistory();
  }, []);

  useEffect(() => {
    const mappingResult = columnMappingSchema.safeParse(mapping);
    if (!mappingResult.success || rows.length === 0) {
      return;
    }

    setPreviewRows(buildPreviewRows(rows, mappingResult.data));
  }, [mapping, rows]);

  function handleFormChange(field: keyof ImportFormValues, value: string) {
    setFormValues((current) => ({
      ...current,
      [field]: value
    }));
  }

  async function handleSaveImport() {
    const formResult = importFormSchema.safeParse(formValues);
    const mappingResult = columnMappingSchema.safeParse(mapping);

    if (!formResult.success || !mappingResult.success || rows.length === 0 || fileName.length === 0) {
      setError("Upload a CSV, complete the account details, and validate the required mapping before saving.");
      setSuccessMessage("");
      return;
    }

    try {
      setIsSaving(true);
      setError("");
      setSuccessMessage("");

      const response = await fetch("/api/imports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          form: formResult.data,
          fileName,
          headers,
          mapping: mappingResult.data,
          rows
        })
      });

      const payload = (await response.json()) as SaveImportResponse;

      if (!response.ok) {
        throw new Error(payload.error ?? "Import failed");
      }

      setSuccessMessage(
        `Import saved. ${payload.savedExecutionCount} new executions stored and ${payload.duplicateCount} duplicates skipped.`
      );
      await loadImportHistory();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Import failed");
      setSuccessMessage("");
    } finally {
      setIsSaving(false);
    }
  }

  async function loadImportHistory() {
    const response = await fetch("/api/imports", {
      method: "GET",
      headers: {
        "Content-Type": "application/json"
      }
    });

    if (!response.ok) {
      return;
    }

    const payload = (await response.json()) as ImportHistoryResponse;
    setImportHistory(payload.importSessions);
    setHistorySummary({
      totalExecutions: payload.totalExecutions,
      totalAccounts: payload.totalAccounts
    });

    const existingTrading212Session = payload.importSessions.find((session) => session.brokerName.toLowerCase() === "trading 212");
    if (existingTrading212Session) {
      setFormValues((current) => ({
        ...current,
        accountName: current.accountName.trim().length > 0 ? current.accountName : existingTrading212Session.accountName
      }));
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        summary={{
          monthLabel: "Imports",
          netPnl: `${historySummary.totalExecutions} rows`,
          closedTrades: `${historySummary.totalAccounts} account${historySummary.totalAccounts === 1 ? "" : "s"}`,
          averageTrade: "CSV workflow",
          reflection: "Upload a Trading 212 CSV here and the dashboard will refresh from the imported realized results."
        }}
      />

      <main className="main-content">
        <div className="imports-shell">
          <div className="topbar">
            <div>
              <p className="eyebrow">Working Import Flow</p>
              <h2 className="topbar-title">Execution import workbench</h2>
            </div>
            <div className="topbar-actions">
              <Link className="button button-ghost" href="/">
                Back to dashboard
              </Link>
              <div className="pill">{historySummary.totalExecutions} executions saved</div>
            </div>
          </div>

          <section className="panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Quick Start</p>
                <h3 className="section-title">Simple Trading 212 CSV workflow</h3>
              </div>
              <div className="pill">Ready to test now</div>
            </div>

            <div className="journal-grid">
              <div className="journal-card">
                <span className="label">What You Need</span>
                <p>Export your Trading 212 CSV, upload it here, review the guessed columns, then save the import.</p>
              </div>
              <div className="journal-card">
                <span className="label">What The App Does</span>
                <p>It stores the rows locally, normalizes executions, skips duplicates, and feeds your dashboard and trades view.</p>
              </div>
            </div>
          </section>

          <div className="import-grid">
            <section className="panel">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Step 1</p>
                  <h3 className="section-title">Upload and map broker CSV</h3>
                </div>
              </div>

              <div className="form-grid">
                <div className="dropzone">
                  <div className="field">
                    <label htmlFor="csvFile">Broker CSV file</label>
                    <input id="csvFile" type="file" accept=".csv,text/csv" onChange={handleFileChange} />
                  </div>
                  <p className="note">{fileName ? `Loaded ${fileName}` : "Choose a CSV export to inspect its columns."}</p>
                </div>

                <div className="field">
                  <label htmlFor="accountName">Account name</label>
                  <input
                    id="accountName"
                    value={formValues.accountName}
                    onChange={(event) => handleFormChange("accountName", event.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="brokerName">Broker</label>
                  <input
                    id="brokerName"
                    value={formValues.brokerName}
                    onChange={(event) => handleFormChange("brokerName", event.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="baseCurrency">Base currency</label>
                  <input
                    id="baseCurrency"
                    value={formValues.baseCurrency}
                    onChange={(event) => handleFormChange("baseCurrency", event.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="timezone">Timezone</label>
                  <input
                    id="timezone"
                    value={formValues.timezone}
                    onChange={(event) => handleFormChange("timezone", event.target.value)}
                  />
                </div>

                {[
                  { key: "symbol", label: "Symbol column" },
                  { key: "side", label: "Side column" },
                  { key: "quantity", label: "Quantity column" },
                  { key: "price", label: "Price column" },
                  { key: "executedAt", label: "Executed at column" },
                  { key: "fee", label: "Fee column" },
                  { key: "currency", label: "Currency column" },
                  { key: "brokerExecutionId", label: "Execution ID column" }
                ].map((field) => (
                  <div className="field" key={field.key}>
                    <label>{field.label}</label>
                    <select
                      value={mapping[field.key as keyof ColumnMapping] ?? ""}
                      onChange={(event) => handleMappingChange(field.key as keyof ColumnMapping, event.target.value)}
                    >
                      <option value="">Select column</option>
                      {headers.map((header) => (
                        <option value={header} key={header}>
                          {header}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}

                <button className="button button-primary" type="button" onClick={handleGeneratePreview}>
                  Validate mapping
                </button>
                <button className="button button-ghost" type="button" onClick={handleSaveImport} disabled={isSaving}>
                  {isSaving ? "Saving import..." : "Save import"}
                </button>

                {error ? <p className="negative-text">{error}</p> : null}
                {successMessage ? <p className="positive-text">{successMessage}</p> : null}
              </div>
            </section>

            <section className="panel">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Step 2</p>
                  <h3 className="section-title">Normalized execution preview</h3>
                </div>
              </div>

              <p className="note">
                This preview is the shape we will persist before trade reconstruction. It is intentionally
                execution-level, not trade-level.
              </p>

              <div className="table-wrap">
                <table className="preview-table">
                  <thead>
                    <tr>
                      <th className="table-head">Symbol</th>
                      <th className="table-head">Side</th>
                      <th className="table-head">Qty</th>
                      <th className="table-head">Price</th>
                      <th className="table-head">Executed At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.length > 0 ? (
                      previewRows.map((row, index) => (
                        <tr key={`${row.symbol}-${index}`}>
                          <td>{row.symbol || "—"}</td>
                          <td>{row.side || "—"}</td>
                          <td>{row.quantity || "—"}</td>
                          <td>{row.price || "—"}</td>
                          <td>{row.executedAt || "—"}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="subtle-text">
                          {requiredMapped
                            ? "Preview will appear here once we connect the parsed rows to the selected mapping."
                            : "Upload a CSV and complete the required mapping to preview executions."}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <section className="panel">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Saved Imports</p>
                <h3 className="section-title">Import history</h3>
              </div>
              <div className="pill">{historySummary.totalAccounts} accounts</div>
            </div>

            <div className="table-wrap">
              <table className="preview-table">
                <thead>
                  <tr>
                    <th className="table-head">Imported</th>
                    <th className="table-head">File</th>
                    <th className="table-head">Account</th>
                    <th className="table-head">Rows</th>
                    <th className="table-head">New</th>
                    <th className="table-head">Duplicates</th>
                  </tr>
                </thead>
                <tbody>
                  {importHistory.length > 0 ? (
                    importHistory.map((entry) => (
                      <tr key={entry.id}>
                        <td>{formatDate(entry.importedAt)}</td>
                        <td>{entry.fileName}</td>
                        <td>{entry.accountName}</td>
                        <td>{entry.rowCount}</td>
                        <td>{entry.newExecutionCount}</td>
                        <td>{entry.duplicateCount}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="subtle-text">
                        No imports saved yet. Upload a broker CSV and click Save import.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}

function findHeader(headers: string[], candidates: string[]) {
  const lowerHeaders = headers.map((header) => header.toLowerCase());

  for (const candidate of candidates) {
    const index = lowerHeaders.findIndex((header) => header.includes(candidate));
    if (index >= 0) {
      return headers[index];
    }
  }

  return "";
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

type ImportHistoryEntry = {
  id: string;
  importedAt: string;
  fileName: string;
  accountName: string;
  rowCount: number;
  newExecutionCount: number;
  duplicateCount: number;
};

type ImportHistoryResponse = {
  importSessions: ImportHistoryEntry[];
  totalExecutions: number;
  totalAccounts: number;
};

type SaveImportResponse = {
  importSession?: ImportHistoryEntry;
  savedExecutionCount: number;
  duplicateCount: number;
  error?: string;
};
