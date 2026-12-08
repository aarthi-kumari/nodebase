import AppHeader from "@/components/app-header";
import { PageBreadcrumbProvider } from "@/components/page-breadcrumbs";

const Layout = ({ children }: { children: React.ReactNode }) => {
  return (
    <PageBreadcrumbProvider>
      <AppHeader />
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">{children}</main>
    </PageBreadcrumbProvider>
  );
};

export default Layout;