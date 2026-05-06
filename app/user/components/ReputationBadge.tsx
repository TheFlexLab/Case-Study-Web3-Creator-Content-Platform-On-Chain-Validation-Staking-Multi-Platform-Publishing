import { Badge } from "lucide-react";

const ReputationBadge = ({ rep }: { rep: number }) => {
  // Determine the tier based on reputation
  //   const getTier = () => {
  //     if (rep >= 70) return "Tier 1 - Trusted Validator";
  //     if (rep >= 50) return "Tier 2 - Standard Validator";
  //     return "Tier 3 - Low Reputation";
  //   };

  // Get the corresponding tier label
  //   const tier = getTier();

  // Apply styles based on the tier
  const getTier = () => {
    if (rep >= 70)
      return { class: "text-green-500", text: "Tier 1 - Trusted Validator" };
    if (rep >= 50)
      return { class: "text-yellow-500", text: "Tier 2 - Standard Validator" };
    return { class: "text-red-500", text: "Tier 3 - Low Reputation" };
  };

  const tier = getTier();

  return (
    <div
      className={`relative flex items-center justify-center w-6 h-6 sm:w-7 sm:h-7 rounded-full`}
    >
      <Badge className={`absolute w-full h-full ${tier.class}`} />
      <p className={`relative text-xs sm:text-sm font-semibold ${tier.class}`}>
        {rep}
      </p>
    </div>
  );
};

export default ReputationBadge;
