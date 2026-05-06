"use client";

import React from "react";
import Image from "next/image";
import { useEth } from "@/context/EthContext";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { TooltipProvider } from "@radix-ui/react-tooltip";
import {
  contentCreatorBadges,
  validatorBadges,
  specialBadges,
  trustTier,
} from "@/constants/badges-data";

interface Badge {
  badgeType: number;
  active: boolean;
  timestamp: number;
}

interface TrustTierBadge {
  id: number;
  name: string;
  description: string;
  icon: string;
}

// Badge type enum mapping
const BADGE_TYPES = {
  NOVICE_CREATOR: 0,
  EXPERT_CREATOR: 1,
  MASTER_CREATOR: 2,
  TOP_EARNER: 3,
  ACCURACY_MASTER: 4,
  TRUSTED_VALIDATOR: 5,
  PIONEER: 6,
} as const;

export function HomeSidebar({
  contractsInitialized,
}: {
  contractsInitialized: boolean;
}) {
  const { address, getContract } = useEth();
  const [userBadges, setUserBadges] = React.useState<Badge[]>([]);
  const [userReputation, setUserReputation] = React.useState<number>(0);

  React.useEffect(() => {
    const initContracts = async () => {
      if (!address || !contractsInitialized) return;

      try {
        const badgeSystem = getContract("BadgeSystem");
        const staking = getContract("Staking");

        if (!badgeSystem || !staking) {
          console.warn("Contracts not found. They may still be initializing.");
          return;
        }

        // Fetch user badges
        const badges = await badgeSystem.getUserBadges(address);
        setUserBadges(badges.filter((badge: Badge) => badge.active));

        // Fetch user reputation
        const reputation = await staking.reputation(address);
        setUserReputation(Number(reputation));
      } catch (error) {
        console.error("Error fetching user data from contracts:", error);
        // Don't show error toast here as it might be expected during initialization
      }
    };

    initContracts();
  }, [address, getContract, contractsInitialized]);

  // Helper function to check if user has a badge
  const hasBadge = (badgeType: string): boolean => {
    return userBadges.some(
      (badge) =>
        badge.badgeType === BADGE_TYPES[badgeType as keyof typeof BADGE_TYPES]
    );
  };

  // Helper function to get user's trust tier based on reputation
  const getUserTrustTier = (): TrustTierBadge => {
    if (userReputation >= 41) {
      return trustTier[2]; // Gold
    } else if (userReputation >= 21) {
      return trustTier[1]; // Silver
    } else {
      return trustTier[0]; // Bronze
    }
  };

  return (
    <aside className="max-w-[340px] mt-4 ml-4 h-fit hidden lg:flex font-play max-h-dvh overflow-y-auto flex-col bg-card text-card-foreground rounded-2xl py-4 px-4 overflow-hidden">
      <h2 className="text-lg mb-2 text-[#2C88FA] font-bold text-center">
        XValid
      </h2>
      {/* Profile */}
      <div className="flex flex-col items-center space-y-1">
        {/* Profile Image with Verified Badge */}
        {/* <div className="relative">
          <Image
            src="/profileimg.png"
            alt="Tom David"
            width={100}
            height={100}
            className="rounded-full border"
          />
          <Image
            src="/profileverified.png"
            alt="verified"
            width={30}
            height={30}
            className="absolute bottom-1 right-0"
          />
        </div> */}
        <span className="text-text-primary font-bold text-base">
          {address
            ? `${address.slice(0, 6)}...${address.slice(-4)}`
            : "Not Connected"}
        </span>
      </div>

      {/* Achievement Badges Section */}
      <div className="mt-4">
        <h3 className="text-text-secondary text-sm font-bold mb-2">
          Achievement Badges
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {/* Content Creator Badges */}
          <div className="col-span-2">
            <h4 className="text-xs font-semibold text-text-secondary mb-1">
              Content Creator
            </h4>
            <div className="flex items-center gap-2">
              {contentCreatorBadges.map((badge) => (
                <TooltipProvider key={badge.id}>
                  <Tooltip>
                    <TooltipTrigger>
                      <div
                        className={`relative ${
                          !hasBadge(badge.name.toUpperCase().replace(" ", "_"))
                            ? "opacity-30"
                            : ""
                        }`}
                      >
                        <Image
                          src={badge.icon}
                          alt={badge.name}
                          width={64}
                          height={64}
                          className="object-contain rounded-full"
                        />
                      </div>
                    </TooltipTrigger>
                    <TooltipContent className="bg-background text-text-primary">
                      <span className="text-xs">
                        {badge.description}
                        {!hasBadge(
                          badge.name.toUpperCase().replace(" ", "_")
                        ) && " (Not earned yet)"}
                      </span>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              ))}
            </div>
          </div>

          {/* Validator Badges */}
          <div className="col-span-2">
            <h4 className="text-xs font-semibold text-text-secondary mb-1 mt-2">
              Validator
            </h4>
            <div className="flex items-center gap-2">
              {validatorBadges.map((badge) => (
                <TooltipProvider key={badge.id}>
                  <Tooltip>
                    <TooltipTrigger>
                      <div
                        className={`relative ${
                          !hasBadge(badge.name.toUpperCase().replace(" ", "_"))
                            ? "opacity-30"
                            : ""
                        }`}
                      >
                        <Image
                          src={badge.icon}
                          alt={badge.name}
                          width={64}
                          height={64}
                          className="object-contain rounded-full"
                        />
                      </div>
                    </TooltipTrigger>
                    <TooltipContent className="bg-background text-text-primary">
                      <span className="text-xs">
                        {badge.description}
                        {!hasBadge(
                          badge.name.toUpperCase().replace(" ", "_")
                        ) && " (Not earned yet)"}
                      </span>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              ))}
            </div>
          </div>

          {/* Special Badges */}
          <div className="col-span-2">
            <h4 className="text-xs font-semibold text-text-secondary mb-1 mt-2">
              Special
            </h4>
            <div className="flex items-center gap-2">
              {specialBadges.map((badge) => (
                <TooltipProvider key={badge.id}>
                  <Tooltip>
                    <TooltipTrigger>
                      <div
                        className={`relative ${
                          !hasBadge(badge.name.toUpperCase().replace(" ", "_"))
                            ? "opacity-30"
                            : ""
                        }`}
                      >
                        <Image
                          src={badge.icon}
                          alt={badge.name}
                          width={64}
                          height={64}
                          className="object-contain rounded-full"
                        />
                      </div>
                    </TooltipTrigger>
                    <TooltipContent className="bg-background text-text-primary">
                      <span className="text-xs">
                        {badge.description}
                        {!hasBadge(
                          badge.name.toUpperCase().replace(" ", "_")
                        ) && " (Not earned yet)"}
                      </span>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              ))}
            </div>
          </div>

          {/* Trust Tier */}
          <div className="col-span-2">
            <h4 className="text-xs font-semibold text-text-secondary mb-1 mt-2">
              Trust Tier
            </h4>
            <div className="flex items-center gap-2">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Image
                      src={getUserTrustTier().icon}
                      alt={getUserTrustTier().name}
                      width={64}
                      height={64}
                      className="object-contain rounded-full"
                    />
                  </TooltipTrigger>
                  <TooltipContent className="bg-background text-text-primary">
                    <span className="text-xs">
                      {getUserTrustTier().description} (Current:{" "}
                      {userReputation})
                    </span>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
