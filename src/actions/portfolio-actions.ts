"use server";

import { v4 as uuidv4 } from "uuid";
import { revalidatePath } from "next/cache";
import {
  exportAllData,
  readPortfolio,
  readThesis,
  readTransactions,
  writePortfolio,
  writeThesis,
  writeTransactions,
} from "@/lib/storage";
import { fetchPrices } from "@/lib/prices";
import {
  buildPortfolioSnapshot,
  calculateTotalInvested,
  getNextReviewDate,
  rebuildPortfolioFromTransactions,
} from "@/lib/portfolio";
import { evaluateRebalanceAlerts } from "@/lib/rebalance";
import { suggestContribution } from "@/lib/contributions";
import type {
  ThesisData,
  Transaction,
  TransactionEntry,
  TransactionType,
  ThesisStatus,
} from "@/lib/types";

export interface DashboardData {
  snapshot: ReturnType<typeof buildPortfolioSnapshot> extends infer T ? T : never;
  alerts: ReturnType<typeof evaluateRebalanceAlerts>;
  nextReview: string;
  nextRebalance: string;
}

async function getBasePortfolio() {
  const portfolio = await readPortfolio();
  return {
    cash: 0,
    holdings: Object.fromEntries(
      Object.keys(portfolio.holdings).map((symbol) => [symbol, { shares: 0, costBasis: 0 }])
    ),
    lastPriceUpdate: portfolio.lastPriceUpdate,
  };
}

async function syncPortfolioFromTransactions(): Promise<void> {
  const [transactions, basePortfolio, current] = await Promise.all([
    readTransactions(),
    getBasePortfolio(),
    readPortfolio(),
  ]);

  const rebuilt = rebuildPortfolioFromTransactions(
    transactions.transactions,
    basePortfolio
  );

  const rebuiltSerialized = JSON.stringify({
    cash: rebuilt.cash,
    holdings: rebuilt.holdings,
  });
  const currentSerialized = JSON.stringify({
    cash: current.cash,
    holdings: current.holdings,
  });

  if (rebuiltSerialized !== currentSerialized) {
    await writePortfolio({
      ...rebuilt,
      lastPriceUpdate: current.lastPriceUpdate,
    });
  }
}

export async function getDashboardData(forceRefreshPrices = false): Promise<DashboardData> {
  await syncPortfolioFromTransactions();

  const [thesis, portfolio, transactions] = await Promise.all([
    readThesis(),
    readPortfolio(),
    readTransactions(),
  ]);

  const symbols = thesis.tickers.map((t) => t.symbol);
  const { prices, fetchedAt } = await fetchPrices(symbols, forceRefreshPrices);

  if (forceRefreshPrices || portfolio.lastPriceUpdate !== fetchedAt) {
    await writePortfolio({ ...portfolio, lastPriceUpdate: fetchedAt });
  }

  const totalInvested = calculateTotalInvested(transactions);
  const snapshot = buildPortfolioSnapshot(
    portfolio,
    thesis,
    prices,
    totalInvested,
    fetchedAt
  );
  const alerts = evaluateRebalanceAlerts(snapshot, thesis);
  const { nextReview, nextRebalance } = getNextReviewDate(thesis, transactions);

  return {
    snapshot,
    alerts,
    nextReview: nextReview.toISOString(),
    nextRebalance: nextRebalance.toISOString(),
  };
}

export async function refreshPrices(): Promise<void> {
  await getDashboardData(true);
  revalidatePath("/");
  revalidatePath("/rebalanceo");
  revalidatePath("/historial");
}

export interface TransactionInput {
  date: string;
  type: TransactionType;
  note?: string;
  entries: Array<{
    symbol: string;
    shares: number;
    pricePerShare: number;
  }>;
  cashChange?: number;
}

export async function addTransaction(input: TransactionInput): Promise<{ success: boolean; error?: string }> {
  try {
    const thesis = await readThesis();
    const validSymbols = new Set(thesis.tickers.map((t) => t.symbol));

    const entries: TransactionEntry[] = input.entries
      .filter((e) => e.shares > 0 && e.pricePerShare > 0)
      .map((e) => {
        if (!validSymbols.has(e.symbol)) {
          throw new Error(`Ticker inválido: ${e.symbol}`);
        }
        return {
          symbol: e.symbol,
          shares: Math.abs(e.shares),
          pricePerShare: e.pricePerShare,
          amount: Math.round(Math.abs(e.shares) * e.pricePerShare * 100) / 100,
        };
      });

    if (entries.length === 0) {
      return { success: false, error: "Agrega al menos una línea válida" };
    }

    const buyTotal = entries.reduce((sum, e) => sum + e.amount, 0);
    const cashChange =
      input.cashChange !== undefined
        ? input.cashChange
        : input.type === "sell"
          ? buyTotal
          : -buyTotal;

    const transaction: Transaction = {
      id: uuidv4(),
      date: input.date,
      type: input.type,
      note: input.note,
      entries,
      cashChange,
    };

    const data = await readTransactions();
    data.transactions.push(transaction);
    await writeTransactions(data);
    await syncPortfolioFromTransactions();

    revalidatePath("/");
    revalidatePath("/transacciones");
    revalidatePath("/historial");
    revalidatePath("/rebalanceo");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al guardar transacción",
    };
  }
}

export async function deleteTransaction(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    const data = await readTransactions();
    data.transactions = data.transactions.filter((t) => t.id !== id);
    await writeTransactions(data);
    await syncPortfolioFromTransactions();

    revalidatePath("/");
    revalidatePath("/historial");
    revalidatePath("/rebalanceo");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al eliminar",
    };
  }
}

export async function getTransactionsData() {
  await syncPortfolioFromTransactions();
  const [transactions, thesis, portfolio] = await Promise.all([
    readTransactions(),
    readThesis(),
    readPortfolio(),
  ]);

  const symbols = thesis.tickers.map((t) => t.symbol);
  const { prices } = await fetchPrices(symbols);
  const totalInvested = calculateTotalInvested(transactions);
  const snapshot = buildPortfolioSnapshot(
    portfolio,
    thesis,
    prices,
    totalInvested,
    portfolio.lastPriceUpdate
  );

  return {
    transactions: [...transactions.transactions].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    ),
    snapshot,
    thesis,
  };
}

export async function getRebalanceData(
  contributionAmount?: number,
  adbeDipMode = false
) {
  const dashboard = await getDashboardData();
  const thesis = await readThesis();

  const plan = suggestContribution(
    dashboard.snapshot,
    thesis,
    contributionAmount,
    adbeDipMode ? "adbe_dip" : "normal"
  );

  return {
    ...dashboard,
    plan,
    thesis,
  };
}

export async function updateThesis(data: ThesisData): Promise<{ success: boolean; error?: string }> {
  try {
    const weightSum = data.tickers.reduce((sum, t) => sum + t.targetWeight, 0);
    if (Math.abs(weightSum - 1) > 0.01) {
      return { success: false, error: `Los pesos objetivo deben sumar 100% (actual: ${(weightSum * 100).toFixed(1)}%)` };
    }

    await writeThesis(data);
    revalidatePath("/");
    revalidatePath("/tesis");
    revalidatePath("/rebalanceo");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al guardar tesis",
    };
  }
}

export async function updateTickerThesisStatus(
  symbol: string,
  status: ThesisStatus
): Promise<{ success: boolean; error?: string }> {
  try {
    const thesis = await readThesis();
    const ticker = thesis.tickers.find((t) => t.symbol === symbol);
    if (!ticker) return { success: false, error: "Ticker no encontrado" };

    ticker.thesisStatus = status;
    await writeThesis(thesis);

    revalidatePath("/");
    revalidatePath("/tesis");
    revalidatePath("/rebalanceo");

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Error al actualizar estado",
    };
  }
}

export async function exportDataJson(): Promise<string> {
  const data = await exportAllData();
  return JSON.stringify(data, null, 2);
}

export async function getThesisData(): Promise<ThesisData> {
  return readThesis();
}
