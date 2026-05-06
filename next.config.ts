import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Node.js modules ko external handle karo
      config.externals = config.externals || [];
      config.externals.push({
        "node:crypto": "commonjs crypto",
        "node:fs": "commonjs fs",
        "node:path": "commonjs path",
        "node:stream": "commonjs stream",
        stream: "commonjs stream",
      });
    }
    return config;
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "ui-avatars.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "turquoise-gigantic-bison-14.mypinata.cloud",
        pathname: "/**",
      },
    ],
    formats: ["image/webp", "image/avif"],
    minimumCacheTTL: 60,
  },
  // Server external packages
  serverExternalPackages: ["@prisma/client", "ethers", "node-cron"],
  // Optimize bundle size
  experimental: {
    optimizePackageImports: [
      "@radix-ui/react-avatar",
      "@radix-ui/react-dialog",
      "@radix-ui/react-dropdown-menu",
      "@radix-ui/react-label",
      "@radix-ui/react-select",
      "@radix-ui/react-separator",
      "@radix-ui/react-slider",
      "@radix-ui/react-slot",
      "@radix-ui/react-tabs",
      "@radix-ui/react-toggle",
      "@radix-ui/react-tooltip",
      "lucide-react",
    ],
  },
  // Compress static assets
  instrumentationHook: true, // Enable instrumentation hook for cron jobs
  compress: true,
};

export default nextConfig;
