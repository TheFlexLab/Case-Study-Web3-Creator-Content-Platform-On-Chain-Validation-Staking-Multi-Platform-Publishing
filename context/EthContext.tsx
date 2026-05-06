"use client";
import {
  createContext,
  useContext,
  useState,
  ReactNode,
  useCallback,
  useEffect,
} from "react";
import type { BrowserProvider, Signer, Contract, InterfaceAbi } from "ethers";
// Wagmi imports - will be uncommented after package installation
// import { useAccount, useConnect, useDisconnect, useBalance, useSwitchChain, useChainId } from 'wagmi';
// import { injected } from 'wagmi/connectors';

type EthContextType = {
  provider: BrowserProvider | null;
  signer: Signer | null;
  address: string;
  polBalance: string;
  contracts: Record<string, Contract>;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  isConnected: boolean;
  isConnecting: boolean;
  chainId: number;
  switchToPolygonAmoy: () => Promise<void>;
  initializeContracts: (
    contractsArray: {
      name: string;
      address: string;
      abi: InterfaceAbi;
    }[]
  ) => Promise<void>;
  getContract: (name: string) => Contract | null;
};

// Create the context
const EthContext = createContext<EthContextType | undefined>(undefined);

// Create the provider component
export const EthProvider = ({ children }: { children: ReactNode }) => {
  const [provider, setProvider] = useState<BrowserProvider | null>(null);
  const [signer, setSigner] = useState<Signer | null>(null);
  const [address, setAddress] = useState<string>("");
  const [polBalance, setPolBalance] = useState<string>("0");
  const [contracts, setContracts] = useState<Record<string, Contract>>({});
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [chainId, setChainId] = useState<number>(0);

  // Helper function to restore wallet connection from existing MetaMask accounts
  const restoreWalletConnection = useCallback(async () => {
    try {
      // Check if MetaMask is available
      if (typeof window === "undefined" || !window.ethereum) {
        return;
      }

      // Use detectEthereumProvider for consistency with the rest of the codebase
      const { default: detectEthereumProvider } = await import(
        "@metamask/detect-provider"
      );
      const provider = await detectEthereumProvider();

      if (!provider) {
        return;
      }

      // Check if accounts are already connected (without requesting permission)
      const accounts = (await provider.request({
        method: "eth_accounts",
      })) as string[];

      // If accounts exist, restore the connection
      if (accounts && accounts.length > 0) {
        const { connectMetaMask, getAddress } = await import("../utils/metamask");
        const { provider: ethersProvider, signer: ethersSigner } =
          await connectMetaMask();
        setProvider(ethersProvider);
        setSigner(ethersSigner);
        const userAddress = await getAddress(ethersSigner);
        setAddress(userAddress);
        setIsConnected(true);

        // Fetch initial POL balance
        const balance = await ethersProvider.getBalance(userAddress);
        const balanceInPol = (Number(balance) / 1e18).toFixed(4);
        setPolBalance(balanceInPol);

        // Get chain ID
        const network = await ethersProvider.getNetwork();
        setChainId(Number(network.chainId));

        console.log("Wallet connection restored:", userAddress);
      }
    } catch (error) {
      // Silently fail on restore - user can manually connect if needed
      console.log("No existing wallet connection found", error);
    }
  }, []);

  // Restore wallet connection on mount
  useEffect(() => {
    restoreWalletConnection();
  }, [restoreWalletConnection]);

  // Temporary implementation - will be replaced with wagmi hooks after package installation
  const connectWallet = useCallback(async () => {
    // Prevent multiple simultaneous connection attempts
    if (isConnecting) {
      console.log("Connection already in progress, please wait...");
      return;
    }

    // If already connected, don't reconnect
    if (isConnected && address) {
      console.log("Wallet already connected:", address);
      return;
    }

    try {
      setIsConnecting(true);

      // Check if MetaMask is available
      if (typeof window === "undefined" || !window.ethereum) {
        throw new Error(
          "MetaMask is not installed. Please install MetaMask to connect your wallet."
        );
      }

      const { connectMetaMask, getAddress } = await import("../utils/metamask");
      const { provider: ethersProvider, signer: ethersSigner } =
        await connectMetaMask();
      setProvider(ethersProvider);
      setSigner(ethersSigner);
      const userAddress = await getAddress(ethersSigner);
      setAddress(userAddress);
      setIsConnected(true);

      // Fetch initial POL balance
      const balance = await ethersProvider.getBalance(userAddress);
      const balanceInPol = (Number(balance) / 1e18).toFixed(4);
      setPolBalance(balanceInPol);

      // Get chain ID
      const network = await ethersProvider.getNetwork();
      setChainId(Number(network.chainId));

      // Check and switch to Polygon Amoy if needed
      if (network.chainId !== BigInt(80002)) {
        console.log("Switching to Polygon Amoy testnet...");
        const { switchToPolygonAmoy } = await import("../utils/metamask");
        await switchToPolygonAmoy();
        setChainId(80002);
      }
    } catch (error: any) {
      // Improved error handling with better error messages
      let errorMessage = "Failed to connect wallet";

      if (error?.message) {
        errorMessage = error.message;
      } else if (error?.code) {
        // Handle MetaMask error codes
        switch (error.code) {
          case 4001:
            errorMessage =
              "Please connect to MetaMask. The request was rejected.";
            break;
          case -32002:
            errorMessage =
              "A request is already pending. Please check MetaMask.";
            break;
          case 4902:
            errorMessage =
              "Network not found. Please add the network manually.";
            break;
          default:
            errorMessage = `Connection error (code: ${error.code})`;
        }
      } else if (typeof error === "string") {
        errorMessage = error;
      } else if (error) {
        // Try to stringify the error object
        try {
          errorMessage = JSON.stringify(error);
        } catch {
          errorMessage = String(error);
        }
      }

      console.error("Error connecting wallet:", {
        message: errorMessage,
        error: error,
        code: error?.code,
        stack: error?.stack,
      });

      // Optionally, you could set an error state here to display to the user
      // setError(errorMessage);
    } finally {
      setIsConnecting(false);
    }
  }, [isConnecting, isConnected, address]);

  const disconnectWallet = useCallback(() => {
    setProvider(null);
    setSigner(null);
    setAddress("");
    setPolBalance("0");
    setIsConnected(false);
    setChainId(0);
  }, []);

  // Listen for account changes (user switches account in MetaMask)
  useEffect(() => {
    if (typeof window === "undefined" || !window.ethereum) {
      return;
    }

    const handleAccountsChanged = async (accounts: string[]) => {
      if (accounts.length === 0) {
        // User disconnected their wallet
        disconnectWallet();
      } else {
        // User switched accounts - reconnect with new account
        await restoreWalletConnection();
      }
    };

    // Listen for account changes
    window.ethereum.on("accountsChanged", handleAccountsChanged);

    // Listen for chain changes
    const handleChainChanged = async () => {
      // Reload to ensure everything is in sync
      await restoreWalletConnection();
    };

    window.ethereum.on("chainChanged", handleChainChanged);

    // Cleanup listeners on unmount
    return () => {
      if (window.ethereum) {
        window.ethereum.removeListener("accountsChanged", handleAccountsChanged);
        window.ethereum.removeListener("chainChanged", handleChainChanged);
      }
    };
  }, [restoreWalletConnection, disconnectWallet]);

  const switchToPolygonAmoy = useCallback(async () => {
    try {
      const { switchToPolygonAmoy } = await import("../utils/metamask");
      await switchToPolygonAmoy();
      setChainId(80002);
    } catch (error) {
      console.error("Error switching to Polygon Amoy:", error);
    }
  }, []);

  // Initialize multiple contracts at once with dynamic imports
  const initializeContracts = useCallback(
    async (
      contractsArray: {
        name: string;
        address: string;
        abi: InterfaceAbi;
      }[]
    ): Promise<void> => {
      try {
        if (!provider) {
          console.error("Ethereum provider is not initialized");
          throw new Error("Ethereum provider is not initialized");
        }

        // Dynamically import ethers to reduce initial bundle size
        const { Contract } = await import("ethers");

        const contractInstances: Record<string, Contract> = {};

        for (const contract of contractsArray) {
          try {
            const contractSigner = signer ?? provider;
            contractInstances[contract.name] = new Contract(
              contract.address,
              contract.abi,
              contractSigner
            );

            // Verify the contract is accessible by calling a simple view function
            // This helps catch issues early
            try {
              const code = await provider.getCode(contract.address);
              if (code === "0x") {
                throw new Error(
                  `Contract not deployed at address ${contract.address}`
                );
              }
              console.log(
                `Contract ${contract.name} verified at ${contract.address}`
              );
            } catch (verifyError) {
              console.error(
                `Contract verification failed for ${contract.name}:`,
                verifyError
              );
              throw verifyError;
            }
          } catch (contractError) {
            console.error(
              `Failed to initialize contract ${contract.name}:`,
              contractError
            );
            throw new Error(
              `Failed to initialize contract ${contract.name}: ${contractError}`
            );
          }
        }

        setContracts((prevContracts) => ({
          ...prevContracts,
          ...contractInstances,
        }));
      } catch (error) {
        console.error("Error initializing contracts:", error);
        throw error; // Re-throw to allow calling code to handle the error
      }
    },
    [provider, signer]
  );

  // Get a contract by name
  const getContract = useCallback(
    (name: string): Contract | null => {
      return contracts[name] || null;
    },
    [contracts]
  );

  return (
    <EthContext.Provider
      value={{
        provider,
        signer,
        address,
        polBalance,
        contracts,
        connectWallet,
        disconnectWallet,
        isConnected,
        isConnecting,
        chainId,
        switchToPolygonAmoy,
        initializeContracts,
        getContract,
      }}
    >
      {children}
    </EthContext.Provider>
  );
};

// Custom hook to use the context
export const useEth = () => {
  const context = useContext(EthContext);
  if (context === undefined) {
    throw new Error("useEth must be used within an EthProvider");
  }
  return context;
};
