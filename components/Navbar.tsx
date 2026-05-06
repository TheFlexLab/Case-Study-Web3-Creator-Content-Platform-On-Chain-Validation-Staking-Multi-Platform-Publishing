"use client";

import { Button } from "@/components/ui/button";
import { useEth } from "@/context/EthContext";
import { LogOut, User } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Notifications } from "./Notifications";

export default function Navbar() {
  const { theme, setTheme } = useTheme();
  const router = useRouter();
  const {
    address,
    connectWallet,
    polBalance,
    isConnected,
    disconnectWallet,
    chainId,
    switchToPolygonAmoy,
  } = useEth();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  const handleToggle = () => {
    setTheme(theme === "light" ? "dark" : "light");
  };

  const handleSignUp = () => {
    setProfileOpen(false);
    router.push("/userSignup");
  };

  const handleMyFeed = () => {
    setProfileOpen(false);
    router.push("/userProfile");
  };

  const handleLogout = () => {
    setProfileOpen(false);
    if (isConnected) {
      disconnectWallet();
    }
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileRef.current &&
        event.target instanceof Node &&
        !profileRef.current.contains(event.target)
      ) {
        setProfileOpen(false);
      }
    };

    if (profileOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [profileOpen]);

  return (
    <nav className="my-4 font-play rounded-xl max-w-[48rem] w-full mx-auto bg-card border-b shadow-md flex items-center justify-between px-6 py-2">
      {/* Left Side Controls */}
      <div className="flex items-center gap-2 text-sm ">
        <label
          htmlFor="Toggle1"
          className="inline-flex items-center space-x-4 cursor-pointer text-text-secondary"
        >
          <span className="text-text-primary font-bold">Light</span>
          <span className="relative">
            <input
              id="Toggle1"
              type="checkbox"
              className="hidden peer"
              checked={theme === "dark"}
              onChange={handleToggle}
            />
            <div className="w-10 h-5 rounded-full shadow-inner bg-sidebar-accent peer-checked:bg-ring transition-colors duration-300"></div>
            <div className="absolute inset-y-0 left-0 w-3 h-3 m-1 rounded-full shadow bg-white peer-checked:left-auto peer-checked:right-0 transition-all duration-300"></div>
          </span>
          <span className="text-text-primary font-bold">Dark</span>
        </label>
      </div>

      {/* Right Side Controls */}
      <div className="flex items-center gap-2 ">
        {!address ? (
          <Button
            onClick={connectWallet}
            size="sm"
            className="w-40 h-6 bg-white hover:bg-gray-100 text-gray-900 border font-semibold rounded-full shadow-bottom"
          >
            Connect MetaMask
          </Button>
        ) : (
          <>
            <Notifications />
            <div className="relative" ref={profileRef}>
            <Button
              variant="outline"
              size="sm"
              className="w-12 h-12 rounded-full p-0 border border-border"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-label="Open profile menu"
            >
              <div className="w-full h-full rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-xs font-semibold">
                {address ? (
                  address.slice(-4)
                ) : (
                  <User className="w-4 h-4 text-white" />
                )}
              </div>
            </Button>
            {profileOpen && (
              <div className="absolute right-0 mt-2 w-40 rounded-lg border bg-popover text-popover-foreground shadow-lg z-10">
                <h1 className="flex flex-col text-xs py-1 font-semibold px-2 sm:px-4 text-black border-b border-gray-300">
                  <span className="text-gray-500">Connected Wallet:</span>
                  <span className="leading-[14px] sm:leading-[16px] text-blue-600">
                    {address?.slice(0, 6)}...{address?.slice(-4)}
                  </span>
                </h1>
                <button
                  onClick={handleMyFeed}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-muted transition-colors border-b border-gray-300"
                >
                  My Posts
                </button>
                <button
                  onClick={handleSignUp}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-muted transition-colors border-b border-gray-300"
                >
                  My Profile
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full px-4 py-2 text-left text-sm text-red-500 hover:bg-muted transition-colors flex items-center gap-2 border-b border-gray-300"
                >
                  <LogOut className="w-4 h-4" />
                  Log Out
                </button>
              </div>
            )}
            </div>
          </>
        )}
      </div>
    </nav>
  );
}
