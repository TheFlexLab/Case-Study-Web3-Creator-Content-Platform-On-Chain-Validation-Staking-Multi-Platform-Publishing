import * as React from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useEth } from "@/context/EthContext";
import { approveSpendingTokens, checkAllowance, toWei, writeContract } from "@/utils/contract";
import { formatContractRevertError } from "@/utils/ethersErrors";
import { toast } from "sonner";
import StackingAbi from "@/contracts/Staking.json";
import { useQueryClient } from "@tanstack/react-query";

export default function StakeTokens() {
  const queryClient = useQueryClient();
  const { address, getContract } = useEth();
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [loading2, setLoading2] = useState(false);

  const stakeTokens = async () => {
    if (!amount) {
      toast.warning("Please fill in all fields.");
      return;
    }

    const tokenContract = getContract("Token");
    const stackingContract = getContract("Staking");

    if (!tokenContract || !stackingContract) {
      toast.warning("Smart contracts not found.");
      return;
    }

    try {
      setLoading(true);
      const amountInWei = toWei(amount);
      const amountNumber = parseFloat(amount);

      // Check minimum stake requirement (5000 tokens)
      if (amountNumber < 5000) {
        toast.error("Minimum stake is 5000 tokens");
        return;
      }

      // Check user's token balance
      const balance = await tokenContract.balanceOf(address);
      if (balance < amountInWei) {
        toast.error(`Insufficient balance. You have ${balance.toString()} tokens`);
        return;
      }

      // Check current allowance
      const currentAllowance = await checkAllowance(tokenContract, address, StackingAbi.address);

      if (currentAllowance < amountInWei) {
        toast.info("Approving tokens...");
        const approveTx = await approveSpendingTokens(tokenContract, StackingAbi.address, amount);

        if (!approveTx) {
          throw new Error("Approval failed.");
        }

        toast.success("Tokens approved");
      }

      toast.info("Staking tokens...");
      const stakeTx = await writeContract(stackingContract, "stakeTokens", amountInWei);

      await stakeTx.wait();

      if (stakeTx) {
        setAmount("");
        queryClient.invalidateQueries({ queryKey: ["balances", address] });
        toast.success("Staking successful!");
      }
    } catch (error: unknown) {
      console.error("Staking failed:", error);

      const decoded = formatContractRevertError(error);
      let errorMessage = decoded;

      const lower = decoded.toLowerCase();
      if (lower.includes("trading not enabled")) {
        errorMessage =
          "VALID transfers are paused until trading is enabled on the token contract. Your approval worked; staking moves tokens to the Staking contract and hits this rule. Ask the project owner to call Token.enableTrading() (or setExemptFromLimits on the Staking pool) on-chain.";
      } else if (lower.includes("trading cooldown")) {
        errorMessage = "Trading cooldown is active on the token. Wait for the cooldown window, then try staking again.";
      } else if (lower.includes("minimum stake")) {
        errorMessage = "Minimum stake is 5000 tokens";
      } else if (lower.includes("insufficient") && lower.includes("balance")) {
        errorMessage = "Insufficient token balance";
      } else if (lower.includes("allowance") || lower.includes("insufficient allowance")) {
        errorMessage = "Token allowance too low. Approve again, then stake.";
      }

      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const unStakeTokens = async () => {
    const tokenContract = getContract("Token");
    const stackingContract = getContract("Staking");

    if (!tokenContract || !stackingContract) {
      toast.warning("Smart contracts not found.");
      return;
    }

    try {
      setLoading2(true);
      const amountInWei = toWei(amount);

      const tx = await writeContract(stackingContract, "unstakeTokens", amountInWei);
      await tx.wait();

      if (tx) {
        queryClient.invalidateQueries({ queryKey: ["balances", address] });
        toast.success("Tokens un staked successfully");
      }
    } catch (error: unknown) {
      console.error("Transfer failed:", error);
      toast.error(formatContractRevertError(error));
    } finally {
      setLoading2(false);
    }
  };

  return (
    <Card className="rounded-2xl flex-1  flex flex-col gap-2 border-0 shadow-bottom text-text-primary">
      <CardHeader>
        <CardTitle>Stake Tokens</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="grid w-full items-center gap-2">
            <div className="flex flex-col space-y-1.5 text-text-primary">
              <Label htmlFor="amount">Amount</Label>
              <Input id="amount" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Enter amount" type="number" className="border border-gray-200" />
            </div>
          </div>
        </form>
      </CardContent>
      <CardFooter className="flex flex-col gap-2">
        <Button variant={"outline"} size={"sm"} className="w-full shadow-[0_4px_6px_-1px_rgba(0,0,0,0.25)] text-text-secondary font-bold" onClick={stakeTokens} disabled={loading}>
          {loading ? "Processing..." : "Stake"}
        </Button>
        <p className="text-text-primary font-bold">Or</p>
        <Button variant={"outline"} size={"sm"} className="w-full shadow-[0_4px_6px_-1px_rgba(0,0,0,0.25)] text-text-secondary font-bold" onClick={unStakeTokens} disabled={loading2}>
          {loading2 ? "Processing..." : "Un Stake All Tokens"}
        </Button>
        <p className="text-xs">Only non validators are allowed to un-stake tokens</p>
      </CardFooter>
    </Card>
  );
}
