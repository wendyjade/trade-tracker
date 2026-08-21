import { promises as fs } from "node:fs";
import path from "node:path";

const dataDir = path.join(process.cwd(), "data");
const storePath = path.join(dataDir, "day-journals.json");

export type StoredDayJournal = {
  date: string;
  thoughts: string;
  wentWell: string;
  improveNext: string;
  updatedAt: string;
};

type DayJournalStore = {
  journals: StoredDayJournal[];
};

const emptyStore: DayJournalStore = {
  journals: []
};

export async function getDayJournal(date: string) {
  const store = await readStore();
  return store.journals.find((journal) => journal.date === date) ?? null;
}

export async function saveDayJournal(input: {
  date: string;
  thoughts: string;
  wentWell: string;
  improveNext: string;
}) {
  const store = await readStore();
  const updatedAt = new Date().toISOString();
  const existing = store.journals.find((journal) => journal.date === input.date);

  if (existing) {
    existing.thoughts = input.thoughts.trim();
    existing.wentWell = input.wentWell.trim();
    existing.improveNext = input.improveNext.trim();
    existing.updatedAt = updatedAt;
  } else {
    store.journals.push({
      date: input.date,
      thoughts: input.thoughts.trim(),
      wentWell: input.wentWell.trim(),
      improveNext: input.improveNext.trim(),
      updatedAt
    });
  }

  await writeStore(store);
  return store.journals.find((journal) => journal.date === input.date) ?? null;
}

async function readStore(): Promise<DayJournalStore> {
  await fs.mkdir(dataDir, { recursive: true });

  try {
    const raw = await fs.readFile(storePath, "utf8");
    return { ...emptyStore, ...JSON.parse(raw) } as DayJournalStore;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return emptyStore;
    }

    throw error;
  }
}

async function writeStore(store: DayJournalStore) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(storePath, JSON.stringify(store, null, 2), "utf8");
}
