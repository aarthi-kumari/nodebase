import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/app-sidebar"


const Layout = ({children}:{children: React.ReactNode}) => {
    return (
        <SidebarProvider
            style={{ "--sidebar-width": "13rem" } as React.CSSProperties}
        >
            <AppSidebar />
            <SidebarInset className="flex h-svh min-h-0 flex-1 flex-col overflow-hidden bg-accent/20">
            {children}
            </SidebarInset>
        </SidebarProvider>

    );
};

export default Layout;