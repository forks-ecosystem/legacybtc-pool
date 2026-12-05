import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

// Runtime switch for the automatic dev-fee transfer to DEV_FEE_ADDRESS.
// Kept in a small state file so it survives container restarts without
// requiring an env change (and a full container recreation).
const STATE_PATH = path.resolve(process.cwd(), "config", "fee-transfer.state");

let autoTransfer = process.env["DEV_FEE_AUTO_TRANSFER"] !== "0";

export async function loadFeeSettings(): Promise<void> {
  try {
    const raw = (await readFile(STATE_PATH, "utf-8")).trim();
    if (raw === "0" || raw === "1") autoTransfer = raw === "1";
  } catch {
    // no state file yet — keep the env/default value
  }
}

export function isFeeAutoTransferEnabled(): boolean {
  return autoTransfer;
}

export async function setFeeAutoTransfer(enabled: boolean): Promise<void> {
  autoTransfer = enabled;
  await writeFile(STATE_PATH, enabled ? "1\n" : "0\n", "utf-8");
}
