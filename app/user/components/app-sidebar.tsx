"use client";

import * as React from "react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Copy, Youtube } from "lucide-react";

import { cn } from "@/lib/utils";
const navItems = [
  {
    title: "Home",
    url: "/",
    icon: <Home className="w-4 h-4 mr-2 text-text-primary" />,
  },
  {
    title: "Contents",
    url: "/contents",
    icon: <Copy className="w-4 h-4 mr-2 text-text-primary" />,
  },
  {
    title: "Book a Livestream Slot",
    url: "/youtube",
    icon: <Youtube className="w-4 h-4 mr-2 text-text-primary" />,
  },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = React.useState(false);

  return (
    <Sidebar
      {...props}
      className={cn(
        "h-full min-h-screen bg-card text-card-foreground font-play shadow-right rounded-r-xl flex flex-col",
        // collapsed && "w-16"
      )}
    >
      {/* Header */}
      <SidebarHeader className="flex items-center justify-between px-4 py-4 font-play">
        <div className="flex items-center space-x-2">
          {!collapsed && (
            <span className="text-base font-semibold mr-6">
              <span className="text-text-primary">User</span>
              <span className="text-[#2C88FA] ml-2">Dashboard</span>
            </span>
          )}
          <SidebarTrigger
            onClick={() => setCollapsed((prev) => !prev)}
            className="w-5 h-5 text-primary"
          />
        </div>
      </SidebarHeader>
      {/* Main Menu Items */}
      <SidebarContent className="flex flex-col flex-1">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => {
                const isActive = pathname === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      isActive={isActive}
                      className={cn(
                        "flex items-center px-4 py-2 text-sm rounded-md transition-colors",
                        isActive && "bg-[#2C88FA] text-white",
                        !isActive && "hover:bg-[#2C88FA] hover:text-white",
                      )}
                    >
                      {/* <Link
                        href={item.url}
                        className="flex items-center w-full"
                      >
                        <span className="flex-shrink-0">
                          {React.cloneElement(item.icon, {
                            className: "w-4 h-4 text-current",
                          })}
                        </span>
                        {!collapsed && (
                          <span className="ml-2 truncate">{item.title}</span>
                        )}
                      </Link> */}
                      <Link
                        href={item.url}
                        className="flex items-center w-full"
                      >
                        {item.icon}
                        <span
                          className={cn(
                            "ml-2 group-data-[collapsed=true]:hidden text-text-primary",
                            isActive && "text-white",
                            !isActive && "hover:text-white",
                          )}
                        >
                          {item.title}
                        </span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarRail />
    </Sidebar>
  );
}
