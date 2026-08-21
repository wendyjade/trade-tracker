type RawExecutionRow = {
  id: string;
  rowNumber: number;
  rawRow: Record<string, string>;
};

export type RealizedTradeDetail = {
  id: string;
  symbol: string;
  openedAt: string | null;
  closedAt: string;
  netPnl: number;
  shares: number;
  entryPrice: number | null;
  exitPrice: number;
  source: string;
};

type PositionLot = {
  quantity: number;
  entryPrice: number;
  openedAt: string;
};

export function extractRealizedTrades(rawExecutionRows: RawExecutionRow[]): RealizedTradeDetail[] {
  const positions = new Map<string, PositionLot[]>();
  const orderedRows = rawExecutionRows
    .slice()
    .sort((left, right) => {
      const leftTime = new Date(left.rawRow["Time (UTC)"] ?? "").getTime();
      const rightTime = new Date(right.rawRow["Time (UTC)"] ?? "").getTime();

      if (leftTime !== rightTime) {
        return leftTime - rightTime;
      }

      return left.rowNumber - right.rowNumber;
    });

  const realizedTrades: RealizedTradeDetail[] = [];

  for (const row of orderedRows) {
    const action = normalizeAction(row.rawRow.Action);
    const symbol = (row.rawRow.Ticker ?? "").trim();
    const shares = parseNumber(row.rawRow["No. of shares"]);
    const price = parseNumber(row.rawRow["Price / share"]);
    const closedAt = normalizeDate(row.rawRow["Time (UTC)"]);

    if (!action || !symbol || shares === null || price === null || !closedAt) {
      continue;
    }

    if (action === "BUY") {
      const currentLots = positions.get(symbol) ?? [];
      currentLots.push({
        quantity: shares,
        entryPrice: price,
        openedAt: closedAt
      });
      positions.set(symbol, currentLots);
      continue;
    }

    const pnl = parseNumber(row.rawRow.Result);
    if (pnl === null) {
      continue;
    }

    const currentLots = positions.get(symbol) ?? [];
    const consumedLots = consumeLots(currentLots, shares);

    realizedTrades.push({
      id: (row.rawRow.ID ?? "").trim() || row.id,
      symbol,
      openedAt: determineOpenedAt(consumedLots),
      closedAt,
      netPnl: pnl,
      shares,
      entryPrice: determineAverageEntryPrice(consumedLots),
      exitPrice: price,
      source: normalizeSource(row.rawRow.Action)
    });
  }

  return realizedTrades.sort((left, right) => new Date(right.closedAt).getTime() - new Date(left.closedAt).getTime());
}

function normalizeAction(value: string | undefined) {
  const normalized = (value ?? "").trim().toLowerCase();

  if (normalized.includes("buy")) {
    return "BUY";
  }

  if (normalized.includes("sell")) {
    return "SELL";
  }

  return null;
}

function normalizeSource(value: string | undefined) {
  const normalized = (value ?? "").trim();
  return normalized || "Imported execution";
}

function parseNumber(value: string | undefined) {
  if (!value) {
    return null;
  }

  const normalized = value.replace(/[,£$€]/g, "").trim();
  if (!normalized) {
    return null;
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeDate(value: string | undefined) {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function consumeLots(lots: PositionLot[], quantityToClose: number) {
  const consumedLots: PositionLot[] = [];
  let remaining = quantityToClose;

  while (remaining > 0 && lots.length > 0) {
    const nextLot = lots[0];
    const consumedQuantity = Math.min(nextLot.quantity, remaining);

    consumedLots.push({
      quantity: consumedQuantity,
      entryPrice: nextLot.entryPrice,
      openedAt: nextLot.openedAt
    });

    nextLot.quantity -= consumedQuantity;
    remaining -= consumedQuantity;

    if (nextLot.quantity <= 0) {
      lots.shift();
    }
  }

  return consumedLots;
}

function determineAverageEntryPrice(lots: PositionLot[]) {
  if (lots.length === 0) {
    return null;
  }

  const totalShares = lots.reduce((sum, lot) => sum + lot.quantity, 0);
  if (totalShares <= 0) {
    return null;
  }

  const totalCost = lots.reduce((sum, lot) => sum + (lot.quantity * lot.entryPrice), 0);
  return totalCost / totalShares;
}

function determineOpenedAt(lots: PositionLot[]) {
  if (lots.length === 0) {
    return null;
  }

  return lots.reduce((earliest, lot) => (lot.openedAt < earliest ? lot.openedAt : earliest), lots[0].openedAt);
}
