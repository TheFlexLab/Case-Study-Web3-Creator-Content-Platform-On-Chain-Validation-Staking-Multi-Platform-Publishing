"use client";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "./ui/button";
import { toast } from "sonner";
import { useEth } from "@/context/EthContext";
import { approveSpendingTokens } from "@/utils/contract";
import ContentValidationAbi from "@/contracts/ContentValidation.json";
import { useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";

type IProps = {
  contentId: number;
};

export default function HandleDispute({ contentId }: IProps) {
  const queryClient = useQueryClient();
  const { getContract, address } = useEth();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const resolveADispute = async (contentId: number, approved: boolean) => {
    const tokenContract = getContract("Token");
    const contentValidationContract = getContract("ContentValidation");

    if (!tokenContract || !contentValidationContract) {
      toast.warning("Smart contracts not found.");
      return;
    }

    try {
      setLoading(true);

      const approveTx = await approveSpendingTokens(
        tokenContract,
        ContentValidationAbi.address,
        "100"
      );

      if (!approveTx) {
        throw new Error("Approval failed.");
      }

      if (approveTx) {
        // Proceed with resolving dispute
        const tx = await contentValidationContract.resolveDispute(
          contentId,
          approved
        );
        await tx.wait();

        if (tx) {
          queryClient.invalidateQueries({ queryKey: ["contents", address] });
          toast.success("Dispute resolved successfully!");
          setOpen(false);
        }
      }
    } catch (error) {
      console.error("Content Dispute resolved failed:", error);
      toast.error(
        "Content Dispute resolved failed. Check console for details."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger>Resolve Dispute</DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Resolve Dispute</DialogTitle>
          <DialogDescription>
            This content has been flagged. Please choose how you’d like to
            handle the dispute.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 mt-4">
          <Button
            variant="outline"
            className="flex items-center gap-2 border-green-500 text-green-600 hover:bg-green-50"
            onClick={() => {
              resolveADispute(contentId, true);
            }}
            disabled={loading}
          >
            <Check className="text-green-500" />
            Confirm: Dispute is valid
          </Button>

          <Button
            variant="outline"
            className="flex items-center gap-2 border-red-500 text-red-600 hover:bg-red-50"
            onClick={() => {
              resolveADispute(contentId, false);
            }}
            disabled={loading}
          >
            <X className="text-red-500" />
            Reject: Dispute is invalid
          </Button>
        </div>

        <p className="text-xs text-muted-foreground mt-3">
          Once resolved, this decision cannot be changed. Make sure to review
          the content and any related reports before proceeding.
        </p>
      </DialogContent>
    </Dialog>
  );
}
