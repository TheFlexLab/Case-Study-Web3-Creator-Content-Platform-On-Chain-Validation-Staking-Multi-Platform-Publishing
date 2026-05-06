// Wagmi configuration for Polygon Amoy network
// This file will work once wagmi packages are installed

// Define the Polygon Amoy chain configuration
export const polygonAmoyConfig = {
  id: 80002,
  name: "Polygon Amoy Testnet",
  nativeCurrency: {
    decimals: 18,
    name: "MATIC",
    symbol: "MATIC",
  },
  rpcUrls: {
    default: {
      http: ["https://rpc-amoy.polygon.technology"],
    },
    public: {
      http: ["https://rpc-amoy.polygon.technology"],
    },
  },
  blockExplorers: {
    default: {
      name: "PolygonScan",
      url: "https://amoy.polygonscan.com",
    },
  },
  testnet: true,
} as const;

// Temporary export - will be replaced with actual wagmi config after package installation
export const config = null as any;
