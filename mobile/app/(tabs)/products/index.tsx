import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  RefreshControl,
  View,
  StyleSheet,
  Pressable,
  ScrollView,
  Text,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { useAuth } from "../../../src/context/AuthContext";
import { apiListProducts, type Product } from "../../../src/lib/api-products";
import {
  apiListProductTypes,
  type ProductTypeItem,
} from "../../../src/lib/api-product-types";
import {
  productDisplayTitle,
  productListDashLabel,
} from "../../../src/lib/product-display";
import { AuthImage } from "../../../src/components/AuthImage";
import { ImagePreviewModal } from "../../../src/components/ImagePreviewModal";
import { AppText } from "../../../src/components/AppText";
import { Btn, Muted, Screen } from "../../../src/components/ui";
import { AppLoading } from "../../../src/components/AppLoading";
import { ProductListDescriptionRow } from "../../../src/components/ProductListDescriptionRow";
import { colors, radius, spacing } from "../../../src/constants/theme";
import {
  buildCompanyCounts,
  filterProductsByCompany,
  NO_COMPANY_LABEL,
} from "../../../src/lib/product-company-filter";

export default function ProductsListScreen() {
  const { token } = useAuth();
  const router = useRouter();
  const [types, setTypes] = useState<ProductTypeItem[]>([]);
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [companyFilter, setCompanyFilter] = useState<string | null>(null);
  const [items, setItems] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const typeNameBySlug = useMemo(() => {
    const m = new Map<string, string>();
    for (const t of types) m.set(t.slug, t.name);
    return m;
  }, [types]);

  const companyCounts = useMemo(() => buildCompanyCounts(items), [items]);

  const displayedItems = useMemo(
    () => filterProductsByCompany(items, companyFilter),
    [items, companyFilter],
  );

  const loadTypes = useCallback(async () => {
    if (!token) return;
    const res = await apiListProductTypes(token);
    setTypes(res.items);
  }, [token]);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiListProducts(token, typeFilter ?? undefined);
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, [token, typeFilter]);

  useFocusEffect(
    useCallback(() => {
      void loadTypes();
    }, [loadTypes]),
  );

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && items.length === 0) {
    return (
      <Screen>
        <AppLoading label="بارگذاری محصولات…" />
      </Screen>
    );
  }

  return (
    <Screen>
      <Btn
        label="محصول جدید"
        onPress={() =>
          router.push({
            pathname: "/(tabs)/products/new",
            params: { qrCode: "", productTypeSlug: "" },
          })
        }
      />
      <View style={styles.filters}>
        <Pressable
          onPress={() => {
            setTypeFilter(null);
            setCompanyFilter(null);
          }}
          style={[styles.chip, !typeFilter && styles.chipOn]}
        >
          <AppText variant="caption">همه</AppText>
        </Pressable>
        {types.map((t) => (
          <Pressable
            key={t.slug}
            onPress={() => {
              setTypeFilter(t.slug);
              setCompanyFilter(null);
            }}
            style={[styles.chip, typeFilter === t.slug && styles.chipOn]}
          >
            <AppText variant="caption">{t.name}</AppText>
          </Pressable>
        ))}
      </View>
      {companyCounts.length > 0 ? (
        <View style={styles.companyBlock}>
          <Text style={styles.companyLabel}>شرکت</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.companyScroll}
            contentContainerStyle={styles.companyRow}
          >
            <Pressable
              onPress={() => setCompanyFilter(null)}
              style={[styles.chipSm, !companyFilter && styles.chipOn]}
            >
              <AppText variant="caption">
                همه ({items.length})
              </AppText>
            </Pressable>
            {companyCounts.map(({ name, count }) => (
              <Pressable
                key={name}
                onPress={() => setCompanyFilter(name)}
                style={[styles.chipSm, companyFilter === name && styles.chipOn]}
              >
                <AppText variant="caption" numberOfLines={1}>
                  {name === NO_COMPANY_LABEL ? "بدون شرکت" : name} ({count})
                </AppText>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}
      <FlatList
        data={displayedItems}
        keyExtractor={(p) => p.id}
        numColumns={2}
        columnWrapperStyle={styles.row}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={() => void load()} />
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.cell}
            onPress={() => router.push(`/(tabs)/products/${item.id}`)}
          >
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                if (item.images[0]) setPreviewUrl(item.images[0]);
              }}
            >
              {item.images[0] ? (
                <AuthImage src={item.images[0]} style={styles.thumb} />
              ) : (
                <View style={[styles.thumb, styles.thumbEmpty]} />
              )}
            </Pressable>
            <AppText variant="caption" muted style={styles.typeBadge}>
              {typeNameBySlug.get(item.productTypeSlug ?? "door") ?? "درب"}
            </AppText>
            <AppText variant="subtitle" style={styles.name} numberOfLines={2}>
              {productDisplayTitle(item)}
            </AppText>
            <Muted>{productListDashLabel(item)}</Muted>
            <ProductListDescriptionRow
              token={token}
              description={item.description}
              descriptionVoiceUrl={item.descriptionVoiceUrl}
            />
          </Pressable>
        )}
        ListEmptyComponent={
          !loading
            ? () => (
                <Muted>
                  {items.length > 0 && companyFilter
                    ? "برای این شرکت در این دسته محصولی نیست."
                    : "محصولی نیست."}
                </Muted>
              )
            : undefined
        }
      />
      <ImagePreviewModal
        visible={!!previewUrl}
        onClose={() => setPreviewUrl(null)}
        imageUrl={previewUrl}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  filters: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: 6,
    marginVertical: spacing.sm,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  chipOn: {
    borderColor: colors.primary,
    backgroundColor: colors.secondary,
  },
  companyBlock: { marginBottom: spacing.sm },
  companyLabel: {
    fontSize: 10,
    color: colors.muted,
    textAlign: "right",
    marginBottom: 4,
  },
  companyScroll: { flexGrow: 0, maxHeight: 32 },
  companyRow: {
    flexDirection: "row-reverse",
    alignItems: "center",
    gap: 6,
  },
  chipSm: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    maxWidth: 160,
  },
  row: { gap: spacing.sm, marginBottom: spacing.sm },
  cell: {
    flex: 1,
    maxWidth: "50%",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.sm,
    backgroundColor: colors.card,
  },
  thumb: { width: "100%", aspectRatio: 1, borderRadius: radius.sm },
  thumbEmpty: { backgroundColor: colors.border },
  typeBadge: { textAlign: "right", marginTop: 6 },
  name: {
    fontWeight: "600",
    color: colors.foreground,
    textAlign: "right",
    marginTop: 2,
    marginBottom: 4,
  },
});