"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ContentSlugPage() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-4 p-8 font-play text-center">
      <p className="text-sm text-muted-foreground">Content permalink UI removed.</p>
      <Button variant="outline" asChild>
        <Link href="/user/dashboard/contents">Open contents</Link>
      </Button>
    </div>
  );
}
