import type { BrowserProvider, Contract } from "ethers";
import type { InterfaceAbi } from "ethers";
import {
  formatEther as formatEtherFn,
  parseEther as parseEtherFn,
  parseUnits,
  formatUnits,
} from "ethers";

// Initialize a contract instance with dynamic import
export const getContract = async (
  address: string,
  abi: InterfaceAbi,
  signer: any
): Promise<Contract> => {
  const { Contract } = await import("ethers");
  return new Contract(address, abi, signer);
};

// Call a read-only function on the contract
export const readContract = async <T = unknown>(
  contract: any,
  methodName: keyof any,
  ...args: unknown[]
): Promise<T> => {
  return await contract[methodName as string](...args);
};

// Call a write function on the contract
export const writeContract = async (
  contract: any,
  methodName: keyof any,
  ...args: unknown[]
): Promise<any> => {
  const tx = await contract[methodName as string](...args);
  // Don't wait here - let the caller decide when to wait
  return tx;
};

// Synchronous ethers functions
export const formatEther = (value: any): string => {
  return formatEtherFn(value);
};

export const parseEther = (value: string): any => {
  return parseEtherFn(value);
};

export const toWei = (amount: string): any => {
  return parseEtherFn(amount);
};

// Convert Wei to ETH (alias for formatEther)
export const toEther = (weiAmount: string | number | bigint): string => {
  return formatEtherFn(weiAmount);
};

// Re-export ethers functions for convenience
export { parseUnits, formatUnits };

const GWEI = 10n ** 9n;

/**
 * Some chains (e.g. Polygon / Amoy) enforce a minimum priority fee; wallets sometimes estimate below it.
 * Use these overrides on contract writes to avoid "gas tip cap below minimum" RPC errors.
 */
export async function getEip1559GasOverrides(
  provider: BrowserProvider,
  minPriorityFeeGwei: bigint = 30n,
): Promise<{ maxPriorityFeePerGas: bigint; maxFeePerGas: bigint }> {
  const fd = await provider.getFeeData();
  const minPri = minPriorityFeeGwei * GWEI;
  let maxPriorityFeePerGas = fd.maxPriorityFeePerGas ?? minPri;
  if (maxPriorityFeePerGas < minPri) maxPriorityFeePerGas = minPri;

  let maxFeePerGas = fd.maxFeePerGas ?? maxPriorityFeePerGas * 2n;
  if (maxFeePerGas <= maxPriorityFeePerGas) {
    maxFeePerGas = maxPriorityFeePerGas + 50n * GWEI;
  }
  return { maxPriorityFeePerGas, maxFeePerGas };
}

// Check if user has approved spending tokens
export const checkAllowance = async (
  tokenContract: any,
  ownerAddress: string,
  spenderAddress: string
): Promise<bigint> => {
  return await tokenContract.allowance(ownerAddress, spenderAddress);
};

// Approve spending tokens
export const approveSpendingTokens = async (
  tokenContract: any,
  contractAddress: string,
  amount: string
): Promise<boolean> => {
  const amountInWei = toWei(amount);
  const tx = await tokenContract.approve(contractAddress, amountInWei);
  await tx.wait();
  return true;
};
