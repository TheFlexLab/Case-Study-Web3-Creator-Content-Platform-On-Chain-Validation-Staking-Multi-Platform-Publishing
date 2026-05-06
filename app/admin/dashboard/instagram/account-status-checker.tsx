"use client";

import { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  XCircle,
  User,
  Lock,
  Unlock,
} from "lucide-react";
import Image from "next/image";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface InstagramAccountInfo {
  username?: string;
  profile_picture_url?: string;
  name?: string;
  is_business?: boolean;
  is_private?: boolean;
}

export default function InstagramAccountStatus() {
  const [info, setInfo] = useState<InstagramAccountInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchAccountInfo = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await fetch("/api/instagram/account-info");
      const data = await res.json();
      console.log(data, "account data");
      if (!res.ok) throw new Error(data.error || "Failed to fetch account info");
      setInfo(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Fetch failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccountInfo();
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-black dark:text-white">
          <User className="w-5 h-5" />
          Instagram Account Status
          <Button
            onClick={fetchAccountInfo}
            variant="outline"
            size="sm"
            disabled={loading}
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="w-4 h-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {loading && (
          <div className="flex items-center gap-2 text-muted-foreground">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>Checking Instagram account...</span>
          </div>
        )}

        {info && (
          <div className="space-y-4">
            {/* Avatar */}
            <div className="flex items-center gap-3">
              {info.profile_picture_url && (
                <Image
                  src={info.profile_picture_url}
                  alt="Profile"
                  width={48}
                  height={48}
                  className="rounded-full object-cover"
                />
              )}
              <div>
                <p className="font-medium">{info.name || "Instagram User"}</p>
                <p className="text-sm text-muted-foreground">@{info.username}</p>
              </div>
            </div>

            {/* Privacy Status */}
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Privacy:</span>
              {info.is_private ? (
                <Badge className="bg-green-100 text-green-800">
                  <Lock className="w-3 h-3 mr-1" />
                  Private ✓
                </Badge>
              ) : (
                <Badge className="bg-red-100 text-red-800">
                  <Unlock className="w-3 h-3 mr-1" />
                  Public ✗
                </Badge>
              )}
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Business Account:</span>
              {info.is_business ? (
                <Badge className="bg-green-100 text-green-800">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Yes
                </Badge>
              ) : (
                <Badge className="bg-red-100 text-red-800">
                  <XCircle className="w-3 h-3 mr-1" />
                  No
                </Badge>
              )}
            </div>

            {info.is_business ? (
              <Alert>
                <CheckCircle className="w-4 h-4" />
                <AlertDescription>
                  ✅ Your account is properly configured for Instagram publishing.
                </AlertDescription>
              </Alert>
            ) : (
              <Alert variant="destructive">
                <AlertTriangle className="w-4 h-4" />
                <AlertDescription>
                  Instagram account must be a Business Account connected to a Facebook
                  Page.
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
