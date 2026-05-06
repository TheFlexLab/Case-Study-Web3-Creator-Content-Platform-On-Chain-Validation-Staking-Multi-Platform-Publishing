/**
 * NOTE: Portfolio strip — full onboarding UI removed.
 */

"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function UserSignupPage() {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-4 p-8 font-play text-center">
      <p className="text-sm text-muted-foreground max-w-md">
        Extended signup is not part of this portfolio build. Use the user dashboard with a connected wallet.
      </p>
      <Button variant="outline" asChild>
        <Link href="/user/dashboard">User dashboard</Link>
      </Button>
    </div>
  );
}
