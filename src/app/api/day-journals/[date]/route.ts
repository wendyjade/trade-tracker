import { NextResponse } from "next/server";
import { getDayJournal, saveDayJournal } from "@/lib/day-journal-store";

export async function GET(_request: Request, { params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const journal = await getDayJournal(date);
  return NextResponse.json({
    journal
  });
}

export async function POST(request: Request, { params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  const body = (await request.json()) as {
    thoughts?: string;
    wentWell?: string;
    improveNext?: string;
  };

  const journal = await saveDayJournal({
    date,
    thoughts: body.thoughts ?? "",
    wentWell: body.wentWell ?? "",
    improveNext: body.improveNext ?? ""
  });

  return NextResponse.json({
    journal
  });
}
