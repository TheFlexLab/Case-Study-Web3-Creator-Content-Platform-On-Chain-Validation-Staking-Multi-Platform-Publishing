// import React from "react";
// import { useEth } from "@/context/EthContext";
// import { Card, CardTitle, CardHeader, CardContent } from "@/components/ui/card";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import { parseEther, formatEther } from "ethers";

// export default function TokenLimits() {
//   const { getContract } = useEth();
//   const [maxWallet, setMaxWallet] = React.useState("");
//   const [maxTx, setMaxTx] = React.useState("");
//   const [exemptAddress, setExemptAddress] = React.useState("");
//   const [loading, setLoading] = React.useState(false);
//   const [limits, setLimits] = React.useState({
//     maxWalletAmount: "0",
//     maxTransactionAmount: "0",
//   });

//   const fetchCurrentLimits = async () => {
//     try {
//       const contract = getContract("Token");
//       if (!contract) return;

//       const [maxWalletAmt, maxTxAmt] = await Promise.all([
//         contract.maxWalletAmount(),
//         contract.maxTransactionAmount(),
//       ]);

//       setLimits({
//         maxWalletAmount: formatEther(maxWalletAmt),
//         maxTransactionAmount: formatEther(maxTxAmt),
//       });
//     } catch (error) {
//       console.error("Error fetching limits:", error);
//     }
//   };

//   React.useEffect(() => {
//     fetchCurrentLimits();
//   }, []);

//   const handleUpdateMaxWallet = async () => {
//     try {
//       setLoading(true);
//       const contract = getContract("Token");
//       if (!contract) throw new Error("Contract not found");

//       const tx = await contract.setMaxWalletAmount(parseEther(maxWallet));
//       await tx.wait();
//       setMaxWallet("");
//       await fetchCurrentLimits();
//     } catch (error) {
//       console.error("Error updating max wallet:", error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleUpdateMaxTx = async () => {
//     try {
//       setLoading(true);
//       const contract = getContract("Token");
//       if (!contract) throw new Error("Contract not found");

//       const tx = await contract.setMaxTransactionAmount(parseEther(maxTx));
//       await tx.wait();
//       setMaxTx("");
//       await fetchCurrentLimits();
//     } catch (error) {
//       console.error("Error updating max transaction:", error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handleSetExempt = async (exempt: boolean) => {
//     try {
//       setLoading(true);
//       const contract = getContract("Token");
//       if (!contract) throw new Error("Contract not found");

//       const tx = await contract.setExemptFromLimits(exemptAddress, exempt);
//       await tx.wait();
//       setExemptAddress("");
//     } catch (error) {
//       console.error("Error setting exempt status:", error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <Card className="shadow-bottom w-full h-fit rounded-2xl font-[Play] text-text-primary">
//       <CardHeader>
//         <CardTitle>Token Limits Management</CardTitle>
//       </CardHeader>
//       <CardContent>
//         <div className="grid grid-cols-2 gap-4 p-4 bg-gray-50 rounded-lg">
//           <div>
//             <p className="text-sm text-gray-500">Current Max Wallet</p>
//             <p className="text-lg font-semibold">
//               {limits.maxWalletAmount} tokens
//             </p>
//           </div>
//           <div>
//             <p className="text-sm text-gray-500">Current Max Transaction</p>
//             <p className="text-lg font-semibold">
//               {limits.maxTransactionAmount} tokens
//             </p>
//           </div>
//         </div>

//         <div className="flex flex-col gap-2">
//           <div className="flex gap-2">
//             <Input
//               placeholder="Max Wallet Amount"
//               value={maxWallet}
//               onChange={(e) => setMaxWallet(e.target.value)}
//               className="border border-[#777373] rounded-xl"
//             />
//             <Button
//               onClick={handleUpdateMaxWallet}
//               disabled={loading || !maxWallet}
//             >
//               Update Max Wallet
//             </Button>
//           </div>

//           <div className="flex gap-2">
//             <Input
//               placeholder="Max Transaction Amount"
//               value={maxTx}
//               onChange={(e) => setMaxTx(e.target.value)}
//               className="border border-[#777373] rounded-xl"
//             />
//             <Button onClick={handleUpdateMaxTx} disabled={loading || !maxTx}>
//               Update Max Tx
//             </Button>
//           </div>

//           <div className="flex gap-2">
//             <Input
//               placeholder="Address"
//               value={exemptAddress}
//               onChange={(e) => setExemptAddress(e.target.value)}
//               className="border border-[#777373] rounded-xl"
//             />
//             <Button
//               onClick={() => handleSetExempt(true)}
//               disabled={loading || !exemptAddress}
//               variant="outline"
//               className="rounded-xl shadow-custom-bottom"
//             >
//               Add Exempt
//             </Button>
//             <Button
//               onClick={() => handleSetExempt(false)}
//               disabled={loading || !exemptAddress}
//               variant="destructive"
//             >
//               Remove Exempt
//             </Button>
//           </div>
//         </div>
//       </CardContent>
//     </Card>
//   );
// }

"use client";

import React from "react";
import { useEth } from "@/context/EthContext";
import { Card, CardTitle, CardHeader, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseEther, formatEther } from "@/utils/contract";

export default function TokenLimits() {
  const { getContract } = useEth();
  const [maxWallet, setMaxWallet] = React.useState("");
  const [maxTx, setMaxTx] = React.useState("");
  const [exemptAddress, setExemptAddress] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [limits, setLimits] = React.useState({
    maxWalletAmount: "0",
    maxTransactionAmount: "0",
  });

  const fetchCurrentLimits = async () => {
    try {
      const contract = getContract("Token");
      if (!contract) return;

      const [maxWalletAmt, maxTxAmt] = await Promise.all([
        contract.maxWalletAmount(),
        contract.maxTransactionAmount(),
      ]);

      setLimits({
        maxWalletAmount: formatEther(maxWalletAmt),
        maxTransactionAmount: formatEther(maxTxAmt),
      });
    } catch (error) {
      console.error("Error fetching limits:", error);
    }
  };

  React.useEffect(() => {
    fetchCurrentLimits();
  }, []);

  const handleUpdateMaxWallet = async () => {
    try {
      setLoading(true);
      const contract = getContract("Token");
      if (!contract) throw new Error("Contract not found");

      const tx = await contract.setMaxWalletAmount(parseEther(maxWallet));
      await tx.wait();
      setMaxWallet("");
      await fetchCurrentLimits();
    } catch (error) {
      console.error("Error updating max wallet:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateMaxTx = async () => {
    try {
      setLoading(true);
      const contract = getContract("Token");
      if (!contract) throw new Error("Contract not found");

      const tx = await contract.setMaxTransactionAmount(parseEther(maxTx));
      await tx.wait();
      setMaxTx("");
      await fetchCurrentLimits();
    } catch (error) {
      console.error("Error updating max transaction:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSetExempt = async (exempt: boolean) => {
    try {
      setLoading(true);
      const contract = getContract("Token");
      if (!contract) throw new Error("Contract not found");

      const tx = await contract.setExemptFromLimits(exemptAddress, exempt);
      await tx.wait();
      setExemptAddress("");
    } catch (error) {
      console.error("Error setting exempt status:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="shadow-bottom w-full rounded-2xl font-[Play] text-text-primary">
      <CardHeader>
        <CardTitle className="text-xl sm:text-2xl">Token Limits Management</CardTitle>
      </CardHeader>

      <CardContent>
        {/* Current Limits */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-card rounded-lg mb-6">
          <div>
            <p className="text-sm text-gray-500">Current Max Wallet</p>
            <p className="text-lg font-semibold break-words">
              {limits.maxWalletAmount} tokens
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Current Max Transaction</p>
            <p className="text-lg font-semibold break-words">
              {limits.maxTransactionAmount} tokens
            </p>
          </div>
        </div>

        {/* Max Wallet Input */}
        <div className="flex flex-col sm:flex-row gap-2 mb-4">
          <Input
            placeholder="Max Wallet Amount"
            value={maxWallet}
            onChange={(e) => setMaxWallet(e.target.value)}
            className="border border-[#777373] rounded-xl w-full"
          />
          <Button
            onClick={handleUpdateMaxWallet}
            disabled={loading || !maxWallet}
            className="w-full sm:w-auto"
          >
            Update Max Wallet
          </Button>
        </div>

        {/* Max Tx Input */}
        <div className="flex flex-col sm:flex-row gap-2 mb-4">
          <Input
            placeholder="Max Transaction Amount"
            value={maxTx}
            onChange={(e) => setMaxTx(e.target.value)}
            className="border border-[#777373] rounded-xl w-full"
          />
          <Button
            onClick={handleUpdateMaxTx}
            disabled={loading || !maxTx}
            className="w-full sm:w-auto"
          >
            Update Max Tx
          </Button>
        </div>

        {/* Exempt Input */}
        <div className="flex flex-col lg:flex-row gap-2">
          <Input
            placeholder="Address"
            value={exemptAddress}
            onChange={(e) => setExemptAddress(e.target.value)}
            className="border border-[#777373] rounded-xl w-full"
          />
          <Button
            onClick={() => handleSetExempt(true)}
            disabled={loading || !exemptAddress}
            variant="outline"
            className="rounded-xl shadow-custom-bottom w-full lg:w-auto"
          >
            Add Exempt
          </Button>
          <Button
            onClick={() => handleSetExempt(false)}
            disabled={loading || !exemptAddress}
            variant="destructive"
            className="w-full lg:w-auto"
          >
            Remove Exempt
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
