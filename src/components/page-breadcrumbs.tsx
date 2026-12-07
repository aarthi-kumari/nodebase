"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type PageCrumb = {
  label: string;
  href?: string;
};

type PageBreadcrumbContextValue = {
  crumbs: PageCrumb[] | null;
  setCrumbs: (crumbs: PageCrumb[] | null) => void;
};

const PageBreadcrumbContext =
  createContext<PageBreadcrumbContextValue | null>(null);

export const PageBreadcrumbProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const [crumbs, setCrumbs] = useState<PageCrumb[] | null>(null);
  const value = useMemo(() => ({ crumbs, setCrumbs }), [crumbs]);

  return (
    <PageBreadcrumbContext.Provider value={value}>
      {children}
    </PageBreadcrumbContext.Provider>
  );
};

export const usePageBreadcrumbState = () => {
  const context = useContext(PageBreadcrumbContext);

  if (!context) {
    throw new Error(
      "usePageBreadcrumbState must be used within a PageBreadcrumbProvider.",
    );
  }

  return context;
};

export const usePageBreadcrumbs = (crumbs: PageCrumb[]) => {
  const { setCrumbs } = usePageBreadcrumbState();
  const serialized = JSON.stringify(crumbs);

  useEffect(() => {
    setCrumbs(JSON.parse(serialized) as PageCrumb[]);
    return () => setCrumbs(null);
  }, [serialized, setCrumbs]);
};
