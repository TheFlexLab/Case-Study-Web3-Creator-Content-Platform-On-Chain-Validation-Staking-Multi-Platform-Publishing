"use client";

import React from "react";
import { useEth } from "@/context/EthContext";
import { formatEther } from "@/utils/contract";
import { OWNER_ADDRESS } from "@/contracts/addresses";
import TokenAbi from "@/contracts/Token.json";
import StackingAbi from "@/contracts/Staking.json";
import ReserveFundAbi from "@/contracts/ReserveFund.json";
import LiquidityPoolAbi from "@/contracts/LiquidityPool.json";
import PlatformRewardsAbi from "@/contracts/PlatformRewards.json";
import ProjectOperationAbi from "@/contracts/ProjectOperations.json";
import ContentValidationAbi from "@/contracts/ContentValidation.json";
import LPLockerAbi from "@/contracts/LPLocker.json";
import TokenTransfer from "@/components/TokenTransfer";
import LPLocker from "@/components/LPLocker";
import TokenLimits from "@/components/TokenLimits";
import TokenAntiBot from "@/components/TokenAntiBot";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";

export default function AdminDashboard() {
  const { address, initializeContracts, getContract } = useEth();
  const [contractsInitialized, setContractsInitialized] = React.useState(false);

  React.useEffect(() => {
    if (address) {
      initializeContracts([
        {
          name: "Token",
          address: TokenAbi.address,
          abi: TokenAbi.abi,
        },
        {
          name: "Staking",
          address: StackingAbi.address,
          abi: StackingAbi.abi,
        },
        {
          name: "PlatformRewards",
          address: PlatformRewardsAbi.address,
          abi: PlatformRewardsAbi.abi,
        },
        {
          name: "ContentValidation",
          address: ContentValidationAbi.address,
          abi: ContentValidationAbi.abi,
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
          name: "LPLocker",
          address: LPLockerAbi.address,
          abi: LPLockerAbi.abi,
        },
      ]).then(() => {
        setContractsInitialized(true);
      });
    }
  }, [address, initializeContracts]);

  const fetchBalance = async () => {
    const contract = getContract("Token");
    const stackingContract = getContract("Staking");

    if (!stackingContract || !contract) {
      throw new Error("Contracts not found.");
    }

    const [
      balance,
      ownerBalance,
      isValidator,
      stakedAmountResp,
      rewardResp,
      reputation,
      generalStaker,
      platformRewardsBalance,
      liquidityPoolBalance,
      projectOperationsBalance,
      reserveFundBalance,
    ] = await Promise.all([
      contract.balanceOf(address),
      contract.balanceOf(OWNER_ADDRESS),
      stackingContract.isUserValidator(address),
      stackingContract.validators(address),
      stackingContract.getReward(address),
      stackingContract.getReputation(address),
      stackingContract.generalStakers(address),
      contract.balanceOf(PlatformRewardsAbi.address),
      contract.balanceOf(LiquidityPoolAbi.address),
      contract.balanceOf(ProjectOperationAbi.address),
      contract.balanceOf(ReserveFundAbi.address),
    ]);

    return {
      balance: balance.toString(),
      contractBalance: ownerBalance.toString(),
      isUserValidator: isValidator,
      stakedAmount: stakedAmountResp.stakedAmount.toString(),
      reward: rewardResp.toString(),
      reputation: reputation.toString(),
      generalStaker: {
        stakedAmount: generalStaker.stakedAmount.toString(),
        reward: generalStaker.reward.toString(),
      },
      contractBalances: {
        platformRewardsBalance: platformRewardsBalance.toString(),
        liquidityPoolBalance: liquidityPoolBalance.toString(),
        projectOperationsBalance: projectOperationsBalance.toString(),
        reserveFundBalance: reserveFundBalance.toString(),
      },
    };
  };

  const { data } = useQuery({
    queryKey: ["balances", address],
    queryFn: fetchBalance,
    enabled: !!address && contractsInitialized,
  });

  if (!address) {
    return null;
  }

  return (
    <div className="p-4 flex flex-col items-center justify-center text-text-primary font-play">
      <div className="space-y-4 w-full">
        <div className="flex items-center justify-between gap-4">
          <Card className="w-full rounded-2xl h-12 border-0 shadow-bottom ">
            <div className="flex justify-center items-center gap-4 text-base font-[Play] text-text-secondary h-full">
              <p className="rounded-md px-3 py-2 flex items-center gap-1 text-sm">
                <span className="text-text-secondary">Supply</span>
                <b className="text-text-primary">
                  {formatEther(data?.contractBalance || "0")}
                </b>{" "}
                Tokens
              </p>
              <p className="rounded-md px-3 py-2 flex items-center gap-1 text-sm">
                <span className="text-text-secondary">Balance</span>
                <b className="text-text-primary ">
                  {formatEther(data?.balance || "0")}
                </b>{" "}
                Tokens
              </p>
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
          <Card className="rounded-2xl p-4 flex flex-col gap-2 border-0 shadow-bottom w-full">
            <p className="text-text-secondary">Platform Rewards</p>
            <h1 className="text-lg text-text-primary">
              <b>
                {formatEther(data?.contractBalances.platformRewardsBalance || "0")} Tokens
              </b>
            </h1>
          </Card>
          <Card className="rounded-2xl p-4 flex flex-col gap-2 border-0 shadow-bottom w-full">
            <p className="text-text-secondary">Liquidity Pool</p>
            <h1 className="text-lg text-text-primary">
              <b>
                {formatEther(data?.contractBalances.liquidityPoolBalance || "0")} Tokens
              </b>
            </h1>
          </Card>
          <Card className="rounded-2xl p-4 flex flex-col gap-2 border-0 shadow-bottom w-full">
            <p className="text-text-secondary">Project Operations</p>
            <h1 className="text-lg text-text-primary">
              <b>
                {formatEther(data?.contractBalances.projectOperationsBalance || "0")}{" "}
                Tokens
              </b>
            </h1>
          </Card>
          <Card className="rounded-2xl p-4 flex flex-col gap-2 border-0 shadow-bottom w-full">
            <p className="text-text-secondary">Reserve Funds</p>
            <h1 className="text-lg text-text-primary">
              <b>
                {formatEther(data?.contractBalances.reserveFundBalance || "0")} Tokens
              </b>
            </h1>
          </Card>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 auto-rows-auto gap-4">
          {/* Token Transfer - full width on mobile/tablet, 2 columns on laptop */}
          <div className="lg:col-span-2">
            <TokenTransfer />
          </div>

          {/* LP Locker - full width mobile/tablet, starts at col 1 row 2 on lg */}
          <div className="lg:col-span-2 lg:col-start-1 lg:row-start-2">
            <LPLocker />
          </div>

          {/* Token Limits - full width on mobile/tablet, spans 3 columns on lg */}
          <div className="lg:col-span-3 lg:col-start-3 lg:row-start-1">
            <TokenLimits />
          </div>

          {/* Token AntiBot - full width on mobile/tablet, positioned in lg */}
          <div className="lg:col-span-3 lg:col-start-3 lg:row-start-2">
            <TokenAntiBot />
          </div>
        </div>
      </div>
    </div>
  );
}
