import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

export type ScreenHeaderProps = {
  title: string;
  action?: ReactNode;
  id?: string;
  testID?: string;
};

export function ScreenHeader({ title, action, id, testID }: ScreenHeaderProps) {
  return (
    <View id={id} testID={testID} style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: "600",
    color: "#000000",
  },
  action: {
    marginLeft: 12,
  },
});
