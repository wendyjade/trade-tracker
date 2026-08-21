import { unstable_noStore as noStore } from "next/cache";
import { dashboardData as fallbackDashboardData, type CalendarDay, type TradeRow } from "@/lib/mock-data";
import { getImportStoreData } from "@/lib/local-import-store";
import { extractRealizedTrades, type RealizedTradeDetail } from "@/lib/realized-trades";

export type Metric = {
  label: string;
  value: string;
  hint: string;
  direction?: "positive";
};

type JournalData = {
  reviewTitle: string;
  reviewTradeCount: string;
  environment: string;
  maxRisk: string;
  wentWell: string;
  biggestMistake: string;
  nextPlan: string;
};

type MindsetData = {
  title: string;
  score: string;
  tags: string[];
  note: string;
};

type SidebarData = {
  monthLabel: string;
  netPnl: string;
  closedTrades: string;
  averageTrade: string;
  reflection: string;
};

type DailyAggregate = {
  date: string;
  pnl: number;
  tradeCount: number;
};

export type TradingDayViewModel = {
  date: string;
  title: string;
  pnl: string;
  tradeCountLabel: string;
  trades: TradeDetailViewModel[];
};

export type TradeDetailViewModel = {
  id: string;
  symbol: string;
  source: string;
  shares: string;
  entryPrice: string;
  entryAt: string;
  exitPrice: string;
  exitAt: string;
  holdingDuration: string;
  pnl: string;
  pnlDirection: "positive" | "negative";
  closedAt: string;
};

export type DashboardViewModel = {
  metrics: Metric[];
  calendarDays: CalendarDay[];
  calendarMonthLabel: string;
  trades: TradeRow[];
  tradeDetails: TradeDetailViewModel[];
  journal: JournalData;
  mindset: MindsetData;
  sidebar: SidebarData;
  equity: {
    headline: string;
    peakDrawdown: string;
    closedTrades: number;
    totalReturnHint: string;
  };
};

export async function getDashboardViewModel(): Promise<DashboardViewModel> {
  noStore();
  const store = await getImportStoreData();
  const realizedTrades = extractRealizedTrades(deduplicateRawExecutionRows(store.rawExecutionRows, store.importSessions));

  if (realizedTrades.length === 0) {
    return {
      ...fallbackDashboardData,
      calendarMonthLabel: "August 2026",
      tradeDetails: fallbackDashboardData.trades.map((trade) => ({
        id: trade.id,
        symbol: trade.symbol,
        source: trade.source,
        shares: trade.shares,
        entryPrice: trade.entryPrice,
        entryAt: "18 August 2026, 14:05",
        exitPrice: trade.exitPrice,
        exitAt: trade.closedAt ?? "18 August 2026, 15:12",
        holdingDuration: "1h 07m",
        pnl: trade.pnl,
        pnlDirection: trade.pnlDirection,
        closedAt: trade.closedAt ?? "18 Aug 2026"
      })),
      mindset: {
        title: "Mindset Snapshot",
        score: "8.7/10",
        tags: ["Calm", "Disciplined", "Focused"],
        note: "Import a CSV to replace the placeholder review with your own live trading data."
      },
      sidebar: {
        monthLabel: "This Month",
        netPnl: "+£8,420",
        closedTrades: "62.4% win rate",
        averageTrade: "1.42R avg trade",
        reflection: "Import your CSV and the month summary here will switch to your real realized results."
      },
      journal: {
        reviewTitle: "18 August Review",
        reviewTradeCount: "2 trades",
        ...fallbackDashboardData.journal
      },
      equity: {
        headline: "+12.8% this quarter",
        peakDrawdown: "-3.9%",
        closedTrades: 148,
        totalReturnHint: "Realized Equity"
      }
    };
  }

  const dailyAggregates = buildDailyAggregates(realizedTrades);
  const latestTrade = realizedTrades[0];
  const latestTradeDay = latestTrade.closedAt.slice(0, 10);
  const latestAggregate = dailyAggregates.find((day) => day.date === latestTradeDay) ?? dailyAggregates[dailyAggregates.length - 1];
  const netPnl = sum(realizedTrades.map((trade) => trade.netPnl));
  const monthLabel = formatMonthLabel(latestTrade.closedAt);

  return {
    metrics: buildMetrics(realizedTrades),
    calendarDays: buildCalendarDays(dailyAggregates),
    calendarMonthLabel: monthLabel,
    trades: buildTradeRows(realizedTrades),
    tradeDetails: realizedTrades.map(toTradeDetailViewModel),
    journal: {
      reviewTitle: `${formatLongDate(latestTrade.closedAt)} Review`,
      reviewTradeCount: `${latestAggregate.tradeCount} ${latestAggregate.tradeCount === 1 ? "trade" : "trades"}`,
      environment: `Imported Trading 212 results show ${dailyAggregates.length} active trading days in ${monthLabel}.`,
      maxRisk: "Using broker-reported realized P&L only",
      wentWell: `${realizedTrades.length} realized sell rows were imported successfully and are now feeding the calendar and trade history.`,
      biggestMistake: "The older mock panels were still showing placeholder numbers, which is why parts of the UI felt inconsistent.",
      nextPlan: "From here we can add optional notes and tags per trade without changing the simple CSV-import workflow."
    },
    mindset: buildMindsetData(dailyAggregates, netPnl),
    sidebar: buildSidebarData(realizedTrades, latestTrade.closedAt),
    equity: {
      headline: formatSignedCurrency(netPnl),
      peakDrawdown: formatSignedCurrency(computeMaxDrawdown(realizedTrades)),
      closedTrades: realizedTrades.length,
      totalReturnHint: "Realized P&L from imported CSV"
    }
  };
}

export async function getTradeDetailById(tradeId: string) {
  noStore();
  const store = await getImportStoreData();
  const trade = extractRealizedTrades(deduplicateRawExecutionRows(store.rawExecutionRows, store.importSessions)).find(
    (entry) => entry.id === tradeId
  );
  return trade ? toTradeDetailViewModel(trade) : null;
}

export async function getTradingDayViewModel(date: string): Promise<TradingDayViewModel | null> {
  noStore();
  const store = await getImportStoreData();
  const realizedTrades = extractRealizedTrades(deduplicateRawExecutionRows(store.rawExecutionRows, store.importSessions));
  const dayTrades = realizedTrades.filter((trade) => trade.closedAt.slice(0, 10) === date);

  if (dayTrades.length === 0) {
    return null;
  }

  const dayPnl = sum(dayTrades.map((trade) => trade.netPnl));

  return {
    date,
    title: formatDayTitle(date),
    pnl: formatSignedCurrency(dayPnl),
    tradeCountLabel: `${dayTrades.length} ${dayTrades.length === 1 ? "trade" : "trades"}`,
    trades: dayTrades.map(toTradeDetailViewModel)
  };
}

function buildMetrics(trades: RealizedTradeDetail[]): Metric[] {
  const netPnl = sum(trades.map((trade) => trade.netPnl));
  const winners = trades.filter((trade) => trade.netPnl > 0);
  const losers = trades.filter((trade) => trade.netPnl < 0);
  const grossProfit = sum(winners.map((trade) => trade.netPnl));
  const grossLoss = Math.abs(sum(losers.map((trade) => trade.netPnl)));
  const winRate = trades.length > 0 ? (winners.length / trades.length) * 100 : 0;
  const avgWinner = winners.length > 0 ? grossProfit / winners.length : 0;
  const avgLoser = losers.length > 0 ? sum(losers.map((trade) => trade.netPnl)) / losers.length : 0;
  const expectancy = trades.length > 0 ? netPnl / trades.length : 0;

  return [
    { label: "Net P&L", value: formatSignedCurrency(netPnl), hint: `${trades.length} closed trades`, direction: netPnl >= 0 ? "positive" : undefined },
    { label: "Win Rate", value: `${winRate.toFixed(1)}%`, hint: `${winners.length} wins / ${losers.length} losses`, direction: winRate >= 50 ? "positive" : undefined },
    { label: "Profit Factor", value: grossLoss > 0 ? (grossProfit / grossLoss).toFixed(2) : "∞", hint: `Gross profit ${formatCurrency(grossProfit)}` },
    { label: "Average Winner", value: formatSignedCurrency(avgWinner), hint: `Average loser ${formatSignedCurrency(avgLoser)}` },
    { label: "Expectancy", value: formatSignedCurrency(expectancy), hint: "Average realized P&L per closed trade", direction: expectancy >= 0 ? "positive" : undefined },
    { label: "Max Drawdown", value: formatSignedCurrency(computeMaxDrawdown(trades)), hint: "From realized daily equity" }
  ];
}

function buildTradeRows(trades: RealizedTradeDetail[]): TradeRow[] {
  return trades.slice(0, 8).map((trade) => ({
    id: trade.id,
    symbol: trade.symbol,
    source: trade.source,
    shares: formatShares(trade.shares),
    entryPrice: formatPrice(trade.entryPrice),
    exitPrice: formatPrice(trade.exitPrice),
    pnl: formatSignedCurrency(trade.netPnl),
    pnlDirection: trade.netPnl >= 0 ? "positive" : "negative",
    closedAt: formatRelativeDate(trade.closedAt)
  }));
}

function buildDailyAggregates(trades: RealizedTradeDetail[]): DailyAggregate[] {
  const days = new Map<string, DailyAggregate>();

  for (const trade of trades) {
    const date = trade.closedAt.slice(0, 10);
    const current = days.get(date) ?? { date, pnl: 0, tradeCount: 0 };
    current.pnl += trade.netPnl;
    current.tradeCount += 1;
    days.set(date, current);
  }

  return Array.from(days.values()).sort((left, right) => left.date.localeCompare(right.date));
}

function buildCalendarDays(dailyAggregates: DailyAggregate[]): CalendarDay[] {
  if (dailyAggregates.length === 0) {
    return fallbackDashboardData.calendarDays;
  }

  const latestDate = new Date(dailyAggregates[dailyAggregates.length - 1].date);
  const year = latestDate.getUTCFullYear();
  const month = latestDate.getUTCMonth();
  const firstOfMonth = new Date(Date.UTC(year, month, 1));
  const startOffset = (firstOfMonth.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const previousMonthDays = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const aggregateMap = new Map(dailyAggregates.map((item) => [item.date, item]));
  const calendarDays: CalendarDay[] = [];

  for (let index = startOffset - 1; index >= 0; index -= 1) {
    calendarDays.push({ day: previousMonthDays - index, status: "inactive" });
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
    const aggregate = aggregateMap.get(date);
    const pnl = aggregate?.pnl ?? 0;

    calendarDays.push({
      day,
      dateKey: date,
      status: aggregate ? (pnl > 0 ? "positive" : pnl < 0 ? "negative" : "neutral") : "neutral",
      currency: formatSignedCurrency(pnl),
      caption: aggregate ? `${aggregate.tradeCount} ${aggregate.tradeCount === 1 ? "trade" : "trades"}` : "No trades",
      active: date === latestDate.toISOString().slice(0, 10)
    });
  }

  while (calendarDays.length < 35) {
    calendarDays.push({ day: calendarDays.length - (startOffset + daysInMonth) + 1, status: "inactive" });
  }

  return calendarDays;
}

function computeMaxDrawdown(trades: RealizedTradeDetail[]) {
  let runningEquity = 0;
  let peak = 0;
  let maxDrawdown = 0;
  const ordered = trades.slice().sort((left, right) => new Date(left.closedAt).getTime() - new Date(right.closedAt).getTime());

  for (const trade of ordered) {
    runningEquity += trade.netPnl;
    peak = Math.max(peak, runningEquity);
    maxDrawdown = Math.min(maxDrawdown, runningEquity - peak);
  }

  return maxDrawdown;
}

function buildMindsetData(dailyAggregates: DailyAggregate[], netPnl: number): MindsetData {
  const greenDays = dailyAggregates.filter((day) => day.pnl > 0).length;
  const redDays = dailyAggregates.filter((day) => day.pnl < 0).length;
  const biggestDay = dailyAggregates.reduce((best, current) => (current.pnl > best.pnl ? current : best), dailyAggregates[0]);
  const consistencyScore = Math.max(1, Math.min(10, Math.round((greenDays / dailyAggregates.length) * 10)));

  return {
    title: "Import Snapshot",
    score: `${consistencyScore}/10`,
    tags: [
      `${greenDays} green days`,
      `${redDays} red days`,
      netPnl >= 0 ? "Profitable month" : "Work in progress"
    ],
    note: `Best realized day so far was ${formatLongDate(biggestDay.date)} at ${formatSignedCurrency(biggestDay.pnl)}.`
  };
}

function buildSidebarData(trades: RealizedTradeDetail[], latestClosedAt: string): SidebarData {
  const netPnl = sum(trades.map((trade) => trade.netPnl));
  const winners = trades.filter((trade) => trade.netPnl > 0).length;
  const averageTrade = trades.length > 0 ? netPnl / trades.length : 0;

  return {
    monthLabel: formatMonthLabel(latestClosedAt),
    netPnl: formatSignedCurrency(netPnl),
    closedTrades: `${trades.length} closed trades`,
    averageTrade: `${formatSignedCurrency(averageTrade)} avg trade`,
    reflection: `Your imported calendar is now using realized sell results directly from Trading 212, including daily P&L and the number of trades closed each day.`
  };
}

function toTradeDetailViewModel(trade: RealizedTradeDetail): TradeDetailViewModel {
  return {
    id: trade.id,
    symbol: trade.symbol,
    source: trade.source,
    shares: formatShares(trade.shares),
    entryPrice: formatPrice(trade.entryPrice),
    entryAt: trade.openedAt ? formatFullDateTime(trade.openedAt) : "—",
    exitPrice: formatPrice(trade.exitPrice),
    exitAt: formatFullDateTime(trade.closedAt),
    holdingDuration: trade.openedAt ? formatDuration(trade.openedAt, trade.closedAt) : "—",
    pnl: formatSignedCurrency(trade.netPnl),
    pnlDirection: trade.netPnl >= 0 ? "positive" : "negative",
    closedAt: formatFullDateTime(trade.closedAt)
  };
}

function sum(values: number[]) {
  return values.reduce((total, value) => total + value, 0);
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "GBP",
    maximumFractionDigits: 2
  }).format(value);
}

function formatSignedCurrency(value: number) {
  const formatted = formatCurrency(Math.abs(value));
  if (value > 0) {
    return `+${formatted}`;
  }

  if (value < 0) {
    return `-${formatted}`;
  }

  return formatted;
}

function formatPrice(value: number | null) {
  if (value === null) {
    return "—";
  }

  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 4
  }).format(value);
}

function formatShares(value: number) {
  return new Intl.NumberFormat("en-GB", {
    maximumFractionDigits: 4
  }).format(value);
}

function formatRelativeDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short"
  }).format(new Date(value));
}

function formatLongDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long"
  }).format(new Date(value));
}

function formatFullDateTime(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC"
  }).format(new Date(value));
}

function formatMonthLabel(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric"
  }).format(new Date(value));
}

function formatDayTitle(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date(value));
}

function formatDuration(openedAt: string, closedAt: string) {
  const milliseconds = new Date(closedAt).getTime() - new Date(openedAt).getTime();
  if (!Number.isFinite(milliseconds) || milliseconds <= 0) {
    return "Under 1m";
  }

  const totalMinutes = Math.round(milliseconds / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  if (hours <= 0) {
    return `${minutes}m`;
  }

  if (minutes === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${minutes}m`;
}

function deduplicateRawExecutionRows(
  rawExecutionRows: Array<{
    id: string;
    importSessionId: string;
    rowNumber: number;
    rawRow: Record<string, string>;
  }>,
  importSessions: Array<{
    id: string;
    importedAt: string;
  }>
) {
  const sessionImportedAt = new Map(importSessions.map((session) => [session.id, new Date(session.importedAt).getTime()]));
  const deduplicatedRows = new Map<string, (typeof rawExecutionRows)[number]>();

  for (const row of rawExecutionRows) {
    const brokerRowId = (row.rawRow.ID ?? "").trim();
    const dedupeKey = brokerRowId || `${row.importSessionId}:${row.rowNumber}`;
    const existing = deduplicatedRows.get(dedupeKey);

    if (!existing) {
      deduplicatedRows.set(dedupeKey, row);
      continue;
    }

    const existingImportedAt = sessionImportedAt.get(existing.importSessionId) ?? 0;
    const nextImportedAt = sessionImportedAt.get(row.importSessionId) ?? 0;

    if (nextImportedAt >= existingImportedAt) {
      deduplicatedRows.set(dedupeKey, row);
    }
  }

  return Array.from(deduplicatedRows.values());
}
