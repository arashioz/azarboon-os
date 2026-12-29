import { useCallback, useState } from "react";
import {
  ScrollView,
  View,
  StyleSheet,
  RefreshControl,
  Pressable,
} from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { useAuth } from "../../../src/context/AuthContext";
import {
  apiWarehouseDashboard,
  type WarehouseDashboard,
} from "../../../src/lib/api-warehouse";
import { AppText } from "../../../src/components/AppText";
import { Btn, Card, Muted, Screen, Title } from "../../../src/components/ui";
import { AppLoading } from "../../../src/components/AppLoading";
import { colors, radius, spacing } from "../../../src/constants/theme";

export default function WarehouseHomeScreen() {
  const router = useRouter();
  const { token } = useAuth();
  const [data, setData] = useState<WarehouseDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await apiWarehouseDashboard(token);
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const s = data?.summary;

  if (loading && !data) {
    return (
      <Screen>
        <AppLoading label="بارگذاری انبار…" />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={() => void load()} />
        }
      >
        <Title>مدیریت انبار</Title>
        <Muted>وضعیت موجودی بر اساس شرکت، سلامت قطعات و برچسب‌های QR</Muted>

        {s ? (
          <View style={styles.stats}>
            <StatTile
              label="موجودی سالم"
              value={s.stockComplete}
              tone="ok"
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/warehouse/inventory",
                  params: { health: "complete" },
                })
              }
            />
            <StatTile
              label="ناقص"
              value={s.stockIncomplete}
              tone="warn"
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/warehouse/inventory",
                  params: { health: "incomplete" },
                })
              }
            />
            <StatTile
              label="بدون QR"
              value={s.productsWithoutQr}
              tone="muted"
              onPress={() =>
                router.push({
                  pathname: "/(tabs)/warehouse/inventory",
                  params: { hasQr: "no" },
                })
              }
            />
            <StatTile
              label="برچسب خام"
              value={s.qrRaw}
              tone="muted"
              onPress={() => router.push("/(tabs)/warehouse/labels")}
            />
          </View>
        ) : null}

        <Card>
          <AppText variant="label" muted style={styles.sectionLabel}>
            عملیات سریع
          </AppText>
          <Btn
            label="ساخت QR"
            onPress={() => router.push("/(tabs)/warehouse/create")}
          />
          <Btn
            label="اسکن / جستجو"
            variant="outline"
            onPress={() => router.push("/(tabs)/warehouse/scan")}
          />
          <Btn
            label="برچسب‌های QR"
            variant="ghost"
            onPress={() => router.push("/(tabs)/warehouse/labels")}
          />
        </Card>

        {data?.companies.length ? (
          <Card>
            <View style={styles.sectionHead}>
              <Title>موجودی به تفکیک شرکت</Title>
              <Pressable
                onPress={() =>
                  router.push("/(tabs)/warehouse/inventory")
                }
              >
                <AppText variant="caption" style={styles.link}>
                  همه
                </AppText>
              </Pressable>
            </View>
            {data.companies.map((c) => (
              <CompanyRow
                key={c.company}
                row={c}
                onPress={() =>
                  router.push({
                    pathname: "/(tabs)/warehouse/inventory",
                    params: { company: c.company },
                  })
                }
              />
            ))}
          </Card>
        ) : null}

        {data?.qrBatches.length ? (
          <Card>
            <Title>دسته‌های برچسب QR</Title>
            <Muted>شماره‌گذاری شرکتی روی برچسب‌های خام</Muted>
            {data.qrBatches.slice(0, 8).map((b) => (
              <View key={b.company} style={styles.batchRow}>
                <AppText variant="body" style={styles.batchName}>
                  {b.company}
                </AppText>
                <AppText variant="caption" muted>
                  {b.total} برچسب · {b.raw} خام · {b.assigned} متصل
                </AppText>
              </View>
            ))}
          </Card>
        ) : null}

        {data?.attention.length ? (
          <Card>
            <Title>نیاز به توجه</Title>
            <Muted>ناقص یا بدون QR — اولویت انباردار</Muted>
            {data.attention.map((a) => (
              <Pressable
                key={a.productId}
                style={styles.attnRow}
                onPress={() =>
                  router.push(`/(tabs)/products/${a.productId}`)
                }
              >
                <AppText variant="body" style={styles.attnTitle}>
                  {a.title}
                </AppText>
                <AppText variant="caption" muted>
                  {a.company} · {a.productTypeName}
                </AppText>
                <AppText variant="caption" style={styles.attnHint}>
                  {!a.hasQr
                    ? "بدون برچسب QR"
                    : a.missing.length
                      ? `کمبود: ${a.missing.join("، ")}`
                      : "—"}
                </AppText>
              </Pressable>
            ))}
          </Card>
        ) : null}

        {!loading && !data?.summary.totalProducts ? (
          <Muted>هنوز محصولی ثبت نشده — از اسکن یا محصولات شروع کنید.</Muted>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

function StatTile({
  label,
  value,
  tone,
  onPress,
}: {
  label: string;
  value: number;
  tone: "ok" | "warn" | "muted";
  onPress: () => void;
}) {
  const bg =
    tone === "ok"
      ? colors.secondary
      : tone === "warn"
        ? "#fde8e4"
        : colors.card;
  return (
    <Pressable style={[styles.stat, { backgroundColor: bg }]} onPress={onPress}>
      <AppText variant="title" style={styles.statNum}>
        {value}
      </AppText>
      <AppText variant="caption" style={styles.statLabel}>
        {label}
      </AppText>
    </Pressable>
  );
}

function CompanyRow({
  row,
  onPress,
}: {
  row: WarehouseDashboard["companies"][number];
  onPress: () => void;
}) {
  const pct =
    row.products > 0 ? Math.round((row.complete / row.products) * 100) : 0;
  return (
    <Pressable style={styles.companyRow} onPress={onPress}>
      <View style={styles.companyTop}>
        <AppText variant="subtitle">{row.company}</AppText>
        <AppText variant="caption" muted>
          {row.products} قلم
        </AppText>
      </View>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${pct}%` }]} />
      </View>
      <View style={styles.companyMeta}>
        <AppText variant="caption" style={styles.metaOk}>
          سالم {row.complete}
        </AppText>
        <AppText variant="caption" style={styles.metaWarn}>
          ناقص {row.incomplete}
        </AppText>
        <AppText variant="caption" muted>
          QR {row.withQr}/{row.products}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stats: {
    flexDirection: "row-reverse",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginVertical: spacing.md,
  },
  stat: {
    width: "47%",
    flexGrow: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
  },
  statNum: { fontWeight: "700", color: colors.primary },
  statLabel: { marginTop: 4, textAlign: "center" },
  sectionLabel: { textAlign: "right", marginBottom: spacing.sm },
  sectionHead: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  link: { color: colors.primary },
  companyRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  companyTop: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.border,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    backgroundColor: colors.primary,
    borderRadius: 4,
  },
  companyMeta: {
    flexDirection: "row-reverse",
    gap: 12,
    marginTop: 6,
  },
  metaOk: { color: colors.primary },
  metaWarn: { color: colors.destructive },
  batchRow: {
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  batchName: { textAlign: "right", fontWeight: "600" },
  attnRow: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  attnTitle: { textAlign: "right", fontWeight: "600" },
  attnHint: {
    textAlign: "right",
    marginTop: 4,
    color: colors.destructive,
  },
});