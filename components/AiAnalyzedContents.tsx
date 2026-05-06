"use client";

import { format } from "date-fns";
import { useState } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "./ui/button";
import { useEth } from "@/context/EthContext";
import { getEip1559GasOverrides } from "@/utils/contract";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type Content = {
  id: string;
  clarity: number;
  impact: number;
  originality: number;
  spam: boolean;
  status: string;
  text: string;
  createdAt: string;
  hash: string;
  contentType: string;
  url: string;
};

export default function AiAnalyzedContents() {
  const queryClient = useQueryClient();
  const { address, getContract, provider } = useEth();
  // const [loading, setLoading] = useState(false);
  // const [results, setResults] = useState<any>(null);
  const [loadingSubmit, setLoadingSubmit] = useState<string | null>(null);

  // Handle text analysis
  const fetchContents = async () => {
    if (!address) {
      return [];
    }

    const response = await fetch(`/api/content?walletAddress=${address}`, {
      method: "GET",
      headers: { "Content-Type": "application/json" },
    });

    const data = await response.json();
    return data;
  };

  const { data: results, isLoading: loading } = useQuery({
    queryKey: ["analyzed-contents", address],
    queryFn: () => fetchContents(),
    enabled: !!address,
  });

  const submitContent = async (
    contentHash: string,
    contentType: string,
    contentId: string,
  ) => {
    console.log("contentHash", contentHash);
    console.log("contentType", contentType);
    console.log("contentId", contentId);

    if (!contentHash || !contentType) {
      toast.warning("Please fill in all fields.");
      return;
    }

    const contentValidationContract = getContract("ContentValidation");

    if (!contentValidationContract) {
      toast.warning("Smart contracts not found.");
      return;
    }

    try {
      setLoadingSubmit(contentId);

      let cType = 0;
      if (contentType === "TEXT") {
        cType = 0;
      } else if (contentType === "VIDEO") {
        cType = 1;
      } else if (contentType === "PICTURE") {
        cType = 2;
      } else {
        cType = 3;
      }

      const gasOverrides = provider
        ? await getEip1559GasOverrides(provider)
        : {};
      const tx = await contentValidationContract.submitContent(
        contentHash,
        cType,
        gasOverrides,
      );
      await tx.wait();

      if (tx) {
        queryClient.invalidateQueries({ queryKey: ["contents", address] });
        toast.success("Content submitted successfully");
      }
    } catch (error) {
      console.error("Content submit failed:", error);
      const raw =
        error instanceof Error ? error.message : String(error);
      if (
        raw.includes("gas tip") ||
        raw.includes("below minimum") ||
        raw.toLowerCase().includes("priority fee")
      ) {
        toast.error(
          "Network rejected the fee MetaMask suggested. Try submitting again—the app sets a higher priority fee.",
        );
      } else {
        toast.error("Content submit failed. Check console for details.");
      }
    } finally {
      setLoadingSubmit(null);
    }
  };

  if (!address) {
    return (
      <div className="mt-4">
        <h2 className="text-lg font-bold mb-4">2 - Ai Validated Contents</h2>
        <div className="text-center py-8 text-muted-foreground">
          Please connect your wallet to view your validated contents.
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mt-4">
        <h2 className="text-lg font-bold mb-4">2 - Ai Validated Contents</h2>
        <div className="text-center py-8">Loading...</div>
      </div>
    );
  }

  return (
    <div className="mt-4">
      <h2 className="text-lg font-bold mb-4">2 - Ai Validated Contents</h2>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Content</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Hash</TableHead>
            <TableHead>Clarity</TableHead>
            <TableHead>Impact</TableHead>
            <TableHead>Originality</TableHead>
            <TableHead>Spam</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Created At</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {Array.isArray(results) && results.length > 0 ? (
            results.map((content: Content, index) => (
              <TableRow key={`${content.id}-${index}`} className="align-top">
                <TableCell className="font-medium max-w-8 truncate">
                  {content.contentType === "TEXT" ? (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span>{content.text}</span>
                        </TooltipTrigger>
                        <TooltipContent>
                          <span>{content.text}</span>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ) : (
                    <a
                      href={content.url}
                      target="_blank"
                      className="hover:underline"
                      rel="noreferrer"
                    >
                      {content.url}
                    </a>
                  )}
                </TableCell>
                <TableCell>{content.contentType}</TableCell>
                <TableCell className="max-w-8 truncate">
                  {content.hash}
                </TableCell>
                <TableCell>{content.clarity}</TableCell>
                <TableCell>{content.impact}</TableCell>
                <TableCell>{content.originality}</TableCell>
                <TableCell>{content.spam ? "Yes" : "No"}</TableCell>
                <TableCell>{content.status}</TableCell>
                <TableCell>
                  {format(new Date(content.createdAt), "yyyy-MM-dd HH:mm:ss")}
                </TableCell>
                <TableCell>
                  {!["COMPLETED", "APPROVED"].includes(
                    content.status?.toUpperCase() ?? "",
                  ) ? (
                    <Button
                      className="bg-gradient-to-r from-violet-200 to-pink-200 text-gray-900 font-semibold"
                      size={"sm"}
                      onClick={() => {
                        submitContent(
                          content.hash,
                          content.contentType,
                          content.id,
                        );
                      }}
                      disabled={loadingSubmit === content.id}
                    >
                      {loadingSubmit === content.id
                        ? "Loading..."
                        : "Create Content"}
                    </Button>
                  ) : (
                    <span className="text-muted-foreground text-sm">
                      Submitted
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={10} className="text-center">
                No analyzed contents found.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );
}
