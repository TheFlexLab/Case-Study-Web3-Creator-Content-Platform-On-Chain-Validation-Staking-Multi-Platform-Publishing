"use client";

import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { useEth } from "@/context/EthContext";
import Image from "next/image";
import { useEffect, useState } from "react";
import TokenAbi from "@/contracts/Token.json";
import { LogOut } from "lucide-react";
import Link from "next/link";

export default function Header() {
  const { theme, setTheme } = useTheme();
  const {
    address,
    connectWallet,
    polBalance,
    isConnected,
    disconnectWallet,
    chainId,
    switchToPolygonAmoy,
  } = useEth();
  const [mounted, setMounted] = useState(false);
  const [selected, setSelected] = useState<"wallet" | "eth" | null>("wallet");

  useEffect(() => setMounted(true), []);

  async function addTokenToMetaMask() {
    if (window.ethereum) {
      try {
        const tokenAddress = TokenAbi.address;
        const tokenSymbol = "VALID";
        const tokenDecimals = 18;
        // const tokenImage = "https://example.com/token.png";
        const wasAdded = await window.ethereum.request({
          method: "wallet_watchAsset",
          params: {
            type: "ERC20",
            options: {
              address: tokenAddress,
              symbol: tokenSymbol,
              decimals: tokenDecimals,
              // image: tokenImage,
            },
          },
        });
        if (wasAdded) {
          console.log("✅ Token added to MetaMask!");
        } else {
          console.log("❌ User declined token addition.");
        }
      } catch (error) {
        console.error("⚠️ Error adding token:", error);
      }
    } else {
      console.log("❌ MetaMask not detected.");
    }
  }

  if (!mounted) return null;

  const handleToggle = () => {
    setTheme(theme === "light" ? "dark" : "light");
  };

  return (
    <header className="sticky top-0 z-50 font-play flex flex-col sm:flex-row items-center justify-between bg-card text-card-foreground mt-2 sm:mt-4 px-2 sm:px-4 py-2 rounded-2xl border w-[95%] sm:w-[97%] max-w-8xl mx-auto shadow-bottom gap-2 sm:gap-0">
      {/* Left Side Controls */}
      <div className="flex items-center text-xs sm:text-sm gap-2 order-2 sm:order-1">
        <label
          htmlFor="Toggle1"
          className="inline-flex items-center space-x-2 sm:space-x-3 cursor-pointer text-text-secondary"
        >
          <span>Light</span>
          <span className="relative">
            <input
              id="Toggle1"
              type="checkbox"
              className="hidden peer"
              checked={theme === "dark"}
              onChange={handleToggle}
            />
            <div className="w-10 h-4 sm:w-12 sm:h-5 bg-sidebar-accent rounded-full peer-checked:bg-ring transition-colors duration-300"></div>
            <div className="absolute top-1/2 left-1 peer-checked:left-auto peer-checked:right-1 transform -translate-y-1/2 w-2 h-2 sm:w-4 sm:h-4 bg-white rounded-full shadow transition-all duration-300"></div>
          </span>
          <span>Dark</span>
        </label>
      </div>

      

      {/* Right Side Controls */}
      <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 order-1 sm:order-2 w-full sm:w-auto">
     
        <Button
          variant={"ghost"}
          className="text-text-secondary text-xs sm:text-sm px-2 sm:px-4 py-1 sm:py-2 h-8 sm:h-auto w-full sm:w-auto justify-center sm:justify-start"
          onClick={addTokenToMetaMask}
        >
          <Image
            src={"/metamask.svg"}
            alt="metamask"
            width={16}
            height={16}
            className="sm:w-5 sm:h-5"
          />
          <span className="ml-1 sm:ml-2 whitespace-nowrap">Add Token</span>
        </Button>
        {!address ? (
          <Button
            onClick={connectWallet}
            size="sm"
            className="bg-white text-gray-900 hover:bg-gray-100 border shadow rounded-full text-xs sm:text-sm w-full sm:w-40 h-6 sm:h-9 px-3 sm:px-4"
          >
            Connect MetaMask
          </Button>
        ) : (
          <div className="relative h-8 flex items-center justify-center">
            <h1 className="w-fit flex flex-col text-xs sm:text-sm py-1 font-semibold px-2 sm:px-4 rounded-full bg-blue-600 text-white border border-blue-600">
              <span className="leading-[14px] sm:leading-[16px]">
                {address?.slice(0, 6)}...{address?.slice(-4)}
              </span>
              <span className="leading-[14px] sm:leading-[16px]">
                {Number(polBalance).toFixed(2)}{" "}
                {chainId !== 80002 && chainId !== 0 ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-red-500">Wrong Network</span>
                    <Button
                      onClick={switchToPolygonAmoy}
                      size="sm"
                      className="text-xs bg-orange-500 hover:bg-orange-600 text-white px-2 py-1 h-6"
                    >
                      Switch to Polygon Amoy
                    </Button>
                  </div>
                ) : chainId === 80002 ? (
                  <span className="">POL</span>
                ) : null}
              </span>
            </h1>
          </div>
        )}
        {isConnected && (
          <Button
            onClick={disconnectWallet}
            variant="ghost"
            size="sm"
            className="text-xs text-gray-500 hover:text-red-500 px-2 py-1 h-6 cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-red-500" />
          </Button>
        )}
        
      </div>
    </header>
  );
}
