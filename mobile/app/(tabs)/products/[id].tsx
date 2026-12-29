import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, StyleSheet, Alert, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useAuth } from "../../../src/context/AuthContext";
import {
  apiDeleteProduct,
  apiGetFieldOptions,
  apiGetProduct,
  apiUpdateProduct,
  type FieldOptionsMap,
} from "../../../src/lib/api-products";
import {
  buildVariantUploadPayload,
  collectRemovedVariantImages,
  draftsFromProduct,
  type ColorVariantDraft,
} from "../../../src/lib/product-display";
import {
  emptyProductFields,
  type ProductFieldValues,
} from "../../../src/lib/product-fields";
import type { PickedImage } from "../../../src/lib/api-products";
import { DescriptionVoiceField } from "../../../src/components/DescriptionVoiceField";
import { ProductColorVariantsEditor } from "../../../src/components/ProductColorVariantsEditor";
import {
  ProductTypeDynamicForm,
  emptyValuesFromType,
} from "../../../src/components/ProductTypeDynamicForm";
import {
  apiGetProductType,
  type ProductFieldBag,
  type ProductTypeItem,
} from "../../../src/lib/api-product-types";
import {
  updateInputFromTypeValues,
  validateTypeValues,
} from "../../../src/lib/product-type-submit";
import { AppText } from "../../../src/components/AppText";
import { Btn, Card, Muted, Screen, Title } from "../../../src/components/ui";
import { colors, spacing } from "../../../src/constants/theme";
import { alertMessage, confirmAsync } from "../../../src/lib/confirm";
import {
  AppLoading,
  AppLoadingOverlay,
} from "../../../src/components/AppLoading";

export default function EditProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { token } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [options, setOptions] = useState<FieldOptionsMap>({});
  const [typeSlug, setTypeSlug] = useState("door");
  const [typeDef, setTypeDef] = useState<ProductTypeItem | null>(null);
  const [typeValues, setTypeValues] = useState<ProductFieldBag>({});
  const [fields, setFields] = useState<ProductFieldValues>(emptyProductFields);
  const [variants, setVariants] = useState<ColorVariantDraft[]>([]);
  const [activeColor, setActiveColor] = useState<string | null>(null);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [voiceUrl, setVoiceUrl] = useState<string | null>(null);
  const [voiceFile, setVoiceFile] = useState<PickedImage | null>(null);
  const [clearVoice, setClearVoice] = useState(false);
  const [initialImagesByColor, setInitialImagesByColor] = useState<
    Record<string, string[]>
  >({});

  const load = useCallback(async () => {
    if (!token || !id) return;
    setLoading(true);
    setError(null);
    try {
      const [p, o] = await Promise.all([
        apiGetProduct(token, id),
        apiGetFieldOptions(token),
      ]);
      const pr = p.product;
      const slug = pr.productTypeSlug ?? "door";
      setTypeSlug(slug);
      const typeRes = await apiGetProductType(token, slug);
      setTypeDef(typeRes.item);
      const base = emptyValuesFromType(typeRes.item.fields);
      const merged = { ...base, ...(pr.typeValues ?? {}) };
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
      setFields({
        model: pr.model,
        handleType: pr.handleType ?? "",
        lock: pr.lock ?? "",
        direction: pr.direction ?? "",
        floor: pr.floor ?? "",
        company: pr.company ?? "",
        size: pr.size ?? "",
        description: pr.description ?? "",
      });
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
      setQrCode(pr.warehouseQr?.code ?? null);
      setVoiceUrl(pr.descriptionVoiceUrl ?? null);
      setVoiceFile(null);
      setClearVoice(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "بارگذاری ناموفق");
    } finally {
      setLoading(false);
    }
  }, [token, id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function save() {
    if (!token || !id) return;
    if (!typeDef) return;
    const validation = validateTypeValues(typeDef.fields, typeValues);
    if (validation) {
      setError(validation);
      return;
    }
    const hasAnyImage = variants.some(
      (v) => v.files.length > 0 || v.existingImages.length > 0,
    );
    if (!hasAnyImage) {
      setError("حداقل یک عکس در یکی از رنگ‌ها لازم است.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const hasNewFiles = variants.some((v) => v.files.length > 0);
      const upload = hasNewFiles ? buildVariantUploadPayload(variants) : null;
      if (hasNewFiles && !upload) {
        setError("خطا در آماده‌سازی عکس‌ها.");
        setSaving(false);
        return;
      }
      const removed = collectRemovedVariantImages(
        variants,
        initialImagesByColor,
      );
      const payload = updateInputFromTypeValues(typeSlug, typeValues, {
        descriptionVoice: voiceFile,
        clearDescriptionVoice: clearVoice,
        defaultColor: activeColor ?? upload?.defaultColor ?? undefined,
        ...(removed.length
          ? { removeVariantImagesJson: JSON.stringify(removed) }
          : {}),
        ...(upload
          ? {
              variantUploadPlan: upload.variantUploadPlan,
              variantImages: upload.variantImages,
            }
          : {}),
      });
      await apiUpdateProduct(token, id, payload);
      await load();
      Alert.alert("ذخیره شد", "تغییرات محصول ثبت شد.");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "ذخیره ناموفق";
      setError(msg);
      Alert.alert("خطا", msg);
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!token || !id) return;
    const ok = await confirmAsync("حذف محصول", "مطمئنید؟", {
      confirmLabel: "حذف",
    });
    if (!ok) return;
    setDeleting(true);
    try {
      await apiDeleteProduct(token, id);
      router.replace("/(tabs)/products");
    } catch (e) {
      alertMessage("خطا", e instanceof Error ? e.message : "حذف ناموفق");
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <Screen>
        <AppLoading label="بارگذاری محصول…" />
      </Screen>
    );
  }

  return (
    <Screen>
      <AppLoadingOverlay visible={deleting || saving} label={deleting ? "در حال حذف…" : "در حال ذخیره…"} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <Muted>
          {[
            typeValues.company,
            typeValues.model,
            activeColor,
            typeValues.handleType,
            typeValues.lock,
            typeValues.direction,
            typeValues.floor,
            typeValues.size,
          ]
            .map((v) => (typeof v === "string" ? v.trim() : ""))
            .filter(Boolean)
            .join(" - ") ||
            String(typeValues.model ?? "")}
        </Muted>

        {typeDef ? (
          <Card>
            <Title>مشخصات ({typeDef.name})</Title>
            <ProductTypeDynamicForm
              fields={typeDef.fields}
              values={typeValues}
              onChange={setTypeValues}
              globalOptions={options}
            />
          </Card>
        ) : null}

        <DescriptionVoiceField
          token={token}
          existingVoiceUrl={voiceUrl}
          pending={voiceFile}
          onPending={setVoiceFile}
          clearVoice={clearVoice}
          onClearVoice={setClearVoice}
        />

        <Card>
          <Title>رنگ و گالری</Title>
          <AppText variant="caption" muted style={styles.hint}>
            عکس‌های جدید به رنگ فعال اضافه می‌شوند.
          </AppText>
          <ProductColorVariantsEditor
            variants={variants}
            onChange={setVariants}
            colorOptions={options.color ?? []}
            activeColor={activeColor}
            onActiveColorChange={setActiveColor}
          />
        </Card>

        {qrCode ? (
          <Card>
            <Muted>QR متصل: {qrCode}</Muted>
          </Card>
        ) : null}

        {error ? (
          <AppText variant="caption" style={styles.error}>
            {error}
          </AppText>
        ) : null}

        <Btn label="ذخیره تغییرات" onPress={() => void save()} loading={saving} />
        <Btn label="حذف محصول" variant="outline" onPress={() => void remove()} />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { marginBottom: spacing.sm },
  error: { color: colors.destructive, marginBottom: spacing.sm },
});