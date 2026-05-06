/**
 * NOTE:
 * Marketing sections stripped for portfolio. Same route kept for middleware entry.
 */

"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Contents() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-6 p-8 font-play">
      <div className="max-w-md text-center space-y-3 rounded-2xl border border-dashed border-muted-foreground/30 px-6 py-10">
        <p className="text-sm font-semibold text-foreground">Landing content removed</p>
        <p className="text-xs text-muted-foreground">
          Open dashboards for the features retained in this portfolio build.
        </p>
      </div>
      <div className="flex flex-wrap gap-2 justify-center">
        <Button variant="outline" asChild>
          <Link href="/user/dashboard">User dashboard</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/admin/dashboard">Admin dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
