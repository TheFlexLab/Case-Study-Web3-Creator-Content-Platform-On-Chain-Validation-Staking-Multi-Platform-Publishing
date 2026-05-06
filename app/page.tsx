/**
 * NOTE:
 * Social feed stripped for portfolio. Core flows: /user/dashboard and /admin/dashboard.
 */

"use client";

import Link from "next/link";
import { useEth } from "@/context/EthContext";
import { Button } from "@/components/ui/button";

export default function Home() {
  const { address, connectWallet } = useEth();

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center gap-6 p-8 font-play bg-background text-text-primary">
      <div className="max-w-lg text-center space-y-4 rounded-2xl border border-dashed border-muted-foreground/30 bg-card px-8 py-10">
        <p className="text-lg font-semibold">XValid — portfolio view</p>
        <p className="text-sm text-muted-foreground">
          Extended feed and sidebar experiences are omitted in this build.
        </p>
        {!address ? (
          <Button type="button" onClick={() => connectWallet()}>
            Connect wallet
          </Button>
        ) : (
          <p className="text-xs text-muted-foreground break-all">{address}</p>
        )}
        <div className="flex flex-wrap gap-2 justify-center pt-2">
          <Button variant="outline" asChild>
            <Link href="/user/dashboard">User dashboard</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/admin/dashboard">Admin dashboard</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
