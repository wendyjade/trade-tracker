import Papa from "papaparse";
import type { ColumnMapping, ParsedExecutionPreview } from "./import-schema";

export type CsvParseResult = {
  headers: string[];
  rows: Record<string, string>[];
};

export function parseCsvFile(file: File): Promise<CsvParseResult> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const headers = results.meta.fields ?? [];
        const rows = results.data.map((row) =>
          Object.fromEntries(
            Object.entries(row).map(([key, value]) => [key, typeof value === "string" ? value.trim() : ""])
          )
        );

        resolve({ headers, rows });
      },
      error: (error) => reject(error)
    });
  });
}

export function buildPreviewRows(
  rows: Record<string, string>[],
  mapping: ColumnMapping
): ParsedExecutionPreview[] {
  return rows.slice(0, 6).map((row) => ({
    symbol: row[mapping.symbol] ?? "",
    side: row[mapping.side] ?? "",
    quantity: row[mapping.quantity] ?? "",
    price: row[mapping.price] ?? "",
    executedAt: row[mapping.executedAt] ?? "",
    fee: mapping.fee ? row[mapping.fee] ?? "" : "",
    currency: mapping.currency ? row[mapping.currency] ?? "" : "",
    brokerExecutionId: mapping.brokerExecutionId ? row[mapping.brokerExecutionId] ?? "" : ""
  }));
}
