import type {
  PortfolioData,
  PortfolioSnapshot,
  PositionSnapshot,
  PriceMap,
  ThesisData,
  Transaction,
  TransactionsData,
} from "./types";

export function applyTransactionToPortfolio(
  portfolio: PortfolioData,
  transaction: Transaction
): PortfolioData {
  const holdings = { ...portfolio.holdings };

  for (const entry of transaction.entries) {
    const current = holdings[entry.symbol] ?? { shares: 0, costBasis: 0 };
    const isSell = transaction.type === "sell" || entry.shares < 0;
    const shareDelta = isSell ? -Math.abs(entry.shares) : Math.abs(entry.shares);
    const amount = Math.abs(entry.amount);

    if (isSell) {
      const avgCost = current.shares > 0 ? current.costBasis! / current.shares : 0;
      const soldShares = Math.min(Math.abs(entry.shares), current.shares);
      holdings[entry.symbol] = {
        shares: current.shares - soldShares,
        costBasis: Math.max(0, current.costBasis! - avgCost * soldShares),
      };
    } else {
      holdings[entry.symbol] = {
        shares: current.shares + shareDelta,
        costBasis: (current.costBasis ?? 0) + amount,
      };
    }
  }

  return {
    ...portfolio,
    cash: portfolio.cash + transaction.cashChange,
    holdings,
  };
}

export function rebuildPortfolioFromTransactions(
  transactions: Transaction[],
  initialPortfolio: PortfolioData
): PortfolioData {
  const sorted = [...transactions].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  return sorted.reduce<PortfolioData>(
    (portfolio, transaction) => applyTransactionToPortfolio(portfolio, transaction),
    {
      ...initialPortfolio,
      cash: 0,
      holdings: Object.fromEntries(
        Object.keys(initialPortfolio.holdings).map((symbol) => [
          symbol,
          { shares: 0, costBasis: 0 },
        ])
      ),
    }
  );
}

export function calculateTotalInvested(transactions: TransactionsData): number {
  return transactions.transactions.reduce((total, tx) => {
    const buyAmount = tx.entries
      .filter((e) => e.shares > 0)
      .reduce((sum, e) => sum + e.amount, 0);
    const sellAmount = tx.entries
      .filter((e) => e.shares < 0 || tx.type === "sell")
      .reduce((sum, e) => sum + Math.abs(e.amount), 0);
    return total + buyAmount - sellAmount;
  }, 0);
}

export function buildPortfolioSnapshot(
  portfolio: PortfolioData,
  thesis: ThesisData,
  prices: PriceMap,
  totalInvested: number,
  lastPriceUpdate: string | null
): PortfolioSnapshot {
  const positions: PositionSnapshot[] = thesis.tickers.map((ticker) => {
    const holding = portfolio.holdings[ticker.symbol] ?? { shares: 0, costBasis: 0 };
    const currentPrice = prices[ticker.symbol] ?? 0;
    const marketValue = holding.shares * currentPrice;
    const costBasis = holding.costBasis ?? 0;
    const unrealizedPnL = marketValue - costBasis;
    const unrealizedPnLPercent = costBasis > 0 ? (unrealizedPnL / costBasis) * 100 : 0;

    return {
      symbol: ticker.symbol,
      role: ticker.role,
      shares: holding.shares,
      currentPrice,
      marketValue,
      costBasis,
      unrealizedPnL,
      unrealizedPnLPercent,
      currentWeight: 0,
      targetWeight: ticker.targetWeight,
      weightDeviation: 0,
      thesisStatus: ticker.thesisStatus ?? "active",
    };
  });

  const securitiesValue = positions.reduce((sum, p) => sum + p.marketValue, 0);
  const totalMarketValue = securitiesValue + portfolio.cash;

  const withWeights = positions.map((p) => {
    const currentWeight = totalMarketValue > 0 ? p.marketValue / totalMarketValue : 0;
    return {
      ...p,
      currentWeight,
      weightDeviation: currentWeight - p.targetWeight,
    };
  });

  const totalUnrealizedPnL = withWeights.reduce((sum, p) => sum + p.unrealizedPnL, 0);
  const totalUnrealizedPnLPercent =
    totalInvested > 0 ? (totalUnrealizedPnL / totalInvested) * 100 : 0;

  return {
    positions: withWeights,
    cash: portfolio.cash,
    totalInvested,
    totalMarketValue,
    totalUnrealizedPnL,
    totalUnrealizedPnLPercent,
    prices,
    lastPriceUpdate,
  };
}

export function getNextReviewDate(
  thesis: ThesisData,
  transactions: TransactionsData
): { nextReview: Date; nextRebalance: Date } {
  const startDate = thesis.portfolioStartDate
    ? new Date(thesis.portfolioStartDate)
    : transactions.transactions.length > 0
      ? new Date(transactions.transactions[0].date)
      : new Date();

  const lastRebalance = [...transactions.transactions]
    .filter((t) => t.type === "rebalance")
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())[0];

  const rebalanceBase = lastRebalance ? new Date(lastRebalance.date) : startDate;

  const nextReview = new Date(startDate);
  const monthsSinceStart = monthsBetween(startDate, new Date());
  const reviewCycles = Math.floor(monthsSinceStart / thesis.rules.reviewFrequencyMonths) + 1;
  nextReview.setMonth(startDate.getMonth() + reviewCycles * thesis.rules.reviewFrequencyMonths);

  const nextRebalance = new Date(rebalanceBase);
  nextRebalance.setMonth(
    rebalanceBase.getMonth() + thesis.rules.rebalanceFrequencyMonths
  );

  return { nextReview, nextRebalance };
}

function monthsBetween(from: Date, to: Date): number {
  return (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
}
