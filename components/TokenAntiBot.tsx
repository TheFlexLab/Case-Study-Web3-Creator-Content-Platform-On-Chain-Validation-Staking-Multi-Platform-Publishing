"use client";

import React from "react";
import { useEth } from "@/context/EthContext";
import { Card, CardContent, CardTitle, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseUnits, formatUnits, getEip1559GasOverrides } from "@/utils/contract";
import { useQuery } from "@tanstack/react-query";

export default function TokenAntiBot() {
  const { getContract, address, provider } = useEth();
  const [loading, setLoading] = React.useState(false);
  const [blacklistAddress, setBlacklistAddress] = React.useState("");
  const [params, setParams] = React.useState({
    tradingCooldown: "",
    maxGasPrice: "",
    snipeBlockLimit: "",
    earlyBlockMaxTxPercent: "",
  });

  const fetchCurrentStatus = async () => {
    const contract = getContract("Token");
    if (!contract) return null;

    const [
      tradingEnabled,
      tradingCooldown,
      maxGasPrice,
      snipeBlockLimit,
      earlyBlockMaxTxPercent,
    ] = await Promise.all([
      contract.tradingEnabled(),
      contract.tradingCooldown(),
      contract.maxGasPrice(),
      contract.snipeBlockLimit(),
      contract.earlyBlockMaxTxPercent(),
    ]);

    return {
      tradingEnabled,
      currentParams: {
        tradingCooldown: tradingCooldown.toString(),
        maxGasPrice: formatUnits(maxGasPrice, "gwei"),
        snipeBlockLimit: snipeBlockLimit.toString(),
        earlyBlockMaxTxPercent: earlyBlockMaxTxPercent.toString(),
      },
    };
  };

  const {
    data: status = {
      tradingEnabled: false,
      currentParams: {
        tradingCooldown: "0",
        maxGasPrice: "0",
        snipeBlockLimit: "0",
        earlyBlockMaxTxPercent: "0",
      },
    },
    refetch,
  } = useQuery({
    queryKey: ["token-antibot-status"],
    queryFn: fetchCurrentStatus,
    enabled: !!getContract("Token"),
  });

  const handleEnableTrading = async () => {
    try {
      setLoading(true);
      const contract = getContract("Token");
      if (!contract) throw new Error("Contract not found");

      // Check if trading is already enabled
      const isEnabled = await contract.tradingEnabled();
      if (isEnabled) {
        alert("Trading is already enabled!");
        await refetch();
        return;
      }

      // Check if user is owner (optional - for better error message)
      try {
        const owner = await contract.owner();
        if (address && address.toLowerCase() !== owner.toLowerCase()) {
          alert(`Only the contract owner can enable trading. Owner: ${owner}`);
          return;
        }
      } catch (e) {
        // Owner check failed, continue anyway
      }

      const gasOverrides = provider ? await getEip1559GasOverrides(provider) : {};
      const tx = await contract.enableTrading(gasOverrides);
      await tx.wait();
      await refetch();
      alert("Trading enabled successfully!");
    } catch (error: unknown) {
      console.error("Error enabling trading:", error);

      const anyErr = error as { message?: string; data?: { message?: string }; code?: number };
      const raw = typeof anyErr?.message === "string" ? anyErr.message : String(error);

      let errorMessage = "Failed to enable trading";
      if (raw.includes("gas tip") || raw.includes("below minimum") || raw.toLowerCase().includes("priority fee")) {
        errorMessage =
          "This network requires a higher priority fee than MetaMask suggested. Try again—the app now bumps tip/fees. You can also raise “Max priority fee” under MetaMask Advanced.";
      } else if (raw.includes("already enabled") || anyErr?.data?.message?.includes?.("already enabled")) {
        errorMessage = "Trading is already enabled";
      } else if (raw.includes("onlyOwner") || anyErr?.data?.message?.includes?.("onlyOwner")) {
        errorMessage = "Only the contract owner can enable trading";
      } else if (anyErr?.code === -32603) {
        errorMessage =
          "Transaction failed (RPC -32603). If you are the owner and trading is off, try again; otherwise check the console.";
      }

      alert(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleBlacklist = async (blacklist: boolean) => {
    try {
      setLoading(true);
      const contract = getContract("Token");
      if (!contract) throw new Error("Contract not found");

      const gasOverrides = provider ? await getEip1559GasOverrides(provider) : {};
      const tx = await contract.setBlacklist(blacklistAddress, blacklist, gasOverrides);
      await tx.wait();
      setBlacklistAddress("");
    } catch (error) {
      console.error("Error updating blacklist:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateParams = async () => {
    try {
      setLoading(true);
      const contract = getContract("Token");
      if (!contract) throw new Error("Contract not found");

      const gasOverrides = provider ? await getEip1559GasOverrides(provider) : {};
      const tx = await contract.updateAntiBotParams(
        params.tradingCooldown,
        parseUnits(params.maxGasPrice, "gwei"),
        params.snipeBlockLimit,
        params.earlyBlockMaxTxPercent,
        gasOverrides,
      );
      await tx.wait();

      setParams({
        tradingCooldown: "",
        maxGasPrice: "",
        snipeBlockLimit: "",
        earlyBlockMaxTxPercent: "",
      });
      await refetch();
    } catch (error) {
      console.error("Error updating anti-bot params:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleParamChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setParams((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  return (
    <Card className="shadow-bottom w-full rounded-2xl font-[Play] text-text-primary">
      <CardHeader>
        <CardTitle className="text-xl sm:text-2xl">Anti-Bot Management</CardTitle>
      </CardHeader>

      <CardContent>
        {/* Status Section */}
        <div className="p-4 bg-card rounded-lg mb-6">
          <div className="flex items-center gap-2 mb-4">
            <div
              className={`w-3 h-3 rounded-full ${
                status?.tradingEnabled ? "bg-green-500" : "bg-red-500"
              }`}
            />
            <p className="text-sm">
              Trading is currently{" "}
              <span className="font-semibold">
                {status?.tradingEnabled ? "Enabled" : "Disabled"}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-gray-500">Trading Cooldown</p>
              <p className="font-semibold">
                {status?.currentParams.tradingCooldown} seconds
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Max Gas Price</p>
              <p className="font-semibold">{status?.currentParams.maxGasPrice} gwei</p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Snipe Block Limit</p>
              <p className="font-semibold">
                {status?.currentParams.snipeBlockLimit} blocks
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500">Early Block Max Tx</p>
              <p className="font-semibold">
                {status?.currentParams.earlyBlockMaxTxPercent}%
              </p>
            </div>
          </div>
        </div>

        {/* Controls Section */}
        <div className="flex flex-col gap-4">
          <Button
            onClick={handleEnableTrading}
            disabled={loading || status?.tradingEnabled}
            className="w-full sm:w-fit"
          >
            Enable Trading
          </Button>

          {/* Blacklist */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
            <Input
              placeholder="Address"
              value={blacklistAddress}
              onChange={(e) => setBlacklistAddress(e.target.value)}
              className="border border-[#777373] rounded-xl w-full sm:flex-1"
            />
            <Button
              onClick={() => handleBlacklist(true)}
              disabled={loading || !blacklistAddress}
              variant="outline"
              className="rounded-xl shadow-custom-bottom w-full sm:w-auto"
            >
              Add to Blacklist
            </Button>
            <Button
              onClick={() => handleBlacklist(false)}
              disabled={loading || !blacklistAddress}
              variant="destructive"
              className="w-full sm:w-auto"
            >
              Remove from Blacklist
            </Button>
          </div>

          {/* Input Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Input
              name="tradingCooldown"
              placeholder="Trading Cooldown (seconds)"
              value={params.tradingCooldown}
              onChange={handleParamChange}
              className="border border-[#777373] rounded-xl"
            />
            <Input
              name="maxGasPrice"
              placeholder="Max Gas Price (gwei)"
              value={params.maxGasPrice}
              onChange={handleParamChange}
              className="border border-[#777373] rounded-xl"
            />
            <Input
              name="snipeBlockLimit"
              placeholder="Snipe Block Limit"
              value={params.snipeBlockLimit}
              onChange={handleParamChange}
              className="border border-[#777373] rounded-xl"
            />
            <Input
              name="earlyBlockMaxTxPercent"
              placeholder="Early Block Max Tx %"
              value={params.earlyBlockMaxTxPercent}
              onChange={handleParamChange}
              className="border border-[#777373] rounded-xl"
            />
          </div>

          {/* Update Button */}
          <Button
            onClick={handleUpdateParams}
            disabled={loading || !Object.values(params).every(Boolean)}
            variant="outline"
            className="rounded-xl shadow-custom-bottom w-full sm:w-fit"
          >
            Update Anti-Bot Parameters
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
