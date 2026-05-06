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
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { toast } from "sonner";
import { useEth } from "@/context/EthContext";
import { getEip1559GasOverrides } from "@/utils/contract";
import { Share, ThumbsDown, ThumbsUp } from "lucide-react";

type IProps = {
  contentId: number;
};

export default function Matrices({ contentId }: IProps) {
  const { getContract, provider } = useEth();
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [comment, setComment] = useState("");

  const [metrics, setMetrics] = useState({
    views: 0,
    likes: 0,
    dislikes: 0,
    shares: 0,
    comments: 0,
    tier: 0,
  });

  const getEngagementMetrics = async () => {
    const contract = getContract("EngagementMetrics");

    if (!contract) {
      toast.error("Smart contracts not found.");
      return;
    }

    try {
      setLoading(true);
      const data = await contract.getEngagementMetrics(contentId);

      const metrics = data[0];
      const tier = data[1];

      const views = metrics.views.toString();
      const likes = metrics.likes.toString();
      const dislikes = metrics.dislikes.toString();
      const shares = metrics.shares.toString();
      const comments = metrics.comments.toString();

      setMetrics({ views, likes, dislikes, shares, comments, tier });
    } catch (error) {
      console.error("Error fetching engagement metrics:", error);
      toast.error("Failed to fetch engagement data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getEngagementMetrics();
  }, []);

  const handleSocialActions = async (type: string, comment?: string) => {
    const contract = getContract("ContentValidation");

    if (!contract) {
      toast.error("Smart contracts not found.");
      return;
    }

    try {
      const gasOverrides = provider
        ? await getEip1559GasOverrides(provider)
        : {};

      if (type === "like") {
        const tx = await contract.likeContent(contentId, gasOverrides);
        await tx.wait();

        toast.success("Content liked successfully!");
        setOpen(false);
      }
      if (type === "dislike") {
        const tx = await contract.dislikeContent(contentId, gasOverrides);
        await tx.wait();

        toast.success("Content disliked successfully!");
        setOpen(false);
      }
      if (type === "share") {
        const tx = await contract.shareContent(contentId, gasOverrides);
        await tx.wait();

        toast.success("Content disliked successfully!");
        setOpen(false);
      }
      if (type === "comment" && comment) {
        const tx = await contract.addComment(contentId, comment, gasOverrides);
        await tx.wait();

        toast.success("Comment added successfully!");
        setOpen(false);
      }

      getEngagementMetrics();
    } catch (error) {
      console.error("Error updating engagement metrics:", error);
      toast.error("Failed to update engagement metrics.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 h-8 rounded-md px-3 text-xs bg-gradient-to-r from-violet-200 to-pink-200 text-gray-900">
        Matrices
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Engagement Metrics</DialogTitle>
        </DialogHeader>

        {/* Display Existing Metrics */}
        {loading ? (
          <p>Loading....</p>
        ) : (
          <div className="space-y-2 p-2 rounded-md">
            <p>
              <strong>Views:</strong> {metrics.views}
            </p>
            <p>
              <strong>Likes:</strong> {metrics.likes}
            </p>
            <p>
              <strong>Shares:</strong> {metrics.shares}
            </p>
            <p>
              <strong>Comments:</strong> {metrics.comments}
            </p>
            <p>
              <strong>Engagement Tier:</strong> {metrics.tier}
            </p>
          </div>
        )}

        <div className="flex gap-2 items-center justify-end">
          <ThumbsUp onClick={() => handleSocialActions("like")} />
          <ThumbsDown onClick={() => handleSocialActions("dislike")} />
          <Share onClick={() => handleSocialActions("share")} />
        </div>

        <div className="grid gap-2 mt-4">
          <Label htmlFor="comments">Comment</Label>
          <Input
            type="text"
            name="comments"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
        </div>
        <Button className="mt-4 w-full" onClick={() => handleSocialActions("comment", comment)}>
          Comment
        </Button>
      </DialogContent>
    </Dialog>
  );
}
