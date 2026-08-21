import { NextResponse } from "next/server";
import { getImportStoreSummary, saveImport } from "@/lib/local-import-store";

export async function GET() {
  const summary = await getImportStoreSummary();
  return NextResponse.json(summary);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = await saveImport(body);

    return NextResponse.json({
      importSession: result.importSession,
      savedExecutionCount: result.savedExecutions.length,
      duplicateCount: result.duplicateCount
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Import failed";

    return NextResponse.json(
      {
        error: message
      },
      { status: 400 }
    );
  }
}
