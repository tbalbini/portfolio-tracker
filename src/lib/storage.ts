import fs from "fs/promises";
import path from "path";
import type { PortfolioData, ThesisData, TransactionsData } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");

export const FILES = {
  thesis: path.join(DATA_DIR, "thesis.json"),
  portfolio: path.join(DATA_DIR, "portfolio.json"),
  transactions: path.join(DATA_DIR, "transactions.json"),
  thesisExample: path.join(DATA_DIR, "thesis.example.json"),
  portfolioExample: path.join(DATA_DIR, "portfolio.example.json"),
  transactionsExample: path.join(DATA_DIR, "transactions.example.json"),
} as const;

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function copyIfMissing(target: string, example: string): Promise<void> {
  if (!(await fileExists(target)) && (await fileExists(example))) {
    await fs.copyFile(example, target);
  }
}

export async function initializeDataFiles(): Promise<void> {
  await ensureDataDir();
  await copyIfMissing(FILES.thesis, FILES.thesisExample);
  await copyIfMissing(FILES.portfolio, FILES.portfolioExample);
  await copyIfMissing(FILES.transactions, FILES.transactionsExample);
}

async function readJsonFile<T>(filePath: string): Promise<T> {
  const content = await fs.readFile(filePath, "utf-8");
  return JSON.parse(content) as T;
}

async function writeJsonFileAtomic<T>(filePath: string, data: T): Promise<void> {
  await ensureDataDir();
  const tmpPath = `${filePath}.tmp`;
  await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpPath, filePath);
}

export async function readThesis(): Promise<ThesisData> {
  await initializeDataFiles();
  return readJsonFile<ThesisData>(FILES.thesis);
}

export async function writeThesis(data: ThesisData): Promise<void> {
  await writeJsonFileAtomic(FILES.thesis, data);
}

export async function readPortfolio(): Promise<PortfolioData> {
  await initializeDataFiles();
  return readJsonFile<PortfolioData>(FILES.portfolio);
}

export async function writePortfolio(data: PortfolioData): Promise<void> {
  await writeJsonFileAtomic(FILES.portfolio, data);
}

export async function readTransactions(): Promise<TransactionsData> {
  await initializeDataFiles();
  return readJsonFile<TransactionsData>(FILES.transactions);
}

export async function writeTransactions(data: TransactionsData): Promise<void> {
  await writeJsonFileAtomic(FILES.transactions, data);
}

export async function exportAllData(): Promise<{
  thesis: ThesisData;
  portfolio: PortfolioData;
  transactions: TransactionsData;
}> {
  const [thesis, portfolio, transactions] = await Promise.all([
    readThesis(),
    readPortfolio(),
    readTransactions(),
  ]);
  return { thesis, portfolio, transactions };
}
