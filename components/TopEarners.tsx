import { ethers } from "ethers";
import { useEth } from "@/context/EthContext";
import { useEffect, useState } from "react";

export default function TopEarners({ contractsInitialized }: { contractsInitialized: boolean }) {
  const { address, getContract } = useEth();

  const [topEarners, setTopEarners] = useState<{ address: string; earnings: string }[] | null>(
    null,
  );

  async function getTopEarners() {
    try {
      const contentValidationContract = getContract("ContentValidation");
      if (!contentValidationContract) throw new Error("ContentValidation contract not found.");

      const limit = 5;

      const [addresses, earnings]: [string[], ethers.BigNumberish[]] =
        await contentValidationContract.getTopEarnersWithAmounts(limit);

      const valid = addresses
        .map((addr, i) => ({ address: addr, earnings: earnings[i] }))
        .filter((entry) => entry.address !== ethers.ZeroAddress);

      const formatted = valid.map((entry) => ({
        address: entry.address,
        earnings: ethers.formatEther(entry.earnings), // format to readable ETH
      }));

      setTopEarners(formatted);
    } catch (err) {
      console.error("Failed to fetch top earners:", err);
    }
  }

  useEffect(() => {
    if (!address || !contractsInitialized) return;

    const fetchTopEarners = async () => {
      await getTopEarners();
    };

    fetchTopEarners();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, contractsInitialized]);

  return (
    <div className="max-w-5xl mx-auto pb-4">
      <div className="p-4 bg-white rounded-lg shadow">
        <h2 className="text-lg font-semibold mb-2">Top Earners Leaderboard</h2>
        {!topEarners ? (
          <p>Loading...</p>
        ) : topEarners.length === 0 ? (
          <p>No earner found.</p>
        ) : (
          <ul className="pl-5 space-y-1">
            {topEarners.map((contributor, index) => (
              <li key={contributor.address} className="text-sm">
                {index + 1}. {contributor.address} —{" "}
                <span className="text-gray-600">{contributor.earnings} ETH</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
