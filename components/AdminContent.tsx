"use client";

import * as React from "react";
import { toast } from "sonner";
import { useState } from "react";
import { Loader } from "lucide-react";
import { useEth } from "@/context/EthContext";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ContentValidationAbi from "@/contracts/ContentValidation.json";
import PlatformRewardAbi from "@/contracts/PlatformRewards.json";
import TokenAbi from "@/contracts/Token.json";
import Incentives from "./Incentives";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "./ui/card";
import HandleDispute from "./HandleDispute";

export default function AdminContent() {
  const queryClient = useQueryClient();
  const { address, getContract, initializeContracts, connectWallet } = useEth();
  const [loading2, setLoading2] = useState<number | null>(null);
  const [contractsInitialized, setContractsInitialized] = useState(false);

  // Initialize contracts when component mounts
  React.useEffect(() => {
    const initializeContractsHandler = async () => {
      if (!address) {
        console.log("No wallet connected. Please connect your wallet first.");
        return;
      }

      try {
        await initializeContracts([
          {
            name: "ContentValidation",
            address: ContentValidationAbi.address,
            abi: ContentValidationAbi.abi,
          },
          {
            name: "PlatformRewards",
            address: PlatformRewardAbi.address,
            abi: PlatformRewardAbi.abi,
          },
          { name: "Token", address: TokenAbi.address, abi: TokenAbi.abi },
        ]);
        setContractsInitialized(true);
        console.log("Contracts initialized successfully");
        // Refresh content data after contracts are initialized
        queryClient.invalidateQueries({ queryKey: ["contents", address] });
      } catch (error) {
        console.error("Failed to initialize contracts:", error);
        toast.error("Failed to initialize contracts. Please try again.");
      }
    };

    if (address && !contractsInitialized) {
      initializeContractsHandler();
    }
  }, [address, initializeContracts, contractsInitialized, queryClient]);

  const getAllContents = async () => {
    if (!contractsInitialized) {
      toast.warning("Contracts not initialized yet. Please wait.");
      return [];
    }

    const contentValidationContract = getContract("ContentValidation");

    if (!contentValidationContract) {
      toast.warning("Smart contracts not found.");
      return [];
    }

    try {
      const contentCount = await contentValidationContract.contentCount();
      const contentsResponse = [];

      for (let i = 0; i < contentCount; i++) {
        try {
          // Check if the user can view this content
          const canView = await contentValidationContract.canViewContent(
            i,
            address
          );
          if (!canView) {
            continue; // Skip content the user cannot view
          }

          const content = await contentValidationContract.contents(i);
          contentsResponse.push({
            creator: content.creator,
            contentHash: content.contentHash,
            positiveVotes: content.positiveVotes.toString(),
            negativeVotes: content.negativeVotes.toString(),
            finalized: content.finalized,
            disputed: content.disputed,
          });
        } catch (error) {
          console.error(`Error processing content ${i}:`, error);
          // Continue with the next content instead of failing the entire function
        }
      }

      return contentsResponse;
    } catch (error) {
      console.error("Content fetch failed:", error);
      toast.error("Content fetch failed. Check console for details.");
      return [];
    }
  };

  const { data: contents, isLoading: loading } = useQuery({
    queryKey: ["contents", address],
    queryFn: () => getAllContents(),
    enabled: !!address && contractsInitialized,
  });

  const finalizeContent = async (contentId: number) => {
    const contentValidationContract = getContract("ContentValidation");
    const platformRewardContract = getContract("PlatformRewards");
    const tokenContract = getContract("Token");

    if (
      !contentValidationContract ||
      !platformRewardContract ||
      !tokenContract
    ) {
      toast.warning("Smart contracts not found.");
      return;
    }

    try {
      setLoading2(contentId);

      // Get content hash from smart contract
      const content = await contentValidationContract.contents(contentId);
      const contentHash = content.contentHash;

      // Find MongoDB content by hash
      const mongoContentResponse = await fetch(`/api/content/find-by-hash`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hash: contentHash }),
      });

      if (!mongoContentResponse.ok) {
        toast.error("Content not found in database");
        return;
      }

      const mongoContent = await mongoContentResponse.json();
      const mongoContentId = mongoContent.id;

      // getRequiredApprovalAmount // call this to get the amount of tokens required to approve

      const requiredApprovalAmount =
        await contentValidationContract.getRequiredApprovalAmount(contentId);

      // const approvalAmount = requiredApprovalAmount.toString();

      const approveTx = await platformRewardContract.approveSpender(
        ContentValidationAbi.address,
        requiredApprovalAmount
      );
      await approveTx.wait();

      if (approveTx) {
        toast.success("Tokens approved successfully");
      }

      // const approvedBalance = await tokenContract.allowance(
      //   PlatformRewardAbi.address, // Address of the platformRewards account
      //   ContentValidationAbi.address // Address of the ContentValidation contract
      // );

      const tx = await contentValidationContract.finalizeContent(contentId);
      await tx.wait();

      if (tx) {
        const updateContent = await fetch(`/api/content/${mongoContentId}`, {
          method: "PATCH",
          body: JSON.stringify({ status: "approved" }),
        });
        await updateContent.json();

        queryClient.invalidateQueries({ queryKey: ["contents", address] });
        toast.success("Content finalized successfully");
      }
    } catch (error) {
      console.log(error);
      toast.error("Content finalizing failed. Check console for details.");
    } finally {
      setLoading2(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Loader />
      </div>
    );
  }

  if (!address) {
    return (
      <Card className="w-full p-4 text-primary font-play shadow-bottom">
        <div className="flex flex-col justify-center items-center gap-4 py-8">
          <p className="text-lg">Please connect your wallet to view content</p>
          <button
            className="px-4 py-2 bg-gradient-to-r from-violet-200 to-pink-200 text-gray-900 font-semibold rounded-md"
            onClick={connectWallet}
          >
            Connect Wallet
          </button>
        </div>
      </Card>
    );
  }

  if (!contractsInitialized) {
    return (
      <Card className="w-full p-4 text-primary font-play shadow-bottom">
        <div className="flex flex-col justify-center items-center gap-4 py-8">
          <Loader />
          <p className="text-lg">Initializing contracts...</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="w-full p-4 text-primary font-play shadow-bottom">
      <h2 className="text-xl font-bold mb-4">Contents</h2>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-[150px]">Content Hash</TableHead>
            <TableHead>Creator</TableHead>
            <TableHead>Videos</TableHead>
            <TableHead />
            <TableHead />
            <TableHead>Is Finalized</TableHead>
            <TableHead>Is Disputed</TableHead>
            <TableHead>Finalize</TableHead>
            <TableHead>Dispute Decision</TableHead>
            <TableHead>Incentives</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {contents &&
            contents.map((content, index) => (
              <TableRow className="align-top" key={index}>
                <TableCell className="font-medium max-w-8 truncate">
                  {content.contentHash}
                </TableCell>

                <TableCell>
                  {content.creator?.slice(0, 4)} ...{" "}
                  {content.creator?.slice(-4)}
                </TableCell>

                <TableCell>
                  <div className="flex flex-col gap-1">
                    <div>
                      <span className="px-2 py-1 rounded-full bg-green-100 text-green-700 text-xs font-medium">
                        👍 {content.positiveVotes.toString()}
                      </span>
                      <span className="px-2 py-1 rounded-full bg-red-100 text-red-600 text-xs font-medium ml-2">
                        👎 {content.negativeVotes.toString()}
                      </span>
                    </div>
                    {!content.finalized &&
                      Number(content.positiveVotes) +
                        Number(content.negativeVotes) >
                        0 && (
                        <span className="text-xs text-gray-500">
                          {Math.round(
                            (Number(content.positiveVotes) * 100) /
                              (Number(content.positiveVotes) +
                                Number(content.negativeVotes))
                          )}
                          % approval
                          {Math.round(
                            (Number(content.positiveVotes) * 100) /
                              (Number(content.positiveVotes) +
                                Number(content.negativeVotes))
                          ) >= 75 ? (
                            <span className="text-green-600 ml-1">
                              ✓ Threshold met
                            </span>
                          ) : (
                            <span className="text-orange-600 ml-1">
                              (Need 75%)
                            </span>
                          )}
                        </span>
                      )}
                  </div>
                </TableCell>

                <TableCell className="w-[80px]" />
                <TableCell className="w-[80px]" />

                <TableCell className="px-4">
                  <span className="px-2 py-1 text-xs font-semibold rounded-full bg-[#92FF83] text-[#0C9400] shadow-bottom flex items-center gap-1">
                    <span className="text-[#0C9400]">✔</span>

                    {content.finalized ? (
                      <span className="bg-green-100 text-green-700 text-xs font-semibold px-2 py-1 rounded-full">
                        ✅ Finalized
                      </span>
                    ) : (
                      <span className="bg-red-100 text-red-700 text-xs font-semibold px-2 py-1 rounded-full">
                        🚫 Not Finalized
                      </span>
                    )}
                  </span>
                </TableCell>

                <TableCell>
                  <span className="px-2 py-1 text-xs font-semibold rounded-full bg-[#92FF83] text-[#0C9400] shadow-bottom flex items-center gap-1">
                    <span className="text-[#0C9400]">✔</span>

                    {content.disputed ? (
                      <span className="bg-red-100 text-red-700 text-xs font-semibold px-2 py-1 rounded-full">
                        🚫 Disputed
                      </span>
                    ) : (
                      <span className="bg-green-100 text-green-700 text-xs font-semibold px-2 py-1 rounded-full">
                        ✅ Clean
                      </span>
                    )}
                  </span>
                </TableCell>

                <TableCell>
                  <span className="px-4 py-1 text-xs font-semibold rounded-full bg-background text-primary shadow-bottom">
                    {content.finalized ? (
                      <span className="text-green-600 text-xs">
                        Auto-Finalized
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          finalizeContent(index);
                        }}
                        disabled={loading2 === index}
                        className="text-xs"
                        title="Manual finalization (auto-finalization happens when threshold is met)"
                      >
                        {loading2 === index ? "Loading..." : "Manual Finalize"}
                      </button>
                    )}
                  </span>
                </TableCell>

                <TableCell>
                  <span className="px-4 py-1 text-xs font-semibold rounded-full bg-background text-primary shadow-bottom">
                    <HandleDispute contentId={index} />
                  </span>
                </TableCell>

                <TableCell>
                  <span className="px-4 py-1 text-xs font-semibold rounded-full bg-background text-primary shadow-bottom">
                    <Incentives contentId={index} />
                  </span>
                </TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </Card>
  );
}
