"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { QrCode, ScanLine } from "lucide-react";
import { DashboardGate } from "@/components/admin/dashboard-gate";
import {
  apiWarehouseDashboard,
  type WarehouseDashboard,
} from "@/lib/api-warehouse";
import { getToken } from "@/lib/auth-storage";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

export default function WarehouseHubPage() {
  return (
    <DashboardGate title="انبار">
      <WarehouseDashboardContent />
    </DashboardGate>
  );
}

function WarehouseDashboardContent() {
  const [data, setData] = useState<WarehouseDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiWarehouseDashboard(token);
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const s = data?.summary;

  return (
    <div className="space-y-4 md:space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>مدیریت انبار</CardTitle>
          <CardDescription>
            موجودی به تفکیک شرکت، سلامت قطعات و برچسب‌های QR
          </CardDescription>
        </CardHeader>
      </Card>

      {loading && !s ? (
        <Skeleton className="h-28 w-full rounded-xl" />
      ) : s ? (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
          <StatLink
            href="/dashboard/warehouse/inventory?health=complete"
            label="موجودی سالم"
            value={s.stockComplete}
            tone="ok"
          />
          <StatLink
            href="/dashboard/warehouse/inventory?health=incomplete"
            label="ناقص"
            value={s.stockIncomplete}
            tone="warn"
          />
          <StatLink
            href="/dashboard/warehouse/inventory?hasQr=no"
            label="بدون QR"
            value={s.productsWithoutQr}
            tone="muted"
          />
          <StatLink
            href="/dashboard/warehouse/create"
            label="برچسب خام"
            value={s.qrRaw}
            tone="muted"
          />
        </div>
      ) : null}

      <div className="grid gap-3 md:grid-cols-2 md:gap-4">
        <Link
          href="/dashboard/warehouse/create"
          className={cn(buttonVariants(), "h-auto flex-col gap-2 py-6")}
        >
          <QrCode className="size-7" />
          <span className="text-base">ساخت / مدیریت QR</span>
          <span className="text-xs font-normal opacity-80">
            برچسب شرکتی با دسته محصول
          </span>
        </Link>

        <Link
          href="/dashboard/warehouse/scan"
          className={cn(
            buttonVariants({ variant: "secondary" }),
            "h-auto flex-col gap-2 py-6",
          )}
        >
          <ScanLine className="size-7" />
          <span className="text-base">اسکن QR</span>
          <span className="text-xs font-normal opacity-80">
            دوربین — اتصال خام یا ویرایش محصول
          </span>
        </Link>
      </div>

      {data?.companies.length ? (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">موجودی به تفکیک شرکت</CardTitle>
            <Link
              href="/dashboard/warehouse/inventory"
              className="text-xs text-primary"
            >
              همه
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.companies.map((c) => {
              const pct =
                c.products > 0
                  ? Math.round((c.complete / c.products) * 100)
                  : 0;
              return (
                <Link
                  key={c.company}
                  href={`/dashboard/warehouse/inventory?company=${encodeURIComponent(c.company)}`}
                  className="block rounded-lg border border-border/80 px-3 py-2 transition hover:border-primary/30"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{c.company}</span>
                    <span className="text-xs text-muted-foreground">
                      {c.products} قلم
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    سالم {c.complete} · ناقص {c.incomplete} · QR{" "}
                    {c.withQr}/{c.products}
                  </p>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      ) : null}

      {data?.attention.length ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">نیاز به توجه</CardTitle>
            <CardDescription>ناقص یا بدون QR</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {data.attention.slice(0, 12).map((a) => (
              <Link
                key={a.productId}
                href={`/dashboard/products/${a.productId}/edit`}
                className="block rounded-lg border border-border/60 px-3 py-2 text-sm hover:border-primary/30"
              >
                <p className="font-medium">{a.title}</p>
                <p className="text-xs text-muted-foreground">
                  {a.company} · {a.productTypeName}
                </p>
                <p className="mt-1 text-xs text-destructive">
                  {!a.hasQr
                    ? "بدون برچسب QR"
                    : a.missing.length
                      ? `کمبود: ${a.missing.join("، ")}`
                      : "—"}
                </p>
              </Link>
            ))}
          </CardContent>
        </Card>
      ) : null}

      {!loading && data && data.summary.totalProducts === 0 ? (
        <p className="text-center text-sm text-muted-foreground">
          هنوز محصولی ثبت نشده — از اسکن یا محصولات شروع کنید.
        </p>
      ) : null}

      <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
        بروزرسانی
      </Button>
    </div>
  );
}

function StatLink({
  href,
  label,
  value,
  tone,
}: {
  href: string;
  label: string;
  value: number;
  tone: "ok" | "warn" | "muted";
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex flex-col items-center rounded-xl border p-4 text-center transition hover:border-primary/35",
        tone === "ok" && "border-primary/20 bg-primary/5",
        tone === "warn" && "border-destructive/20 bg-destructive/5",
        tone === "muted" && "border-border bg-card",
      )}
    >
      <span className="text-2xl font-bold text-primary">{value}</span>
      <span className="mt-1 text-xs text-muted-foreground">{label}</span>
    </Link>
  );
}