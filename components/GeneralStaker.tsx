import * as React from "react";
import { toast } from "sonner";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useEth } from "@/context/EthContext";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { approveSpendingTokens, checkAllowance, toWei } from "@/utils/contract";
import StackingAbi from "@/contracts/Staking.json";
import { useQueryClient } from "@tanstack/react-query";

export default function GeneralStaker() {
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
    const stakingContract = getContract("Staking");

    if (!tokenContract || !stakingContract) {
      toast.warning("Smart contracts not found.");
      return;
    }

    try {
      setLoading(true);
      const amountInWei = toWei(amount);

      // Check current allowance
      const currentAllowance = await checkAllowance(tokenContract, address, StackingAbi.address);

      if (currentAllowance < amountInWei) {
        const approveTx = await approveSpendingTokens(tokenContract, StackingAbi.address, amount);

        if (!approveTx) {
          throw new Error("Approval failed.");
        }
      }

      // Stake tokens
      const txStake = await stakingContract.stakeAsGeneralUser(amountInWei);
      await txStake.wait();

      if (txStake) {
        setAmount("");
        queryClient.invalidateQueries({ queryKey: ["balances", address] });
        toast.success("Staking successful!");
      }
    } catch (error) {
      console.error("Transfer failed:", error);
      toast.error("Transfer failed. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  const unStakeTokens = async () => {
    const tokenContract = getContract("Token");
    const stakingContract = getContract("Staking");

    if (!tokenContract || !stakingContract) {
      toast.warning("Smart contracts not found.");
      return;
    }

    try {
      setLoading2(true);

      const amountInWei = toWei(amount);

      // Check current allowance
      const currentAllowance = await checkAllowance(tokenContract, address, StackingAbi.address);

      if (currentAllowance < amountInWei) {
        const approveTx = await approveSpendingTokens(tokenContract, StackingAbi.address, amount);

        if (!approveTx) {
          throw new Error("Approval failed.");
        }
      }

      // Un-Stake tokens
      const txStake = await stakingContract.unstakeAsGeneralUser(amountInWei);
      await txStake.wait();

      if (txStake) {
        queryClient.invalidateQueries({ queryKey: ["balances", address] });
        toast.success("Tokens unstaked successfully");
      }
    } catch (error) {
      console.error("Transfer failed:", error);
      toast.error("Transfer failed. Check console for details.");
    } finally {
      setLoading2(false);
    }
  };

  return (
    // <Card className="w-full text-text-primary shadow-bottom">
    <Card className="rounded-2xl flex-1 flex flex-col  border-0 shadow-bottom text-text-primary">
      <CardHeader>
        <CardTitle>
          {/* Stake Tokens (General Staker) */}
 <div className="flex flex-col text-text-primary font-bold">
      <span>Stake Tokens</span>
      <span className="text-sm text-muted-foreground">(General Staker)</span>
    </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="grid w-full items-center gap-2">
            <div className="flex flex-col space-y-1.5 text-text-primary ">
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter amount"
                type="number"
                className="border border-gray-200"
              />
            </div>
          </div>
        </form>
      </CardContent>
    <CardFooter className="flex flex-col gap-2">
  <Button
    variant="outline"
    size="sm"
    className="w-full shadow-[0_4px_6px_-1px_rgba(0,0,0,0.25)] text-text-secondary font-bold"
    onClick={stakeTokens}
    disabled={loading}
  >
    {loading ? "Processing..." : "Stake"}
  </Button>

  <p className="text-text-primary font-bold">Or</p>

  <Button
    variant="outline"
    size="sm"
    className="w-full shadow-[0_4px_6px_-1px_rgba(0,0,0,0.25)] text-text-secondary font-bold"
    onClick={unStakeTokens}
    disabled={loading2}
  >
    {loading2 ? "Processing..." : "Un Stake All Tokens"}
  </Button>

  <p className="text-xs">
    Only non validators are allowed to un-stake tokens
  </p>
</CardFooter>


    </Card>
  );
}
