import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, spacing, typography } from "../tokens";

export type ScreenHeaderProps = {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  id?: string;
  testID?: string;
};

export function ScreenHeader({ title, subtitle, action, id, testID }: ScreenHeaderProps) {
  return (
    <View id={id} testID={testID} style={styles.container}>
      <View style={styles.titleBlock}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray100,
    backgroundColor: colors.white,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.black,
  },
  subtitle: {
    fontSize: typography.meta.fontSize,
    color: colors.gray600,
    marginTop: 2,
  },
  action: {
    marginLeft: spacing.md,
  },
});
