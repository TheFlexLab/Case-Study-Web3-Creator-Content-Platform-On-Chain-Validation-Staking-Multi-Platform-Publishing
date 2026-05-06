"use client";

import { Suspense, useState, useEffect } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useSearchParams, useRouter } from "next/navigation";
import { XCircle, Video, RefreshCw, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useEth } from "@/context/EthContext";
import TiktokOAuth from "./tiktok-oauth";

function TikTokAdminContent() {
  const { address } = useEth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [showTikTok, setShowTikTok] = useState(false);
  const [tiktokConnected, setTiktokConnected] = useState(false);
  const [tiktokTokenExpiryDate, setTiktokTokenExpiryDate] =
    useState<Date | null>(null);

  // Handle OAuth callback success/error
  useEffect(() => {
    if (searchParams.get("success") === "true") {
      toast.success("TikTok connected successfully!");
      checkTikTokStatus();
      router.replace("/admin/dashboard/tiktok");
    } else if (searchParams.get("error")) {
      toast.error("Failed to connect TikTok");
      router.replace("/admin/dashboard/tiktok");
    }
  }, [searchParams, router]);

  useEffect(() => {
    // Only fetch data if wallet is connected
    if (address) {
      checkTikTokStatus();
    }
  }, [address]);

  const checkTikTokStatus = async () => {
    try {
      const res = await fetch("/api/tiktok/status");
      const data = await res.json();
      setTiktokConnected(data.connected);
      if (data.expiresAt) {
        setTiktokTokenExpiryDate(new Date(data.expiresAt));
      }
    } catch (err) {
      console.error("Error checking TikTok status:", err);
    }
  };

  // Simple wallet check
  if (!address) {
    return (
      <div className="container mx-auto p-6 max-w-8xl">
        <Card>
          <CardContent className="p-6">
            <div className="text-center py-8">
              <Wallet className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-text-primary mb-2">
                Wallet Connection Required
              </h3>
              <p className="text-text-secondary">
                Please connect your wallet to access admin dashboard
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Admin address check
  const adminAddress = process.env.NEXT_PUBLIC_ADMIN_ADDRESS;
  if (adminAddress && address.toLowerCase() !== adminAddress.toLowerCase()) {
    return (
      <div className="container mx-auto p-6 max-w-8xl">
        <Card>
          <CardContent className="p-6">
            <div className="text-center py-8">
              <XCircle className="h-12 w-12 text-red-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-text-primary mb-2">
                Admin Access Required
              </h3>
              <p className="text-text-secondary">
                Only admin wallet can access this dashboard
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (showTikTok) {
    return (
      <div className="container mx-auto p-6 max-w-8xl">
        <Button
          variant="ghost"
          onClick={() => setShowTikTok(false)}
          className="mb-6"
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Video className="h-6 w-6" />
              Connect Your TikTok Account
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center py-8">
            <p className="text-text-secondary mb-6">
              Connect your TikTok account to enable video posting functionality
            </p>
            <TiktokOAuth onConnectionSuccess={checkTikTokStatus} />
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 max-w-8xl">
      <Card className="mb-8">
        <CardContent className="p-6">
          <div className="flex gap-4 items-center">
            {tiktokConnected ? (
              <div className="flex items-center gap-4 flex-1">
                <p className="text-sm text-gray-500">
                  TikTok connected - Token expires on:{" "}
                  {tiktokTokenExpiryDate
                    ? format(tiktokTokenExpiryDate, "MM/dd/yyyy hh:mm a")
                    : "Unknown"}
                </p>
                <Button
                  onClick={() => setShowTikTok(true)}
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                >
                  <RefreshCw className="h-4 w-4" />
                  Refresh Token
                </Button>
              </div>
            ) : (
              <Button
                onClick={() => setShowTikTok(true)}
                className="flex-1 bg-black hover:bg-gray-800 text-white"
              >
                <Video className="mr-2 h-4 w-4" />
                TikTok Setup
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function TikTokAdmin() {
  return (
    <Suspense fallback={null}>
      <TikTokAdminContent />
    </Suspense>
  );
}
