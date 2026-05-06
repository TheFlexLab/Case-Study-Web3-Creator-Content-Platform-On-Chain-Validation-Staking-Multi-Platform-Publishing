import { ethers } from "ethers";
import detectEthereumProvider from "@metamask/detect-provider";

// Define a custom type for the MetaMask provider
interface MetaMaskProvider extends ethers.BrowserProvider {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  isMetaMask?: boolean;
}

// Helper function to check if MetaMask is available and ready
export const checkMetaMaskAvailability = async (): Promise<{
  available: boolean;
  message?: string;
}> => {
  if (typeof window === "undefined") {
    return { available: false, message: "Not in browser environment" };
  }

  const provider = (await detectEthereumProvider()) as MetaMaskProvider | null;

  if (!provider) {
    return {
      available: false,
      message: "MetaMask not detected. Please install MetaMask extension.",
    };
  }

  if (!provider.isMetaMask) {
    return {
      available: false,
      message: "Another Ethereum wallet is detected. Please use MetaMask.",
    };
  }

  return { available: true };
};

// Connect to MetaMask and get the provider and signer
export const connectMetaMask = async (): Promise<{
  provider: ethers.BrowserProvider;
  signer: ethers.Signer;
}> => {
  try {
    // Check MetaMask availability first
    const availability = await checkMetaMaskAvailability();
    if (!availability.available) {
      throw new Error(availability.message || "MetaMask is not available");
    }

    const provider =
      (await detectEthereumProvider()) as MetaMaskProvider | null;

    if (!provider) {
      throw new Error(
        "MetaMask not detected. Please install MetaMask extension."
      );
    }

    // Verify it's actually MetaMask
    if (!provider.isMetaMask) {
      throw new Error(
        "Another Ethereum wallet is detected. Please use MetaMask."
      );
    }

    // First, check if accounts are already connected
    let accounts: string[] = [];
    try {
      accounts = (await provider.request({
        method: "eth_accounts",
      })) as string[];
    } catch (error) {
      // If eth_accounts fails, we'll try requesting accounts
      console.warn("Failed to get existing accounts:", error);
    }

    // If no accounts are connected, request access
    if (!accounts || accounts.length === 0) {
      try {
        accounts = (await provider.request({
          method: "eth_requestAccounts",
        })) as string[];
      } catch (requestError: any) {
        if (requestError.code === 4001) {
          throw new Error(
            "Please connect to MetaMask. The request was rejected."
          );
        } else if (requestError.code === -32002) {
          // Request is pending - poll multiple times to check if user approved
          console.log(
            "Request pending, waiting for user approval in MetaMask..."
          );

          // Poll for accounts up to 10 times (10 seconds total)
          let attempts = 0;
          const maxAttempts = 10;
          const pollInterval = 1000; // 1 second

          while (attempts < maxAttempts) {
            await new Promise((resolve) => setTimeout(resolve, pollInterval));
            attempts++;

            try {
              accounts = (await provider.request({
                method: "eth_accounts",
              })) as string[];

              if (accounts && accounts.length > 0) {
                console.log("Connection approved!");
                break; // Success! Accounts are now available
              }
            } catch (checkError) {
              // Continue polling
              console.log(`Polling attempt ${attempts}/${maxAttempts}...`);
            }
          }

          // If still no accounts after polling, throw error with helpful message
          if (!accounts || accounts.length === 0) {
            throw new Error(
              "MetaMask connection request is pending. Please check your MetaMask extension (click the MetaMask icon in your browser toolbar), look for a pending connection notification, approve it, and try connecting again."
            );
          }
        } else {
          throw new Error(
            `Failed to request accounts: ${
              requestError.message || requestError
            }`
          );
        }
      }
    }

    // Verify we have accounts
    if (!accounts || accounts.length === 0) {
      throw new Error(
        "No accounts found. Please connect an account in MetaMask."
      );
    }

    const ethersProvider = new ethers.BrowserProvider(provider);
    const signer = await ethersProvider.getSigner();

    return { provider: ethersProvider, signer };
  } catch (error: any) {
    // Re-throw with better context if it's not already a proper Error
    if (error instanceof Error) {
      throw error;
    } else {
      throw new Error(
        `MetaMask connection failed: ${error?.message || String(error)}`
      );
    }
  }
};

// Get the user's Ethereum address
export const getAddress = async (signer: ethers.Signer): Promise<string> => {
  return await signer.getAddress();
};

// Get the network ID
export const getNetworkId = async (
  provider: ethers.BrowserProvider
): Promise<bigint> => {
  return (await provider.getNetwork()).chainId;
};

// Switch to Polygon Amoy testnet
export const switchToPolygonAmoy = async (): Promise<void> => {
  try {
    const provider =
      (await detectEthereumProvider()) as MetaMaskProvider | null;
    if (!provider) {
      throw new Error(
        "MetaMask not detected. Please install MetaMask extension."
      );
    }

    const polygonAmoyNetwork = {
      chainId: "0x13882", // 80002 in hex
      chainName: "Polygon Amoy Testnet",
      nativeCurrency: {
        name: "MATIC",
        symbol: "MATIC",
        decimals: 18,
      },
      rpcUrls: ["https://rpc-amoy.polygon.technology"],
      blockExplorerUrls: ["https://amoy.polygonscan.com"],
    };

    try {
      // Try to switch to the network
      await provider.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: polygonAmoyNetwork.chainId }],
      });
    } catch (switchError: any) {
      // If the network doesn't exist, add it
      if (switchError.code === 4902) {
        try {
          await provider.request({
            method: "wallet_addEthereumChain",
            params: [polygonAmoyNetwork],
          });
        } catch (addError: any) {
          if (addError.code === 4001) {
            throw new Error(
              "Please approve adding Polygon Amoy network in MetaMask."
            );
          }
          throw new Error(
            `Failed to add Polygon Amoy network: ${
              addError.message || addError
            }`
          );
        }
      } else if (switchError.code === 4001) {
        throw new Error(
          "Please approve switching to Polygon Amoy network in MetaMask."
        );
      } else {
        throw new Error(
          `Failed to switch to Polygon Amoy: ${
            switchError.message || switchError
          }`
        );
      }
    }
  } catch (error: any) {
    // Re-throw with better context if it's not already a proper Error
    if (error instanceof Error) {
      throw error;
    } else {
      throw new Error(
        `Network switch failed: ${error?.message || String(error)}`
      );
    }
  }
};
