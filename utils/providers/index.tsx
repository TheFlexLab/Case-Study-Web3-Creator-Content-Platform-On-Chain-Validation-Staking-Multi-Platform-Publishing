import { EthProvider } from "@/context/EthContext";
import { ReactQueryProvider } from "./react-query-provider";
import { WagmiProviderWrapper } from "@/components/providers/WagmiProvider";
// import { ReduxProvider } from "./redux-proivder";
// import { ThemeProvider } from "./theme-provider";

export const AppProvider = ({ children }: { children: React.ReactNode }) => {
  return (
    // <ReduxProvider>
    <WagmiProviderWrapper>
      <ReactQueryProvider>
        {/* <ThemeProvider> */}
        <EthProvider>
          <>{children}</>
        </EthProvider>
        {/* </ThemeProvider> */}
      </ReactQueryProvider>
    </WagmiProviderWrapper>
    // </ReduxProvider>
  );
};
