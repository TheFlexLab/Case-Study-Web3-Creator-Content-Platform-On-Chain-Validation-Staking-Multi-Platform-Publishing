import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";

type IComment = {
  author: string;
  text: string;
  timestamp: string;
};

type UserLookup = {
  [key: string]: string; // username -> wallet address
};

export function ViewComments({
  noOfComments,
  comments,
}: {
  noOfComments: number;
  comments: IComment[];
}) {
  const [userLookup, setUserLookup] = useState<UserLookup>({});

  // Extract all @mentions from all comments and look up their wallet addresses
  useEffect(() => {
    const extractMentions = () => {
      const mentions = new Set<string>();
      comments.forEach((comment) => {
        const mentionRegex = /@(\S+)/g;
        let match;
        while ((match = mentionRegex.exec(comment.text)) !== null) {
          mentions.add(match[1]);
        }
      });
      return Array.from(mentions);
    };

    const fetchWalletAddresses = async () => {
      const mentions = extractMentions();
      if (mentions.length === 0) return;

      const lookup: UserLookup = {};

      // Fetch wallet addresses for each mention
      await Promise.all(
        mentions.map(async (mention) => {
          try {
            // Try to find user by username or wallet address fragment
            const response = await fetch(
              `/api/user-search?query=${encodeURIComponent(mention)}`
            );
            if (response.ok) {
              const users = await response.json();
              // Find exact match
              const exactMatch = users.find(
                (u: any) =>
                  u.username === mention ||
                  u.walletAddress.toLowerCase().includes(mention.toLowerCase())
              );
              if (exactMatch) {
                lookup[mention] = exactMatch.walletAddress;
              }
            }
          } catch (error) {
            console.error("Error fetching wallet for mention:", mention, error);
          }
        })
      );

      setUserLookup(lookup);
    };

    fetchWalletAddresses();
  }, [comments]);

  // Function to render comment text with clickable mentions
  const renderCommentText = (text: string) => {
    // Find all @ mentions in the text
    const mentionRegex = /@(\S+)/g;
    const parts: (string | JSX.Element)[] = [];
    let lastIndex = 0;
    let match;

    while ((match = mentionRegex.exec(text)) !== null) {
      // Add text before the mention
      if (match.index > lastIndex) {
        parts.push(text.slice(lastIndex, match.index));
      }

      const mentionText = match[1];
      const walletAddress = userLookup[mentionText];

      if (walletAddress) {
        parts.push(
          <Link
            key={`${match.index}-${mentionText}`}
            href={`/user/${encodeURIComponent(walletAddress)}`}
            className="text-primary hover:underline font-semibold"
          >
            @{mentionText}
          </Link>
        );
      } else {
        // If no wallet found, still render as plain text mention
        parts.push(<span key={`${match.index}-${mentionText}`} className="text-primary font-semibold">@{mentionText}</span>);
      }

      lastIndex = match.index + match[0].length;
    }

    // Add remaining text
    if (lastIndex < text.length) {
      parts.push(text.slice(lastIndex));
    }

    return parts.length > 0 ? parts : text;
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button className="flex items-center gap-2 text-muted-foreground">
          <span className="text-xs md:text-base">{noOfComments} Comments</span>
        </button>
      </DialogTrigger>
      <DialogContent
        aria-description="comments on a content"
        aria-describedby="comments on a content"
        className="sm:max-w-[700px] max-h-[600px] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle>Comments</DialogTitle>
          <DialogDescription>
            These are user-submitted comments related to this content.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {comments.map((item, index) => (
            <div key={index + 1} className="flex items-start gap-2">
              <Image
                src={"/defaultuser.png"}
                alt="default user"
                width={32}
                height={32}
                className="rounded-full"
              />
              <div>
                <div className="bg-background px-3 py-2 rounded-[18px]">
                  <Link
                    href={`/user/${encodeURIComponent(item.author)}`}
                    className="text-[13px] font-semibold break-words hover:underline"
                  >
                    {item.author}
                  </Link>
                  <p className="text-[15px] break-words">
                    {renderCommentText(item.text)}
                  </p>
                </div>
                <p className="text-xs font-semibold px-3">{item.timestamp}</p>
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
