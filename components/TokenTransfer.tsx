"use client";

import * as React from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useEth } from "@/context/EthContext";
import { toWei, writeContract } from "@/utils/contract";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

export default function TokenTransfer() {
  const queryClient = useQueryClient();
  const { getContract } = useEth();
  const [to, setTo] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);

  const transferTokens = async () => {
    if (!to || !amount) {
      toast.warning("Please fill in all fields.");
      return;
    }

    const projectOperationsContract = getContract("ProjectOperations");

    if (!projectOperationsContract) {
      toast.warning("Project Operations contract not found.");
      return;
    }

    try {
      setLoading(true);
      const amountInWei = toWei(amount);

      const transferTx = await writeContract(
        projectOperationsContract,
        "withdrawFunds",
        to,
        amountInWei
      );
      await transferTx.wait();

      setTo("");
      setAmount("");
      queryClient.invalidateQueries({ queryKey: ["balances", to] });
      toast.success("Transfer successful!");
    } catch (error) {
      console.error("Transfer failed:", error);
      toast.error("Transfer failed. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="shadow-bottom w-full h-fit rounded-2xl font-[Play] text-text-primary">
      <CardHeader>
        <CardTitle>Transfer Tokens</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={(e) => e.preventDefault()}>
          <div className="grid w-full items-center gap-4">
            <div className="flex flex-col space-y-1.5">
              <Label htmlFor="to">To</Label>
              <Input
                id="to"
                value={to}
                className="border border-[#777373] rounded-xl"
                onChange={(e) => setTo(e.target.value)}
                placeholder="0x..."
              />
            </div>
            <div className="flex flex-col space-y-1.5">
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                className="border border-[#777373] rounded-xl"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter Amount"
                type="number"
              />
            </div>
          </div>
        </form>
      </CardContent>
      <CardFooter className="flex flex-col gap-4">
        <Button
          variant="outline"
          className="w-full rounded-xl shadow-custom-bottom"
          onClick={transferTokens}
          disabled={loading}
        >
          {loading ? "Processing..." : "Transfer"}
        </Button>
      </CardFooter>
    </Card>
  );
}
