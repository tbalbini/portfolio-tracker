export type TransactionType = "initial_buy" | "contribution" | "rebalance" | "sell";

export type ThesisStatus = "active" | "review" | "broken";

export interface TickerConfig {
  symbol: string;
  targetWeight: number;
  maxWeight: number;
  minWeight?: number;
  role: string;
  thesisStatus?: ThesisStatus;
}

export interface ThesisRules {
  deviationThreshold: number;
  globalMaxSinglePosition: number;
  reviewFrequencyMonths: number;
  rebalanceFrequencyMonths: number;
}

export interface MonthlyContribution {
  total: number;
  distribution: Record<string, number>;
}

export interface ThesisData {
  tickers: TickerConfig[];
  rules: ThesisRules;
  monthlyContribution: MonthlyContribution;
  portfolioStartDate?: string;
}

export interface Holding {
  shares: number;
  costBasis?: number;
}

export interface PortfolioData {
  cash: number;
  holdings: Record<string, Holding>;
  lastPriceUpdate: string | null;
}

export interface TransactionEntry {
  symbol: string;
  shares: number;
  pricePerShare: number;
  amount: number;
}

export interface Transaction {
  id: string;
  date: string;
  type: TransactionType;
  note?: string;
  entries: TransactionEntry[];
  cashChange: number;
}

export interface TransactionsData {
  transactions: Transaction[];
}

export interface PriceMap {
  [symbol: string]: number;
}

export interface PositionSnapshot {
  symbol: string;
  role: string;
  shares: number;
  currentPrice: number;
  marketValue: number;
  costBasis: number;
  unrealizedPnL: number;
  unrealizedPnLPercent: number;
  currentWeight: number;
  targetWeight: number;
  weightDeviation: number;
  thesisStatus: ThesisStatus;
}

export interface PortfolioSnapshot {
  positions: PositionSnapshot[];
  cash: number;
  totalInvested: number;
  totalMarketValue: number;
  totalUnrealizedPnL: number;
  totalUnrealizedPnLPercent: number;
  prices: PriceMap;
  lastPriceUpdate: string | null;
}

export type AlertSeverity = "info" | "warning" | "critical";

export interface RebalanceAlert {
  id: string;
  severity: AlertSeverity;
  symbol?: string;
  title: string;
  message: string;
  stopContributing?: boolean;
}

export interface ContributionSuggestion {
  symbol: string;
  amount: number;
  reason: string;
  blocked: boolean;
}

export interface ContributionPlan {
  total: number;
  suggestions: ContributionSuggestion[];
  mode: "normal" | "adbe_dip";
}

export const TICKER_SYMBOLS = ["MSFT", "META", "ADBE", "MELI", "NU"] as const;
export type TickerSymbol = (typeof TICKER_SYMBOLS)[number];

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  initial_buy: "Compra inicial",
  contribution: "Aporte mensual",
  rebalance: "Rebalanceo",
  sell: "Venta",
};
