"use client";

import Link from "next/link";
import { Pencil } from "lucide-react";
import type { Product } from "@/lib/api-products";
import {
  productDisplayTitle,
  productListDashLabel,
} from "@/lib/product-display";
import { QrSmallPrintButton } from "@/components/warehouse/qr-small-print-button";
import { DescriptionVoicePlayer } from "@/components/products/description-voice-player";
import { ProductColorVariantViewer } from "@/components/products/product-color-variant-viewer";
import { ProductWarehouseStatus } from "@/components/products/product-warehouse-status";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

type ProductDetailDialogProps = {
  product: Product | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  footer?: React.ReactNode;
};

export function ProductDetailDialog({
  product,
  open,
  onOpenChange,
  footer,
}: ProductDetailDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[min(92vh,40rem)] w-[min(calc(100%-1.5rem),26rem)] flex-col gap-0 overflow-hidden p-0">
        {product ? (
          <>
            <DialogHeader className="shrink-0 border-b border-border p-4 pe-12 text-right">
              <div className="flex items-start justify-between gap-2">
                <DialogTitle className="text-start leading-snug">
                  {productDisplayTitle(product)}
                </DialogTitle>
                {product.warehouseQr ? (
                  <Badge variant="secondary" className="shrink-0">
                    QR
                  </Badge>
                ) : null}
              </div>
              <DialogDescription className="sr-only">
                جزئیات محصول
              </DialogDescription>
            </DialogHeader>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {product.warehouseQr?.imageUrl ? (
                <div className="mb-4 flex justify-center">
                  <QrSmallPrintButton
                    className="h-10 w-full max-w-xs"
                    imageSrc={product.warehouseQr.imageUrl}
                    caption={productListDashLabel(product)}
                  />
                </div>
              ) : null}
              <ProductColorVariantViewer product={product} showTitle={false} />

              <ProductWarehouseStatus
                className="mt-4"
                hasLenge={product.hasLenge}
                hasChaharChoub={product.hasChaharChoub}
              />

              {product.description ? (
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  {product.description}
                </p>
              ) : null}

              <DescriptionVoicePlayer
                productId={product.id}
                voiceUrl={product.descriptionVoiceUrl ?? null}
              />

              {footer ? (
                <div className="mt-4 border-t border-border pt-3">{footer}</div>
              ) : (
                <Link
                  href={`/dashboard/products/${product.id}/edit`}
                  className={cn(
                    buttonVariants({ variant: "secondary" }),
                    "mt-4 h-11 w-full",
                  )}
                >
                  <Pencil className="size-4" />
                  ویرایش محصول
                </Link>
              )}
            </div>
          </>
        ) : (
          <DialogHeader className="p-4">
            <DialogTitle>محصول</DialogTitle>
          </DialogHeader>
        )}
      </DialogContent>
    </Dialog>
  );
}