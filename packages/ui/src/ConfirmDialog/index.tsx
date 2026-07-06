import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

export type ConfirmDialogProps = {
  title: string;
  body: string;
  errorMessage?: string;
  actions: ReactNode;
  id?: string;
  testID?: string;
};

export function ConfirmDialog({
  title,
  body,
  errorMessage,
  actions,
  id,
  testID,
}: ConfirmDialogProps) {
  return (
    <View id={id} testID={testID} style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.body}>{body}</Text>
      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
      <View style={styles.actions}>{actions}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: "#000000",
    borderRadius: 12,
    padding: 16,
  },
  title: {
    fontSize: 17,
    fontWeight: "600",
    color: "#000000",
  },
  body: {
    marginTop: 8,
    fontSize: 14,
    color: "#000000",
  },
  error: {
    marginTop: 8,
    fontSize: 13,
    color: "#000000",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 16,
    gap: 8,
  },
});
