import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

export type EmptyStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  id?: string;
  testID?: string;
};

export function EmptyState({ title, description, action, id, testID }: EmptyStateProps) {
  return (
    <View id={id} testID={testID} style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.description}>{description}</Text> : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000000",
    textAlign: "center",
  },
  description: {
    marginTop: 8,
    fontSize: 14,
    color: "#666666",
    textAlign: "center",
  },
  action: {
    marginTop: 16,
  },
});
