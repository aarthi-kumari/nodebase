"use client";

import{
    CalendarClockIcon,
    CreditCardIcon,
    FolderOpenIcon,
    GaugeIcon,
    HistoryIcon,
    KeyIcon,
    LogOutIcon,
    StarIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from "@/components/ui/sidebar";
import { authClient } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { useHasActiveSubscription } from "@/features/subscriptions/hooks/use-subscription";
import { useUpgradeCheckout } from "@/features/subscriptions/hooks/use-upgrade-checkout";

const menuItems = [
    {
        title: "MenuItems",
        items: [
            {
                title: "WorkFlows",
                icon: FolderOpenIcon,
                url: "/workflows",
            },
            {
                title: "Credentials",
                icon: KeyIcon,
                url: "/credentials",
            },
            {
                title: "Executions",
                icon: HistoryIcon,
                url: "/executions",
            },
            {
                title: "Schedules",
                icon: CalendarClockIcon,
                url: "/schedules",
            },
            {
                title: "Usage",
                icon: GaugeIcon,
                url: "/usage",
            },
        ],
    }
];

export const AppSidebar = () => {
    const pathname = usePathname();
    const router = useRouter();
    const { hasActiveSubscription, isLoading } = useHasActiveSubscription();
    const { startCheckout, isPending: isCheckoutPending } = useUpgradeCheckout();


    return (
        <Sidebar collapsible="icon">
            <SidebarHeader>
                <Link
                    href="/"
                    prefetch
                    title="Nodebase"
                    className="flex h-10 items-center gap-2 rounded-lg border bg-sidebar-accent/70 px-2 text-sm font-medium hover:bg-sidebar-accent group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-transparent group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:px-0"
                >
                    <Image
                        src="/logos/logo.svg"
                        alt=""
                        width={78}
                        height={32}
                        className="h-4 w-auto shrink-0 group-data-[collapsible=icon]:h-3"
                    />
                    <span className="min-w-0 flex-1 truncate group-data-[collapsible=icon]:hidden">
                        Nodebase
                    </span>
                </Link>
            </SidebarHeader>
            <SidebarContent>
                {menuItems.map((group) => (
                    <SidebarGroup key={group.title}>
                        <SidebarGroupContent>
                            <SidebarMenu>
                            {group.items.map((item) => (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton 
                                    tooltip={item.title}
                                    isActive={
                                        item.url === "/"
                                        ? pathname === "/"
                                        : pathname.startsWith(item.url)
                                    }
                                    asChild
                                    >
                                        <Link href={item.url} prefetch>
                                            <item.icon className="size-4" />
                                            <span>{item.title}</span>
                                        </Link>
                                        
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                ))}
            </SidebarContent>
            <SidebarFooter>
                <SidebarMenu>
                {!hasActiveSubscription && !isLoading && (
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            tooltip="Upgrade to Pro"
                            disabled={isCheckoutPending}
                            onClick={() => void startCheckout()}
                        >
                            <StarIcon className="h-4 w-4" />
                            <span>Upgrade to Pro</span>

                        </SidebarMenuButton>
                    </SidebarMenuItem>
                )}
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            tooltip="Billing portal"
                            onClick={() => authClient.customer.portal()}
                        >
                            <CreditCardIcon className="h-4 w-4" />
                            <span>Billing portal</span>

                        </SidebarMenuButton>
                    </SidebarMenuItem>
                    

                    <SidebarMenuItem>
                        <SidebarMenuButton
                            tooltip="Sign out"
                            variant="destructive"
                            onClick={() => authClient.signOut({
                                fetchOptions: {
                                    onSuccess: () => {
                                        router.push("/login");
                                    },

                                }
                            })}
                        >
                            <LogOutIcon className="h-4 w-4" />
                            <span>Sign out</span>

                        </SidebarMenuButton>
                    </SidebarMenuItem>


                </SidebarMenu>
            </SidebarFooter>

        </Sidebar>
    );
};
