import { useCallback, useEffect, useRef, useState } from "react";
import {
  Text,
  StyleSheet,
  View,
  TextInput,
  ScrollView,
  Linking,
  Platform,
  Pressable,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useAuth } from "../../../src/context/AuthContext";
import { apiLookupWarehouseQr, type QrLookupResult } from "../../../src/lib/api-warehouse";
import { parseWarehouseQrCode } from "../../../src/lib/parse-qr-code";
import {
  productDisplayTitle,
  productListDashLabel,
} from "../../../src/lib/product-display";
import {
  pickAndDecodeQr,
  webInsecureForCamera,
} from "../../../src/lib/decode-qr-image";
import { AuthImage } from "../../../src/components/AuthImage";
import { ImagePreviewModal } from "../../../src/components/ImagePreviewModal";
import { QrPreviewModal } from "../../../src/components/QrPreviewModal";
import type { WarehouseQrItem } from "../../../src/lib/api-warehouse";
import { ProductWarehouseStatus } from "../../../src/components/ProductWarehouseStatus";
import { ProductListDescriptionRow } from "../../../src/components/ProductListDescriptionRow";
import { Btn, Card, Field, Muted, Screen, Title } from "../../../src/components/ui";
import {
  AppLoading,
  AppLoadingOverlay,
} from "../../../src/components/AppLoading";
import { colors } from "../../../src/constants/theme";
import { subscribeWarehouseFlowReset } from "../../../src/lib/warehouse-flow-reset";

export default function WarehouseScanScreen() {
  const { token } = useAuth();
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [paused, setPaused] = useState(false);
  const [manual, setManual] = useState("");
  const [result, setResult] = useState<QrLookupResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [permMsg, setPermMsg] = useState<string | null>(null);
  const busy = useRef(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [qrPreview, setQrPreview] = useState<WarehouseQrItem | null>(null);

  const insecureWeb = Platform.OS === "web" && webInsecureForCamera();
  const canUseLiveCamera =
    permission?.granted && !insecureWeb;

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === "web" || permission?.granted) return;
      void requestPermission();
    }, [permission?.granted, requestPermission]),
  );

  const lookup = useCallback(
    async (raw: string) => {
      if (!token || busy.current) return;
      const code = parseWarehouseQrCode(raw);
      if (!code) {
        setError("QR شناخته نشد.");
        return;
      }
      busy.current = true;
      setLookingUp(true);
      setPaused(true);
      setError(null);
      try {
        const data = await apiLookupWarehouseQr(token, code);
        setResult(data);
      } catch (e) {
        setError(e instanceof Error ? e.message : "خطا");
        setPaused(false);
      } finally {
        busy.current = false;
        setLookingUp(false);
      }
    },
    [token],
  );

  async function askCamera() {
    setPermMsg(null);
    const res = await requestPermission();
    if (!res.granted) {
      setPermMsg(
        res.canAskAgain
          ? "اجازه دوربین داده نشد."
          : "دوربین در تنظیمات گوشی غیرفعال است.",
      );
    }
  }

  async function scanFromGallery() {
    setError(null);
    try {
      const raw = await pickAndDecodeQr();
      if (raw) await lookup(raw);
      else setError("QR در تصویر پیدا نشد.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در خواندن تصویر");
    }
  }

  const resetScanState = useCallback(() => {
    setResult(null);
    setPaused(false);
    setError(null);
    setManual("");
    busy.current = false;
    setImagePreview(null);
    setQrPreview(null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      resetScanState();
    }, [resetScanState]),
  );

  useEffect(() => {
    return subscribeWarehouseFlowReset(resetScanState);
  }, [resetScanState]);

  if (!permission) {
    return (
      <Screen>
        <AppLoading label="آماده‌سازی دوربین…" />
      </Screen>
    );
  }

  return (
    <Screen>
      <AppLoadingOverlay visible={lookingUp} label="بررسی QR…" />
      <ScrollView keyboardShouldPersistTaps="handled">
        {!result ? (
          <>
            {insecureWeb ? (
              <Card>
                <Muted>
                  در مرورگر با آدرس http دوربین زنده کار نمی‌کند. از «Expo Go»
                  استفاده کنید، آدرس HTTPS باز کنید، یا عکس QR را از گالری بخوانید.
                </Muted>
              </Card>
            ) : null}

            {canUseLiveCamera ? (
              <View style={styles.cameraWrap}>
                <CameraView
                  style={styles.camera}
                  facing="back"
                  barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                  onBarcodeScanned={
                    paused ? undefined : ({ data }) => void lookup(data)
                  }
                />
              </View>
            ) : (
              <Card>
                <Muted>
                  {permission.granted
                    ? "دوربین زنده در دسترس نیست."
                    : "برای اسکن زنده به دوربین اجازه دهید."}
                </Muted>
                {permMsg ? <Text style={styles.error}>{permMsg}</Text> : null}
                <Btn label="اجازه دوربین" onPress={() => void askCamera()} />
                {!permission.canAskAgain ? (
                  <Btn
                    label="باز کردن تنظیمات"
                    variant="outline"
                    onPress={() => void Linking.openSettings()}
                  />
                ) : null}
              </Card>
            )}

            <Btn
              label="خواندن QR از عکس گالری"
              variant="outline"
              onPress={() => void scanFromGallery()}
            />

            <Field
              label="ورود دستی"
              value={manual}
              onChangeText={setManual}
              placeholder="لینک یا UUID"
            />
            <Btn label="بررسی کد" onPress={() => void lookup(manual)} />
          </>
        ) : (
          <>
            {!result.product ? <Title>QR خام</Title> : null}
            {result.qr.imageUrl ? (
              <Pressable onPress={() => setQrPreview(result.qr)}>
                <AuthImage src={result.qr.imageUrl} style={styles.qr} />
              </Pressable>
            ) : null}
            {result.product ? (
              <View style={styles.linkedRow}>
                <View style={styles.checkBadge}>
                  <Text style={styles.checkMark}>✓</Text>
                </View>
                <View style={styles.linkedText}>
                  <Text style={styles.linkedLabel}>متصل به محصول</Text>
                  <Text style={styles.linkedName}>
                    {productDisplayTitle(result.product)}
                  </Text>
                  <Text style={styles.linkedSub} numberOfLines={2}>
                    {productListDashLabel(result.product)}
                  </Text>
                  <ProductListDescriptionRow
                    token={token}
                    description={result.product.description}
                    descriptionVoiceUrl={result.product.descriptionVoiceUrl}
                  />
                </View>
              </View>
            ) : null}
            {result.product?.images[0] ? (
              <Pressable
                onPress={() =>
                  setImagePreview(result.product!.images[0] ?? null)
                }
              >
                <AuthImage
                  src={result.product.images[0]}
                  style={styles.product}
                />
              </Pressable>
            ) : null}
            {result.product ? (
              <ProductWarehouseStatus
                hasLenge={result.product.hasLenge}
                hasChaharChoub={result.product.hasChaharChoub}
              />
            ) : null}
            {!result.product ? (
              <Card>
                <Btn
                  label="ساخت محصول جدید"
                  onPress={() =>
                    router.push({
                      pathname: "/(tabs)/products/new",
                      params: {
                        qrCode: result.qr.code,
                        productTypeSlug: result.qr.productTypeSlug ?? "door",
                      },
                    })
                  }
                />
                <Btn
                  label="اتصال به محصول موجود"
                  variant="outline"
                  onPress={() =>
                    router.push({
                      pathname: "/(tabs)/warehouse/link",
                      params: { code: result.qr.code },
                    })
                  }
                />
              </Card>
            ) : (
              <Btn
                label="ویرایش محصول"
                variant="outline"
                onPress={() =>
                  router.push(`/(tabs)/products/${result.product!.id}`)
                }
              />
            )}
            <Btn label="اسکن دوباره" variant="ghost" onPress={resetScanState} />
          </>
        )}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </ScrollView>
      <ImagePreviewModal
        visible={!!imagePreview}
        onClose={() => setImagePreview(null)}
        imageUrl={imagePreview}
      />
      <QrPreviewModal
        visible={!!qrPreview}
        onClose={() => setQrPreview(null)}
        imageUrl={qrPreview?.imageUrl ?? null}
        title={
          result?.product
            ? productListDashLabel(result.product)
            : (qrPreview?.batchLabel ?? "QR")
        }
        subtitle={
          result?.product
            ? (qrPreview?.batchLabel ?? undefined)
            : qrPreview?.catalogUrl
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  cameraWrap: {
    height: 280,
    borderRadius: 14,
    overflow: "hidden",
    marginBottom: 12,
  },
  camera: { flex: 1 },
  qr: { width: 180, height: 180, alignSelf: "center", marginVertical: 12 },
  linkedRow: {
    flexDirection: "row-reverse",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#86EFAC",
    backgroundColor: "#F0FDF4",
  },
  checkBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#16A34A",
    alignItems: "center",
    justifyContent: "center",
  },
  checkMark: { color: "#fff", fontSize: 16, fontWeight: "700", lineHeight: 18 },
  linkedText: { flex: 1 },
  linkedLabel: {
    fontSize: 11,
    color: "#15803D",
    textAlign: "right",
    marginBottom: 2,
  },
  linkedName: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.foreground,
    textAlign: "right",
  },
  linkedSub: {
    fontSize: 11,
    color: colors.muted,
    textAlign: "right",
    marginTop: 4,
  },
  product: { width: "100%", height: 160, borderRadius: 12, marginBottom: 12 },
  error: { color: colors.destructive, textAlign: "right", marginTop: 8 },
});