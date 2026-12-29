"use client";

import { useState } from "react";
import { Loader2, Printer } from "lucide-react";
import { getToken } from "@/lib/auth-storage";
import { printAuthQrSmall } from "@/lib/print-qr-labels";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type QrSmallPrintButtonProps = {
  imageSrc: string | null | undefined;
  caption?: string | null;
  className?: string;
  /** دکمهٔ فقط آیکن */
  iconOnly?: boolean;
  disabled?: boolean;
};

export function QrSmallPrintButton({
  imageSrc,
  caption,
  className,
  iconOnly = false,
  disabled = false,
}: QrSmallPrintButtonProps) {
  const [busy, setBusy] = useState(false);

  async function handlePrint() {
    if (!imageSrc || busy) return;
    const token = getToken();
    if (!token) return;
    setBusy(true);
    try {
      await printAuthQrSmall(
        [{ imageSrc, caption: caption?.trim() || null }],
        token,
      );
    } finally {
      setBusy(false);
    }
  }

  if (!imageSrc) return null;

  return (
    <Button
      type="button"
      size={iconOnly ? "icon-sm" : "xs"}
      variant="outline"
      className={cn(iconOnly ? "" : "gap-1", className)}
      disabled={disabled || busy}
      title="چاپ برچسب کوچک"
      aria-label="چاپ برچسب کوچک"
      onClick={() => void handlePrint()}
    >
      {busy ? (
        <Loader2 className={cn("animate-spin", iconOnly ? "size-4" : "size-3")} />
      ) : (
        <Printer className={iconOnly ? "size-4" : "size-3"} />
      )}
      {iconOnly ? null : busy ? "…" : "چاپ کوچک"}
    </Button>
  );
}