"use client";

import { Suspense, useState, useEffect } from "react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useSearchParams, useRouter } from "next/navigation";
import { XCircle, RefreshCw, ImageIcon, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useEth } from "@/context/EthContext";
import InstagramOAuth from "./instagram-oauth";

function InstagramAdminContent() {
  const { address } = useEth();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [showInstagram, setShowInstagram] = useState(false);
  const [instagramConnected, setInstagramConnected] = useState(false);
  const [instagramTokenExpiryDate, setInstagramTokenExpiryDate] =
    useState<Date | null>(null);

  // Handle OAuth callback success/error
  useEffect(() => {
    if (searchParams.get("success") === "true") {
      toast.success("Instagram connected successfully!");
      checkInstagramStatus();
      router.replace("/admin/dashboard/instagram");
    } else if (searchParams.get("error")) {
      toast.error("Failed to connect Instagram");
      router.replace("/admin/dashboard/instagram");
    }
  }, [searchParams, router]);

  useEffect(() => {
    // Only fetch data if wallet is connected
    if (address) {
      checkInstagramStatus();
    }
  }, [address]);

  const checkInstagramStatus = async () => {
    try {
      const res = await fetch("/api/instagram/status");
      const data = await res.json();
      setInstagramConnected(data.connected);
      if (data.expiresAt) {
        setInstagramTokenExpiryDate(new Date(data.expiresAt));
      }
    } catch (err) {
      console.error("Error checking Instagram status:", err);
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

  if (showInstagram) {
    return (
      <div className="container mx-auto p-6 max-w-8xl">
        <Button
          variant="ghost"
          onClick={() => setShowInstagram(false)}
          className="mb-6"
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Back to Dashboard
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ImageIcon className="h-6 w-6" />
              Connect Your Instagram Account
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center py-8">
            <p className="text-text-secondary mb-6">
              Connect your Instagram account to enable content posting
              functionality
            </p>
            <InstagramOAuth />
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
            {instagramConnected ? (
              <div className="flex items-center gap-4 flex-1">
                <p className="text-sm text-gray-500">
                  Instagram connected - Token expires on:{" "}
                  {instagramTokenExpiryDate
                    ? format(instagramTokenExpiryDate, "MM/dd/yyyy hh:mm a")
                    : "Unknown"}
                </p>
                <Button
                  onClick={() => setShowInstagram(true)}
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
                onClick={() => setShowInstagram(true)}
                className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white"
              >
                <ImageIcon className="mr-2 h-4 w-4" />
                Instagram Setup
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function InstagramAdmin() {
  return (
    <Suspense fallback={null}>
      <InstagramAdminContent />
    </Suspense>
  );
}
