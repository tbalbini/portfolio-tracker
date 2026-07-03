import type { ContributionPlan, ContributionSuggestion, PortfolioSnapshot, ThesisData } from "./types";
import { evaluateRebalanceAlerts, getBlockedSymbols, shouldStopContributing } from "./rebalance";

const ADBE_DIP_DISTRIBUTION: Record<string, number> = {
  MSFT: 125,
  META: 100,
  ADBE: 175,
  MELI: 50,
  NU: 50,
};

export function suggestContribution(
  snapshot: PortfolioSnapshot,
  thesis: ThesisData,
  totalAmount?: number,
  mode: "normal" | "adbe_dip" = "normal"
): ContributionPlan {
  const amount = totalAmount ?? thesis.monthlyContribution.total;
  const alerts = evaluateRebalanceAlerts(snapshot, thesis);
  const blocked = getBlockedSymbols(alerts);

  const baseDistribution =
    mode === "adbe_dip"
      ? scaleDistribution(ADBE_DIP_DISTRIBUTION, amount)
      : scaleDistribution(thesis.monthlyContribution.distribution, amount);

  const suggestions: ContributionSuggestion[] = [];
  let excludedAmount = 0;
  const eligibleBelowTarget: string[] = [];

  for (const ticker of thesis.tickers) {
    const symbol = ticker.symbol;
    const baseAmount = baseDistribution[symbol] ?? 0;
    const position = snapshot.positions.find((p) => p.symbol === symbol);
    const isBlocked =
      blocked.has(symbol) ||
      shouldStopContributing(symbol, snapshot, ticker, thesis) ||
      ticker.thesisStatus === "broken";

    if (isBlocked) {
      excludedAmount += baseAmount;
      suggestions.push({
        symbol,
        amount: 0,
        blocked: true,
        reason: getBlockReason(symbol, snapshot, ticker, blocked),
      });
    } else if (position && position.weightDeviation < 0) {
      eligibleBelowTarget.push(symbol);
      suggestions.push({
        symbol,
        amount: baseAmount,
        blocked: false,
        reason: "Por debajo del peso objetivo",
      });
    } else {
      suggestions.push({
        symbol,
        amount: baseAmount,
        blocked: false,
        reason: "Distribución base mensual",
      });
    }
  }

  if (excludedAmount > 0 && eligibleBelowTarget.length > 0) {
    const eligibleSuggestions = suggestions.filter(
      (s) => !s.blocked && eligibleBelowTarget.includes(s.symbol)
    );
    const eligibleTotal = eligibleSuggestions.reduce((sum, s) => sum + s.amount, 0);

    for (const suggestion of suggestions) {
      if (!suggestion.blocked && eligibleBelowTarget.includes(suggestion.symbol)) {
        const share = eligibleTotal > 0 ? suggestion.amount / eligibleTotal : 1 / eligibleBelowTarget.length;
        suggestion.amount += excludedAmount * share;
        suggestion.reason = "Redistribuido desde posiciones bloqueadas (por debajo del objetivo)";
      }
    }
  }

  const rounded = roundSuggestions(suggestions, amount);

  return {
    total: amount,
    suggestions: rounded,
    mode,
  };
}

function getBlockReason(
  symbol: string,
  snapshot: PortfolioSnapshot,
  ticker: ThesisData["tickers"][0],
  blocked: Set<string>
): string {
  if (ticker.thesisStatus === "broken") return "Tesis marcada como rota";
  if (blocked.has(symbol)) {
    const position = snapshot.positions.find((p) => p.symbol === symbol);
    if (position && position.currentWeight > ticker.maxWeight) {
      return `Supera límite de ${(ticker.maxWeight * 100).toFixed(0)}%`;
    }
    return "Por encima del peso objetivo o límite global";
  }
  return "Bloqueado por reglas de la tesis";
}

function scaleDistribution(distribution: Record<string, number>, total: number): Record<string, number> {
  const baseTotal = Object.values(distribution).reduce((sum, v) => sum + v, 0);
  if (baseTotal === 0) return distribution;

  const scaled: Record<string, number> = {};
  for (const [symbol, value] of Object.entries(distribution)) {
    scaled[symbol] = (value / baseTotal) * total;
  }
  return scaled;
}

function roundSuggestions(
  suggestions: ContributionSuggestion[],
  total: number
): ContributionSuggestion[] {
  const result = suggestions.map((s) => ({
    ...s,
    amount: s.blocked ? 0 : Math.round(s.amount * 100) / 100,
  }));

  const currentTotal = result.reduce((sum, s) => sum + s.amount, 0);
  const diff = Math.round((total - currentTotal) * 100) / 100;

  if (diff !== 0) {
    const firstEligible = result.find((s) => !s.blocked && s.amount > 0);
    if (firstEligible) {
      firstEligible.amount = Math.round((firstEligible.amount + diff) * 100) / 100;
    }
  }

  return result;
}
