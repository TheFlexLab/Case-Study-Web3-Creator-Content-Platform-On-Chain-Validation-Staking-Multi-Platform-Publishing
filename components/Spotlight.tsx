import { useEth } from "@/context/EthContext";
import { ethers } from "ethers";
import { useEffect, useState } from "react";

export default function Spotlight({ contractsInitialized }: { contractsInitialized: boolean }) {
  const { address, getContract } = useEth();

  const [topValidator, setTopValidator] = useState<{ address: string; reputation: string } | null>(
    null,
  );
  const [topCreator, setTopCreator] = useState<{
    address: string;
    approvedCount: string;
    totalReward: string;
  } | null>(null);

  async function getTopValidator() {
    try {
      const stakingContract = getContract("Staking");
      if (!stakingContract) throw new Error("Staking contract not found.");
      const [validatorAddress, reputation] = await stakingContract.getTopValidator();

      setTopValidator({
        address: validatorAddress,
        reputation: ethers.formatUnits(reputation, 0),
      });
    } catch (err) {
      console.error("Failed to fetch top validator:", err);
    }
  }

  async function getTopContentCreator() {
    try {
      const contentValidationContract = getContract("ContentValidation");
      if (!contentValidationContract) throw new Error("ContentValidation contract not found.");
      const [creatorAddress, approvedCount, totalReward] =
        await contentValidationContract.getTopContentCreator();

      setTopCreator({
        address: creatorAddress,
        approvedCount: approvedCount.toString(),
        totalReward: ethers.formatEther(totalReward),
      });
    } catch (err) {
      console.error("Failed to fetch top content creator:", err);
    }
  }

  useEffect(() => {
    if (!address || !contractsInitialized) return;

    const fetchSpotlightData = async () => {
      await getTopValidator();
      await getTopContentCreator();
    };

    fetchSpotlightData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, contractsInitialized]);

  return (
    <div className="max-w-5xl mx-auto pb-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Top Validator */}
        <div className="rounded-2xl border bg-gradient-to-br from-blue-50 via-white to-purple-50 dark:from-zinc-800 dark:to-zinc-900 p-6 shadow-lg transition-transform hover:scale-[1.02]">
          <div className="flex items-center gap-3 mb-4">
            <div className="text-3xl">🔐</div>
            <h3 className="text-xl font-bold text-blue-700 dark:text-blue-400">Top Validator</h3>
          </div>
          {topValidator ? (
            <div className="space-y-2 text-sm text-zinc-800 dark:text-zinc-200">
              <p>
                <span className="font-semibold">Address:</span>{" "}
                <span className="text-blue-600 break-all dark:text-blue-300">
                  {topValidator.address}
                </span>
              </p>
              <p>
                <span className="font-semibold">Reputation:</span> {topValidator.reputation} / 100
              </p>
            </div>
          ) : (
            <p className="text-gray-400 italic">Fetching validator spotlight...</p>
          )}
        </div>

        {/* Top Content Creator */}
        <div className="rounded-2xl border bg-gradient-to-br from-green-50 via-white to-yellow-50 dark:from-zinc-800 dark:to-zinc-900 p-6 shadow-lg transition-transform hover:scale-[1.02]">
          <div className="flex items-center gap-3 mb-4">
            <div className="text-3xl">📝</div>
            <h3 className="text-xl font-bold text-green-700 dark:text-green-400">
              Top Content Creator
            </h3>
          </div>
          {topCreator ? (
            <div className="space-y-2 text-sm text-zinc-800 dark:text-zinc-200">
              <p>
                <span className="font-semibold">Address:</span>{" "}
                <span className="text-green-600 break-all dark:text-green-300">
                  {topCreator.address}
                </span>
              </p>
              <p>
                <span className="font-semibold">Approved Posts:</span> {topCreator.approvedCount}
              </p>
              <p>
                <span className="font-semibold">Total Earned:</span> {topCreator.totalReward} Tokens
              </p>
            </div>
          ) : (
            <p className="text-gray-400 italic">Fetching creator spotlight...</p>
          )}
        </div>
      </div>
    </div>
  );
}
