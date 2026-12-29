import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  FlatList,
  TextInput,
  Text,
  View,
  StyleSheet,
} from "react-native";
import { useFocusEffect } from "expo-router";
import { useAuth } from "../../../src/context/AuthContext";
import { apiListProducts, type Product } from "../../../src/lib/api-products";
import { apiAssignQrToProduct } from "../../../src/lib/api-warehouse";
import {
  productDisplayTitle,
  productListDashLabel,
} from "../../../src/lib/product-display";
import { Btn, Muted, RowPress, Screen, Title } from "../../../src/components/ui";
import { AppLoadingOverlay } from "../../../src/components/AppLoading";
import { colors } from "../../../src/constants/theme";
import { ProductListDescriptionRow } from "../../../src/components/ProductListDescriptionRow";
import { requestWarehouseFlowReset } from "../../../src/lib/warehouse-flow-reset";

function paramString(v: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(v) ? v[0] : v;
  const t = raw?.trim();
  return t || undefined;
}

export default function WarehouseLinkScreen() {
  const { code: codeParam } = useLocalSearchParams<{ code?: string }>();
  const code = paramString(codeParam);
  const { token } = useAuth();
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      void apiListProducts(token).then((res) => setProducts(res.items));
      return () => {
        setQuery("");
        router.setParams({ code: "" });
      };
    }, [token, router]),
  );

  const filtered = products.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const hay = `${p.model} ${p.company} ${productListDashLabel(p)}`.toLowerCase();
    return hay.includes(q);
  });

  async function pick(productId: string) {
    if (!token || !code) return;
    setLoading(true);
    try {
      await apiAssignQrToProduct(token, code, productId);
      requestWarehouseFlowReset();
      router.setParams({ code: "" });
      router.replace({
        pathname: "/(tabs)/warehouse/labels",
        params: { filter: "assigned" },
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Screen>
      <AppLoadingOverlay visible={loading} label="در حال اتصال…" />
      <Title>اتصال به محصول</Title>
      <Muted>کد QR: {code}</Muted>
      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="جستجو…"
        placeholderTextColor={colors.muted}
        style={styles.search}
        textAlign="right"
      />
      <FlatList
        data={filtered}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <RowPress onPress={() => !loading && void pick(item.id)}>
            <Text style={styles.name}>{productDisplayTitle(item)}</Text>
            <Muted>{productListDashLabel(item)}</Muted>
            <ProductListDescriptionRow
              token={token}
              description={item.description}
              descriptionVoiceUrl={item.descriptionVoiceUrl}
            />
          </RowPress>
        )}
      />
      <Btn label="انصراف" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 12,
    marginVertical: 12,
    fontSize: 16,
    backgroundColor: "#fff",
    color: colors.foreground,
  },
  name: {
    fontWeight: "600",
    textAlign: "right",
    color: colors.foreground,
    marginBottom: 4,
  },
});