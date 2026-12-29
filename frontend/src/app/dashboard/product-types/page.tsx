"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Layers } from "lucide-react";
import { DashboardGate } from "@/components/admin/dashboard-gate";
import {
  apiCreateProductType,
  apiListProductTypes,
  type ProductTypeItem,
} from "@/lib/api-product-types";
import { getToken } from "@/lib/auth-storage";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function ProductTypesPage() {
  return (
    <DashboardGate title="دسته‌های محصول">
      <ProductTypesContent />
    </DashboardGate>
  );
}

function ProductTypesContent() {
  const [items, setItems] = useState<ProductTypeItem[]>([]);
  const [newName, setNewName] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    const res = await apiListProductTypes(token);
    setItems(res.items);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function createType() {
    const token = getToken();
    if (!token || !newName.trim()) return;
    setLoading(true);
    try {
      await apiCreateProductType(token, {
        name: newName.trim(),
        fields: [
          {
            key: "model",
            label: "مدل / نام",
            kind: "suggest",
            legacyKey: "model",
            suggestions: [],
            required: true,
          },
        ],
      });
      setNewName("");
      await load();
    } catch (e) {
      alert(e instanceof Error ? e.message : "ناموفق");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Link
        href="/dashboard"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "px-0")}
      >
        <ArrowRight className="size-4" />
        بازگشت
      </Link>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Layers className="size-5 text-primary" />
            دسته جدید
          </CardTitle>
          <CardDescription>
            مثل قفل، سیلندر، یراق — هر دسته فیلدهای خودش را دارد.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 sm:flex-row">
          <div className="min-w-0 flex-1 space-y-2">
            <Label htmlFor="new-type-name">نام دسته</Label>
            <Input
              id="new-type-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="مثلاً یراق، دستگیره…"
            />
          </div>
          <Button
            type="button"
            className="mt-auto h-11 shrink-0"
            disabled={loading || !newName.trim()}
            onClick={() => void createType()}
          >
            افزودن دسته
          </Button>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        روی هر دسته بزنید تا فیلدها را ویرایش کنید. «درب» قابل حذف نیست.
      </p>

      <ul className="space-y-2">
        {items.map((t) => (
          <li key={t.slug}>
            <Link
              href={`/dashboard/product-types/${encodeURIComponent(t.slug)}/edit`}
              className="block rounded-xl border border-border bg-card px-4 py-3 transition hover:border-primary/35"
            >
              <p className="font-medium">{t.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {t.fields.length} فیلد — {t.slug}
                {t.canDelete === false ? " · پایه (درب)" : " · قابل حذف"}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}