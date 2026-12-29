"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Plus, Trash2 } from "lucide-react";
import { DashboardGate } from "@/components/admin/dashboard-gate";
import {
  apiGetFieldOptions,
  apiSetFieldOptions,
  type FieldOptionsMap,
} from "@/lib/api-products";
import {
  PRODUCT_FIELD_KEYS,
  PRODUCT_FIELD_LABELS,
  type ProductFieldKey,
} from "@/lib/product-fields";
import { getToken } from "@/lib/auth-storage";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ProductFieldsPage() {
  return (
    <DashboardGate title="دادهٔ فیلدها">
      <FieldsEditor />
    </DashboardGate>
  );
}

function FieldsEditor() {
  const [options, setOptions] = useState<FieldOptionsMap>({});
  const [active, setActive] = useState<ProductFieldKey>("model");
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiGetFieldOptions(token);
      setOptions(res.options);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function saveValues(key: ProductFieldKey, values: string[]) {
    const token = getToken();
    if (!token) return;
    const res = await apiSetFieldOptions(token, key, values);
    setOptions((prev) => ({ ...prev, [key]: res.values }));
  }

  async function addValue() {
    const value = draft.trim();
    if (!value) return;
    const current = options[active] ?? [];
    if (current.includes(value)) {
      setDraft("");
      return;
    }
    await saveValues(active, [...current, value]);
    setDraft("");
  }

  async function removeValue(value: string) {
    const current = options[active] ?? [];
    await saveValues(
      active,
      current.filter((v) => v !== value),
    );
  }

  const list = options[active] ?? [];

  return (
    <div className="space-y-4">
      <Link
        href="/dashboard/products"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "px-0")}
      >
        <ArrowRight className="size-4" />
        بازگشت به محصولات
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>مدیریت پیشنهادهای فیلد</CardTitle>
          <CardDescription>
            مقادیر ثبت‌شده خودکار اضافه می‌شوند؛ اینجا می‌توانید ویرایش یا حذف
            کنید.
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="flex flex-wrap gap-2">
        {PRODUCT_FIELD_KEYS.map((key) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={active === key ? "default" : "outline"}
            onClick={() => setActive(key)}
          >
            {PRODUCT_FIELD_LABELS[key]}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {PRODUCT_FIELD_LABELS[active]}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <div className="min-w-0 flex-1 space-y-1">
              <Label htmlFor="new-value" className="sr-only">
                مقدار جدید
              </Label>
              <Input
                id="new-value"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="مقدار پیشنهادی جدید"
              />
            </div>
            <Button type="button" onClick={() => void addValue()}>
              <Plus className="size-4" />
            </Button>
          </div>

          {loading ? (
            <p className="text-sm text-muted-foreground">در حال بارگذاری…</p>
          ) : list.length === 0 ? (
            <p className="text-sm text-muted-foreground">مقداری ثبت نشده است.</p>
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {list.map((value) => (
                <li
                  key={value}
                  className="flex items-center justify-between gap-2 px-3 py-2"
                >
                  <span className="text-sm">{value}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => void removeValue(value)}
                    aria-label="حذف"
                  >
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}