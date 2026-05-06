"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";

// Temporary wrapper - will be replaced with actual WagmiProvider after package installation
export function WagmiProviderWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const [queryClient] = useState(() => new QueryClient());

  // For now, just return the children with QueryClientProvider
  // This will be updated once wagmi packages are installed
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}
