import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, spacing, typography } from "../tokens";

export type ListItemProps = {
  title: string;
  subtitle?: string;
  left?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
  id?: string;
  testID?: string;
};

export function ListItem({ title, subtitle, left, right, onPress, id, testID }: ListItemProps) {
  return (
    <Pressable id={id} testID={testID} onPress={onPress} style={styles.container}>
      {left ? <View style={styles.side}>{left}</View> : null}
      <View style={styles.textColumn}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {right ? <View style={styles.side}>{right}</View> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
  },
  side: {
    marginHorizontal: spacing.sm,
  },
  textColumn: {
    flex: 1,
  },
  title: {
    fontSize: typography.body.fontSize,
    fontWeight: "600",
    color: colors.black,
  },
  subtitle: {
    fontSize: typography.meta.fontSize,
    color: colors.gray600,
    marginTop: 2,
  },
});
