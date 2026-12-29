"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { ProductSoftDelete } from "@/components/products/product-soft-delete";
import { DashboardGate } from "@/components/admin/dashboard-gate";
import { ProductColorVariantsEditor } from "@/components/products/product-color-variants-editor";
import { DescriptionVoiceField } from "@/components/products/description-voice-field";
import {
  ProductTypeDynamicForm,
  emptyValuesFromType,
} from "@/components/products/product-type-dynamic-form";
import {
  apiGetFieldOptions,
  apiGetProduct,
  apiUpdateProduct,
  type FieldOptionsMap,
} from "@/lib/api-products";
import {
  apiGetProductType,
  type ProductFieldBag,
  type ProductTypeItem,
} from "@/lib/api-product-types";
import {
  buildVariantUploadPayload,
  collectRemovedVariantImages,
  draftsFromProduct,
  type ColorVariantDraft,
} from "@/lib/product-display";
import {
  updateInputFromTypeValues,
  validateTypeValues,
} from "@/lib/product-type-submit";
import { getToken } from "@/lib/auth-storage";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export default function EditProductPage() {
  return (
    <DashboardGate title="ویرایش محصول">
      <EditProductForm />
    </DashboardGate>
  );
}

function EditProductForm() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const [options, setOptions] = useState<FieldOptionsMap>({});
  const [typeSlug, setTypeSlug] = useState("door");
  const [typeDef, setTypeDef] = useState<ProductTypeItem | null>(null);
  const [typeValues, setTypeValues] = useState<ProductFieldBag>({});
  const [variants, setVariants] = useState<ColorVariantDraft[]>([]);
  const [activeColor, setActiveColor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [clearVoice, setClearVoice] = useState(false);
  const [initialImagesByColor, setInitialImagesByColor] = useState<
    Record<string, string[]>
  >({});
  const [modelLabel, setModelLabel] = useState("محصول");

  useEffect(() => {
    const token = getToken();
    if (!token || !id) return;
    Promise.all([apiGetProduct(token, id), apiGetFieldOptions(token)])
      .then(async ([p, o]) => {
        const pr = p.product;
        const slug = pr.productTypeSlug ?? "door";
        setTypeSlug(slug);
        const typeRes = await apiGetProductType(token, slug);
        setTypeDef(typeRes.item);
        const base = emptyValuesFromType(typeRes.item.fields);
        const merged: ProductFieldBag = {
          ...base,
          ...(pr.typeValues ?? {}),
        };
        merged.model = pr.model;
        if (pr.company) merged.company = pr.company;
        if (pr.size) merged.size = pr.size;
        if (pr.handleType) merged.handleType = pr.handleType;
        if (pr.lock) merged.lock = pr.lock;
        if (pr.direction) merged.direction = pr.direction;
        if (pr.floor) merged.floor = pr.floor;
        if (pr.description) merged.description = pr.description;
        merged.hasLenge = pr.hasLenge ?? false;
        merged.hasChaharChoub = pr.hasChaharChoub ?? false;
        setTypeValues(merged);
        setModelLabel(pr.model);
        setVoiceUrl(pr.descriptionVoiceUrl ?? null);
        setVoiceFile(null);
        setClearVoice(false);
        const drafts = draftsFromProduct(pr);
        setVariants(
          drafts.length
            ? drafts
            : [{ color: "سفید", files: [], existingImages: [] }],
        );
        const byColor: Record<string, string[]> = {};
        for (const d of drafts) {
          byColor[d.color] = [...d.existingImages];
        }
        setInitialImagesByColor(byColor);
        setActiveColor(pr.defaultColor ?? pr.color ?? drafts[0]?.color ?? null);
        setOptions(o.options);
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : "بارگذاری ناموفق"),
      )
      .finally(() => setLoading(false));
  }, [id]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!typeDef) return;
    const validation = validateTypeValues(typeDef.fields, typeValues);
    if (validation) {
      setError(validation);
      return;
    }
    const token = getToken();
    if (!token || !id) return;
    setSaving(true);
    setError(null);
    try {
      const hasNewFiles = variants.some((v) => v.files.length > 0);
      const upload = hasNewFiles
        ? buildVariantUploadPayload(variants)
        : null;
      const removed = collectRemovedVariantImages(
        variants,
        initialImagesByColor,
      );
      const payload = updateInputFromTypeValues(typeSlug, typeValues, {
        descriptionVoice: voiceFile,
        clearDescriptionVoice: clearVoice,
        ...(removed.length
          ? { removeVariantImagesJson: JSON.stringify(removed) }
          : {}),
        ...(upload
          ? {
              variantUploadPlan: upload.variantUploadPlan,
              variantImages: upload.variantImages,
            }
          : {}),
        defaultColor: activeColor ?? undefined,
      });
      await apiUpdateProduct(token, id, payload);
      router.replace("/dashboard/products");
    } catch (err) {
      setError(err instanceof Error ? err.message : "ذخیره ناموفق");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Skeleton className="h-64 w-full rounded-xl" />;

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Link
        href="/dashboard/products"
        className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "px-0")}
      >
        <ArrowRight className="size-4" />
        بازگشت
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>ویرایش مشخصات</CardTitle>
          <CardDescription>
            دسته: {typeDef?.name ?? typeSlug} — تغییرات در کاتالوگ QR هم اعمال
            می‌شود.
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
          ) : null}
          <DescriptionVoiceField
            productId={id}
            existingVoiceUrl={voiceUrl}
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
            عکس‌های جدید به رنگ فعال اضافه می‌شوند.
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

      <Button type="submit" className="h-11 w-full" disabled={saving || !typeDef}>
        {saving ? "در حال ذخیره…" : "ذخیره"}
      </Button>

      {id ? (
        <ProductSoftDelete
          productId={id}
          productName={modelLabel}
          variant="form"
          onDeleted={() => router.replace("/dashboard/products")}
        />
      ) : null}
    </form>
  );
}