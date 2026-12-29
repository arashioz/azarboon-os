"use client";

import { useMemo, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import type { Product } from "@/lib/api-products";
import { filterProductsByQuery } from "@/lib/filter-products";
import { productDisplayTitle, productListDashLabel } from "@/lib/product-display";
import { AuthImage } from "@/components/ui/auth-image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type ProductLinkDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  products: Product[];
  onPick: (product: Product) => void | Promise<void>;
  busy?: boolean;
  title?: string;
  description?: string;
};

export function ProductLinkDialog({
  open,
  onOpenChange,
  products,
  onPick,
  busy = false,
  title = "اتصال به محصول موجود",
  description = "جستجو کنید و یک محصول را انتخاب کنید.",
}: ProductLinkDialogProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(
    () => filterProductsByQuery(products, query),
    [products, query],
  );

  function requestClose() {
    if (busy) return;
    setQuery("");
    onOpenChange(false);
  }

  if (!open) return null;

  return (
    <dialog
      open
      className={cn(
        "fixed inset-0 z-[250] m-0 h-dvh max-h-dvh w-full max-w-none",
        "flex flex-col border-0 bg-background p-0 text-foreground",
      )}
    >
      <header className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0 flex-1 text-right">
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={busy}
          onClick={requestClose}
          aria-label="بستن"
        >
          <X className="size-5" />
        </Button>
      </header>

      <div className="shrink-0 border-b border-border px-4 py-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو: مدل، شرکت، سایز…"
            className="h-11 pr-10"
            autoFocus
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {filtered.length} از {products.length} محصول
        </p>
      </div>

      <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto p-4">
        {filtered.length === 0 ? (
          <li className="py-12 text-center text-sm text-muted-foreground">
            {products.length === 0
              ? "محصولی در لیست نیست."
              : "نتیجه‌ای برای جستجو نیست."}
          </li>
        ) : (
          filtered.map((p) => (
            <li key={p.id}>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                className="h-auto w-full justify-start gap-3 py-3 text-right"
                onClick={() => void onPick(p)}
              >
                {busy ? (
                  <Loader2 className="size-5 shrink-0 animate-spin" />
                ) : p.images[0] ? (
                  <AuthImage
                    src={p.images[0]}
                    alt=""
                    className="size-12 shrink-0 rounded-md object-cover"
                  />
                ) : (
                  <span className="size-12 shrink-0 rounded-md bg-muted" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">
                    {productDisplayTitle(p)}
                  </span>
                  <span className="block text-xs leading-relaxed text-muted-foreground">
                    {productListDashLabel(p)}
                  </span>
                </span>
              </Button>
            </li>
          ))
        )}
      </ul>
    </dialog>
  );
}