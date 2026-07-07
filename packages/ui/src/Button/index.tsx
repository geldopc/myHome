import { Pressable, StyleSheet, Text } from "react-native";
import { colors, radii, spacing, typography } from "../tokens";

export type ButtonVariant = "primary" | "secondary";

export type ButtonProps = {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  id?: string;
  testID?: string;
};

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  id,
  testID,
}: ButtonProps) {
  const isPrimary = variant === "primary";
  return (
    <Pressable
      id={id}
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.base,
        isPrimary ? styles.primary : styles.secondary,
        disabled ? styles.disabled : null,
      ]}
    >
      <Text style={[styles.label, isPrimary ? styles.primaryLabel : styles.secondaryLabel]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  primary: {
    backgroundColor: colors.black,
  },
  secondary: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.black,
  },
  disabled: {
    opacity: 0.4,
  },
  label: {
    fontSize: typography.body.fontSize,
    fontWeight: "600",
  },
  primaryLabel: {
    color: colors.white,
  },
  secondaryLabel: {
    color: colors.black,
  },
});
