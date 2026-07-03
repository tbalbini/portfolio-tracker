import type { PriceMap } from "./types";
import { TICKER_SYMBOLS } from "./types";

const CACHE_TTL_MS = 15 * 60 * 1000;

interface CacheEntry {
  prices: PriceMap;
  fetchedAt: number;
}

let cache: CacheEntry | null = null;

async function fetchYahooPrice(symbol: string): Promise<number> {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1d`;
  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0",
    },
    next: { revalidate: 900 },
  });

  if (!response.ok) {
    throw new Error(`Yahoo Finance error ${response.status} para ${symbol}`);
  }

  const data = await response.json();
  const price = data?.chart?.result?.[0]?.meta?.regularMarketPrice;

  if (typeof price !== "number" || price <= 0) {
    throw new Error(`No se pudo obtener precio para ${symbol}`);
  }

  return price;
}

export async function fetchPrices(
  symbols: string[] = [...TICKER_SYMBOLS],
  forceRefresh = false
): Promise<{ prices: PriceMap; fetchedAt: string }> {
  const now = Date.now();

  if (!forceRefresh && cache && now - cache.fetchedAt < CACHE_TTL_MS) {
    const hasAll = symbols.every((s) => cache!.prices[s] !== undefined);
    if (hasAll) {
      return {
        prices: cache.prices,
        fetchedAt: new Date(cache.fetchedAt).toISOString(),
      };
    }
  }

  const results = await Promise.all(
    symbols.map(async (symbol) => {
      const price = await fetchYahooPrice(symbol);
      return [symbol, price] as const;
    })
  );

  const prices: PriceMap = { ...(cache?.prices ?? {}), ...Object.fromEntries(results) };

  cache = { prices, fetchedAt: now };

  return {
    prices,
    fetchedAt: new Date(now).toISOString(),
  };
}

export function clearPriceCache(): void {
  cache = null;
}
