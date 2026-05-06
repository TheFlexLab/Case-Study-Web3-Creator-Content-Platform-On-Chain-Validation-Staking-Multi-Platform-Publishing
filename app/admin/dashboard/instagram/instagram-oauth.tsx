"use client";

import React from "react";
import { Button } from "@/components/ui/button";

export default function InstagramOAuth() {
  // const handleInstagramAuth = async () => {
  //   try {
  //     const response = await fetch("/api/instagram/auth")
  //     const data = await response.json()

  //     if (data.authUrl) {
  //       window.location.href = data.authUrl
  //     } else {
  //       console.error("Failed to get Instagram auth URL")
  //     }
  //   } catch (error) {
  //     console.error("Error starting Instagram OAuth:", error)
  //   }
  // }
  const handleInstagramAuth = async () => {
    try {
      const response = await fetch("/api/instagram/auth");

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Server error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();

      if (data.authUrl) {
        window.location.href = data.authUrl;
      } else {
        console.error("Failed to get Instagram auth URL");
      }
    } catch (error) {
      console.error("Error starting Instagram OAuth:", error);
      // alert(`OAuth Error: ${error.message}`)
    }
  };

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-6 text-center text-black dark:text-white">
          Connect Instagram
        </h1>
        {/* <Button onClick={handleInstagramAuth} className="w-full">
          Continue with Instagram
        </Button> */}
        <Button
          className="w-full"
          onClick={async () => {
            document.cookie = `oauthOrigin=${window.location.origin}; path=/; max-age=3600; SameSite=Lax`;
            const res = await fetch("/api/instagram/auth");
            const data = await res.json();
            if (data.authUrl) window.location.href = data.authUrl;
            else alert("Failed to start Instagram OAuth");
          }}
        >
          Continue with Instagram
        </Button>

        <p className="mt-4 text-sm text-text-secondary text-center">
          Connect your Instagram account to enable posting
        </p>
      </div>
    </div>
  );
}
