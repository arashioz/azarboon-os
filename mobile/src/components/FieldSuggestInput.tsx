import { useMemo, useState } from "react";
import {
  View,
  TextInput,
  Pressable,
  StyleSheet,
  type TextInputProps,
} from "react-native";
import { AppText } from "./AppText";
import { colors, radius, spacing } from "../constants/theme";
import { fonts } from "../constants/typography";

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  suggestions: string[];
  required?: boolean;
} & Pick<TextInputProps, "placeholder" | "autoCapitalize">;

export function FieldSuggestInput({
  label,
  value,
  onChange,
  suggestions,
  required,
  placeholder,
  autoCapitalize,
}: Props) {
  const [open, setOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = value.trim();
    if (!q) return suggestions.slice(0, 8);
    return suggestions.filter((s) => s.includes(q)).slice(0, 8);
  }, [suggestions, value]);

  return (
    <View style={styles.wrap}>
      <AppText variant="label" muted>
        {label}
        {required ? " *" : ""}
      </AppText>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.mutedForeground}
        autoCapitalize={autoCapitalize ?? "none"}
        autoComplete="off"
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 180)}
        style={styles.input}
        textAlign="right"
      />
      {open && filtered.length > 0 ? (
        <View style={styles.dropdown}>
          {filtered.map((item) => (
            <Pressable
              key={item}
              onPress={() => {
                onChange(item);
                setOpen(false);
              }}
              style={({ pressed }) => [
                styles.suggestRow,
                pressed && styles.suggestPressed,
              ]}
            >
              <AppText variant="body">{item}</AppText>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 0, zIndex: 1 },
  input: {
    marginTop: spacing.xs,
    borderWidth: 1,
    borderColor: colors.input,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 16,
    fontFamily: fonts.regular,
    color: colors.foreground,
    backgroundColor: colors.card,
  },
  dropdown: {
    marginTop: 4,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    maxHeight: 200,
    overflow: "hidden",
    ...{ elevation: 4 },
  },
  suggestRow: {
    paddingVertical: 10,
    paddingHorizontal: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  suggestPressed: { backgroundColor: colors.secondary },
});