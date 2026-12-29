"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Suspense } from "react";
import { DashboardGate } from "@/components/admin/dashboard-gate";
import {
  apiWarehouseInventory,
  type WarehouseInventoryItem,
} from "@/lib/api-warehouse";
import { getToken } from "@/lib/auth-storage";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

type HealthFilter = "all" | "complete" | "incomplete";

export default function WarehouseInventoryPage() {
  return (
    <DashboardGate title="موجودی انبار">
      <Suspense fallback={<Skeleton className="h-32 w-full rounded-xl" />}>
        <InventoryContent />
      </Suspense>
    </DashboardGate>
  );
}

function InventoryContent() {
  const searchParams = useSearchParams();
  const company = searchParams.get("company")?.trim() || undefined;
  const hasQrParam = searchParams.get("hasQr");
  const hasQr =
    hasQrParam === "yes" || hasQrParam === "no" ? hasQrParam : ("all" as const);

  const [health, setHealth] = useState<HealthFilter>(() => {
    const h = searchParams.get("health");
    return h === "complete" || h === "incomplete" ? h : "all";
  });
  const [items, setItems] = useState<WarehouseInventoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiWarehouseInventory(token, {
        company,
        health,
        hasQr,
      });
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, [company, health, hasQr]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-4">
      <Link
        href="/dashboard/warehouse"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "px-0")}
      >
        <ArrowRight className="size-4" />
        بازگشت به انبار
      </Link>

      <h2 className="text-lg font-semibold">
        {company ?? "همه شرکت‌ها"}
      </h2>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["all", "همه"],
            ["complete", "سالم"],
            ["incomplete", "ناقص"],
          ] as const
        ).map(([id, label]) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={health === id ? "default" : "outline"}
            onClick={() => setHealth(id)}
          >
            {label}
          </Button>
        ))}
      </div>

      {loading ? (
        <Skeleton className="h-32 w-full rounded-xl" />
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            موردی نیست.
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-2">
          {items.map((item) => (
            <li key={item.productId}>
              <Link
                href={`/dashboard/products/${item.productId}/edit`}
                className="block rounded-xl border border-border bg-card px-4 py-3 transition hover:border-primary/35"
              >
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <HealthBadge health={item.health} />
                  {!item.hasQr ? (
                    <Badge variant="outline" className="text-[0.65rem]">
                      بدون QR
                    </Badge>
                  ) : null}
                </div>
                <p className="font-medium">{item.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.productTypeName} · {item.company}
                </p>
                {item.missing.length > 0 ? (
                  <p className="mt-2 text-xs text-destructive">
                    کمبود: {item.missing.join("، ")}
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-primary">
                    قطعات انبار کامل
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function HealthBadge({
  health,
}: {
  health: WarehouseInventoryItem["health"];
}) {
  if (health === "complete") {
    return (
      <Badge variant="secondary" className="text-[0.65rem]">
        سالم
      </Badge>
    );
  }
  if (health === "incomplete") {
    return (
      <Badge variant="outline" className="border-destructive/50 text-[0.65rem] text-destructive">
        ناقص
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="text-[0.65rem]">
      —
    </Badge>
  );
}