"use client";

import { useCallback, useEffect, useState } from "react";
import {
  apiGenerateRawQr,
  apiListQrCompanies,
  type QrCompanySummary,
  type WarehouseQrItem,
} from "@/lib/api-warehouse";
import {
  apiListProductTypes,
  type ProductTypeItem,
} from "@/lib/api-product-types";
import { getToken } from "@/lib/auth-storage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

const COUNTS = [1, 5, 10, 20] as const;
const STEP_LABELS = ["شروع", "دسته", "برچسب", "تعداد", "نتیجه"] as const;

type Props = {
  onGenerated?: () => void;
};

export function QrGenerateWizard({ onGenerated }: Props) {
  const [step, setStep] = useState(0);
  const [companies, setCompanies] = useState<QrCompanySummary[]>([]);
  const [productTypes, setProductTypes] = useState<ProductTypeItem[]>([]);
  const [productTypeSlug, setProductTypeSlug] = useState("door");
  const [company, setCompany] = useState("");
  const [count, setCount] = useState<(typeof COUNTS)[number]>(5);
  const [created, setCreated] = useState<WarehouseQrItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSummary = companies.find((c) => c.company === company.trim());
  const nextSeq = selectedSummary?.nextSequence ?? 1;

  const loadCompanies = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    const res = await apiListQrCompanies(token);
    setCompanies(res.companies);
  }, []);

  useEffect(() => {
    void loadCompanies();
    const token = getToken();
    if (!token) return;
    void apiListProductTypes(token).then((res) => {
      setProductTypes(res.items);
      setProductTypeSlug((cur) =>
        res.items.some((t) => t.slug === cur)
          ? cur
          : (res.items[0]?.slug ?? "door"),
      );
    });
  }, [loadCompanies]);

  async function generate() {
    const token = getToken();
    if (!token || !company.trim()) {
      setError("نام شرکت یا برچسب را وارد کنید.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiGenerateRawQr(
        token,
        count,
        company.trim(),
        productTypeSlug,
      );
      setCreated(res.items);
      setStep(4);
      await loadCompanies();
      onGenerated?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "تولید ناموفق");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>ساخت QR برچسب (شرکت + دسته)</CardTitle>
        <CardDescription>
          شماره‌گذاری خودکار روی برچسب؛ دسته تعیین می‌کند هنگام اسکن چه فرمی
          باز شود.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap justify-between gap-2 text-center text-xs text-muted-foreground">
          {STEP_LABELS.map((label, i) => (
            <span
              key={label}
              className={cn(
                "min-w-[3rem]",
                step >= i && "font-medium text-foreground",
              )}
            >
              {i + 1}. {label}
            </span>
          ))}
        </div>

        {step === 0 ? (
          <Button type="button" className="w-full" onClick={() => setStep(1)}>
            شروع
          </Button>
        ) : null}

        {step === 1 ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">دسته محصول روی QR</p>
            <div className="flex flex-wrap gap-2">
              {productTypes.map((t) => (
                <Button
                  key={t.slug}
                  type="button"
                  size="sm"
                  variant={productTypeSlug === t.slug ? "default" : "outline"}
                  onClick={() => setProductTypeSlug(t.slug)}
                >
                  {t.name}
                </Button>
              ))}
            </div>
            <Button type="button" className="w-full" onClick={() => setStep(2)}>
              ادامه
            </Button>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="qr-company">نام شرکت / برچسب</Label>
              <Input
                id="qr-company"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="مثلاً آذربون، فلان کارخانه…"
                list="qr-company-suggestions"
              />
              <datalist id="qr-company-suggestions">
                {companies.map((c) => (
                  <option key={c.company} value={c.company} />
                ))}
              </datalist>
            </div>
            <p className="text-xs text-muted-foreground">
              شماره بعدی برای این برچسب: {nextSeq}
            </p>
            <Button
              type="button"
              className="w-full"
              disabled={!company.trim()}
              onClick={() => setStep(3)}
            >
              ادامه
            </Button>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {COUNTS.map((n) => (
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
              type="button"
              className="w-full"
              disabled={loading}
              onClick={() => void generate()}
            >
              {loading ? "…" : `تولید ${count} QR`}
            </Button>
          </div>
        ) : null}

        {step === 4 ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">
              {created.length} برچسب ساخته شد
            </p>
            <ul className="max-h-40 space-y-1 overflow-auto text-xs text-muted-foreground">
              {created.map((i) => (
                <li key={i.id}>
                  {i.batchLabel ?? i.code} — {i.productTypeSlug ?? "door"}
                </li>
              ))}
            </ul>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => {
                setStep(0);
                setCreated([]);
              }}
            >
              ساخت دسته جدید
            </Button>
          </div>
        ) : null}

        {error ? (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}