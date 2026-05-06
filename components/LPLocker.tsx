"use client";

import React, { useState, useEffect } from "react";
import { useEth } from "@/context/EthContext";
import { Card, CardTitle, CardHeader, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatEther } from "@/utils/contract";
import { parseEther } from "@/utils/contract";
import { LockIcon, UnlockIcon, TimerIcon, CoinsIcon, CalendarIcon } from "lucide-react";
import { Label } from "./ui/label";

interface LockInfo {
  amount: string;
  isLocked: boolean;
  timeRemaining: string;
  lockTime: string;
  unlockTime: string;
}

export default function LPLocker() {
  const { getContract } = useEth();
  const [lockInfo, setLockInfo] = useState<LockInfo | null>(null);
  const [amount, setAmount] = useState("");
  const [duration, setDuration] = useState("30"); // Default 30 days
  const [loading, setLoading] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  const fetchLockInfo = async () => {
    try {
      const liquidityPool = getContract("LiquidityPool");
      if (!liquidityPool) return;

      const info = await liquidityPool.getLockInfo();
      setLockInfo({
        amount: info.amount.toString(),
        isLocked: info.isLocked,
        timeRemaining: info.timeRemaining.toString(),
        lockTime: info.lockTime.toString(),
        unlockTime: info.unlockTime.toString(),
      });
    } catch (error) {
      console.error("Error fetching lock info:", error);
    }
  };

  useEffect(() => {
    fetchLockInfo();
    // Refresh every 60 seconds
    const interval = setInterval(fetchLockInfo, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleLock = async () => {
    try {
      setLoading(true);
      const liquidityPool = getContract("LiquidityPool");
      if (!liquidityPool) return;

      const durationInSeconds = BigInt(parseInt(duration) * 24 * 60 * 60);
      const tx = await liquidityPool.lockLiquidity(parseEther(amount), durationInSeconds);
      await tx.wait();
      await fetchLockInfo();
    } catch (error) {
      console.error("Error locking LP:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUnlock = async () => {
    try {
      setUnlocking(true);
      const liquidityPool = getContract("LiquidityPool");
      if (!liquidityPool) return;

      const tx = await liquidityPool.unlockLP();
      await tx.wait();
      await fetchLockInfo();
    } catch (error) {
      console.error("Error unlocking LP:", error);
    } finally {
      setUnlocking(false);
    }
  };

  const formatTimeRemaining = (seconds: string) => {
    const totalSeconds = parseInt(seconds);
    if (totalSeconds <= 0) return "Ready to unlock";
    const days = Math.floor(totalSeconds / (24 * 60 * 60));
    const hours = Math.floor((totalSeconds % (24 * 60 * 60)) / (60 * 60));
    return `${days}d ${hours}h`;
  };

  const formatDate = (timestamp: string) => {
    if (!timestamp || timestamp === "0") return "-";
    return new Date(parseInt(timestamp) * 1000).toLocaleDateString();
  };

  const canUnlock = lockInfo?.isLocked && parseInt(lockInfo.timeRemaining) <= 0;

  return (
    <Card className="shadow-bottom w-full h-fit rounded-2xl font-[Play] text-text-primary">
      <CardHeader>
        <CardTitle>LP Locker</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          {lockInfo && (
            <span
              className={`px-3 py-1 rounded-full text-sm font-medium flex items-center gap-2 ${
                lockInfo.isLocked
                  ? canUnlock
                    ? "bg-blue-500/10 text-blue-500"
                    : "bg-green-500/10 text-green-500"
                  : "bg-yellow-500/10 text-yellow-500"
              }`}
            >
              {lockInfo.isLocked ? (
                canUnlock ? (
                  <>
                    <UnlockIcon className="w-4 h-4" />
                    Ready to Unlock
                  </>
                ) : (
                  <>
                    <LockIcon className="w-4 h-4" />
                    Locked
                  </>
                )
              ) : (
                <>
                  <UnlockIcon className="w-4 h-4" />
                  Unlocked
                </>
              )}
            </span>
          )}
        </div>

        {/* Lock Status */}
        {lockInfo && lockInfo.isLocked && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 rounded-xl p-4 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-text-secondary mb-2">
                  <CoinsIcon className="w-4 h-4" />
                  <span>Amount Locked</span>
                </div>
                <p className="text-lg font-bold">{formatEther(lockInfo.amount)} Tokens</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-text-secondary mb-2">
                  <TimerIcon className="w-4 h-4" />
                  <span>Time Remaining</span>
                </div>
                <p className="text-lg font-bold">
                  {formatTimeRemaining(lockInfo.timeRemaining)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white/5 rounded-xl p-4 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-text-secondary mb-2">
                  <CalendarIcon className="w-4 h-4" />
                  <span>Lock Date</span>
                </div>
                <p className="text-lg font-bold">{formatDate(lockInfo.lockTime)}</p>
              </div>
              <div className="bg-white/5 rounded-xl p-4 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-text-secondary mb-2">
                  <CalendarIcon className="w-4 h-4" />
                  <span>Unlock Date</span>
                </div>
                <p className="text-lg font-bold">{formatDate(lockInfo.unlockTime)}</p>
              </div>
            </div>

            {canUnlock && (
              <Button
                onClick={handleUnlock}
                disabled={unlocking}
                className="w-full bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 h-11 mt-2"
              >
                {unlocking ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/20 border-t-white"></div>
                    Unlocking...
                  </div>
                ) : (
                  <div className="flex items-center gap-2 justify-center">
                    <UnlockIcon className="w-4 h-4" />
                    Unlock LP
                  </div>
                )}
              </Button>
            )}
          </div>
        )}

        {/* Lock Form */}
        {!lockInfo?.isLocked && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label className="text-sm text-text-secondary">Amount to Lock</Label>
              <Input
                type="number"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                min="0"
                className="border border-[#777373] rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm text-text-secondary">Lock Duration (days)</Label>
              <Input
                type="number"
                placeholder="Minimum 30 days"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                min="30"
                className="border border-[#777373] rounded-xl"
              />
              <p className="text-xs text-text-secondary mt-1">
                Minimum lock period is 30 days
              </p>
            </div>
            <Button
              onClick={handleLock}
              disabled={loading || !amount || parseInt(duration) < 30}
              variant="outline"
              className="w-full rounded-xl shadow-custom-bottom"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-2 border-white/20 border-t-white"></div>
                  Locking...
                </div>
              ) : (
                <div className="flex items-center gap-2 justify-center">
                  <LockIcon className="w-4 h-4" />
                  Lock LP
                </div>
              )}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
