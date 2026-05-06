"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
  User,
  Lock,
  Unlock,
  Clock,
} from "lucide-react";
import Image from "next/image";

interface CreatorInfo {
  creator_avatar_url?: string;
  creator_nickname?: string;
  creator_username?: string;
  max_video_post_duration_sec?: number;
  privacy_level_options?: string[];
  comment_disabled?: boolean;
  duet_disabled?: boolean;
  stitch_disabled?: boolean;
}

export default function AccountStatusChecker() {
  const [creatorInfo, setCreatorInfo] = useState<CreatorInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  const checkAccountStatus = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/tiktok/creator-info");
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to check account status");
      }

      setCreatorInfo(result);
    } catch (err) {
      console.error("Error checking account status:", err);
      setError(
        err instanceof Error ? err.message : "Failed to check account status"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkAccountStatus();
  }, []);

  const isAccountPrivate =
    creatorInfo?.privacy_level_options?.includes("SELF_ONLY");
  const canPost = isAccountPrivate;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <User className="w-5 h-5" />
          <span>TikTok Account Status</span>
          <Button
            onClick={checkAccountStatus}
            disabled={loading}
            variant="outline"
            size="sm"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {loading && (
          <div className="flex items-center space-x-2 text-muted-foreground">
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>Checking account status...</span>
          </div>
        )}

        {creatorInfo && (
          <div className="space-y-4">
            {/* Account Info */}
            <div className="flex items-center space-x-3">
              {creatorInfo.creator_avatar_url && (
                <Image
                  src={creatorInfo.creator_avatar_url || "/placeholder.svg"}
                  alt="Profile"
                  width={48}
                  height={48}
                  className="w-12 h-12 rounded-full object-cover"
                  unoptimized
                />
              )}
              <div>
                <p className="font-medium text-text-primary">
                  {creatorInfo.creator_nickname || "TikTok User"}
                </p>
                <p className="text-sm text-text-secondary text-muted-foreground">
                  @{creatorInfo.creator_username || "username"}
                </p>
              </div>
            </div>

            {/* Privacy Status */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-text-primary">Account Privacy:</span>
                {isAccountPrivate ? (
                  <Badge
                    variant="default"
                    className="bg-green-100 text-green-800"
                  >
                    <Lock className="w-3 h-3 mr-1" />
                    Private ✓
                  </Badge>
                ) : (
                  <Badge
                    variant="destructive"
                    className="bg-red-100 text-red-800"
                  >
                    <Unlock className="w-3 h-3 mr-1" />
                    Public ✗
                  </Badge>
                )}
              </div>

              {!isAccountPrivate && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Action Required:</strong> The TikTok account must be
                    set to PRIVATE for unaudited apps.
                    <br />
                    <br />
                    <strong>Steps to fix:</strong>
                    <ol className="list-decimal list-inside mt-2 space-y-1 text-text-primary">
                      <li>Open TikTok mobile app</li>
                      <li>Go to Profile → Settings and privacy → Privacy</li>
                      <li>Turn ON &quot;Private account&quot;</li>
                      <li>Refresh this page to verify</li>
                    </ol>
                  </AlertDescription>
                </Alert>
              )}
            </div>

            {/* Posting Capabilities */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="text-sm font-medium text-text-primary mr-3">Can Post Videos:</span>
                {canPost ? (
                  <Badge
                    variant="default"
                    className="bg-green-100 text-green-800"
                  >
                    <CheckCircle className="w-3 h-3 mr-1" />
                    Yes
                  </Badge>
                ) : (
                  <Badge
                    variant="destructive"
                    className="bg-red-100 text-red-800"
                  >
                    <XCircle className="w-3 h-3 mr-1" />
                    No
                  </Badge>
                )}
              </div>

              {creatorInfo.max_video_post_duration_sec && (
                <div className="space-y-2">
                  <span className="text-sm font-medium text-text-primary mr-2">Max Duration:</span>
                  <Badge variant="outline">
                    <Clock className="w-3 h-3 mr-1" />
                    {creatorInfo.max_video_post_duration_sec}s
                  </Badge>
                </div>
              )}
            </div>

            {/* Interaction Settings */}
            <div className="space-y-2">
              <span className="text-sm font-medium text-text-primary">Interaction Settings:</span>
              <div className="flex flex-wrap gap-2">
                <Badge
                  variant={
                    creatorInfo.comment_disabled ? "destructive" : "default"
                  }
                >
                  Comments:{" "}
                  {creatorInfo.comment_disabled ? "Disabled" : "Enabled"}
                </Badge>
                <Badge
                  variant={
                    creatorInfo.duet_disabled ? "destructive" : "default"
                  }
                >
                  Duet: {creatorInfo.duet_disabled ? "Disabled" : "Enabled"}
                </Badge>
                <Badge
                  variant={
                    creatorInfo.stitch_disabled ? "destructive" : "default"
                  }
                >
                  Stitch: {creatorInfo.stitch_disabled ? "Disabled" : "Enabled"}
                </Badge>
              </div>
            </div>

            {/* Success Message */}
            {canPost && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  ✅ Account is properly configured for posting! Videos will be
                  posted as private and can be made public later.
                </AlertDescription>
              </Alert>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
