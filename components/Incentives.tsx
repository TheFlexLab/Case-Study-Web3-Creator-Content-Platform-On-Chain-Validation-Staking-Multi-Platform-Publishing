"use client";
import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "./ui/button";
import { toast } from "sonner";
import { useEth } from "@/context/EthContext";
import { approveSpendingTokens, toEther } from "@/utils/contract";
import ContentValidationAbi from "@/contracts/ContentValidation.json";

type IProps = {
  contentId: number;
};

export default function Incentives({ contentId }: IProps) {
  const { getContract } = useEth();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [engagementIncentive, setEngagementIncentive] = useState({
    creatorBonus: 0,
    totalValidatorReward: 0,
    totalReward: 0,
  });

  const getIncentives = async () => {
    const contract = getContract("ContentValidation");

    if (!contract) {
      toast.error("Smart contracts not found.");
      return;
    }

    try {
      setLoading(true);
      const data = await contract.getEngagementIncentives(contentId);

      const creatorBonus = data[0].toString();
      const totalValidatorReward = data[1].toString();
      const totalReward = data[1].toString();

      setEngagementIncentive({
        creatorBonus,
        totalValidatorReward,
        totalReward,
      });
    } catch (error) {
      console.error("Error fetching engagement metrics:", error);
      toast.error("Failed to fetch engagement data.");
    } finally {
      setLoading(false);
    }
  };

  const distributeEngagementBonus = async () => {
    const tokenContract = getContract("Token");
    const contract = getContract("ContentValidation");

    if (!tokenContract || !contract) {
      toast.error("Smart contracts not found.");
      return;
    }

    try {
      setLoading(true);

      const approveTx = await approveSpendingTokens(
        tokenContract,
        ContentValidationAbi.address,
        toEther(engagementIncentive.totalReward).toString()
      );

      if (approveTx) {
        const tx = await contract.distributeEngagementBonus(contentId);
        await tx.wait();
        toast.success("Incentive distributed successfully!");
        setOpen(false);
      }
      getIncentives();
    } catch (error) {
      console.error("Error:", error);
      toast.error("Failed to distribute incentive.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getIncentives();
  }, []);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger>Incentive</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create and Validator Incentives</DialogTitle>
        </DialogHeader>
        <div className="space-y-2 p-2 rounded-md">
          <p>
            <strong>Creator:</strong>
            {toEther(engagementIncentive.creatorBonus)}
          </p>
          <p>
            <strong>Validator:</strong>
            {toEther(engagementIncentive.totalValidatorReward)}
          </p>
          <p>
            <strong>Total:</strong> {toEther(engagementIncentive.totalReward)}
          </p>
        </div>
        <Button
          className="mt-4 w-full"
          onClick={distributeEngagementBonus}
          disabled={loading}
        >
          {loading ? "distributing..." : "Distribute Incentives"}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
