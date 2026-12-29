"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ListFilter, Plus, Settings2 } from "lucide-react";
import { ProductDetailDialog } from "@/components/products/product-detail-dialog";
import { ProductSoftDelete } from "@/components/products/product-soft-delete";
import { DashboardGate } from "@/components/admin/dashboard-gate";
import { apiListProducts, type Product } from "@/lib/api-products";
import {
  apiListProductTypes,
  type ProductTypeItem,
} from "@/lib/api-product-types";
import { getToken } from "@/lib/auth-storage";
import { productListDashLabel } from "@/lib/product-display";
import { PRODUCT_FIELD_LABELS } from "@/lib/product-fields";
import { AuthImage } from "@/components/ui/auth-image";
import { QrSmallPrintButton } from "@/components/warehouse/qr-small-print-button";
import {
  QrPreviewDialog,
  QrThumbnailButton,
} from "@/components/warehouse/qr-preview-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { DescriptionVoiceListButton } from "@/components/products/description-voice-list-button";
import {
  buildCompanyCounts,
  filterProductsByCompany,
  NO_COMPANY_LABEL,
} from "@/lib/product-company-filter";

function productSubtitle(p: Product) {
  return [p.company, p.size, p.direction].filter(Boolean).join(" - ");
}

export default function ProductsPage() {
  return (
    <DashboardGate title="محصولات">
      <ProductsContent />
    </DashboardGate>
  );
}

function ProductsContent() {
  const [types, setTypes] = useState<ProductTypeItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [companyFilter, setCompanyFilter] = useState<string | null>(null);
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const typeNameBySlug = useMemo(() => {
    const m = new Map<string, string>();
    for (const t of types) m.set(t.slug, t.name);
    return m;
  }, [types]);

  const companyCounts = useMemo(() => buildCompanyCounts(items), [items]);
  const displayedItems = useMemo(
    () => filterProductsByCompany(items, companyFilter),
    [items, companyFilter],
  );
  const [qrPreview, setQrPreview] = useState<{
    src: string;
    model: string;
    code?: string;
    label?: string;
  } | null>(null);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);

  const loadTypes = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    const res = await apiListProductTypes(token);
    setTypes(res.items);
  }, []);

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiListProducts(token, typeFilter ?? undefined);
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => {
    void loadTypes();
  }, [loadTypes]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4 md:space-y-6">
      <div className="grid grid-cols-2 gap-2 md:flex md:gap-3">
        <Link
          href="/dashboard/products/new"
          className={cn(buttonVariants(), "h-11 md:h-10 md:px-6")}
        >
          <Plus className="size-4" />
          محصول جدید
        </Link>
        <Link
          href="/dashboard/product-types"
          className={cn(
            buttonVariants({ variant: "outline" }),
            "h-11 md:h-10 md:px-6",
          )}
        >
          <Settings2 className="size-4" />
          دسته‌ها و فیلدها
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant={typeFilter === null ? "default" : "outline"}
          onClick={() => {
            setTypeFilter(null);
            setCompanyFilter(null);
          }}
        >
          همه
        </Button>
        {types.map((t) => (
          <Button
            key={t.slug}
            type="button"
            size="sm"
            variant={typeFilter === t.slug ? "default" : "outline"}
            onClick={() => {
              setTypeFilter(t.slug);
              setCompanyFilter(null);
            }}
          >
            {t.name}
          </Button>
        ))}
      </div>

      {companyCounts.length > 0 ? (
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground text-right">شرکت</p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={companyFilter === null ? "default" : "outline"}
              onClick={() => setCompanyFilter(null)}
            >
              همه ({items.length})
            </Button>
            {companyCounts.map(({ name, count }) => (
              <Button
                key={name}
                type="button"
                size="sm"
                variant={companyFilter === name ? "default" : "outline"}
                onClick={() => setCompanyFilter(name)}
              >
                {name === NO_COMPANY_LABEL ? "بدون شرکت" : name} ({count})
              </Button>
            ))}
          </div>
        </div>
      ) : null}

      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <ListFilter className="size-4" />
        {loading
          ? "…"
          : companyFilter
            ? `${displayedItems.length} از ${items.length} محصول`
            : `${items.length} محصول`}
      </div>

      {loading ? (
        <Skeleton className="h-24 w-full rounded-xl" />
      ) : displayedItems.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>
              {items.length > 0 && companyFilter
                ? "محصولی برای این شرکت نیست"
                : "محصولی ثبت نشده"}
            </CardTitle>
            <CardDescription>
              فیلدها: {Object.values(PRODUCT_FIELD_LABELS).join("، ")}
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {displayedItems.map((p) => (
            <Card
              key={p.id}
              size="sm"
              className="cursor-pointer transition hover:border-primary/35 hover:shadow-md"
              onClick={() => setDetailProduct(p)}
            >
              <CardContent className="flex gap-3 pt-4">
                <div
                  className="shrink-0"
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                >
                  {p.warehouseQr?.imageUrl ? (
                    <div className="flex flex-col items-center gap-1">
                      <QrThumbnailButton
                        imageSrc={p.warehouseQr.imageUrl}
                        alt="QR"
                        className="size-16"
                        onOpen={() =>
                          setQrPreview({
                            src: p.warehouseQr!.imageUrl!,
                            model: p.model,
                            code: p.warehouseQr!.code,
                            label: productListDashLabel(p),
                          })
                        }
                      />
                      <QrSmallPrintButton
                        imageSrc={p.warehouseQr.imageUrl}
                        caption={productListDashLabel(p)}
                        iconOnly
                      />
                    </div>
                  ) : (
                    <div className="flex size-16 items-center justify-center rounded-lg border border-dashed border-border text-[0.6rem] text-muted-foreground">
                      بدون QR
                    </div>
                  )}
                </div>
                {p.images[0] ? (
                  <AuthImage
                    src={p.images[0]}
                    alt={p.model}
                    className="size-16 shrink-0 rounded-lg object-cover"
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium">
                      {p.displayTitle ?? p.model}
                    </p>
                    {p.productTypeSlug ? (
                      <Badge variant="outline" className="mt-1 text-[0.6rem]">
                        {typeNameBySlug.get(p.productTypeSlug) ??
                          p.productTypeSlug}
                      </Badge>
                    ) : null}
                    {p.warehouseQr ? (
                      <Badge variant="secondary" className="shrink-0 text-[0.65rem]">
                        QR
                      </Badge>
                    ) : null}
                  </div>
                  <p
                    className="mt-1 line-clamp-3 text-xs text-muted-foreground"
                    title={productListDashLabel(p)}
                  >
                    {productListDashLabel(p) || productSubtitle(p) || "—"}
                  </p>
                  {p.description?.trim() || p.descriptionVoiceUrl ? (
                    <div
                      className="mt-1.5 flex flex-row-reverse items-start gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {p.description?.trim() ? (
                        <p className="line-clamp-2 flex-1 text-right text-[0.65rem] leading-snug text-muted-foreground">
                          {p.description.trim()}
                        </p>
                      ) : null}
                      <DescriptionVoiceListButton
                        voiceUrl={p.descriptionVoiceUrl}
                      />
                    </div>
                  ) : null}
                  <div
                    className="mt-2 flex flex-wrap items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      className="text-xs text-primary"
                      onClick={() => setDetailProduct(p)}
                    >
                      جزئیات
                    </button>
                    <Link
                      href={`/dashboard/products/${p.id}/edit`}
                      className="text-xs text-primary"
                    >
                      ویرایش
                    </Link>
                    <ProductSoftDelete
                      productId={p.id}
                      productName={p.model}
                      onDeleted={() => void load()}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ProductDetailDialog
        product={detailProduct}
        open={!!detailProduct}
        onOpenChange={(open) => {
          if (!open) setDetailProduct(null);
        }}
      />

      <QrPreviewDialog
        open={!!qrPreview}
        onOpenChange={(open) => {
          if (!open) setQrPreview(null);
        }}
        imageSrc={qrPreview?.src ?? null}
        qrCode={qrPreview?.code ?? null}
        queueLabel={qrPreview?.label ?? qrPreview?.model ?? null}
        title={qrPreview ? `QR — ${qrPreview.model}` : "QR"}
      />
    </div>
  );
}