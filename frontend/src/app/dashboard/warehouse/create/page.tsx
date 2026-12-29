"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  ScanLine,
} from "lucide-react";
import { DashboardGate } from "@/components/admin/dashboard-gate";
import {
  apiAssignQrToProduct,
  apiDeleteQr,
  apiGenerateRawQr,
  apiListWarehouseQr,
  apiRefreshQrImage,
  apiUnassignQr,
  type QrListFilter,
  type WarehouseQrItem,
} from "@/lib/api-warehouse";
import { apiListProducts, type Product } from "@/lib/api-products";
import { getToken } from "@/lib/auth-storage";
import { newProductFromQrUrl } from "@/lib/new-product-url";
import { qrItemCaption } from "@/lib/warehouse-qr-display";
import { QrGenerateWizard } from "@/components/warehouse/qr-generate-wizard";
import { QrGridCard } from "@/components/warehouse/qr-grid-card";
import { QrPreviewDialog } from "@/components/warehouse/qr-preview-dialog";
import { QrRawPrintDialog } from "@/components/warehouse/qr-raw-print-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

const BATCH_OPTIONS = [1, 5, 10] as const;
const FILTERS: { id: QrListFilter; label: string }[] = [
  { id: "all", label: "همه" },
  { id: "raw", label: "خام" },
  { id: "assigned", label: "متصل" },
];

export default function WarehouseCreatePage() {
  return (
    <DashboardGate title="برچسب‌های QR">
      <WarehouseQrManager />
    </DashboardGate>
  );
}

function WarehouseQrManager() {
  const router = useRouter();
  const [items, setItems] = useState<WarehouseQrItem[]>([]);
  const [filter, setFilter] = useState<QrListFilter>("all");
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [count, setCount] = useState<(typeof BATCH_OPTIONS)[number]>(5);
  const [error, setError] = useState<string | null>(null);
  const [linkCode, setLinkCode] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [previewItem, setPreviewItem] = useState<WarehouseQrItem | null>(null);
  const [refreshingQr, setRefreshingQr] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [refreshingAllRaw, setRefreshingAllRaw] = useState(false);

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiListWarehouseQr(token, filter);
      setItems(res.items);
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا");
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    void load();
  }, [load]);

  async function generate() {
    const token = getToken();
    if (!token) return;
    setGenerating(true);
    setError(null);
    try {
      await apiGenerateRawQr(token, count);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "تولید ناموفق");
    } finally {
      setGenerating(false);
    }
  }

  async function onUnassign(code: string) {
    const token = getToken();
    if (!token) return;
    await apiUnassignQr(token, code);
    await load();
  }

  async function onDelete(code: string) {
    const token = getToken();
    if (!token) return;
    if (!confirm("این QR حذف شود؟")) return;
    await apiDeleteQr(token, code);
    await load();
  }

  async function openLinkSheet(code: string) {
    const token = getToken();
    if (!token) return;
    const res = await apiListProducts(token);
    setProducts(res.items);
    setLinkCode(code);
  }

  async function linkProduct(productId: string) {
    const token = getToken();
    if (!token || !linkCode) return;
    await apiAssignQrToProduct(token, linkCode, productId);
    setLinkCode(null);
    setFilter("assigned");
    await load();
  }

  async function refreshAllRawImages() {
    const token = getToken();
    if (!token) return;
    setRefreshingAllRaw(true);
    setError(null);
    try {
      const res = await apiListWarehouseQr(token, "raw");
      for (const item of res.items) {
        await apiRefreshQrImage(token, item.code);
      }
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "بروزرسانی ناموفق");
    } finally {
      setRefreshingAllRaw(false);
    }
  }

  return (
    <div className="space-y-4">
      <QrGenerateWizard onGenerated={() => void load()} />

      <Link
        href="/dashboard/warehouse"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "px-0")}
      >
        <ArrowRight className="size-4" />
        بازگشت
      </Link>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <QrCode className="size-5 text-primary" />
            تولید QR
          </CardTitle>
          <CardDescription>
            بعد از چسباندن روی در، هر کد را اسکن کنید و محصول بسازید یا به محصول
            موجود وصل کنید.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {BATCH_OPTIONS.map((n) => (
              <Button
                key={n}
                type="button"
                size="sm"
                variant={count === n ? "default" : "outline"}
                onClick={() => setCount(n)}
              >
                {n}
              </Button>
            ))}
          </div>
          <Button
            className="h-11 w-full"
            disabled={generating}
            onClick={() => void generate()}
          >
            <Plus className="size-4" />
            {generating ? "…" : `تولید ${count} QR`}
          </Button>
          <Button
            type="button"
            variant="secondary"
            className="h-11 w-full"
            onClick={() => router.push("/dashboard/warehouse/scan")}
          >
            <ScanLine className="size-4" />
            اسکن با دوربین
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full"
            onClick={() => setPrintOpen(true)}
          >
            <Printer className="size-4" />
            چاپ برچسب‌های خام
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full"
            onClick={() => router.push("/dashboard/warehouse/print-queue")}
          >
            صف چاپ A4
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 w-full"
            disabled={refreshingAllRaw}
            onClick={() => void refreshAllRawImages()}
          >
            <RefreshCw
              className={cn("size-4", refreshingAllRaw && "animate-spin")}
            />
            {refreshingAllRaw
              ? "بروزرسانی لینک QRهای خام…"
              : "بروزرسانی لینک همهٔ خام‌ها (IP شبکه)"}
          </Button>
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Button
            key={f.id}
            type="button"
            size="sm"
            variant={filter === f.id ? "default" : "outline"}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>خطا</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {loading ? (
        <Skeleton className="h-32 w-full rounded-xl" />
      ) : items.length === 0 ? (
        <Card size="sm">
          <CardContent className="py-6 text-center text-sm text-muted-foreground">
            موردی نیست.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {items.map((item) => (
            <QrGridCard
              key={item.id}
              item={item}
              onPreviewQr={() => setPreviewItem(item)}
              onNewProduct={() =>
                router.push(
                  newProductFromQrUrl(item.code, item.productTypeSlug),
                )
              }
              onLink={() => void openLinkSheet(item.code)}
              onUnassign={() => void onUnassign(item.code)}
              onDelete={() => void onDelete(item.code)}
            />
          ))}
        </div>
      )}

      <QrPreviewDialog
        open={!!previewItem}
        onOpenChange={(open) => {
          if (!open) setPreviewItem(null);
        }}
        imageSrc={previewItem?.imageUrl ?? null}
        qrCode={previewItem?.code ?? null}
        queueLabel={previewItem ? (qrItemCaption(previewItem) ?? undefined) : undefined}
        title={
          previewItem
            ? (qrItemCaption(previewItem) ?? "برچسب QR خام")
            : "برچسب QR خام"
        }
        subtitle={previewItem?.catalogUrl ?? null}
        refreshing={refreshingQr}
        onRefresh={
          previewItem
            ? async () => {
                const token = getToken();
                if (!token) return;
                setRefreshingQr(true);
                try {
                  const res = await apiRefreshQrImage(token, previewItem.code);
                  setPreviewItem((prev) =>
                    prev
                      ? { ...prev, ...res.qr, productModel: prev.productModel }
                      : null,
                  );
                  await load();
                } finally {
                  setRefreshingQr(false);
                }
              }
            : undefined
        }
      />

      <QrRawPrintDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        items={items}
      />

      <Sheet open={!!linkCode} onOpenChange={() => setLinkCode(null)}>
        <SheetContent side="bottom" className="max-h-[70vh] overflow-auto">
          <SheetHeader>
            <SheetTitle>اتصال به محصول موجود</SheetTitle>
            <SheetDescription>یک محصول را انتخاب کنید.</SheetDescription>
          </SheetHeader>
          <ul className="mt-4 space-y-2">
            {products.map((p) => (
              <li key={p.id}>
                <Button
                  type="button"
                  variant="outline"
                  className="h-auto w-full justify-start py-3"
                  onClick={() => void linkProduct(p.id)}
                >
                  <span className="font-medium">{p.model}</span>
                  <span className="mr-2 text-xs text-muted-foreground">
                    {[p.company, p.size].filter(Boolean).join(" - ")}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        </SheetContent>
      </Sheet>
    </div>
  );
}