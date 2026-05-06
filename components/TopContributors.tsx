// import { useEth } from "@/context/EthContext";
// import { ethers } from "ethers";
// import { useEffect, useState } from "react";

// export default function TopContributors({
//   contractsInitialized,
// }: {
//   contractsInitialized: boolean;
// }) {
//   const { address, getContract } = useEth();

//   const [topContributors, setTopContributors] = useState<
//     { address: string; index: number }[] | null
//   >(null);

//   async function getTopContributors() {
//     try {
//       const contributorRankingContract = getContract("ContributorRanking");
//       if (!contributorRankingContract) throw new Error("ContributorRanking contract not found.");

//       const isMonthly = false;
//       const limit = 5;

//       const currentWeek = Math.floor(Date.now() / 1000 / (7 * 24 * 60 * 60));
//       const weekOrMonthId = currentWeek;

//       // const currentMonth = Math.floor(Date.now() / 1000 / (30 * 24 * 60 * 60));

//       const contributors: string[] = await contributorRankingContract.getTopContributors(
//         weekOrMonthId,
//         isMonthly,
//         limit,
//       );

//       // Filter out the zero address
//       const valid = contributors.filter((addr) => addr !== ethers.ZeroAddress);

//       const formatted = valid.map((addr: string, index: number) => ({
//         address: addr,
//         index,
//       }));

//       setTopContributors(formatted);
//     } catch (err) {
//       console.error("Failed to fetch top contributors:", err);
//     }
//   }

//   // async function getAllCreators() {
//   //   try {
//   //     const contributorRankingContract = getContract("ContributorRanking");
//   //     if (!contributorRankingContract) throw new Error("ContributorRanking contract not found.");

//   //     const creators = await contributorRankingContract.getAllCreators();
//   //     const formatted = creators.map((addr: string) => addr);

//   //     console.log("creators", formatted);
//   //   } catch (err) {
//   //     console.error("Failed to fetch top contributors:", err);
//   //   }
//   // }

//   useEffect(() => {
//     if (!address || !contractsInitialized) return;

//     const fetchSpotlightData = async () => {
//       await getTopContributors();
//       // await getAllCreators();
//     };

//     fetchSpotlightData();
//     // eslint-disable-next-line react-hooks/exhaustive-deps
//   }, [address, contractsInitialized]);

//   return (
//     <div className="max-w-5xl mx-auto pb-4">
//       <div className="p-4 bg-white rounded-lg shadow">
//         <h2 className="text-lg font-semibold mb-2">Top Contributors Leaderboard</h2>
//         {!topContributors ? (
//           <p>Loading...</p>
//         ) : topContributors.length === 0 ? (
//           <p>No contributors found.</p>
//         ) : (
//           <ul className="pl-5 space-y-1">
//             {topContributors.map((contributor) => (
//               <li key={contributor.index} className="text-sm">
//                 {contributor.index + 1}. {contributor.address}
//               </li>
//             ))}
//           </ul>
//         )}
//       </div>
//     </div>
//   );
// }

"use client";

import { useEth } from "@/context/EthContext";
import { ethers } from "ethers";
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";

export default function TopContributors({
  contractsInitialized,
}: {
  contractsInitialized: boolean;
}) {
  const { address, getContract } = useEth();
  const [topContributors, setTopContributors] = useState<
    { address: string; index: number }[] | null
  >(null);

  const fetchContributors = useCallback(async () => {
    try {
      const contract = getContract("ContributorRanking");
      if (!contract) {
        console.warn(
          "ContributorRanking contract not found. Contracts may still be initializing."
        );
        return;
      }

      const isMonthly = false;
      const limit = 5;
      const currentWeek = Math.floor(Date.now() / 1000 / (7 * 24 * 60 * 60));
      const contributors: string[] = await contract.getTopContributors(
        currentWeek,
        isMonthly,
        limit
      );

      const valid = contributors.filter((addr) => addr !== ethers.ZeroAddress);
      const formatted = valid.map((addr, index) => ({ address: addr, index }));
      setTopContributors(formatted);
    } catch (err) {
      console.error("Error fetching contributors", err);
      // Don't show error toast here as it might be expected during initialization
    }
  }, [getContract]);

  useEffect(() => {
    if (!address || !contractsInitialized) return;
    fetchContributors();
  }, [address, contractsInitialized, fetchContributors]);

  return (
    <div className="w-full max-w-md mx-auto  px-6 py-6 bg-card text-card-foreground rounded-2xl overflow-hidden font-play">
      {/* Search Bar */}
      {/* <div className="relative mb-4">
        <input
          type="text"
          placeholder="Search"
          className="w-full px-4 py-2 rounded-full bg-background text-text-secondary sidebar-accent focus:outline-none text-sm"
        />
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="absolute right-3 top-2.5 h-5 w-5 text-gray-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z"
          />
        </svg>
      </div> */}

      {/* Leaderboards */}
      <div className="space-y-2">
        {/* Top Contributors */}
        <div className=" pt-4 pb-4 border-b-2 border-gray-300">
          <div className="flex gap-4">
            {/* Left content: heading + list */}
            <div className="flex-1">
              <h4 className="font-bold text-sm text-text-primary mb-2">
                Top Contributors Leaderboard
              </h4>
              <div className="text-sm text-text-secondary">
                {!topContributors ? (
                  // <p>Loading...</p>
                  <p>No contributors found.</p>
                ) : topContributors.length === 0 ? (
                  <p>No contributors found.</p>
                ) : (
                  <ul className="list-decimal ml-5 space-y-1 break-words">
                    {topContributors.map((contributor) => (
                      <li key={contributor.index} className="break-all">
                        {contributor.address}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            {/* Right image */}
            <div className="w-[60px] flex items-start justify-end">
              <Image
                src="/topcontributors/image2.png"
                alt="icon"
                width={58}
                height={58}
                className="h-full object-contain"
              />
            </div>
          </div>
        </div>

        {/* Top Earners */}
        <div className="pt-4 pb-5 border-b-2 border-gray-300">
          <div className="flex gap-4">
            <div className="flex-1">
              <h4 className="font-bold text-sm text-text-primary mb-2">
                Top Earners Leaderboard
              </h4>
              <div className="text-sm text-text-secondary">
                <ul className="list-decimal ml-5 break-words space-y-1">
                  <li className="break-all">0x2FB31a256482vhd...POT452 --- 5.0 ETH</li>
                </ul>
              </div>
            </div>

            <div className="w-16 flex items-start justify-end">
              <Image
                src="/topcontributors/image3.png"
                alt="icon"
                width={64}
                height={64}
                className="size-16 object-contain"
              />
            </div>
          </div>
        </div>

        {/* Validator Reputation */}
        <div className="pt-4 pb-5">
          <div className="flex gap-4">
            <div className="flex-1">
              <h4 className="font-bold text-sm text-text-primary mb-2">
                Validator Reputation Leaderboard
              </h4>
              <div className="text-sm text-text-secondary">
                <ul className="list-decimal ml-5 break-words space-y-1">
                  <li className="break-all">0x2FB31a2UTHE547889KJU425 --- 72 pts</li>
                </ul>
              </div>
            </div>

            <div className="w-16 flex items-start justify-end">
              <Image
                src="/topcontributors/image4.png"
                alt="icon"
                width={64}
                height={64}
                className="size-16 object-contain"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
