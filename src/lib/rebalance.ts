import type {
  PortfolioSnapshot,
  RebalanceAlert,
  ThesisData,
  TickerConfig,
} from "./types";

export function evaluateRebalanceAlerts(
  snapshot: PortfolioSnapshot,
  thesis: ThesisData
): RebalanceAlert[] {
  const alerts: RebalanceAlert[] = [];
  const { rules } = thesis;

  for (const position of snapshot.positions) {
    const ticker = thesis.tickers.find((t) => t.symbol === position.symbol);
    if (!ticker) continue;

    const deviation = Math.abs(position.weightDeviation);

    if (position.thesisStatus === "broken") {
      alerts.push({
        id: `${position.symbol}-thesis-broken`,
        severity: "critical",
        symbol: position.symbol,
        title: `Tesis rota: ${position.symbol}`,
        message: `Marcaste la tesis de ${position.symbol} como rota. Considera salir o reducir sin esperar al rebalanceo programado.`,
        stopContributing: true,
      });
    } else if (position.thesisStatus === "review") {
      alerts.push({
        id: `${position.symbol}-thesis-review`,
        severity: "warning",
        symbol: position.symbol,
        title: `Tesis en revisión: ${position.symbol}`,
        message: `${position.symbol} está en revisión. Verifica resultados trimestrales antes de seguir aportando.`,
      });
    }

    if (deviation > rules.deviationThreshold) {
      const direction = position.weightDeviation > 0 ? "por encima" : "por debajo";
      alerts.push({
        id: `${position.symbol}-deviation`,
        severity: "warning",
        symbol: position.symbol,
        title: `Desviación de peso: ${position.symbol}`,
        message: `${position.symbol} está ${direction} del objetivo por ${(deviation * 100).toFixed(1)}pp (actual ${(position.currentWeight * 100).toFixed(1)}% vs objetivo ${(position.targetWeight * 100).toFixed(1)}%).`,
        stopContributing: position.weightDeviation > 0,
      });
    }

    if (position.currentWeight > rules.globalMaxSinglePosition) {
      alerts.push({
        id: `${position.symbol}-global-max`,
        severity: "critical",
        symbol: position.symbol,
        title: `Posición sobredimensionada: ${position.symbol}`,
        message: `${position.symbol} representa ${(position.currentWeight * 100).toFixed(1)}% del portafolio (máximo ${(rules.globalMaxSinglePosition * 100).toFixed(0)}%). Deja de aportar o recorta.`,
        stopContributing: true,
      });
    }

    if (position.currentWeight > ticker.maxWeight) {
      alerts.push({
        id: `${position.symbol}-ticker-max`,
        severity: "critical",
        symbol: position.symbol,
        title: `Límite de tesis superado: ${position.symbol}`,
        message: `${position.symbol} supera su límite de ${(ticker.maxWeight * 100).toFixed(0)}% (actual ${(position.currentWeight * 100).toFixed(1)}%). No sigas aumentando esta posición.`,
        stopContributing: true,
      });
    }

    if (ticker.minWeight !== undefined && position.currentWeight < ticker.minWeight && position.shares > 0) {
      alerts.push({
        id: `${position.symbol}-below-min`,
        severity: "info",
        symbol: position.symbol,
        title: `Por debajo del mínimo: ${position.symbol}`,
        message: `${position.symbol} está en ${(position.currentWeight * 100).toFixed(1)}% (mínimo recomendado ${(ticker.minWeight * 100).toFixed(0)}%). Considera reforzar con próximos aportes.`,
      });
    }
  }

  return dedupeAlerts(alerts);
}

export function getBlockedSymbols(alerts: RebalanceAlert[]): Set<string> {
  const blocked = new Set<string>();
  for (const alert of alerts) {
    if (alert.stopContributing && alert.symbol) {
      blocked.add(alert.symbol);
    }
  }
  return blocked;
}

export function shouldStopContributing(
  symbol: string,
  snapshot: PortfolioSnapshot,
  ticker: TickerConfig,
  thesis: ThesisData
): boolean {
  if (ticker.thesisStatus === "broken") return true;

  const position = snapshot.positions.find((p) => p.symbol === symbol);
  if (!position) return false;

  if (position.currentWeight > thesis.rules.globalMaxSinglePosition) return true;
  if (position.currentWeight > ticker.maxWeight) return true;
  if (position.weightDeviation > thesis.rules.deviationThreshold) return true;

  return false;
}

function dedupeAlerts(alerts: RebalanceAlert[]): RebalanceAlert[] {
  const seen = new Set<string>();
  return alerts.filter((alert) => {
    if (seen.has(alert.id)) return false;
    seen.add(alert.id);
    return true;
  });
}
