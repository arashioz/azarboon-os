import { useCallback, useState } from "react";
import { SectionList, StyleSheet } from "react-native";
import { useFocusEffect } from "expo-router";
import { useAuth } from "../../src/context/AuthContext";
import {
  apiListCustomers,
  type Customer,
  type CustomerCategory,
} from "../../src/lib/api-customers";
import { AppText } from "../../src/components/AppText";
import { Card, Muted, Screen, Title } from "../../src/components/ui";
import { fonts } from "../../src/constants/typography";

export default function CustomersScreen() {
  const { token } = useAuth();
  const [sections, setSections] = useState<
    { title: string; data: Customer[] }[]
  >([]);
  const [total, setTotal] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!token) return;
      void apiListCustomers(token).then((res) => {
        setTotal(res.total);
        setSections(
          res.categories.map((c: CustomerCategory) => ({
            title: c.label,
            data: c.customers,
          })),
        );
      });
    }, [token]),
  );

  return (
    <Screen>
      <Title>مشتریان ({total})</Title>
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderSectionHeader={({ section }) => (
          <AppText variant="subtitle" style={styles.section}>
            {section.title}
          </AppText>
        )}
        renderItem={({ item }) => (
          <Card>
            <AppText variant="subtitle" style={styles.name}>
              {item.name}
            </AppText>
            <Muted>
              {[item.company, item.phone, item.city].filter(Boolean).join(" - ")}
            </Muted>
            {item.notes ? <Muted>{item.notes}</Muted> : null}
          </Card>
        )}
        ListEmptyComponent={<Muted>مشتری ثبت نشده.</Muted>}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    marginTop: 12,
    marginBottom: 6,
    fontFamily: fonts.semiBold,
  },
  name: {
    marginBottom: 4,
    fontFamily: fonts.semiBold,
  },
});