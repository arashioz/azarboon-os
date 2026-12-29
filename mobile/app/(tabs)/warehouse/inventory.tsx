import { useCallback, useState } from "react";
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
  Pressable,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { useAuth } from "../../../src/context/AuthContext";
import {
  apiWarehouseInventory,
  type WarehouseInventoryItem,
} from "../../../src/lib/api-warehouse";
import { AppText } from "../../../src/components/AppText";
import { Btn, Muted, Screen } from "../../../src/components/ui";
import { AppLoading } from "../../../src/components/AppLoading";
import { colors, radius, spacing } from "../../../src/constants/theme";

type HealthFilter = "all" | "complete" | "incomplete";

export default function WarehouseInventoryScreen() {
  const { token } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams<{
    company?: string;
    health?: string;
    hasQr?: string;
  }>();
  const [items, setItems] = useState<WarehouseInventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState<HealthFilter>(
    params.health === "complete" || params.health === "incomplete"
      ? params.health
      : "all",
  );

  const company = params.company?.trim() || undefined;

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiWarehouseInventory(token, {
        company,
        health,
        hasQr:
          params.hasQr === "yes" || params.hasQr === "no"
            ? params.hasQr
            : "all",
      });
      setItems(res.items);
    } finally {
      setLoading(false);
    }
  }, [token, company, health, params.hasQr]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (loading && items.length === 0) {
    return (
      <Screen>
        <AppLoading label="بارگذاری موجودی…" />
      </Screen>
    );
  }

  return (
    <Screen>
      <AppText variant="subtitle" style={styles.head}>
        {company ?? "همه شرکت‌ها"}
      </AppText>
      <View style={styles.filters}>
        {(
          [
            ["all", "همه"],
            ["complete", "سالم"],
            ["incomplete", "ناقص"],
          ] as const
        ).map(([id, label]) => (
          <Btn
            key={id}
            label={label}
            compact
            variant={health === id ? "primary" : "outline"}
            onPress={() => setHealth(id)}
          />
        ))}
      </View>
      <FlatList
        data={items}
        keyExtractor={(i) => i.productId}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={() => void load()} />
        }
        renderItem={({ item }) => (
          <Pressable
            style={styles.card}
            onPress={() =>
              router.push(`/(tabs)/products/${item.productId}`)
            }
          >
            <View style={styles.cardTop}>
              <HealthPill health={item.health} />
              {!item.hasQr ? (
                <AppText variant="caption" style={styles.warn}>
                  بدون QR
                </AppText>
              ) : null}
            </View>
            <AppText variant="body" style={styles.title}>
              {item.title}
            </AppText>
            <AppText variant="caption" muted>
              {item.productTypeName} · {item.company}
            </AppText>
            {item.missing.length > 0 ? (
              <AppText variant="caption" style={styles.missing}>
                کمبود: {item.missing.join("، ")}
              </AppText>
            ) : (
              <AppText variant="caption" style={styles.ok}>
                قطعات انبار کامل
              </AppText>
            )}
          </Pressable>
        )}
        ListEmptyComponent={
          !loading ? () => <Muted>موردی با این فیلتر نیست.</Muted> : undefined
        }
      />
    </Screen>
  );
}

function HealthPill({
  health,
}: {
  health: WarehouseInventoryItem["health"];
}) {
  const label =
    health === "complete" ? "سالم" : health === "incomplete" ? "ناقص" : "—";
  const bg =
    health === "complete"
      ? colors.secondary
      : health === "incomplete"
        ? "#fde8e4"
        : colors.border;
  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <AppText variant="caption" style={styles.pillText}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { textAlign: "right", marginBottom: spacing.sm },
  filters: {
    flexDirection: "row-reverse",
    gap: 6,
    marginBottom: spacing.sm,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    backgroundColor: colors.card,
  },
  cardTop: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  title: { textAlign: "right", fontWeight: "600" },
  missing: { color: colors.destructive, textAlign: "right", marginTop: 6 },
  ok: { color: colors.primary, textAlign: "right", marginTop: 6 },
  warn: { color: colors.destructive },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  pillText: { fontWeight: "600" },
});