/**
 * NOTE: Portfolio strip — feed profile view removed.
 */

"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function UserProfilePage() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-4 p-8 font-play text-center">
      <p className="text-sm text-muted-foreground max-w-md">
        This screen is a placeholder in the portfolio build.
      </p>
      <Button variant="outline" asChild>
        <Link href="/user/dashboard">User dashboard</Link>
      </Button>
    </div>
  );
}
