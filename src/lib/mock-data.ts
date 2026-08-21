export type CalendarDay = {
  day: number;
  status: "positive" | "negative" | "neutral" | "inactive";
  dateKey?: string;
  currency?: string;
  percent?: string;
  r?: string;
  caption?: string;
  active?: boolean;
};

export type TradeRow = {
  id: string;
  symbol: string;
  source: string;
  shares: string;
  entryPrice: string;
  exitPrice: string;
  pnl: string;
  pnlDirection: "positive" | "negative";
  closedAt?: string;
};

export const dashboardData = {
  metrics: [
    { label: "Net P&L", value: "+£24,480", hint: "+£1,280 this week", direction: "positive" as const },
    { label: "Profit Factor", value: "1.94", hint: "Gross profit £41.2k" },
    { label: "Average Winner", value: "+£412", hint: "Average loser -£213" },
    { label: "Expectancy", value: "+0.48R", hint: "Avg trade duration 46m" },
    { label: "Current Streak", value: "4 wins", hint: "Best run: 9 wins", direction: "positive" as const },
    { label: "Max Drawdown", value: "-£2,940", hint: "Contained within 6 sessions" }
  ],
  calendarDays: [
    { day: 27, status: "inactive" },
    { day: 28, status: "inactive" },
    { day: 29, status: "inactive" },
    { day: 30, status: "inactive" },
    { day: 1, status: "positive", currency: "+£320", percent: "+1.1%", r: "+1.3R", caption: "2 trades" },
    { day: 2, status: "negative", currency: "-£110", percent: "-0.4%", r: "-0.6R", caption: "1 trade" },
    { day: 3, status: "neutral", currency: "£0", percent: "0.0%", r: "0R", caption: "No trades" },
    { day: 4, status: "positive", currency: "+£890", percent: "+2.4%", r: "+2.1R", caption: "3 trades" },
    { day: 5, status: "positive", currency: "+£410", percent: "+1.3%", r: "+1.0R", caption: "1 trade" },
    { day: 6, status: "negative", currency: "-£280", percent: "-0.9%", r: "-1.1R", caption: "2 trades" },
    { day: 7, status: "inactive" },
    { day: 8, status: "inactive" },
    { day: 9, status: "positive", currency: "+£520", percent: "+1.8%", r: "+1.6R", caption: "2 trades" },
    { day: 10, status: "positive", currency: "+£640", percent: "+2.0%", r: "+1.8R", caption: "4 trades" },
    { day: 11, status: "negative", currency: "-£90", percent: "-0.2%", r: "-0.2R", caption: "1 trade" },
    { day: 12, status: "positive", currency: "+£740", percent: "+2.1%", r: "+1.9R", caption: "3 trades" },
    { day: 13, status: "positive", currency: "+£1,180", percent: "+3.4%", r: "+2.8R", caption: "5 trades" },
    { day: 14, status: "negative", currency: "-£340", percent: "-1.0%", r: "-1.4R", caption: "3 trades" },
    { day: 15, status: "inactive" },
    { day: 16, status: "inactive" },
    { day: 17, status: "positive", currency: "+£930", percent: "+2.7%", r: "+2.0R", caption: "2 trades" },
    { day: 18, status: "positive", currency: "+£450", percent: "+1.5%", r: "+1.2R", caption: "2 trades", active: true },
    { day: 19, status: "neutral", currency: "£0", percent: "0.0%", r: "0R", caption: "Rest day" },
    { day: 20, status: "positive", currency: "+£1,020", percent: "+2.9%", r: "+2.5R", caption: "4 trades" },
    { day: 21, status: "positive", currency: "+£390", percent: "+1.2%", r: "+0.9R", caption: "1 trade" },
    { day: 22, status: "inactive" },
    { day: 23, status: "inactive" },
    { day: 24, status: "negative", currency: "-£180", percent: "-0.5%", r: "-0.8R", caption: "2 trades" },
    { day: 25, status: "positive", currency: "+£560", percent: "+1.9%", r: "+1.5R", caption: "2 trades" },
    { day: 26, status: "positive", currency: "+£1,220", percent: "+3.5%", r: "+3.1R", caption: "4 trades" },
    { day: 27, status: "neutral", currency: "£0", percent: "0.0%", r: "0R", caption: "No trades" },
    { day: 28, status: "positive", currency: "+£610", percent: "+1.7%", r: "+1.4R", caption: "2 trades" },
    { day: 29, status: "inactive" },
    { day: 30, status: "inactive" },
    { day: 31, status: "inactive" }
  ] as CalendarDay[],
  trades: [
    {
      id: "fallback-nvda",
      symbol: "NVDA",
      source: "Imported trade",
      shares: "200",
      entryPrice: "$176.20",
      exitPrice: "$179.30",
      pnl: "+£620",
      pnlDirection: "positive",
      closedAt: "18 Aug"
    },
    {
      id: "fallback-tsla",
      symbol: "TSLA",
      source: "Imported trade",
      shares: "40",
      entryPrice: "$243.80",
      exitPrice: "$241.55",
      pnl: "-£180",
      pnlDirection: "negative",
      closedAt: "18 Aug"
    },
    {
      id: "fallback-amd",
      symbol: "AMD",
      source: "Imported trade",
      shares: "120",
      entryPrice: "$162.40",
      exitPrice: "$165.10",
      pnl: "+£410",
      pnlDirection: "positive",
      closedAt: "17 Aug"
    },
    {
      id: "fallback-meta",
      symbol: "META",
      source: "Imported trade",
      shares: "18",
      entryPrice: "$508.00",
      exitPrice: "$514.40",
      pnl: "+£290",
      pnlDirection: "positive",
      closedAt: "17 Aug"
    }
  ] as TradeRow[],
  journal: {
    environment: "Strong trend day with clean sector leadership",
    maxRisk: "£400",
    wentWell: "Waited for confirmation, sized properly, and honored the first target before trailing the rest.",
    biggestMistake: "Nearly chased the second breakout entry after seeing the first move extend without me.",
    nextPlan: "Keep first 30 minutes selective, avoid low-volume lunchtime setups, and review short-side execution quality."
  }
};
