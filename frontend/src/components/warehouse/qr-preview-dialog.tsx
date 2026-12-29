"use client";

import Link from "next/link";
import { useState } from "react";
import { Expand, Loader2, Printer, RefreshCw } from "lucide-react";
import { getToken } from "@/lib/auth-storage";
import { printAuthQrImages, printAuthQrSmall } from "@/lib/print-qr-labels";
import { addToPrintQueue } from "@/lib/qr-print-queue";
import { AuthImage } from "@/components/ui/auth-image";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type QrPreviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageSrc: string | null;
  title?: string;
  subtitle?: string | null;
  qrCode?: string | null;
  queueLabel?: string | null;
  onRefresh?: () => void | Promise<void>;
  refreshing?: boolean;
};

export function QrPreviewDialog({
  open,
  onOpenChange,
  imageSrc,
  title = "برچسب QR",
  subtitle,
  qrCode,
  queueLabel,
  onRefresh,
  refreshing = false,
}: QrPreviewDialogProps) {
  const [printing, setPrinting] = useState(false);
  const [printError, setPrintError] = useState<string | null>(null);
  const [queued, setQueued] = useState(false);

  const captionText = queueLabel?.trim() || title;

  async function handlePrint() {
    if (!imageSrc) return;
    const token = getToken();
    if (!token) {
      setPrintError("وارد حساب نشده‌اید.");
      return;
    }
    setPrinting(true);
    setPrintError(null);
    try {
      await printAuthQrImages(
        [{ imageSrc, caption: captionText }],
        token,
      );
    } catch {
      setPrintError("چاپ ناموفق بود — تصویر QR را بروزرسانی کنید.");
    } finally {
      setPrinting(false);
    }
  }

  async function handlePrintSmall() {
    if (!imageSrc) return;
    const token = getToken();
    if (!token) {
      setPrintError("وارد حساب نشده‌اید.");
      return;
    }
    setPrinting(true);
    setPrintError(null);
    try {
      await printAuthQrSmall(
        [{ imageSrc, caption: captionText }],
        token,
      );
    } catch {
      setPrintError("چاپ ناموفق بود — تصویر QR را بروزرسانی کنید.");
    } finally {
      setPrinting(false);
    }
  }

  function handleQueue() {
    if (!imageSrc || !qrCode) return;
    addToPrintQueue({
      code: qrCode,
      imageUrl: imageSrc,
      label: queueLabel ?? title,
    });
    setQueued(true);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          setPrintError(null);
          setQueued(false);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent className="w-[min(calc(100%-1.5rem),22rem)]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {subtitle ?? "برای اسکن راحت‌تر، دوربین را روی مرکز QR بگیرید."}
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-3 bg-[#fffaf5] p-5">
          {imageSrc ? (
            <AuthImage
              src={imageSrc}
              alt="QR"
              className="aspect-square w-full max-w-[18rem] rounded-lg border-2 border-[#3d2a1f]/15 bg-white p-2 shadow-sm"
            />
          ) : null}
          <p className="text-center text-xs text-muted-foreground">
            لوگوی اذربون داخل کد است — نور کافی و فاصلهٔ حدود ۲۰ سانتی‌متر
          </p>

          {imageSrc ? (
            <div className="flex w-full flex-col gap-2">
              <Button
                type="button"
                className="h-11 w-full"
                disabled={printing || refreshing}
                onClick={() => void handlePrint()}
              >
                {printing ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Printer className="size-4" />
                )}
                {printing ? "آماده‌سازی چاپ…" : "چاپ برچسب (A4)"}
              </Button>
              <Button
                type="button"
                variant="secondary"
                className="h-10 w-full"
                disabled={printing || refreshing}
                onClick={() => void handlePrintSmall()}
              >
                <Printer className="size-4" />
                چاپ کوچک (۳۵mm)
              </Button>
              {qrCode ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-10 w-full"
                    disabled={queued}
                    onClick={handleQueue}
                  >
                    {queued ? "در صف چاپ است" : "افزودن به صف چاپ A4"}
                  </Button>
                  {queued ? (
                    <Link
                      href="/dashboard/warehouse/print-queue"
                      className={cn(buttonVariants({ variant: "link" }), "text-xs")}
                    >
                      باز کردن صف چاپ
                    </Link>
                  ) : null}
                </>
              ) : null}
              {printError ? (
                <p className="text-center text-xs text-destructive">{printError}</p>
              ) : null}
            </div>
          ) : null}

          {onRefresh ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full"
              disabled={refreshing || printing}
              onClick={() => void onRefresh()}
            >
              <RefreshCw className={cn("size-4", refreshing && "animate-spin")} />
              {refreshing ? "در حال ساخت…" : "بروزرسانی تصویر (لوگو + لینک)"}
            </Button>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}

type QrThumbnailButtonProps = {
  imageSrc: string;
  alt: string;
  className?: string;
  onOpen: () => void;
};

export function QrThumbnailButton({
  imageSrc,
  alt,
  className,
  onOpen,
}: QrThumbnailButtonProps) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(
        "group relative shrink-0 overflow-hidden rounded-xl border border-border bg-[#fffaf5] p-1 transition hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      aria-label="بزرگ‌نمایی QR"
    >
      <AuthImage
        src={imageSrc}
        alt={alt}
        className="aspect-square size-full min-h-[5rem] min-w-[5rem] object-contain"
      />
      <span className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-0.5 bg-gradient-to-t from-black/50 to-transparent py-1 text-[0.6rem] text-white opacity-0 transition group-hover:opacity-100 group-active:opacity-100">
        <Expand className="size-3" />
        بزرگ
      </span>
    </button>
  );
}