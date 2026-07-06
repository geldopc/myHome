import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

export type ErrorStateProps = {
  title: string;
  retry?: ReactNode;
  id?: string;
  testID?: string;
};

export function ErrorState({ title, retry, id, testID }: ErrorStateProps) {
  return (
    <View id={id} testID={testID} style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {retry ? <View style={styles.retry}>{retry}</View> : null}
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
  retry: {
    marginTop: 16,
  },
});
