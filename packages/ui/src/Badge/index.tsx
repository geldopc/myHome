import { StyleSheet, Text, View } from "react-native";
import { colors, radii, spacing, typography } from "../tokens";

export type BadgeVariant = "default" | "inverted";

export type BadgeProps = {
  label: string;
  variant?: BadgeVariant;
  id?: string;
  testID?: string;
};

export function Badge({ label, variant = "default", id, testID }: BadgeProps) {
  const isInverted = variant === "inverted";
  return (
    <View id={id} testID={testID} style={[styles.container, isInverted && styles.inverted]}>
      <Text style={[styles.label, isInverted && styles.invertedLabel]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: colors.black,
    borderRadius: radii.full,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
  },
  inverted: {
    backgroundColor: colors.black,
  },
  label: {
    fontSize: typography.meta.fontSize,
    fontWeight: "600",
    color: colors.black,
  },
  invertedLabel: {
    color: colors.white,
  },
});
