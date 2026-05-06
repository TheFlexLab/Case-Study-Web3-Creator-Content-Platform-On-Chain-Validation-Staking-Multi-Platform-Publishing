import { ethers } from "ethers";
import { useEth } from "@/context/EthContext";
import { useEffect, useState } from "react";

export default function ValidatorReputations({
  contractsInitialized,
}: {
  contractsInitialized: boolean;
}) {
  const { address, getContract } = useEth();

  const [topValidators, setTopValidators] = useState<{ address: string; score: number }[] | null>(
    null,
  );

  async function getTopValidators() {
    try {
      const contentValidationContract = getContract("ContentValidation");
      if (!contentValidationContract) throw new Error("ContentValidation contract not found.");

      const limit = 5;
      const [addresses, scores]: [string[], ethers.BigNumberish[]] =
        await contentValidationContract.getTopValidators(limit);

      const valid = addresses
        .map((addr, i) => ({
          address: addr,
          score: Number(scores[i]),
        }))
        .filter((entry) => entry.address !== ethers.ZeroAddress);

      setTopValidators(valid);
    } catch (err) {
      console.error("Failed to fetch top validators:", err);
    }
  }

  useEffect(() => {
    if (!address || !contractsInitialized) return;

    getTopValidators();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, contractsInitialized]);

  return (
    <div className="max-w-5xl mx-auto pb-4">
      <div className="p-4 bg-white rounded-lg shadow">
        <h2 className="text-lg font-semibold mb-2">Validator Reputation Leaderboard</h2>
        {!topValidators ? (
          <p>Loading...</p>
        ) : topValidators.length === 0 ? (
          <p>No validators found.</p>
        ) : (
          <ul className="pl-5 space-y-1">
            {topValidators.map((validator, index) => (
              <li key={validator.address} className="text-sm">
                {index + 1}. {validator.address} —{" "}
                <span className="text-gray-600">{validator.score} pts</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
