import {
  Card,
  CardHeader,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { useEffect, useState } from "react";
import {
  FileText,
  Heart,
  ThumbsUp,
  Forward,
  Copy,
  Twitter,
  Instagram,
} from "lucide-react";
import { useEth } from "@/context/EthContext";
import { getEip1559GasOverrides } from "@/utils/contract";
import { toast } from "sonner";
import Image from "next/image";
import Link from "next/link";
import { timeAgo } from "@/utils/date";
import { useQueryClient } from "@tanstack/react-query";
import { PostComment } from "./PostComment";
import { ViewComments } from "./ViewComments";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

type IComment = {
  author: string;
  text: string;
  timestamp: string;
};

export type FeedContent = {
  _id: string;
  createdAt: string;
  hash: string;
  text: string;
  url: string;
  contentType: string;
  creator: string;
  contentHash: string;
  finalized: boolean;
  disputed: boolean;
  platform: string;
  id?: string;
  mediaType?: string;
  walletAddress?: string;
  metrics: {
    likes: number;
    comments: number;
    views: number;
    shares: number;
  };
  sharers: string[];
  comments: IComment[];
  hasLiked: boolean;
  contractIndex?: number | null; // Smart contract index for blockchain operations
  status?: boolean;
};

type IProps = {
  content: FeedContent;
  index: number;
};

const formatWallet = (value?: string) => {
  if (!value) return "Unknown user";
  if (value.length <= 10) return value;
  return `${value.slice(0, 4)} ... ${value.slice(-4)}`;
};

export default function FeedCard(props: IProps) {
  const { content, index } = props;
  const { address, getContract, provider } = useEth();
  const queryClient = useQueryClient();
  const [isLiking, setIsLiking] = useState(false);
  const derivedWallet = content.creator || content.walletAddress || "";
  // For link, always use walletAddress, not username
  const walletAddressForLink = content.walletAddress || "";
  const [creatorLabel, setCreatorLabel] = useState<string>(
    formatWallet(derivedWallet)
  );
  const shareIdentifier =
    content.hash || content.contentHash || content._id || content.id || "";
  const [shareLink, setShareLink] = useState<string>("");
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadProfile = async () => {
      if (!derivedWallet) {
        setCreatorLabel("Unknown user");
        return;
      }

      try {
        const response = await fetch(
          `/api/user-profile?walletAddress=${derivedWallet}`
        );

        if (!response.ok) {
          throw new Error("Profile not found");
        }

        const profile = await response.json();
        if (!cancelled) {
          setCreatorLabel(
            profile?.username ||
              profile?.walletAddress ||
              formatWallet(derivedWallet)
          );
        }
      } catch {
        if (!cancelled) {
          setCreatorLabel(formatWallet(derivedWallet));
        }
      }
    };

    loadProfile();

    return () => {
      cancelled = true;
    };
  }, [derivedWallet]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    // Always use the content page URL format for all content types
    if (shareIdentifier) {
      setShareLink(
        `${window.location.origin}/contents/${encodeURIComponent(
          shareIdentifier
        )}`
      );
      return;
    }

    setShareLink(window.location.origin);
  }, [shareIdentifier]);

  const handleSocialActions = async (
    type: string,
    comment?: string,
    taggedUsers?: string[]
  ) => {
    const contract = getContract("EngagementMetrics");

    if (!contract) {
      toast.error("Smart contracts not found.");
      return;
    }

    if (!address) {
      toast.error("Please connect your wallet to like content.");
      return;
    }

    try {
      const gasOverrides = provider
        ? await getEip1559GasOverrides(provider)
        : {};

      console.log("content", content);
      if (type === "like") {
        setIsLiking(true);

        // CRITICAL: Only use contractIndex - this is the actual blockchain contentId
        // Do NOT use array index as fallback - it won't match the blockchain
        if (
          content.contractIndex === null ||
          content.contractIndex === undefined
        ) {
          toast.error(
            "Content not found on blockchain. Content must be finalized and submitted to blockchain first."
          );

          setIsLiking(false);
          return;
        }

        // Check if content is finalized (only finalized content can be liked)
        if (!content.status) {
          toast.error("Content must be finalized before it can be liked.");
          setIsLiking(false);
          return;
        }

        const contentId = Number(content.contractIndex);

        // Validate contentId - must be a valid number and >= 0
        if (isNaN(contentId) || contentId < 0) {
          toast.error("Invalid content ID. Cannot like.");
          setIsLiking(false);
          return;
        }

        const tx = await contract.likeContent(
          contentId,
          address,
          gasOverrides,
        );
        await tx.wait();

        toast.success("Content liked successfully!");
        setIsLiking(false);
      }
      // if (type === "share") {
      //   const tx = await contract.shareContent(index);
      //   await tx.wait();
      //
      //   toast.success("Content shared successfully!");
      // }
      if (type === "comment" && comment) {
        // Use contractIndex if available (for blockchain content), otherwise use array index
        const contentId =
          content.contractIndex !== null && content.contractIndex !== undefined
            ? content.contractIndex
            : index;

        if (contentId === null || contentId === undefined) {
          toast.error("Content not found on blockchain. Cannot comment.");
          return;
        }

        // Tagged users are included in the comment text as @mentions
        // No need to pass them separately to the contract
        const tx = await contract.addComment(
          contentId,
          comment,
          gasOverrides,
        );
        await tx.wait();

        // Create notifications for tagged users
        if (taggedUsers && taggedUsers.length > 0) {
          try {
            // Get current user's username
            const profileResponse = await fetch(
              `/api/user-profile?walletAddress=${address}`
            );
            let senderUsername = address;
            if (profileResponse.ok) {
              const profile = await profileResponse.json();
              senderUsername = profile?.username || address;
            }

            // Create notification for each tagged user
            await Promise.all(
              taggedUsers.map(async (taggedAddress) => {
                // Don't notify yourself
                if (taggedAddress.toLowerCase() === address?.toLowerCase()) {
                  return;
                }

                await fetch("/api/notifications", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    recipientAddress: taggedAddress,
                    senderAddress: address,
                    senderUsername: senderUsername,
                    type: "TAG",
                    message: `${senderUsername} tagged you in a comment`,
                    contentId: content._id || content.id,
                    contentHash: content.hash || content.contentHash,
                  }),
                });
              })
            );
          } catch (notifError) {
            console.error("Error creating notifications:", notifError);
            // Don't fail the whole operation if notifications fail
          }
        }

        toast.success("Comment added successfully!");
      }

      queryClient.invalidateQueries({
        queryKey: ["analyzed-contents", address],
      });
    } catch (error: any) {
      console.error("Error updating engagement metrics:", error);

      let errorMessage = "Failed to update engagement metrics.";

      // Handle specific error cases
      if (
        error?.code === 4100 ||
        error?.message?.includes("not been authorized")
      ) {
        errorMessage =
          "Transaction was rejected or wallet is locked. Please approve the transaction in MetaMask.";
      } else if (error?.code === 4001) {
        errorMessage = "Transaction was rejected by user.";
      } else if (error?.message?.includes("user rejected")) {
        errorMessage = "Transaction was rejected. Please try again.";
      } else if (error?.revert?.reason) {
        errorMessage = `Transaction failed: ${error.revert.reason}`;
      } else {
        const raw =
          typeof error?.message === "string" ? error.message : String(error);
        if (
          raw.includes("gas tip") ||
          raw.includes("below minimum") ||
          raw.toLowerCase().includes("priority fee")
        ) {
          errorMessage =
            "Network rejected the suggested fee. Try again—the app sets a higher priority fee.";
        }
      }

      toast.error(errorMessage);
    }
  };

  const handleShareToPlatform = async (platform: "twitter" | "instagram") => {
    if (!shareLink) {
      toast.error("Share link not ready yet. Please try again.");
      return;
    }

    const encodedLink = encodeURIComponent(shareLink);

    if (platform === "twitter") {
      // Twitter/X share URL format
      const text = encodeURIComponent("Check out this content!");
      window.open(
        `https://twitter.com/intent/tweet?url=${encodedLink}&text=${text}`,
        "_blank",
        "noopener,noreferrer"
      );
    } else {
      if (typeof navigator !== "undefined" && navigator.share) {
        try {
          await navigator.share({
            title: "Check out this content",
            url: shareLink,
          });
        } catch (error) {
          console.warn("Web share cancelled or failed", error);
        }
      } else if (
        typeof navigator !== "undefined" &&
        navigator.clipboard &&
        navigator.clipboard.writeText
      ) {
        try {
          await navigator.clipboard.writeText(shareLink);
          toast.success("Link copied! Paste it into Instagram.");
          window.open(
            "https://www.instagram.com",
            "_blank",
            "noopener,noreferrer"
          );
        } catch (error) {
          console.warn("Clipboard copy failed", error);
          toast.error("Failed to copy link. Please copy manually.");
        }
      } else {
        toast.info(`Copy this link and share manually: ${shareLink}`);
      }
    }

    await handleSocialActions("share");
    setIsShareDialogOpen(false);
  };

  const handleCopyShareLink = async () => {
    if (!shareLink) {
      toast.error("Share link not ready yet. Please try again.");
      return;
    }

    try {
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard &&
        navigator.clipboard.writeText
      ) {
        await navigator.clipboard.writeText(shareLink);
        toast.success("Link copied to clipboard.");
        setIsShareDialogOpen(false);
      } else {
        const tempInput = document.createElement("input");
        tempInput.value = shareLink;
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
        toast.success("Link copied. Paste it anywhere you like.");
        setIsShareDialogOpen(false);
      }
    } catch (error) {
      console.warn("Clipboard copy failed", error);
      toast.error("Failed to copy link. Please copy manually.");
    }
  };

  return (
    <Card className="rounded-lg shadow-lg">
      <CardHeader className="flex flex-row items-center gap-4 border-b border-gray-400 px-4 py-3">
        <div>
          <Link
            href={`/user/${encodeURIComponent(
              walletAddressForLink || derivedWallet
            )}`}
            className="text-sm font-semibold text-primary hover:underline cursor-pointer"
          >
            {creatorLabel}
          </Link>
          <p className="text-xs text-muted-foreground">
            {timeAgo(content.createdAt)}
          </p>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {content.platform === "youtube" ? (() => {
          // Extract video/broadcast ID from URL
          let videoId = null;
          
          if (content.contentHash) {
            // For regular videos with contentHash
            videoId = content.contentHash.split("/").pop();
          } else if (content.url) {
            // For live streams, extract from youtubeUrl
            // Format: https://www.youtube.com/live/BROADCAST_ID
            const urlMatch = content.url.match(/\/live\/([^/?]+)/);
            if (urlMatch) {
              videoId = urlMatch[1];
            } else {
              // Fallback: try to extract from any YouTube URL format
              const anyMatch = content.url.match(/(?:youtube\.com\/live\/|youtu\.be\/|youtube\.com\/watch\?v=)([^/?&]+)/);
              if (anyMatch) {
                videoId = anyMatch[1];
              }
            }
          }
          
          if (!videoId) {
            return <div className="p-4 text-muted-foreground">Invalid YouTube URL</div>;
          }
          
          // Use /embed/ for both regular videos and live streams
          return (
            <iframe
              src={`https://www.youtube.com/embed/${videoId}`}
              title="YouTube Video"
              className="aspect-video w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          );
        })() : content.contentType === "VIDEO" ||
          content.contentType === "INSTAGRAM_VIDEO" ||
          content.contentType === "TIKTOK" ||
          (content.platform === "tiktok" && content.mediaType === "video") ||
          (content.platform === "instagram" && content.mediaType === "video") ||
          (content.url &&
            (/\.(mp4|webm|ogg|mov|avi|mkv)(\?|$)/i.test(content.url) ||
              content.url.includes("/ipfs/"))) ? (
          <video controls className="aspect-video w-full">
            <source src={content.url} type="video/mp4" />
            Your browser does not support the video tag.
          </video>
        ) : content.contentType === "PICTURE" ||
          content.contentType === "INSTAGRAM_IMAGE" ||
          (content.platform === "instagram" &&
            content.mediaType === "image") ? (
          <div className="aspect-video flex items-center justify-center">
            <Image
              src={content.url}
              alt="Picture"
              width={200}
              height={200}
              className="w-fit h-auto"
              unoptimized
            />
          </div>
        ) : content.contentType === "TEXT" ? (
          <p className="p-4 text-text-primary">{content.text}</p>
        ) : (
          <div className="p-4 flex items-center space-x-2 border rounded-lg">
            <FileText className="w-6 h-6 text-white" />
            <a
              href={content.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              Click here to view/download the file
            </a>
          </div>
        )}
      </CardContent>
      <CardFooter className="flex flex-col items-center border-t border-gray-400 p-0">
        <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground border-b border-gray-400 w-full px-4 py-3">
          <p className="flex items-center gap-2">
            <Heart className="size-5 text-red-500" />
            {content.metrics?.likes ?? 0}
          </p>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <ViewComments
                noOfComments={content.metrics?.comments ?? 0}
                comments={content.comments ?? []}
              />
            </div>
            {/* <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="flex items-center gap-2 cursor-pointer">
                    <span>{content.metrics?.shares ?? 0} Shares</span>
                  </span>
                </TooltipTrigger>
                <TooltipContent>
                  {content.sharers.map((address) => (
                    <p key={address}>{address}</p>
                  ))}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider> */}
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 text-sm text-muted-foreground w-full px-4 md:px-12 py-3 font-semibold">
          <button
            className="flex items-center gap-2"
            onClick={() => {
              handleSocialActions("like");
            }}
          >
            <ThumbsUp
              className={`${
                content.hasLiked ? "text-red-500" : ""
              } size-4 md:size-5`}
            />
            <span
              className={`${
                content.hasLiked ? "text-red-500" : ""
              } text-xs leading-[1px] md:text-base`}
            >
              Like
            </span>
          </button>
          <PostComment handleSocialActions={handleSocialActions} />
          <Dialog open={isShareDialogOpen} onOpenChange={setIsShareDialogOpen}>
            <DialogTrigger asChild>
              <button className="flex items-center gap-2">
                <Forward className="size-4 md:size-5" />
                <span className="text-xs md:text-base">Share</span>
              </button>
            </DialogTrigger>
            <DialogContent className="space-y-4">
              <DialogHeader>
                <DialogTitle>Share this content</DialogTitle>
                <DialogDescription>
                  Send the post to friends or copy the link.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <button
                  className="flex w-full items-center justify-between rounded-md border border-gray-700 px-4 py-3 text-sm font-semibold hover:bg-muted"
                  onClick={() => handleShareToPlatform("twitter")}
                >
                  <span className="flex items-center gap-2">
                    <Twitter className="size-4" />
                    Share on X (Twitter)
                  </span>
                  <Forward className="size-4" />
                </button>
                <button
                  className="flex w-full items-center justify-between rounded-md border border-gray-700 px-4 py-3 text-sm font-semibold hover:bg-muted"
                  onClick={() => handleShareToPlatform("instagram")}
                >
                  <span className="flex items-center gap-2">
                    <Instagram className="size-4" />
                    Share on Instagram
                  </span>
                  <Forward className="size-4" />
                </button>
                <button
                  className="flex w-full items-center justify-between rounded-md border border-dashed border-gray-600 px-4 py-3 text-sm font-semibold hover:bg-muted"
                  onClick={handleCopyShareLink}
                >
                  <span className="flex items-center gap-2">
                    <Copy className="size-4" />
                    Copy share link
                  </span>
                </button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardFooter>
    </Card>
  );
}
