import type React from "react";
import { AppSidebar } from "../components/app-sidebar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import Header from "../components/Header";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <Header />
          <main className="min-h-screen">{children}</main>
        </SidebarInset>
      </SidebarProvider>
    </>
  );
}
