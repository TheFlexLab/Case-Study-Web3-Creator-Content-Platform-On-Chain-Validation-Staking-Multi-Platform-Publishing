/**
 * NOTE: Portfolio strip — auth success screen minimized.
 */

"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function AuthSuccessPage() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-4 p-8 font-play text-center">
      <p className="text-sm text-muted-foreground">Continue to a dashboard.</p>
      <div className="flex gap-2">
        <Button variant="outline" asChild>
          <Link href="/admin/dashboard">Admin</Link>
        </Button>
        <Button variant="outline" asChild>
          <Link href="/user/dashboard">User</Link>
        </Button>
      </div>
    </div>
  );
}
