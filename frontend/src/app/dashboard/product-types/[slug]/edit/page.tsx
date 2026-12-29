"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Trash2 } from "lucide-react";
import { DashboardGate } from "@/components/admin/dashboard-gate";
import {
  apiDeleteProductType,
  apiGetProductType,
  apiUpdateProductType,
  type ProductTypeFieldDef,
  type ProductTypeFieldKind,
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
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const KINDS: { id: ProductTypeFieldKind; label: string }[] = [
  { id: "suggest", label: "پیشنهادی" },
  { id: "text", label: "متن" },
  { id: "boolean", label: "دارد/ندارد" },
];

export default function ProductTypeEditPage() {
  const params = useParams<{ slug: string }>();
  return (
    <DashboardGate title="ویرایش دسته">
      <ProductTypeEdit slug={decodeURIComponent(params.slug)} />
    </DashboardGate>
  );
}

function ProductTypeEdit({ slug }: { slug: string }) {
  const router = useRouter();
  const [item, setItem] = useState<ProductTypeItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newKind, setNewKind] = useState<ProductTypeFieldKind>("suggest");

  const load = useCallback(async () => {
    const token = getToken();
    if (!token || !slug) return;
    const res = await apiGetProductType(token, slug);
    setItem(res.item);
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  function setFields(fields: ProductTypeFieldDef[]) {
    if (!item) return;
    setItem({ ...item, fields });
  }

  function addField() {
    if (!item || !newLabel.trim()) return;
    const key = `f_${Date.now().toString(36)}`;
    setFields([
      ...item.fields,
      {
        key,
        label: newLabel.trim(),
        kind: newKind,
        suggestions: newKind === "suggest" ? [] : [],
        required: false,
      },
    ]);
    setNewLabel("");
  }

  function updateField(key: string, patch: Partial<ProductTypeFieldDef>) {
    if (!item) return;
    setFields(
      item.fields.map((f) => (f.key === key ? { ...f, ...patch } : f)),
    );
  }

  function removeField(key: string) {
    if (!item) return;
    if (key === "model") {
      alert("فیلد مدل / نام حذف نمی‌شود.");
      return;
    }
    setFields(item.fields.filter((f) => f.key !== key));
  }

  async function save() {
    const token = getToken();
    if (!token || !item) return;
    setSaving(true);
    try {
      const res = await apiUpdateProductType(token, item.slug, {
        name: item.name,
        sortOrder: item.sortOrder,
        fields: item.fields,
      });
      setItem(res.item);
    } catch (e) {
      alert(e instanceof Error ? e.message : "ناموفق");
    } finally {
      setSaving(false);
    }
  }

  async function deleteType() {
    if (!item?.canDelete) {
      alert("دستهٔ درب همیشه باید در سیستم بماند.");
      return;
    }
    if (
      !confirm(
        `«${item.name}» حذف شود؟ اگر محصول یا QR داشته باشد امکان حذف نیست.`,
      )
    ) {
      return;
    }
    const token = getToken();
    if (!token) return;
    try {
      await apiDeleteProductType(token, item.slug);
      router.replace("/dashboard/product-types");
    } catch (e) {
      alert(e instanceof Error ? e.message : "حذف ناموفق");
    }
  }

  if (!item) {
    return <p className="text-sm text-muted-foreground">در حال بارگذاری…</p>;
  }

  return (
    <div className="space-y-4">
      <Link
        href="/dashboard/product-types"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "px-0")}
      >
        <ArrowRight className="size-4" />
        بازگشت
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>نام دسته</CardTitle>
        </CardHeader>
        <CardContent>
          <Input
            value={item.name}
            onChange={(e) => setItem({ ...item, name: e.target.value })}
          />
        </CardContent>
      </Card>

      {item.fields.map((f) => (
        <Card key={f.key}>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">{f.label}</CardTitle>
            {f.key !== "model" ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => removeField(f.key)}
              >
                <Trash2 className="size-4 text-destructive" />
              </Button>
            ) : null}
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              <Label>برچسب فیلد</Label>
              <Input
                value={f.label}
                onChange={(e) => updateField(f.key, { label: e.target.value })}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {KINDS.map((k) => (
                <Button
                  key={k.id}
                  type="button"
                  size="sm"
                  variant={f.kind === k.id ? "default" : "outline"}
                  onClick={() => updateField(f.key, { kind: k.id })}
                >
                  {k.label}
                </Button>
              ))}
            </div>
            {f.kind === "suggest" ? (
              <div className="space-y-2">
                <Label>پیشنهادها (با ، جدا)</Label>
                <Input
                  value={(f.suggestions ?? []).join("، ")}
                  onChange={(e) =>
                    updateField(f.key, {
                      suggestions: e.target.value
                        .split(/[،,]/)
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </div>
            ) : null}
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={!!f.required}
                onChange={(e) =>
                  updateField(f.key, { required: e.target.checked })
                }
              />
              الزامی
            </label>
          </CardContent>
        </Card>
      ))}

      <Card>
        <CardHeader>
          <CardTitle>فیلد جدید</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="برچسب فیلد"
          />
          <div className="flex flex-wrap gap-2">
            {KINDS.map((k) => (
              <Button
                key={k.id}
                type="button"
                size="sm"
                variant={newKind === k.id ? "default" : "outline"}
                onClick={() => setNewKind(k.id)}
              >
                {k.label}
              </Button>
            ))}
          </div>
          <Button type="button" variant="outline" onClick={addField}>
            افزودن فیلد
          </Button>
        </CardContent>
      </Card>

      <Button
        type="button"
        className="h-11 w-full"
        disabled={saving}
        onClick={() => void save()}
      >
        {saving ? "در حال ذخیره…" : "ذخیره دسته"}
      </Button>

      {item.canDelete !== false ? (
        <Button
          type="button"
          variant="destructive"
          className="h-11 w-full"
          onClick={() => void deleteType()}
        >
          حذف دسته
        </Button>
      ) : (
        <p className="text-center text-xs text-muted-foreground">
          دستهٔ درب قابل حذف نیست.
        </p>
      )}
    </div>
  );
}