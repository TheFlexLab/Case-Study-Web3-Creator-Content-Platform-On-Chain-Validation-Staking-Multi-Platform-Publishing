"use client";
import Image from "next/image";
import { Button } from "@/components/ui/button";

export default function HomeProfile() {
  return (
    <div className="flex justify-between items-start bg-card text-card-foreground rounded-2xl shadow p-4">
      <div className="flex flex-col gap-3 w-2/3">
        <div className="flex items-center gap-4">
          <Image
            src="/profileimg.png"
            width={40}
            height={40}
            alt="Profile"
            className="rounded-full"
          />
          <div className="text-text-secondary text-lg font-bold">
            What&apos;s on your mind, Tom!
          </div>
        </div>

        {/* Buttons */}
        <div className="flex gap-2 w-full">
          <Button
            variant="outline"
            className="flex-1 rounded-full px-4 py-2 bg-background text-text-secondary flex items-center font-medium gap-2"
          >
            <Image src="/homeprofile/plus.png" width={20} height={20} alt="Create" />
            Create Content
          </Button>

          <Button
            variant="outline"
            className="flex-1 rounded-full px-4 py-2 bg-background text-text-secondary flex items-center font-medium gap-2"
          >
            <Image src="/homeprofile/video.png" width={20} height={20} alt="Live Video" />
            Live Video
          </Button>

          <Button
            variant="outline"
            className="flex-1 rounded-full px-4 py-2 bg-background text-text-secondary flex items-center font-medium gap-2"
          >
            <Image
              src="/homeprofile/photo.png"
              width={20}
              height={20}
              alt="Photo/Video"
            />
            Photo/Video
          </Button>
        </div>
      </div>
    </div>
  );
}
