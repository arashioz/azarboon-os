import { useCallback, useEffect, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  Pressable,
  Alert,
} from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../../../src/context/AuthContext";
import {
  apiGenerateRawQr,
  apiListQrCompanies,
  type QrCompanySummary,
  type WarehouseQrItem,
} from "../../../src/lib/api-warehouse";
import {
  apiListProductTypes,
  type ProductTypeItem,
} from "../../../src/lib/api-product-types";
import { QrPreviewModal } from "../../../src/components/QrPreviewModal";
import { AppText } from "../../../src/components/AppText";
import { printQrItemsFromApi } from "../../../src/lib/print-qr-labels";
import { qrItemCaption, qrItemPreviewTitle } from "../../../src/lib/warehouse-qr-display";
import { Btn, Card, Field, Muted, Screen, Title } from "../../../src/components/ui";
import { AppLoadingOverlay } from "../../../src/components/AppLoading";
import { colors, radius, spacing } from "../../../src/constants/theme";

const COUNTS = [1, 5, 10, 20] as const;

export default function WarehouseCreateQrScreen() {
  const { token } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [companies, setCompanies] = useState<QrCompanySummary[]>([]);
  const [productTypes, setProductTypes] = useState<ProductTypeItem[]>([]);
  const [productTypeSlug, setProductTypeSlug] = useState("door");
  const [company, setCompany] = useState("");
  const [count, setCount] = useState<(typeof COUNTS)[number]>(5);
  const [created, setCreated] = useState<WarehouseQrItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [preview, setPreview] = useState<WarehouseQrItem | null>(null);

  const selectedSummary = companies.find((c) => c.company === company.trim());
  const nextSeq = selectedSummary?.nextSequence ?? 1;

  const loadCompanies = useCallback(async () => {
    if (!token) return;
    const res = await apiListQrCompanies(token);
    setCompanies(res.companies);
  }, [token]);

  useEffect(() => {
    void loadCompanies();
  }, [loadCompanies]);

  useEffect(() => {
    if (!token) return;
    void apiListProductTypes(token).then((res) => {
      setProductTypes(res.items);
      if (!res.items.some((t) => t.slug === productTypeSlug) && res.items[0]) {
        setProductTypeSlug(res.items[0].slug);
      }
    });
  }, [token]);

  async function generate() {
    if (!token || !company.trim()) {
      Alert.alert("شرکت / نام", "نام شرکت یا برچسب را وارد کنید.");
      return;
    }
    setLoading(true);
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
    } catch (e) {
      Alert.alert("خطا", e instanceof Error ? e.message : "تولید ناموفق");
    } finally {
      setLoading(false);
    }
  }

  async function printAll() {
    if (!token || !created.length) return;
    setPrinting(true);
    try {
      await printQrItemsFromApi(
        token,
        created.map((i) => ({
          imageUrl: i.imageUrl!,
          caption: qrItemCaption(i) ?? i.batchLabel,
        })),
      );
    } catch (e) {
      Alert.alert("چاپ", e instanceof Error ? e.message : "ناموفق");
    } finally {
      setPrinting(false);
    }
  }

  return (
    <Screen>
      <AppLoadingOverlay
        visible={loading || printing}
        label={printing ? "آماده‌سازی چاپ…" : "در حال ساخت QR…"}
      />
      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={styles.steps}>
          {["شروع", "دسته", "برچسب", "تعداد", "نتیجه"].map((label, i) => (
            <View key={label} style={styles.stepItem}>
              <View
                style={[
                  styles.stepDot,
                  step >= i && styles.stepDotActive,
                  step === i && styles.stepDotCurrent,
                ]}
              >
                <AppText variant="caption" style={styles.stepNum}>
                  {i + 1}
                </AppText>
              </View>
              <AppText variant="caption" muted={step !== i}>
                {label}
              </AppText>
            </View>
          ))}
        </View>

        {step === 0 ? (
          <Card>
            <Title>ساخت QR برچسب</Title>
            <Muted>
              ابتدا نوع محصول (درب، قفل، …) را انتخاب کنید؛ سپس برچسب شرکتی و
              شماره خودکار.
            </Muted>
            <Btn label="شروع" onPress={() => setStep(1)} />
          </Card>
        ) : null}

        {step === 1 ? (
          <Card>
            <Title>دسته محصول</Title>
            <Muted>
              هنگام اتصال QR به محصول، فرم همین فیلدها باز می‌شود.
            </Muted>
            <View style={styles.chips}>
              {productTypes.map((t) => (
                <Pressable
                  key={t.slug}
                  onPress={() => setProductTypeSlug(t.slug)}
                  style={[
                    styles.chip,
                    productTypeSlug === t.slug && styles.chipOn,
                  ]}
                >
                  <AppText variant="caption">{t.name}</AppText>
                </Pressable>
              ))}
            </View>
            <Btn label="مرحله بعد" onPress={() => setStep(2)} />
            <Btn label="قبلی" variant="ghost" onPress={() => setStep(0)} />
          </Card>
        ) : null}

        {step === 2 ? (
          <Card>
            <Title>نام شرکت یا برچسب</Title>
            <Field
              label="شرکت / نام"
              value={company}
              onChangeText={setCompany}
              placeholder="مثلاً آذر، پنجره آپ…"
            />
            {selectedSummary ? (
              <Muted>
                قبلاً {selectedSummary.count} عدد — شماره بعدی: {nextSeq}
              </Muted>
            ) : company.trim() ? (
              <Muted>اولین QR این دسته — شماره ۱</Muted>
            ) : null}
            {companies.length > 0 ? (
              <View style={styles.chips}>
                {companies.map((c) => (
                  <Pressable
                    key={c.company}
                    onPress={() => setCompany(c.company)}
                    style={[
                      styles.chip,
                      company === c.company && styles.chipOn,
                    ]}
                  >
                    <AppText variant="caption">
                      {c.company} ({c.nextSequence}+)
                    </AppText>
                  </Pressable>
                ))}
              </View>
            ) : null}
            <Btn
              label="مرحله بعد"
              onPress={() => {
                if (!company.trim()) {
                  Alert.alert("نام الزامی است");
                  return;
                }
                setStep(3);
              }}
            />
            <Btn label="قبلی" variant="ghost" onPress={() => setStep(1)} />
          </Card>
        ) : null}

        {step === 3 ? (
          <Card>
            <Title>تعداد QR</Title>
            <Muted>
              {productTypes.find((t) => t.slug === productTypeSlug)?.name} —{" "}
              {company.trim()} — از شماره {nextSeq} تا {nextSeq + count - 1}
            </Muted>
            <View style={styles.countRow}>
              {COUNTS.map((n) => (
                <Btn
                  key={n}
                  label={String(n)}
                  compact
                  variant={count === n ? "primary" : "outline"}
                  onPress={() => setCount(n)}
                />
              ))}
            </View>
            <Btn
              label={loading ? "…" : `ساخت ${count} QR`}
              onPress={() => void generate()}
              loading={loading}
            />
            <Btn label="قبلی" variant="ghost" onPress={() => setStep(2)} />
          </Card>
        ) : null}

        {step === 4 ? (
          <Card>
            <Title>ساخته شد</Title>
            <Muted>{created.length} برچسب برای «{company.trim()}»</Muted>
            <Btn
              label="چاپ همه"
              variant="secondary"
              onPress={() => void printAll()}
              loading={printing}
            />
            {created.map((item) => (
              <Pressable
                key={item.id}
                style={styles.resultRow}
                onPress={() => setPreview(item)}
              >
                <AppText variant="body">{item.batchLabel ?? item.code}</AppText>
                <AppText variant="caption" muted>
                  بزرگ‌نمایی
                </AppText>
              </Pressable>
            ))}
            <Btn
              label="لیست برچسب‌ها"
              variant="outline"
              onPress={() => router.push("/(tabs)/warehouse/labels")}
            />
            <Btn
              label="ساخت دسته جدید"
              variant="ghost"
              onPress={() => {
                setStep(0);
                setCreated([]);
                setCompany("");
                setProductTypeSlug("door");
              }}
            />
          </Card>
        ) : null}
      </ScrollView>

      <QrPreviewModal
        visible={!!preview}
        onClose={() => setPreview(null)}
        imageUrl={preview?.imageUrl ?? null}
        title={preview ? qrItemPreviewTitle(preview) : "QR"}
        subtitle={preview?.batchLabel ?? preview?.catalogUrl}
        printing={printing}
        onPrint={
          preview && token
            ? () => {
                void (async () => {
                  setPrinting(true);
                  try {
                    await printQrItemsFromApi(token, [
                      {
                        imageUrl: preview.imageUrl!,
                        caption: qrItemCaption(preview) ?? preview.batchLabel,
                      },
                    ]);
                  } catch (e) {
                    Alert.alert(
                      "چاپ",
                      e instanceof Error ? e.message : "ناموفق",
                    );
                  } finally {
                    setPrinting(false);
                  }
                })();
              }
            : undefined
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  steps: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    marginBottom: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  stepItem: { alignItems: "center", gap: 4, flex: 1 },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.card,
  },
  stepDotActive: { borderColor: colors.primary },
  stepDotCurrent: { backgroundColor: colors.secondary },
  stepNum: { fontWeight: "700", color: colors.primary },
  chips: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 8,
    marginVertical: spacing.sm,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipOn: {
    borderColor: colors.primary,
    backgroundColor: colors.secondary,
  },
  countRow: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 8,
    marginVertical: spacing.sm,
  },
  resultRow: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
  },
});