"use client";

import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useEth } from "@/context/EthContext";
import Image from "next/image";
import { useEffect, useState } from "react";
import TokenAbi from "@/contracts/Token.json";
import PlatformRewardsAbi from "@/contracts/PlatformRewards.json";
import LiquidityPoolAbi from "@/contracts/LiquidityPool.json";
import ProjectOperationAbi from "@/contracts/ProjectOperations.json";
import ReserveFundAbi from "@/contracts/ReserveFund.json";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, LogOut } from "lucide-react";
import StackingAbi from "@/contracts/Staking.json";
import EngagementMetricsAbi from "@/contracts/EngagementMetrics.json";
import ContributorRanking from "@/contracts/ContributorRanking.json";
import ContentValidationAbi from "@/contracts/ContentValidation.json";
import ContentManagementAbi from "@/contracts/ContentManagement.json";
import BadgeSystemAbi from "@/contracts/BadgeSystem.json";

export default function Header() {
  const { theme, setTheme } = useTheme();
  const {
    address,
    connectWallet,
    disconnectWallet,
    getContract,
    polBalance,
    isConnected,
    isConnecting,
    chainId,
    switchToPolygonAmoy,
  } = useEth();
  const [mounted, setMounted] = useState(false);
  const [selected, setSelected] = useState<"wallet" | "eth">("wallet");
  const [loading, setLoading] = useState(false);
  const queryClient = useQueryClient();
  const { initializeContracts } = useEth();
  const [contractsInitialized, setContractsInitialized] = useState(false);

  useEffect(() => {
    if (address) {
      initializeContracts([
        { name: "Token", address: TokenAbi.address, abi: TokenAbi.abi },
        { name: "Staking", address: StackingAbi.address, abi: StackingAbi.abi },
        {
          name: "PlatformRewards",
          address: PlatformRewardsAbi.address,
          abi: PlatformRewardsAbi.abi,
        },
        {
          name: "EngagementMetrics",
          address: EngagementMetricsAbi.address,
          abi: EngagementMetricsAbi.abi,
        },
        {
          name: "ContributorRanking",
          address: ContributorRanking.address,
          abi: ContributorRanking.abi,
        },
        {
          name: "ContentValidation",
          address: ContentValidationAbi.address,
          abi: ContentValidationAbi.abi,
        },
        {
          name: "ContentManagement",
          address: ContentManagementAbi.address,
          abi: ContentManagementAbi.abi,
        },
        {
          name: "LiquidityPool",
          address: LiquidityPoolAbi.address,
          abi: LiquidityPoolAbi.abi,
        },
        {
          name: "ProjectOperations",
          address: ProjectOperationAbi.address,
          abi: ProjectOperationAbi.abi,
        },
        {
          name: "ReserveFund",
          address: ReserveFundAbi.address,
          abi: ReserveFundAbi.abi,
        },
        {
          name: "BadgeSystem",
          address: BadgeSystemAbi.address,
          abi: BadgeSystemAbi.abi,
        },
      ]).then(() => {
        setContractsInitialized(true);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address]);

  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  const handleToggle = () => {
    setTheme(theme === "light" ? "dark" : "light");
  };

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

  const allocateTokens = async () => {
    const contract = getContract("Token");

    if (!contract) {
      toast.warning("Smart contracts not found.");
      return;
    }

    try {
      setLoading(true);

      const tx = await contract.allocateTokens(
        PlatformRewardsAbi.address,
        LiquidityPoolAbi.address,
        ProjectOperationAbi.address,
        ReserveFundAbi.address
      );
      await tx.wait();

      if (tx) {
        queryClient.invalidateQueries({ queryKey: ["balances", address] });
        toast.success("Tokens allocated successfully");
      }
    } catch (error) {
      console.error("Reward claim failed:", error);
      toast.error("Reward claim failed. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-card text-card-foreground shadow-bottom rounded-2xl border w-[95%] sm:w-[97%] max-w-8xl mx-auto px-3 sm:px-4 py-2 mt-2 sm:mt-4 font-play">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3 sm:gap-0 w-full">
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

        {/* === Right: Controls === */}
        <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 order-1 sm:order-2 w-full sm:w-auto">
          {/* === Row for Allocate + Add Token === */}
          <div className="flex flex-row gap-2 w-full sm:w-auto justify-center sm:justify-start">
            {/* Allocate Tokens */}
            <Button
              variant="ghost"
              className="text-xs sm:text-sm text-text-secondary flex items-center px-2 sm:px-3"
              onClick={allocateTokens}
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="animate-spin w-4 h-4" />
              ) : (
                <>
                  <Image
                    src="/altocatestokens.png"
                    width={20}
                    height={20}
                    alt="Allocate"
                  />
                  <span className="ml-2">Allocate Tokens</span>
                </>
              )}
            </Button>

            {/* Add to MetaMask */}
            <Button
              variant="ghost"
              className="text-xs text-text-secondary sm:text-sm flex items-center px-2 sm:px-3"
              onClick={addTokenToMetaMask}
            >
              <Image
                src="/metamask.svg"
                width={20}
                height={20}
                alt="MetaMask"
              />
              <span className="ml-2">Add Token</span>
            </Button>
          </div>

          {/* Wallet + ETH Toggle Buttons (Overlapping) */}
          {!isConnected ? (
            <Button
              onClick={connectWallet}
              disabled={isConnecting}
              size="sm"
              className="bg-white text-gray-900 hover:bg-gray-100 border shadow rounded-full text-xs sm:text-sm w-full sm:w-40 h-6 sm:h-9 px-3 sm:px-4"
            >
              {isConnecting ? (
                <Loader2 className="animate-spin w-4 h-4" />
              ) : (
                "Connect MetaMask"
              )}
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
                      <span className="text-xs text-red-500">
                        Wrong Network
                      </span>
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
      </div>
    </header>
  );
}
