"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { DashboardGate } from "@/components/admin/dashboard-gate";
import { ProductColorVariantsEditor } from "@/components/products/product-color-variants-editor";
import { DescriptionVoiceField } from "@/components/products/description-voice-field";
import {
  ProductTypeDynamicForm,
  emptyValuesFromType,
} from "@/components/products/product-type-dynamic-form";
import {
  apiCreateProduct,
  apiGetFieldOptions,
  type FieldOptionsMap,
} from "@/lib/api-products";
import {
  apiGetProductType,
  apiListProductTypes,
  type ProductFieldBag,
  type ProductTypeItem,
} from "@/lib/api-product-types";
import {
  buildVariantUploadPayload,
  type ColorVariantDraft,
} from "@/lib/product-display";
import {
  createInputFromTypeValues,
  validateTypeValues,
} from "@/lib/product-type-submit";
import { getToken } from "@/lib/auth-storage";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function NewProductPage() {
  return (
    <DashboardGate title="ثبت محصول">
      <Suspense fallback={<p className="text-sm text-muted-foreground">…</p>}>
        <NewProductForm />
      </Suspense>
    </DashboardGate>
  );
}

function NewProductForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const qrCode = searchParams.get("qrCode");
  const qrTypeSlug = searchParams.get("productTypeSlug");

  const [types, setTypes] = useState<ProductTypeItem[]>([]);
  const [typeSlug, setTypeSlug] = useState(qrTypeSlug ?? "door");
  const [typeDef, setTypeDef] = useState<ProductTypeItem | null>(null);
  const [typeValues, setTypeValues] = useState<ProductFieldBag>({});
  const [options, setOptions] = useState<FieldOptionsMap>({});
  const [variants, setVariants] = useState<ColorVariantDraft[]>([
    { color: "سفید", files: [], existingImages: [] },
  ]);
  const [activeColor, setActiveColor] = useState("سفید");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [clearVoice, setClearVoice] = useState(false);

  useEffect(() => {
    const token = getToken();
    if (!token) return;
    apiGetFieldOptions(token).then((res) => {
      setOptions(res.options);
      const first =
        res.options.color?.[0] ?? variants[0]?.color ?? "سفید";
      if (variants.length === 1 && !variants[0].files.length) {
        setVariants([{ color: first, files: [], existingImages: [] }]);
        setActiveColor(first);
      }
    });
    void apiListProductTypes(token).then((res) => setTypes(res.items));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (qrTypeSlug) setTypeSlug(qrTypeSlug);
  }, [qrTypeSlug]);

  useEffect(() => {
    const token = getToken();
    if (!token || !typeSlug) return;
    void apiGetProductType(token, typeSlug).then((res) => {
      setTypeDef(res.item);
      setTypeValues(emptyValuesFromType(res.item.fields));
    });
  }, [typeSlug]);

  const totalImages = variants.reduce(
    (n, v) => n + v.files.length + v.existingImages.length,
    0,
  );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!typeDef) return;
    const validation = validateTypeValues(typeDef.fields, typeValues);
    if (validation) {
      setError(validation);
      return;
    }
    if (totalImages === 0) {
      setError("برای حداقل یک رنگ یک عکس در گالری لازم است.");
      return;
    }
    const token = getToken();
    if (!token) return;
    setError(null);
    setLoading(true);
    try {
      const upload = buildVariantUploadPayload(variants);
      if (!upload) {
        setError("بارگذاری تصاویر ناموفق بود.");
        return;
      }
      const payload = createInputFromTypeValues(typeSlug, typeValues, {
        descriptionVoice: voiceFile,
        clearDescriptionVoice: clearVoice,
        variantUploadPlan: upload.variantUploadPlan,
        variantImages: upload.variantImages,
        defaultColor: activeColor || upload.defaultColor,
        warehouseQrCode: qrCode ?? undefined,
      });
      await apiCreateProduct(token, payload);
      router.replace(
        qrCode ? "/dashboard/warehouse/create" : "/dashboard/products",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "ثبت ناموفق");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {qrCode ? (
        <Alert>
          <AlertTitle>اتصال به QR</AlertTitle>
          <AlertDescription>
            این محصول پس از ثبت به برچسب اسکن‌شده وصل می‌شود.
          </AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>دسته محصول</CardTitle>
          <CardDescription>
            فیلدها بر اساس دسته تنظیم می‌شوند.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {types.map((t) => (
              <Button
                key={t.slug}
                type="button"
                size="sm"
                disabled={!!qrTypeSlug && t.slug !== qrTypeSlug}
                variant={typeSlug === t.slug ? "default" : "outline"}
                onClick={() => setTypeSlug(t.slug)}
              >
                {t.name}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>مشخصات</CardTitle>
          <CardDescription>
            عنوان در کاتالوگ: شرکت / مدل / رنگ
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {typeDef ? (
            <ProductTypeDynamicForm
              fields={typeDef.fields}
              values={typeValues}
              onChange={setTypeValues}
              globalOptions={options}
            />
          ) : (
            <p className="text-sm text-muted-foreground">بارگذاری فیلدها…</p>
          )}
          <DescriptionVoiceField
            existingVoiceUrl={null}
            pendingFile={voiceFile}
            onPendingFile={setVoiceFile}
            clearVoice={clearVoice}
            onClearVoice={setClearVoice}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>رنگ و گالری</CardTitle>
          <CardDescription>
            رنگ را از پالت انتخاب کنید؛ عکس‌ها به رنگ فعال اضافه می‌شوند.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProductColorVariantsEditor
            variants={variants}
            onChange={setVariants}
            colorOptions={options.color ?? []}
            activeColor={activeColor}
            onActiveColorChange={setActiveColor}
          />
        </CardContent>
      </Card>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>خطا</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Button
        type="submit"
        className={cn("h-11 w-full")}
        disabled={loading || totalImages === 0 || !typeDef}
      >
        {loading ? "در حال ثبت…" : "ثبت محصول"}
      </Button>
    </form>
  );
}