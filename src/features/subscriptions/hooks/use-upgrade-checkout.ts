"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";

import { authClient } from "@/lib/auth-client";

/** Opens the Polar checkout for the Pro plan. */
export const useUpgradeCheckout = () => {
  const [isPending, setIsPending] = useState(false);

  const startCheckout = useCallback(async () => {
    setIsPending(true);
    const result = await authClient.checkout({ slug: "pro" });

    if (result.error) {
      toast.error(result.error.message ?? "Checkout failed");
      setIsPending(false);
      return;
    }

    if (result.data?.url && !result.data.redirect) {
      window.location.href = result.data.url;
    }
  }, []);

  return { startCheckout, isPending };
};
