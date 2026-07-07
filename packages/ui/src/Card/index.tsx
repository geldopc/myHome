import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { colors, radii, spacing } from "../tokens";

export type CardProps = {
  children: ReactNode;
  id?: string;
  testID?: string;
};

export function Card({ children, id, testID }: CardProps) {
  return (
    <View id={id} testID={testID} style={styles.container}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: radii.lg,
    padding: spacing.md,
    backgroundColor: colors.white,
  },
});
