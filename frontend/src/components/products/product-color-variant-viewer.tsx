"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/api-products";
import { swatchForColor } from "@/lib/color-palette";
import {
  imagesForColor,
  productDisplayTitle,
  productInfoEntries,
  variantColors,
} from "@/lib/product-display";
import { AuthImage } from "@/components/ui/auth-image";
import { cn } from "@/lib/utils";

type ProductColorVariantViewerProps = {
  product: Product;
  className?: string;
  showTitle?: boolean;
};

export function ProductColorVariantViewer({
  product,
  className,
  showTitle = true,
}: ProductColorVariantViewerProps) {
  const colors = variantColors(product);
  const [activeColor, setActiveColor] = useState(
    product.defaultColor ?? product.color ?? colors[0] ?? null,
  );

  useEffect(() => {
    setActiveColor(product.defaultColor ?? product.color ?? colors[0] ?? null);
  }, [product, colors]);

  const gallery = imagesForColor(product, activeColor);
  const title = productDisplayTitle({ ...product, color: activeColor });

  return (
    <div className={cn("space-y-3", className)}>
      {showTitle ? (
        <p className="text-base font-semibold leading-snug">{title}</p>
      ) : null}

      <dl className="grid gap-1.5 text-sm">
        {productInfoEntries(product, activeColor).map((row) => (
          <div key={row.label} className="flex justify-between gap-3">
            <dt className="text-muted-foreground">{row.label}:</dt>
            <dd className="font-medium">{row.value}</dd>
          </div>
        ))}
      </dl>

      {colors.length > 0 ? (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">پالت رنگ</p>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setActiveColor(c)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition",
                  activeColor === c
                    ? "border-primary bg-primary/10 font-medium text-primary"
                    : "border-border bg-background",
                )}
              >
                <span
                  className="size-4 shrink-0 rounded-full border border-black/10"
                  style={{ backgroundColor: swatchForColor(c) }}
                />
                {c}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {gallery.length > 0 ? (
        <div className="grid grid-cols-4 auto-rows-[minmax(4rem,1fr)] gap-2">
          {gallery.map((src, index) => (
            <div
              key={src}
              className={cn(
                "overflow-hidden rounded-xl border border-border",
                index === 0 ? "col-span-2 row-span-2 min-h-[10rem]" : "aspect-square",
              )}
            >
              <AuthImage
                src={src}
                alt={`${title} ${index + 1}`}
                className="size-full object-cover"
              />
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">برای این رنگ عکسی نیست.</p>
      )}
    </div>
  );
}