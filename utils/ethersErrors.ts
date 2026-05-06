import { ethers, Interface, isError } from "ethers";

/**
 * OpenZeppelin IERC20Errors (ERC-6093). Selectors differ from names — e.g.
 * 0xfb8f41b2 is ERC20InsufficientAllowance, not ERC20InsufficientBalance.
 */
const ERC20_ERRORS = new Interface([
  "error ERC20InsufficientAllowance(address spender, uint256 allowance, uint256 needed)",
  "error ERC20InsufficientBalance(address sender, uint256 balance, uint256 needed)",
]);

function extractRevertData(error: unknown): string | null {
  if (isError(error, "CALL_EXCEPTION")) {
    const d = error.data;
    if (typeof d === "string" && d.startsWith("0x") && d.length >= 10) {
      return d;
    }
  }

  let current: unknown = error;
  for (let depth = 0; depth < 8 && current != null; depth++) {
    const o = current as {
      data?: unknown;
      error?: unknown;
      info?: { error?: unknown; payload?: unknown };
    };
    if (typeof o.data === "string" && o.data.startsWith("0x") && o.data.length >= 10) {
      return o.data;
    }
    const nested = o.error ?? o.info?.error;
    if (nested && typeof nested === "object") {
      const n = nested as { data?: unknown };
      if (typeof n.data === "string" && n.data.startsWith("0x") && n.data.length >= 10) {
        return n.data;
      }
    }
    current = nested ?? undefined;
  }

  if (error instanceof Error) {
    const m = error.message.match(/data="(0x[a-fA-F0-9]+)"/);
    if (m?.[1] && m[1].length >= 10) {
      return m[1];
    }
  }

  return null;
}

/**
 * Turns opaque RPC / CALL_EXCEPTION errors into readable messages when possible.
 */
export function formatContractRevertError(error: unknown): string {
  if (error == null) return "Unknown error";

  const data = extractRevertData(error);
  if (data) {
    const parsed = ERC20_ERRORS.parseError(data);
    if (parsed?.name === "ERC20InsufficientAllowance") {
      const [spender, allowance, needed] = parsed.args as unknown as [
        string,
        bigint,
        bigint,
      ];
      return `Insufficient token allowance for rewards: ContentValidation may spend ${ethers.formatEther(allowance)} but ${ethers.formatEther(needed)} is required (spender ${spender}). After auto-finalization the platform rewards wallet must approve more VALID for the ContentValidation contract.`;
    }
    if (parsed?.name === "ERC20InsufficientBalance") {
      const [, balance, needed] = parsed.args as unknown as [
        string,
        bigint,
        bigint,
      ];
      return `Insufficient tokens in the reward pool (${ethers.formatEther(balance)} available, ${ethers.formatEther(needed)} needed). This vote triggered auto-finalization; fund the platform rewards wallet or try again after the pool is topped up.`;
    }
  }

  if (error instanceof Error) {
    const anyErr = error as Error & { shortMessage?: string };
    return anyErr.shortMessage || anyErr.message;
  }

  return String(error);
}
