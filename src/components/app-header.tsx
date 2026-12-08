"use client";

import Link from "next/link";
import { Fragment } from "react";
import { usePathname } from "next/navigation";

import {
  usePageBreadcrumbState,
  type PageCrumb,
} from "@/components/page-breadcrumbs";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

const sections = [
  { prefix: "/workflows", label: "Workflows" },
  { prefix: "/credentials", label: "Credentials" },
  { prefix: "/executions", label: "Executions" },
  { prefix: "/schedules", label: "Schedules" },
  { prefix: "/usage", label: "Usage" },
] as const;

const crumbsFromPath = (pathname: string): PageCrumb[] => {
  const section = sections.find(
    (item) => pathname === item.prefix || pathname.startsWith(`${item.prefix}/`),
  );

  if (!section) {
    return [{ label: "Nodebase" }];
  }

  return [{ label: section.label }];
};

export const AppHeader = () => {
  const pathname = usePathname();
  const { crumbs } = usePageBreadcrumbState();
  const items = crumbs ?? crumbsFromPath(pathname);

  return (
    <header className="flex h-12 shrink-0 items-center border-b bg-background pr-3 pl-2">
      <SidebarTrigger size="icon-lg" />
      <Separator orientation="vertical" className="mr-3 ml-2 self-stretch" />
      <Breadcrumb>
        <BreadcrumbList className="text-sm">
          {items.map((item, index) => {
            const isLast = index === items.length - 1;

            return (
              <Fragment key={`${item.label}-${index}`}>
                {index > 0 ? <BreadcrumbSeparator /> : null}
                <BreadcrumbItem>
                  {isLast || !item.href ? (
                    <BreadcrumbPage className="font-medium">
                      {item.label}
                    </BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <Link href={item.href}>{item.label}</Link>
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>
    </header>
  );
};

export default AppHeader;
