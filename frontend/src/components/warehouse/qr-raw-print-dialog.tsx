"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Printer } from "lucide-react";
import type { WarehouseQrItem } from "@/lib/api-warehouse";
import { getToken } from "@/lib/auth-storage";
import {
  fetchImageAsDataUrl,
  printQrLabelsInIframe,
} from "@/lib/print-qr-labels";
import { AuthImage } from "@/components/ui/auth-image";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const SIZE_CLASSES = {
  sm: "h-[35mm] w-[35mm]",
  md: "h-[50mm] w-[50mm]",
  lg: "h-[70mm] w-[70mm]",
} as const;

const COL_CLASSES = {
  2: "grid-cols-2",
  3: "grid-cols-3",
  4: "grid-cols-4",
} as const;

type PrintSize = keyof typeof SIZE_CLASSES;
type PrintCols = keyof typeof COL_CLASSES;

type QrRawPrintDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: WarehouseQrItem[];
};

export function QrRawPrintDialog({
  open,
  onOpenChange,
  items,
}: QrRawPrintDialogProps) {
  const [size, setSize] = useState<PrintSize>("md");
  const [cols, setCols] = useState<PrintCols>(3);
  const [showSizePreview, setShowSizePreview] = useState(true);
  const [preparing, setPreparing] = useState(false);
  const [printReady, setPrintReady] = useState(false);
  const [printError, setPrintError] = useState<string | null>(null);
  const [dataUrls, setDataUrls] = useState<string[]>([]);
  const [calibration, setCalibration] = useState<{
    sm: string;
    md: string;
    lg: string;
  } | null>(null);

  const printable = useMemo(
    () => items.filter((i) => i.status === "raw" && i.imageUrl),
    [items],
  );

  const previewItem = printable[0];

  useEffect(() => {
    if (!open || printable.length === 0) {
      setDataUrls([]);
      setCalibration(null);
      setPrintReady(false);
      setPrintError(null);
      return;
    }

    const token = getToken();
    if (!token) {
      setPrintError("وارد حساب نشده‌اید.");
      return;
    }

    let cancelled = false;
    setPreparing(true);
    setPrintError(null);
    setPrintReady(false);

    void (async () => {
      try {
        const urls = await Promise.all(
          printable.map((item) => fetchImageAsDataUrl(item.imageUrl!, token)),
        );
        if (cancelled) return;
        setDataUrls(urls);
        if (urls[0]) {
          setCalibration({ sm: urls[0], md: urls[0], lg: urls[0] });
        }
        setPrintReady(true);
      } catch {
        if (!cancelled) {
          setPrintError("بارگذاری تصاویر QR برای چاپ ناموفق بود.");
        }
      } finally {
        if (!cancelled) setPreparing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, printable]);

  function print() {
    if (!printReady || dataUrls.length === 0) return;
    printQrLabelsInIframe({
      dataUrls,
      cols,
      size,
      calibration:
        showSizePreview && calibration ? calibration : undefined,
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(94vh,44rem)] w-[min(calc(100%-1rem),36rem)] flex-col gap-0 overflow-hidden">
        <DialogHeader className="shrink-0 text-right">
          <DialogTitle>چاپ برچسب‌های خام</DialogTitle>
          <DialogDescription>
            {printable.length === 0
              ? "برچسب خام با تصویر QR نیست — اول QR بسازید یا «بروزرسانی تصویر» بزنید."
              : `${printable.length} برچسب — اندازه و ستون را انتخاب کنید، سپس چاپ.`}
          </DialogDescription>
        </DialogHeader>

        <div className="qr-print-controls shrink-0 space-y-3 border-b border-border p-4">
          <div className="space-y-2">
            <Label>اندازه هر QR</Label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ["sm", "کوچک ۳۵mm"],
                  ["md", "متوسط ۵۰mm"],
                  ["lg", "بزرگ ۷۰mm"],
                ] as const
              ).map(([id, label]) => (
                <Button
                  key={id}
                  type="button"
                  size="sm"
                  variant={size === id ? "default" : "outline"}
                  onClick={() => setSize(id)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-2">
            <Label>تعداد در هر ردیف</Label>
            <div className="flex flex-wrap gap-2">
              {([2, 3, 4] as const).map((n) => (
                <Button
                  key={n}
                  type="button"
                  size="sm"
                  variant={cols === n ? "default" : "outline"}
                  onClick={() => setCols(n)}
                >
                  {n} تا کنار هم
                </Button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={showSizePreview}
              onChange={(e) => setShowSizePreview(e.target.checked)}
              className="size-4 rounded border-border"
            />
            نمونهٔ سه اندازه در بالای برگه چاپ
          </label>
          {preparing ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" />
              آماده‌سازی تصاویر برای چاپ…
            </p>
          ) : null}
          {printError ? (
            <p className="text-sm text-destructive">{printError}</p>
          ) : null}
          <Button
            type="button"
            className="h-11 w-full"
            disabled={printable.length === 0 || preparing || !printReady}
            onClick={print}
          >
            <Printer className="size-4" />
            چاپ
          </Button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {showSizePreview && previewItem?.imageUrl ? (
            <div className="mb-4 flex flex-row items-end justify-center gap-4 border-b border-dashed border-border pb-4">
              {(["sm", "md", "lg"] as const).map((s) => (
                <SizePreviewSample
                  key={s}
                  src={previewItem.imageUrl!}
                  size={s}
                  label={s === "sm" ? "کوچک" : s === "md" ? "متوسط" : "بزرگ"}
                />
              ))}
            </div>
          ) : null}

          <div
            className={cn(
              "grid justify-items-center gap-3",
              COL_CLASSES[cols],
            )}
          >
            {printable.map((item) => (
              <PrintQrCell
                key={item.id}
                item={item}
                sizeClass={SIZE_CLASSES[size]}
              />
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SizePreviewSample({
  src,
  size,
  label,
}: {
  src: string;
  size: PrintSize;
  label: string;
}) {
  return (
    <div className="flex flex-col items-center gap-1">
      <AuthImage
        src={src}
        alt={label}
        className={cn("object-contain", SIZE_CLASSES[size])}
      />
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}

function PrintQrCell({
  item,
  sizeClass,
}: {
  item: WarehouseQrItem;
  sizeClass: string;
}) {
  return (
    <div className="flex flex-col items-center gap-0.5 p-1">
      {item.imageUrl ? (
        <AuthImage
          src={item.imageUrl}
          alt={item.code}
          className={cn("object-contain", sizeClass)}
        />
      ) : null}
    </div>
  );
}