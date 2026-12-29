import { useCallback, useEffect, useMemo, useState } from "react";
import {
  RefreshControl,
  Text,
  View,
  StyleSheet,
  Alert,
  Pressable,
  ScrollView,
} from "react-native";
import { useRouter, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useAuth } from "../../../src/context/AuthContext";
import {
  apiDeleteQr,
  apiListWarehouseQr,
  apiUnassignQr,
  type QrListFilter,
  type WarehouseQrItem,
} from "../../../src/lib/api-warehouse";
import {
  apiListProductTypes,
  type ProductTypeItem,
} from "../../../src/lib/api-product-types";
import { QrPreviewModal } from "../../../src/components/QrPreviewModal";
import { printQrItemsFromApi } from "../../../src/lib/print-qr-labels";
import {
  qrItemCaption,
  qrItemPreviewTitle,
} from "../../../src/lib/warehouse-qr-display";
import { AuthImage } from "../../../src/components/AuthImage";
import { Btn, Muted, Screen } from "../../../src/components/ui";
import { AppLoading, AppLoadingOverlay } from "../../../src/components/AppLoading";
import { colors, radius } from "../../../src/constants/theme";
import { alertMessage, confirmAsync } from "../../../src/lib/confirm";

const STATUS_FILTERS: { id: QrListFilter; label: string }[] = [
  { id: "all", label: "همه" },
  { id: "raw", label: "خام" },
  { id: "assigned", label: "متصل" },
];

type Section = { slug: string; title: string; data: WarehouseQrItem[] };

function parseFilterParam(value: string | string[] | undefined): QrListFilter | null {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw === "all" || raw === "raw" || raw === "assigned") return raw;
  return null;
}

export default function WarehouseLabelsScreen() {
  const { token } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{ filter?: string; type?: string }>();
  const [filter, setFilter] = useState<QrListFilter>(
    () => parseFilterParam(params.filter) ?? "raw",
  );
  const [typeSlug, setTypeSlug] = useState<string | null>(() => {
    const t = Array.isArray(params.type) ? params.type[0] : params.type;
    return t?.trim() || null;
  });
  const [types, setTypes] = useState<ProductTypeItem[]>([]);
  const [items, setItems] = useState<WarehouseQrItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<WarehouseQrItem | null>(null);
  const [printing, setPrinting] = useState(false);
  const [deletingCode, setDeletingCode] = useState<string | null>(null);

  const loadTypes = useCallback(async () => {
    if (!token) return;
    const res = await apiListProductTypes(token);
    setTypes(res.items);
  }, [token]);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiListWarehouseQr(token, filter);
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, [token, filter]);

  useEffect(() => {
    const fromParam = parseFilterParam(params.filter);
    if (fromParam) setFilter(fromParam);
    const t = Array.isArray(params.type) ? params.type[0] : params.type;
    setTypeSlug(t?.trim() || null);
  }, [params.filter, params.type]);

  useFocusEffect(
    useCallback(() => {
      void loadTypes();
      void load();
    }, [load, loadTypes]),
  );

  useEffect(() => {
    void load();
  }, [filter, load]);

  const typeNameBySlug = useMemo(() => {
    const m = new Map<string, string>();
    for (const t of types) m.set(t.slug, t.name);
    m.set("door", m.get("door") ?? "درب");
    return m;
  }, [types]);

  const countByType = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of items) {
      const slug = i.productTypeSlug ?? "door";
      m.set(slug, (m.get(slug) ?? 0) + 1);
    }
    return m;
  }, [items]);

  const sections: Section[] = useMemo(() => {
    let pool = items;
    if (typeSlug) {
      pool = pool.filter((i) => (i.productTypeSlug ?? "door") === typeSlug);
    }

    const bySlug = new Map<string, WarehouseQrItem[]>();
    for (const item of pool) {
      const slug = item.productTypeSlug ?? "door";
      const list = bySlug.get(slug) ?? [];
      list.push(item);
      bySlug.set(slug, list);
    }

    const ordered =
      types.length > 0
        ? [...types].sort((a, b) => a.sortOrder - b.sortOrder)
        : [{ slug: "door", name: "درب", sortOrder: 0, fields: [] }];

    const statusSuffix =
      filter === "raw" ? " · خام" : filter === "assigned" ? " · متصل" : "";

    const out: Section[] = [];
    const seen = new Set<string>();

    for (const t of ordered) {
      const data = bySlug.get(t.slug);
      if (!data?.length) continue;
      seen.add(t.slug);
      data.sort((a, b) => {
        const c = (a.batchCompany ?? "").localeCompare(b.batchCompany ?? "", "fa");
        if (c !== 0) return c;
        return (a.batchSequence ?? 0) - (b.batchSequence ?? 0);
      });
      out.push({
        slug: t.slug,
        title: `${t.name}${statusSuffix} (${data.length})`,
        data,
      });
    }

    for (const [slug, data] of bySlug) {
      if (seen.has(slug)) continue;
      const name = typeNameBySlug.get(slug) ?? slug;
      data.sort((a, b) => (a.batchSequence ?? 0) - (b.batchSequence ?? 0));
      out.push({
        slug,
        title: `${name}${statusSuffix} (${data.length})`,
        data,
      });
    }

    return out;
  }, [items, types, typeSlug, filter, typeNameBySlug]);

  async function printSection(section: Section) {
    if (!token) return;
    const printable = section.data.filter((i) => i.imageUrl);
    if (!printable.length) return;
    setPrinting(true);
    try {
      await printQrItemsFromApi(
        token,
        printable.map((i) => ({
          imageUrl: i.imageUrl!,
          caption: qrItemCaption(i) ?? undefined,
        })),
      );
    } catch (e) {
      Alert.alert("چاپ", e instanceof Error ? e.message : "ناموفق");
    } finally {
      setPrinting(false);
    }
  }

  function goToLink(code: string) {
    router.push({
      pathname: "/(tabs)/warehouse/link",
      params: { code },
    });
  }

  async function deleteQr(code: string) {
    if (!token) return;
    const ok = await confirmAsync("حذف QR", "مطمئنید؟", { confirmLabel: "حذف" });
    if (!ok) return;
    setDeletingCode(code);
    try {
      await apiDeleteQr(token, code);
      await load();
    } catch (e) {
      alertMessage("خطا", e instanceof Error ? e.message : "حذف ناموفق");
    } finally {
      setDeletingCode(null);
    }
  }

  function selectType(slug: string | null) {
    setTypeSlug(slug);
    router.setParams({ type: slug ?? "" });
  }

  if (loading && items.length === 0) {
    return (
      <Screen>
        <AppLoading label="بارگذاری برچسب‌ها…" />
      </Screen>
    );
  }

  return (
    <Screen>
      <AppLoadingOverlay visible={!!deletingCode} label="در حال حذف QR…" />
      <View style={styles.top}>
        <Btn
          label="ساخت QR (استپر)"
          onPress={() => router.push("/(tabs)/warehouse/create")}
        />
      </View>

      <View style={styles.filterBlock}>
        <View style={styles.filterRow}>
          <Text style={styles.filterLabel}>وضعیت</Text>
          <View style={styles.chipWrap}>
            {STATUS_FILTERS.map((f) => (
              <Pressable
                key={f.id}
                onPress={() => {
                  setFilter(f.id);
                  router.setParams({ filter: f.id });
                }}
                style={[styles.chip, filter === f.id && styles.chipOn]}
              >
                <Text
                  style={[
                    styles.chipText,
                    filter === f.id && styles.chipTextOn,
                  ]}
                  numberOfLines={1}
                >
                  {f.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        <View style={styles.filterRow}>
          <Text style={styles.filterLabel}>دسته</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.typeChipScroll}
            contentContainerStyle={styles.typeChipRow}
          >
            <Pressable
              onPress={() => selectType(null)}
              style={[styles.chip, !typeSlug && styles.chipOn]}
            >
              <Text
                style={[styles.chipText, !typeSlug && styles.chipTextOn]}
                numberOfLines={1}
              >
                همه ({items.length})
              </Text>
            </Pressable>
            {(types.length
              ? types
              : [{ slug: "door", name: "درب", sortOrder: 0, fields: [] }]
            ).map((t) => {
              const n = countByType.get(t.slug) ?? 0;
              return (
                <Pressable
                  key={t.slug}
                  onPress={() => selectType(t.slug)}
                  style={[styles.chip, typeSlug === t.slug && styles.chipOn]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      typeSlug === t.slug && styles.chipTextOn,
                    ]}
                    numberOfLines={1}
                  >
                    {t.name} ({n})
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={() => void load()} />
        }
        contentContainerStyle={styles.scrollContent}
      >
        {!loading && sections.length === 0 ? (
          <Muted>
            {filter === "raw"
              ? "برچسب خامی برای این دسته نیست."
              : filter === "assigned"
                ? "برچسب متصلی برای این دسته نیست."
                : "موردی نیست — از «ساخت QR» یک دسته بسازید."}
          </Muted>
        ) : null}

        {sections.map((section) => (
          <View key={section.slug} style={styles.section}>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>{section.title}</Text>
              <Pressable onPress={() => void printSection(section)}>
                <Text style={styles.printLink}>چاپ دسته</Text>
              </Pressable>
            </View>
            <View style={styles.grid}>
              {section.data.map((item) => (
                <View key={item.id} style={styles.cell}>
                  <QrCard
                    item={item}
                    typeName={
                      typeNameBySlug.get(item.productTypeSlug ?? "door") ??
                      "درب"
                    }
                    onPreview={() => setPreview(item)}
                    onLink={() => goToLink(item.code)}
                    onNew={() =>
                      router.push({
                        pathname: "/(tabs)/products/new",
                        params: {
                          qrCode: item.code,
                          productTypeSlug: item.productTypeSlug ?? "door",
                        },
                      })
                    }
                    onUnassign={() => {
                      if (!token) return;
                      void apiUnassignQr(token, item.code).then(() => {
                        void load();
                        setFilter("raw");
                        router.setParams({ filter: "raw" });
                      });
                    }}
                    onDelete={() => void deleteQr(item.code)}
                  />
                </View>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>

      <QrPreviewModal
        visible={!!preview}
        onClose={() => setPreview(null)}
        imageUrl={preview?.imageUrl ?? null}
        title={preview ? qrItemPreviewTitle(preview) : "QR"}
        subtitle={
          preview?.status === "assigned" && preview.batchLabel?.trim()
            ? preview.batchLabel.trim()
            : preview?.catalogUrl
        }
        printing={printing}
        onPrint={
          preview?.imageUrl && token
            ? () => {
                void (async () => {
                  setPrinting(true);
                  try {
                    await printQrItemsFromApi(token, [
                      {
                        imageUrl: preview.imageUrl!,
                        caption: qrItemCaption(preview),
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

function QrCard({
  item,
  typeName,
  onPreview,
  onLink,
  onNew,
  onUnassign,
  onDelete,
}: {
  item: WarehouseQrItem;
  typeName: string;
  onPreview: () => void;
  onLink: () => void;
  onNew: () => void;
  onUnassign: () => void;
  onDelete: () => void;
}) {
  const caption = qrItemCaption(item);
  const title = caption ?? (item.status === "assigned" ? "متصل" : "خام");
  return (
    <View style={styles.card}>
      <Pressable style={styles.cardMain} onPress={onPreview}>
        {item.imageUrl ? (
          <AuthImage src={item.imageUrl} style={styles.qr} />
        ) : (
          <View style={[styles.qr, styles.qrPlaceholder]} />
        )}
        <Text style={styles.badge}>
          {item.status === "assigned" ? "متصل" : "خام"} · {typeName}
        </Text>
        {item.batchLabel?.trim() ? (
          <Text style={styles.batch} numberOfLines={1}>
            {item.batchLabel.trim()}
          </Text>
        ) : null}
        <Text style={styles.title} numberOfLines={4}>
          {title}
        </Text>
        <Text style={styles.zoomHint}>بزرگ‌نمایی</Text>
      </Pressable>
      {item.status === "raw" ? (
        <View style={styles.actions}>
          <Btn label="اتصال" compact onPress={onLink} />
          <Btn label="محصول جدید" compact variant="outline" onPress={onNew} />
        </View>
      ) : (
        <Btn label="قطع اتصال" compact variant="outline" onPress={onUnassign} />
      )}
      <Btn label="حذف" compact variant="ghost" onPress={onDelete} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { marginBottom: 6 },
  filterBlock: { gap: 6, marginBottom: 8 },
  filterRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
    minHeight: 28,
  },
  filterLabel: {
    width: 36,
    fontSize: 10,
    lineHeight: 14,
    color: colors.muted,
    textAlign: "right",
  },
  chipWrap: {
    flex: 1,
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 4,
    alignItems: "center",
  },
  typeChipScroll: {
    flex: 1,
    flexGrow: 0,
    maxHeight: 28,
  },
  typeChipRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 4,
    paddingVertical: 0,
  },
  chip: {
    height: 28,
    paddingHorizontal: 8,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignSelf: "center",
  },
  chipOn: {
    borderColor: colors.primary,
    backgroundColor: colors.secondary,
  },
  chipText: {
    fontSize: 11,
    lineHeight: 14,
    color: colors.foreground,
  },
  chipTextOn: { color: colors.primary, fontWeight: "600" },
  scrollContent: { paddingBottom: 24 },
  section: { marginBottom: 8 },
  sectionHead: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.primary,
    textAlign: "right",
    flex: 1,
  },
  printLink: { fontSize: 12, color: colors.primary },
  grid: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  cell: {
    width: "48%",
  },
  card: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 10,
    backgroundColor: colors.card,
    minHeight: 200,
  },
  cardMain: { alignItems: "center" },
  qr: { width: "100%", aspectRatio: 1, maxHeight: 110, borderRadius: 8 },
  qrPlaceholder: { backgroundColor: colors.border },
  badge: {
    fontSize: 10,
    color: colors.muted,
    marginTop: 6,
    alignSelf: "stretch",
    textAlign: "right",
  },
  batch: {
    fontSize: 9,
    color: colors.mutedForeground,
    alignSelf: "stretch",
    textAlign: "right",
    marginTop: 2,
  },
  title: {
    fontSize: 11,
    color: colors.foreground,
    textAlign: "right",
    marginTop: 4,
    alignSelf: "stretch",
  },
  zoomHint: {
    fontSize: 9,
    color: colors.mutedForeground,
    marginTop: 2,
    alignSelf: "stretch",
    textAlign: "right",
  },
  actions: { marginTop: 8, gap: 4 },
});