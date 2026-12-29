"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, Link2, Loader2, PackagePlus, Pencil, X } from "lucide-react";
import type { Product } from "@/lib/api-products";
import { apiListProducts } from "@/lib/api-products";
import {
  apiAssignQrToProduct,
  type QrLookupResult,
} from "@/lib/api-warehouse";
import { getToken } from "@/lib/auth-storage";
import { newProductFromQrUrl } from "@/lib/new-product-url";
import { catalogQrUrl } from "@/lib/public-app-origin";
import {
  productDisplayTitle,
  productListDashLabel,
} from "@/lib/product-display";
import { QrSmallPrintButton } from "@/components/warehouse/qr-small-print-button";
import { ProductColorVariantViewer } from "@/components/products/product-color-variant-viewer";
import { ProductDetailDialog } from "@/components/products/product-detail-dialog";
import { AuthImage } from "@/components/ui/auth-image";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DescriptionVoiceListButton } from "@/components/products/description-voice-list-button";

type ScanResultSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  result: QrLookupResult | null;
  loading?: boolean;
  lookupError?: string | null;
  scannedRaw?: string | null;
  onLinked: () => void;
};

export function ScanResultSheet({
  open,
  onOpenChange,
  result,
  loading = false,
  lookupError = null,
  scannedRaw,
  onLinked,
}: ScanResultSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [linkMode, setLinkMode] = useState(false);
  const [linking, setLinking] = useState(false);
  const [previewProduct, setPreviewProduct] = useState<Product | null>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
    } else if (el.open) {
      el.close();
    }
  }, [open]);

  useEffect(() => {
    if (!open) {
      setLinkMode(false);
      return;
    }
    const token = getToken();
    if (!token) return;
    void apiListProducts(token).then((res) => setProducts(res.items));
  }, [open]);

  const isRaw =
    result?.qr.status === "raw" || (result != null && !result.product);
  const title = loading
    ? "در حال بررسی QR…"
    : lookupError
      ? "خطا در بررسی"
      : result?.product
        ? productDisplayTitle(result.product)
        : (result?.qr.productModel ?? "اتصال محصول به QR");

  async function assignProduct(productId: string) {
    const token = getToken();
    if (!token || !result) return;
    setLinking(true);
    try {
      await apiAssignQrToProduct(token, result.qr.code, productId);
      setLinkMode(false);
      onLinked();
    } finally {
      setLinking(false);
    }
  }

  function requestClose() {
    if (loading || linking) return;
    onOpenChange(false);
  }

  return (
    <dialog
      ref={dialogRef}
      className={cn(
        "fixed inset-0 z-[200] m-0 h-dvh max-h-dvh w-full max-w-none",
        "border-0 bg-transparent p-0",
        "backdrop:bg-black/55",
      )}
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onClose={() => onOpenChange(false)}
    >
      <button
        type="button"
        aria-label="بستن"
        className="absolute inset-0 cursor-default"
        onClick={requestClose}
      />
      <div
        role="document"
        className={cn(
          "pointer-events-auto absolute inset-x-0 bottom-0 flex max-h-[min(88vh,36rem)] flex-col",
          "rounded-t-2xl border border-border bg-popover text-popover-foreground shadow-xl",
          "md:inset-x-auto md:top-1/2 md:bottom-auto md:left-1/2 md:w-[min(calc(100%-1.5rem),26rem)]",
          "md:-translate-x-1/2 md:-translate-y-1/2",
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex shrink-0 items-start justify-between gap-2 border-b border-border p-4">
          <div className="min-w-0 flex-1 text-right">
            <h2 className="text-base font-semibold">{title}</h2>
            <div className="mt-1 space-y-1 text-sm text-muted-foreground">
              {scannedRaw ? (
                <p className="break-all font-mono text-[0.65rem] opacity-90">
                  خوانده‌شده: {scannedRaw}
                </p>
              ) : null}
              {result ? (
                <p className="font-mono text-xs">کد: {result.qr.code}</p>
              ) : null}
              {result?.qr.catalogUrl ? (
                <p className="break-all font-mono text-[0.65rem]">
                  {result.qr.catalogUrl}
                </p>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {result ? (
              <Badge variant={isRaw ? "outline" : "default"}>
                {isRaw ? "خام" : "متصل"}
              </Badge>
            ) : null}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={loading || linking}
              onClick={requestClose}
            >
              <X className="size-4" />
            </Button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {loading ? (
            <p className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <Loader2 className="size-5 animate-spin" />
              اتصال به سرور…
            </p>
          ) : null}

          {lookupError ? (
            <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
              {lookupError}
            </p>
          ) : null}

          {!loading && result?.qr.imageUrl ? (
            <div className="space-y-3">
              <div className="flex justify-center">
                <AuthImage
                  src={result.qr.imageUrl}
                  alt="QR"
                  className="size-40 rounded-xl border border-border object-contain"
                />
              </div>
              {result.product && !isRaw ? (
                <div className="flex flex-row-reverse items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                    <Check className="size-4" strokeWidth={3} />
                  </span>
                  <div className="min-w-0 flex-1 text-right">
                    <p className="text-xs font-medium text-emerald-800">
                      متصل به محصول
                    </p>
                    <p className="text-base font-semibold text-foreground">
                      {productDisplayTitle(result.product)}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                      {productListDashLabel(result.product)}
                    </p>
                  </div>
                </div>
              ) : null}
              <div className="flex justify-center">
                <QrSmallPrintButton
                  className="h-10 px-4"
                  imageSrc={result.qr.imageUrl}
                  caption={
                    result.product
                      ? productListDashLabel(result.product)
                      : null
                  }
                />
              </div>
            </div>
          ) : null}

          {!loading && result?.product && !isRaw ? (
            <ProductColorVariantViewer
              product={result.product}
              showTitle={false}
            />
          ) : null}

          {!loading && result && isRaw ? (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                این QR هنوز به محصولی وصل نیست. محصول جدید بسازید یا از لیست
                موجود انتخاب کنید.
              </p>
              <Link
                href={newProductFromQrUrl(
                  result.qr.code,
                  result.qr.productTypeSlug,
                )}
                className={cn(buttonVariants(), "h-11 w-full")}
              >
                <PackagePlus className="size-4" />
                ساخت محصول جدید
              </Link>
              <Button
                type="button"
                variant="secondary"
                className="h-11 w-full"
                onClick={() => setLinkMode((v) => !v)}
              >
                <Link2 className="size-4" />
                {linkMode ? "بستن لیست" : "اتصال به محصول موجود"}
              </Button>
              {linkMode ? (
                <ul className="max-h-52 space-y-2 overflow-y-auto rounded-lg border border-border p-2">
                  {products.length === 0 ? (
                    <li className="py-4 text-center text-sm text-muted-foreground">
                      محصولی در لیست نیست.
                    </li>
                  ) : (
                    products.map((p) => (
                      <li key={p.id}>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={linking}
                          className="h-auto w-full justify-start gap-2 py-2.5 text-right"
                          onClick={() => setPreviewProduct(p)}
                        >
                          {p.images[0] ? (
                            <AuthImage
                              src={p.images[0]}
                              alt=""
                              className="size-10 shrink-0 rounded-md object-cover"
                            />
                          ) : null}
                          <span className="min-w-0 flex-1">
                            <span className="block font-medium">
                              {p.displayTitle ?? p.model}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {[p.company, p.size].filter(Boolean).join(" - ")}
                            </span>
                            {p.description?.trim() || p.descriptionVoiceUrl ? (
                              <span className="mt-1 flex flex-row-reverse items-start gap-1.5">
                                {p.description?.trim() ? (
                                  <span className="line-clamp-2 flex-1 text-[0.65rem] text-muted-foreground">
                                    {p.description.trim()}
                                  </span>
                                ) : null}
                                <DescriptionVoiceListButton
                                  voiceUrl={p.descriptionVoiceUrl}
                                />
                              </span>
                            ) : null}
                          </span>
                        </Button>
                      </li>
                    ))
                  )}
                </ul>
              ) : null}
            </div>
          ) : null}

          {!loading && result && !isRaw ? (
            <div className="space-y-3">
              {result.product?.description?.trim() ||
              result.product?.descriptionVoiceUrl ? (
                <div className="flex flex-row-reverse items-start gap-2 rounded-lg border border-border bg-muted/30 p-2.5">
                  {result.product?.description?.trim() ? (
                    <p className="flex-1 text-right text-sm text-muted-foreground">
                      {result.product.description.trim()}
                    </p>
                  ) : null}
                  <DescriptionVoiceListButton
                    voiceUrl={result.product?.descriptionVoiceUrl}
                  />
                </div>
              ) : null}
              <Link
                href={`/dashboard/products/${result.product!.id}/edit`}
                className={cn(
                  buttonVariants({ variant: "secondary" }),
                  "h-11 w-full",
                )}
              >
                <Pencil className="size-4" />
                ویرایش محصول
              </Link>
              <a
                href={catalogQrUrl(result.qr.code)}
                className={cn(buttonVariants({ variant: "outline" }), "w-full")}
              >
                پیش‌نمایش کاتالوگ
              </a>
            </div>
          ) : null}
        </div>
      </div>

      <ProductDetailDialog
        product={previewProduct}
        open={!!previewProduct}
        onOpenChange={(open) => {
          if (!open) setPreviewProduct(null);
        }}
        footer={
          previewProduct ? (
            <Button
              type="button"
              className="h-11 w-full"
              disabled={linking}
              onClick={() => void assignProduct(previewProduct.id)}
            >
              <Link2 className="size-4" />
              {linking ? "در حال اتصال…" : "اتصال این محصول به QR"}
            </Button>
          ) : null
        }
      />
    </dialog>
  );
}