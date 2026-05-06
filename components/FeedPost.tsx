"use client";
import Image from "next/image";
import { CheckCircle } from "lucide-react";

type FeedPostProps = {
  name: string;
  time: string;
  rating: number;
  content: string;
  mediaUrl: string;
  mediaType: "image" | "video";
  likes: number;
  comments: number;
  shares: number;
};

export default function FeedPost({
  name,
  time,
  rating,
  content,
  mediaUrl,
  mediaType,
  likes,
  comments,
  shares,
}: FeedPostProps) {
  return (
    <div className="bg-card p-4 rounded-2xl mt-4 flex items-start gap-4 border ">
      {/* Left Side - 2/3 */}
      <div className="w-2/3 flex flex-col gap-2">
        {/* Profile Info */}
        <div className="flex items-center gap-3">
          <Image
            src="/profileimg.png"
            width={35}
            height={35}
            alt="Avatar"
            className="rounded-full"
          />
          <div className="flex flex-col">
            <div className="flex items-center gap-2 flex-wrap">
              {/* Name */}
              <p className="text-sm font-semibold text-text-secondary">
                {name}
              </p>

              {/* Verified */}
              <div className="flex items-center gap-1 text-[#90C902] text-xs font-bold">
                <span>Verified</span>
                <CheckCircle size={16} />
              </div>

              {/* Stars */}
              <div className="flex gap-0.5 text-[#F4BB00] text-sm">
                {"★".repeat(rating)}
                {"☆".repeat(5 - rating)}
              </div>
            </div>

            {/* Time */}
            <p className="text-xs text-text-primary">{time}</p>
          </div>
        </div>

        {/* Content */}
        <p className="text-sm text-text-secondary">{content}</p>

        {/* Interaction Icons and Counts */}
        <div className="flex justify-between items-center mt-2">
          {/* Left: Icon buttons */}
          <div className="flex items-center gap-4">
            <Image src="/feedpost/like.png" width={20} height={20} alt="Like" />
            <Image
              src="/feedpost/comment.png"
              width={20}
              height={20}
              alt="Comment"
            />
            <Image
              src="/feedpost/share.png"
              width={20}
              height={20}
              alt="Share"
            />
          </div>

          {/* Right: Counts */}
          <div className="flex items-center gap-6 text-text-secondary text-sm font-bold">
            <div className="flex items-center gap-1">
              <Image
                src="/feedpost/likeicon.png"
                width={16}
                height={16}
                alt="Like Count"
              />
              <span>{likes}</span> {/* ✅ real count */}
            </div>
            <div className="flex items-center gap-1">
              <Image
                src="/feedpost/commenticon.png"
                width={16}
                height={16}
                alt="Comment Count"
              />
              <span>{comments}</span> {/* ✅ real count */}
            </div>
            <div className="flex items-center gap-1">
              <Image
                src="/feedpost/shareicon.png"
                width={16}
                height={16}
                alt="Share Count"
              />
              <span>{shares}</span> {/* ✅ real count */}
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Post Image */}
      <div className="w-1/3">
        {mediaUrl.includes("youtube") ? (
          <iframe
            width="100%"
            height="130"
            src={mediaUrl}
            title="YouTube video"
            allowFullScreen
            className="rounded-xl"
          ></iframe>
        ) : mediaType === "image" ? (
          <Image
            src={mediaUrl}
            width={300}
            height={130}
            alt="Post Image"
            className="w-full h-[130px] object-cover rounded-xl"
          />
        ) : (
          <video
            src={mediaUrl}
            controls
            className="w-full h-[130px] object-cover rounded-xl"
          />
        )}
      </div>
    </div>
  );
}
