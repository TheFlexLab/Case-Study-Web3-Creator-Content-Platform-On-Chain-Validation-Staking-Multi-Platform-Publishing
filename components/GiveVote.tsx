"use client";
import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Toggle } from "./ui/toggle";
import { Slider } from "./ui/slider";
import { Button } from "./ui/button";
import { Label } from "./ui/label";

type IProps = {
  contentId: number;
  submitVoteOnContent: (
    contentId: number,
    approve: boolean,
    clarity: number,
    impact: number,
    originality: number,
    feedback: string
  ) => void | Promise<void>;
};

export default function GiveVote(props: IProps) {
  const { contentId, submitVoteOnContent } = props;

  const [open, setOpen] = useState(false);
  const [approve, setApprove] = useState(true);
  const [clarity, setClarity] = useState(5);
  const [impact, setImpact] = useState(5);
  const [originality, setOriginality] = useState(5);
  const [feedback, setFeedback] = useState("");

  const handleSubmitVote = async () => {
    try {
      await submitVoteOnContent(
        contentId,
        approve,
        clarity,
        impact,
        originality,
        feedback
      );
      setOpen(false);
    } catch {
      setOpen(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 h-8 rounded-md px-3 text-xs bg-gradient-to-r from-violet-200 to-pink-200 text-gray-900">
        Vote
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Are you absolutely sure?</DialogTitle>
          <DialogDescription>
            This action cannot be undone. This will permanently delete your
            account and remove your data from our servers.
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center justify-between mt-4">
          <span>Approve</span>
          <Toggle pressed={approve} onPressedChange={setApprove}>
            {approve ? "Yes" : "No"}
          </Toggle>
        </div>
        <div className="mt-4">
          <label>Clarity: {clarity}</label>
          <Slider
            defaultValue={[5]}
            max={10}
            step={1}
            onValueChange={(value) => setClarity(value[0])}
          />
        </div>
        <div className="mt-4">
          <label>Impact: {impact}</label>
          <Slider
            defaultValue={[5]}
            max={10}
            step={1}
            onValueChange={(value) => setImpact(value[0])}
          />
        </div>
        <div className="mt-4">
          <label>Originality: {originality}</label>
          <Slider
            defaultValue={[5]}
            max={10}
            step={1}
            onValueChange={(value) => setOriginality(value[0])}
          />
        </div>
        <div className="grid w-full gap-1.5">
          <Label htmlFor="feedback">Your feedback</Label>
          <textarea
            id="feedback"
            className="bg-transparent border border-slate-300 rounded-md p-2"
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
          />
        </div>
        <Button
          className="mt-6 w-full"
          onClick={handleSubmitVote}
        >
          Submit Vote
        </Button>
      </DialogContent>
    </Dialog>
  );
}
