import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ScrollView,
  Text,
  Image,
  View,
  StyleSheet,
  Pressable,
  Alert,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../../src/context/AuthContext";
import { DescriptionVoiceField } from "../../../src/components/DescriptionVoiceField";
import {
  ProductTypeDynamicForm,
  emptyValuesFromType,
} from "../../../src/components/ProductTypeDynamicForm";
import { ImagePreviewModal } from "../../../src/components/ImagePreviewModal";
import {
  apiCreateProduct,
  apiGetFieldOptions,
  type FieldOptionsMap,
  type PickedImage,
} from "../../../src/lib/api-products";
import {
  apiGetProductType,
  apiListProductTypes,
  type ProductFieldBag,
  type ProductTypeItem,
} from "../../../src/lib/api-product-types";
import {
  createInputFromTypeValues,
  validateTypeValues,
} from "../../../src/lib/product-type-submit";
import { Btn, Card, Field, Muted, Screen, Title } from "../../../src/components/ui";
import { AppLoadingOverlay } from "../../../src/components/AppLoading";
import { colors, radius, spacing } from "../../../src/constants/theme";
import { requestWarehouseFlowReset } from "../../../src/lib/warehouse-flow-reset";

function paramString(v: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(v) ? v[0] : v;
  const t = raw?.trim();
  return t || undefined;
}

export default function NewProductScreen() {
  const { token } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{
    qrCode?: string;
    productTypeSlug?: string;
  }>();
  const qrCode = paramString(params.qrCode);
  const qrTypeSlug = paramString(params.productTypeSlug);
  const [types, setTypes] = useState<ProductTypeItem[]>([]);
  const [typeSlug, setTypeSlug] = useState(qrTypeSlug ?? "door");
  const [typeDef, setTypeDef] = useState<ProductTypeItem | null>(null);
  const [typeValues, setTypeValues] = useState<ProductFieldBag>({});
  const [options, setOptions] = useState<FieldOptionsMap>({});
  const [color, setColor] = useState("سفید");
  const [images, setImages] = useState<PickedImage[]>([]);
  const [voiceFile, setVoiceFile] = useState<PickedImage | null>(null);
  const [clearVoice, setClearVoice] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const resetFormFields = useCallback(
    (def: ProductTypeItem | null, colorDefault?: string) => {
      if (def) {
        setTypeValues(emptyValuesFromType(def.fields));
      }
      setImages([]);
      setVoiceFile(null);
      setClearVoice(false);
      setPreviewUri(null);
      setError(null);
      if (colorDefault) setColor(colorDefault);
      setFormKey((k) => k + 1);
    },
    [],
  );

  useEffect(() => {
    if (!token) return;
    void apiGetFieldOptions(token).then((res) => {
      setOptions(res.options);
      const c = res.options.color?.[0];
      if (c) setColor(c);
    });
    void apiListProductTypes(token).then((res) => setTypes(res.items));
  }, [token]);

  useEffect(() => {
    if (qrTypeSlug) setTypeSlug(qrTypeSlug);
  }, [qrTypeSlug]);

  useEffect(() => {
    if (!token || !typeSlug) return;
    void apiGetProductType(token, typeSlug).then((res) => {
      setTypeDef(res.item);
      setTypeValues(emptyValuesFromType(res.item.fields));
    });
  }, [token, typeSlug]);

  async function pickImages() {
    const res = await ImagePicker.launchImageLibraryAsync({
      allowsMultipleSelection: true,
      quality: 0.85,
      mediaTypes: ["images"],
    });
    if (res.canceled) return;
    const picked: PickedImage[] = res.assets.map((a, i) => ({
      uri: a.uri,
      name: a.fileName ?? `photo-${i}.jpg`,
      type: a.mimeType ?? "image/jpeg",
    }));
    setImages((prev) => [...prev, ...picked]);
  }

  async function submit() {
    if (!token || !typeDef) return;
    const validation = validateTypeValues(typeDef.fields, typeValues);
    if (validation) {
      setError(validation);
      return;
    }
    if (images.length === 0) {
      setError("حداقل یک عکس لازم است.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const plan = JSON.stringify([
        { color: color.trim() || "پیش‌فرض", count: images.length },
      ]);
      const payload = createInputFromTypeValues(typeSlug, typeValues, {
        descriptionVoice: voiceFile,
        clearDescriptionVoice: clearVoice,
        defaultColor: color.trim(),
        warehouseQrCode: qrCode ?? undefined,
        variantUploadPlan: plan,
        variantImages: images,
      });
      await apiCreateProduct(token, payload);
      const defaultColor = options.color?.[0] ?? "سفید";
      resetFormFields(typeDef, defaultColor);
      if (qrCode) {
        requestWarehouseFlowReset();
        router.setParams({ qrCode: "", productTypeSlug: "" });
        router.replace({
          pathname: "/(tabs)/warehouse/labels",
          params: { filter: "assigned" },
        });
        return;
      }
      Alert.alert("ثبت شد", "می‌توانید محصول بعدی را وارد کنید.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "ثبت ناموفق");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <AppLoadingOverlay visible={loading} label="در حال ثبت محصول…" />
      <ScrollView keyboardShouldPersistTaps="handled">
        {qrCode ? (
          <Card>
            <Muted>پس از ثبت به QR اسکن‌شده وصل می‌شود.</Muted>
          </Card>
        ) : null}
        <Card>
          <Title>دسته محصول</Title>
          <View style={styles.chips}>
            {types.map((t) => (
              <Pressable
                key={t.slug}
                disabled={!!qrTypeSlug}
                onPress={() => setTypeSlug(t.slug)}
                style={[styles.chip, typeSlug === t.slug && styles.chipOn]}
              >
                <Text style={styles.chipText}>{t.name}</Text>
              </Pressable>
            ))}
          </View>
        </Card>
        {typeDef ? (
          <Card key={formKey}>
            <Title>مشخصات</Title>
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
          existingVoiceUrl={null}
          pending={voiceFile}
          onPending={setVoiceFile}
          clearVoice={clearVoice}
          onClearVoice={setClearVoice}
        />
        <Field label="رنگ گالری" value={color} onChangeText={setColor} />
        <Title>گالری</Title>
        <Btn label="انتخاب عکس" variant="outline" onPress={() => void pickImages()} />
        <View style={styles.thumbs}>
          {images.map((img) => (
            <Pressable key={img.uri} onPress={() => setPreviewUri(img.uri)}>
              <Image source={{ uri: img.uri }} style={styles.thumb} />
            </Pressable>
          ))}
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Btn label="ثبت محصول" onPress={() => void submit()} loading={loading} />
      </ScrollView>
      <ImagePreviewModal
        visible={!!previewUri}
        onClose={() => setPreviewUri(null)}
        imageUrl={null}
        localUri={previewUri}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipOn: {
    borderColor: colors.primary,
    backgroundColor: colors.secondary,
  },
  chipText: { fontSize: 13, textAlign: "center" },
  thumbs: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 8,
    marginVertical: spacing.sm,
  },
  thumb: { width: 72, height: 72, borderRadius: 8 },
  error: { color: colors.destructive, textAlign: "right", marginBottom: 8 },
});