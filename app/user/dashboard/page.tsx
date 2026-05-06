"use client";

import React from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useEth } from "@/context/EthContext";
import { formatEther, toEther } from "@/utils/contract";
import { OWNER_ADDRESS } from "@/contracts/addresses";
import TokenAbi from "@/contracts/Token.json";
import StackingAbi from "@/contracts/Staking.json";
import ReserveFundAbi from "@/contracts/ReserveFund.json";
import LiquidityPoolAbi from "@/contracts/LiquidityPool.json";
import PlatformRewardsAbi from "@/contracts/PlatformRewards.json";
import ProjectOperationAbi from "@/contracts/ProjectOperations.json";
import ContentValidationAbi from "@/contracts/ContentValidation.json";
import ContributorRanking from "@/contracts/ContributorRanking.json";
import StakeTokens from "@/components/StakeTokens";
import GeneralStaker from "@/components/GeneralStaker";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import Image from "next/image";
import { CheckIcon, XIcon } from "lucide-react";
import { ethers } from "ethers";

export default function AdminDashboard() {
  const queryClient = useQueryClient();
  const { address, initializeContracts, getContract } = useEth();
  const [loading, setLoading] = React.useState(false);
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
      ]).then(() => {
        setContractsInitialized(true);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address]);

  const fetchBalance = async () => {
    const contract = getContract("Token");
    const stackingContract = getContract("Staking");
    if (!stackingContract || !contract) {
      throw new Error("Contracts not found.");
    }
    const balance = await contract.balanceOf(address);
    const ownerBalance = await contract.balanceOf(OWNER_ADDRESS);
    const isValidator = await stackingContract.isUserValidator(address);
    const stakedAmountResp = await stackingContract.validators(address);
    const rewardResp = await stackingContract.getReward(address);
    const reputation = await stackingContract.getReputation(address);
    const generalStaker = await stackingContract.generalStakers(address);
    const platformRewardsBalance = await contract.balanceOf(
      PlatformRewardsAbi.address
    );
    const liquidityPoolBalance = await contract.balanceOf(
      LiquidityPoolAbi.address
    );
    const projectOperationsBalance = await contract.balanceOf(
      ProjectOperationAbi.address
    );
    const reserveFundBalance = await contract.balanceOf(ReserveFundAbi.address);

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
    queryFn: () => fetchBalance(),
    enabled: !!address && contractsInitialized,
  });

  const claimReward = async () => {
    const stackingContract = getContract("Staking");
    if (!stackingContract) {
      toast.warning("Smart contracts not found.");
      return;
    }
    try {
      setLoading(true);
      const tx = await stackingContract.claimRewards();
      await tx.wait();
      if (tx) {
        queryClient.invalidateQueries({ queryKey: ["balances", address] });
        toast.success("Rewards claimed successfully");
      }
    } catch (error) {
      console.error("Reward claim failed:", error);
      toast.error("Reward claim failed. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  const claimGeneralRewards = async () => {
    try {
      const stakingContract = getContract("Staking");
      if (!stakingContract) {
        toast.warning("Smart contracts not found.");
        return;
      }
      const tx = await stakingContract.claimRewardsAsGeneralUser();
      await tx.wait();
      if (tx) {
        queryClient.invalidateQueries({ queryKey: ["balances", address] });
        toast.success("Rewards claimed successfully");
      }
    } catch (error) {
      console.error("Claiming rewards failed", error);
    }
  };

  async function isUserTopContributor(userAddress: string): Promise<boolean> {
    try {
      const contributorRankingContract = getContract("ContributorRanking");
      if (!contributorRankingContract) throw new Error("Contract not found.");
      const isMonthly = false;
      const limit = 5;
      const currentWeek = Math.floor(Date.now() / 1000 / (7 * 24 * 60 * 60));
      const weekOrMonthId = currentWeek;
      const topContributors: string[] =
        await contributorRankingContract.getTopContributors(
          weekOrMonthId,
          isMonthly,
          limit
        );
      // Filter zero addresses
      const valid = topContributors.filter(
        (addr) => addr !== ethers.ZeroAddress
      );
      return valid.some(
        (addr) => addr.toLowerCase() === userAddress.toLowerCase()
      );
    } catch (err) {
      console.error("Error checking top contributor:", err);
      return false;
    }
  }

  const { data: isTopContributor } = useQuery({
    queryKey: ["isTopContributor", address],
    queryFn: () => isUserTopContributor(address),
    enabled: !!address && contractsInitialized,
  });

  return (
    <div className="p-2 sm:p-4 flex flex-col items-center justify-center font-play text-text-primary">
      {address && (
        <div className="space-y-4 w-full max-w-8xl">
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            <Card className="w-full rounded-2xl min-h-12 border-0 shadow-bottom overflow-hidden">
              <div className="flex flex-col sm:flex-row justify-evenly  items-center h-full px-2 sm:px-4 py-2 sm:py-0 text-xs sm:text-base font-[Play] text-text-primary text-center font-bold gap-2 sm:gap-0">
                <p className="rounded-md px-3 text-text-secondary py-3 flex items-center gap-1 text-sm">
                  <span>Supply</span>
                  <b className="text-text-primary">
                    {formatEther(data?.contractBalance || "0")}
                  </b>{" "}
                  <span className="hidden sm:inline">Tokens</span>
                </p>
                <p className="flex items-center text-text-secondary gap-1 text-xs sm:text-sm whitespace-nowrap">
                  <span>Balance</span>
                  <b className="text-text-primary">
                    {formatEther(data?.balance || "0")}
                  </b>{" "}
                  <span className="hidden sm:inline">Tokens</span>
                </p>
                <p className="flex items-center gap-1 text-xs sm:text-sm whitespace-nowrap">
                  <span className="text-text-secondary">Your Reputation</span>
                </p>
                <div className="flex items-center gap-2 text-xs sm:text-sm whitespace-nowrap">
                  <Image
                    src="/carsportsharp.png"
                    alt="Carspor Icon"
                    width={20}
                    height={20}
                    className="w-4 h-4 sm:w-5 sm:h-5"
                  />
                  <span className="text-text-secondary font-bold text-center sm:text-left">
                    {isTopContributor
                      ? "You're a top contributor!"
                      : "Not in top contributors this week."}
                  </span>
                </div>
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 h-full text-xs sm:text-sm items-center justify-between">
            <Card className="rounded-2xl p-2 sm:p-4 flex flex-col gap-1 sm:gap-2 border-0 shadow-bottom w-full">
              <p className="text-text-secondary text-xs sm:text-sm">
                Platform Rewards
              </p>
              <h1 className="text-sm sm:text-lg text-text-primary">
                <b>
                  {formatEther(
                    data?.contractBalances.platformRewardsBalance || "0"
                  )}{" "}
                  <span className="hidden sm:inline">Tokens</span>
                </b>
              </h1>
            </Card>

            <Card className="rounded-2xl p-2 sm:p-4 flex flex-col gap-1 sm:gap-2 border-0 shadow-bottom w-full">
              <p className="text-text-secondary text-xs sm:text-sm">
                Liquidity Pool
              </p>
              <h1 className="text-sm sm:text-lg text-text-primary">
                <b>
                  {formatEther(
                    data?.contractBalances.liquidityPoolBalance || "0"
                  )}{" "}
                  <span className="hidden sm:inline">Tokens</span>
                </b>
              </h1>
            </Card>

            <Card className="rounded-2xl p-2 sm:p-4 flex flex-col gap-1 sm:gap-2 border-0 shadow-bottom w-full">
              <p className="text-text-secondary text-xs sm:text-sm">
                Project Operations
              </p>
              <h1 className="text-sm sm:text-lg text-text-primary">
                <b>
                  {formatEther(
                    data?.contractBalances.projectOperationsBalance || "0"
                  )}{" "}
                  <span className="hidden sm:inline">Tokens</span>
                </b>
              </h1>
            </Card>

            <Card className="rounded-2xl p-2 sm:p-4 flex flex-col gap-1 sm:gap-2 border-0 shadow-bottom w-full">
              <p className="text-text-secondary text-xs sm:text-sm">
                Reserve Funds
              </p>
              <h1 className="text-sm sm:text-lg text-text-primary">
                <b>
                  {formatEther(
                    data?.contractBalances.reserveFundBalance || "0"
                  )}{" "}
                  <span className="hidden sm:inline">Tokens</span>
                </b>
              </h1>
            </Card>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2 sm:gap-4 w-full">
            <Card className="rounded-2xl flex-1 p-3 sm:p-4 flex flex-col gap-2 border-0 shadow-bottom h-fit">
              <p
                className={`inline-flex w-fit items-center gap-1 px-2 py-1 text-xs font-medium rounded-full 
                ${
                  data?.isUserValidator
                    ? "bg-green-100 text-green-700"
                    : "bg-[#FFAAAA] text-[#940000]"
                }`}
              >
                {data?.isUserValidator ? (
                  <>
                    <CheckIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                    Validator
                  </>
                ) : (
                  <>
                    <XIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                    Not a validator
                  </>
                )}
              </p>
              <div>
                <p className="text-text-secondary text-xs sm:text-sm">
                  You have staked
                </p>
                <p className="text-text-primary text-sm sm:text-base">
                  <b>
                    {toEther(data?.stakedAmount || "0")}{" "}
                    <span className="hidden sm:inline">Tokens</span>
                  </b>
                </p>
              </div>
              <div>
                <p className="text-text-secondary text-xs sm:text-sm">
                  Your Staked Reward
                </p>
                <p className="text-text-primary text-sm sm:text-base">
                  <b>
                    {toEther(data?.reward || "0")}{" "}
                    <span className="hidden sm:inline">Tokens</span>
                  </b>
                </p>
              </div>
              <Button
                variant={"outline"}
                size={"sm"}
                className="w-full h-10 sm:h-12 font-bold text-sm sm:text-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.25)] text-text-primary"
                onClick={claimReward}
                disabled={loading}
              >
                {loading ? "Processing..." : "Claim Reward"}
              </Button>
            </Card>
            <Card className="rounded-2xl flex-1 p-3 sm:p-4 flex flex-col gap-2 border-0 shadow-bottom h-fit">
              <div>
                <p className="text-text-secondary text-xs sm:text-sm">
                  Your General staked
                </p>
                <p className="text-text-primary text-sm sm:text-base">
                  <b>
                    {toEther(data?.generalStaker.stakedAmount || "0")}{" "}
                    <span className="hidden sm:inline">Tokens</span>
                  </b>
                </p>
              </div>
              <div>
                <p className="text-text-secondary text-xs sm:text-sm">
                  Your General staked Reward
                </p>
                <p className="text-text-primary text-sm sm:text-base">
                  <b>
                    {toEther(data?.generalStaker.reward || "0")}{" "}
                    <span className="hidden sm:inline">Tokens</span>
                  </b>
                </p>
              </div>
              <Button
                variant={"outline"}
                size={"sm"}
                className="w-full h-10 sm:h-12 font-bold text-sm sm:text-lg shadow-[0_4px_6px_-1px_rgba(0,0,0,0.25)] text-text-primary"
                onClick={claimGeneralRewards}
              >
                Claim Passive Rewards
              </Button>
            </Card>
            <div className="flex-1 h-fit">
              <StakeTokens />
            </div>
            <div className="flex-1 h-fit">
              <GeneralStaker />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
