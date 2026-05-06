"use client";

import React from "react";
import { Button } from "@/components/liveui/button";

interface TiktokOAuthProps {
  onConnectionSuccess?: () => void;
}

export default function TiktokOAuth({ onConnectionSuccess }: TiktokOAuthProps) {
  const handleTikTokAuth = async () => {
    try {
      
      document.cookie = `oauthOrigin=${window.location.origin}; path=/; max-age=3600; SameSite=Lax`;
      // Get the auth URL from our API
      const response = await fetch("/api/tiktok/auth");
      const data = await response.json();

      if (data.authUrl) {
        // Redirect to TikTok's OAuth page
        window.location.href = data.authUrl;
      } else {
        console.error("Failed to get TikTok auth URL");
      }
    } catch (error) {
      console.error("Error starting TikTok OAuth:", error);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-6 text-center text-black dark:text-white">
          Connect TikTok Account
        </h1>
        <Button
          onClick={handleTikTokAuth}
          className="flex items-center justify-center gap-2 w-full"
        >
          Continue with TikTok
        </Button>
        <p className="mt-4 text-sm text-gray-600 text-center text-text-secondary">
          Connect your TikTok account to manage your content
        </p>
      </div>
    </div>
  );
}
