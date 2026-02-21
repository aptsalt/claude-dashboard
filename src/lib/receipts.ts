import { existsSync, mkdirSync, appendFileSync, readFileSync } from "fs";
import { join } from "path";
import { homedir } from "os";

const RECEIPTS_DIR = join(homedir(), ".claude", "receipts");

export function ensureReceiptsDir(): void {
  if (!existsSync(RECEIPTS_DIR)) {
    mkdirSync(RECEIPTS_DIR, { recursive: true });
  }
}

export function appendReceipt(
  type: string,
  name: string,
  action: string,
  detail: string
): void {
  ensureReceiptsDir();
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10);
  const timeStr = now.toTimeString().slice(0, 8);
  const file = join(RECEIPTS_DIR, `${dateStr}.md`);
  const line = `- ${timeStr} | ${type}:${name} | ${action} | ${detail}\n`;
  appendFileSync(file, line, "utf-8");
}

export function getReceipts(date?: string): string {
  ensureReceiptsDir();
  const dateStr = date || new Date().toISOString().slice(0, 10);
  const file = join(RECEIPTS_DIR, `${dateStr}.md`);
  if (!existsSync(file)) return "";
  return readFileSync(file, "utf-8");
}
