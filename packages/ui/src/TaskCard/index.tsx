import { Pressable, StyleSheet, Text, View } from "react-native";

export type TaskCardProps = {
  title: string;
  assigneeName: string;
  points: number;
  done?: boolean;
  onPress?: () => void;
  id?: string;
  testID?: string;
};

export function TaskCard({
  title,
  assigneeName,
  points,
  done = false,
  onPress,
  id,
  testID,
}: TaskCardProps) {
  return (
    <Pressable id={id} testID={testID} onPress={onPress} style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.metaRow}>
        <Text style={styles.meta}>{assigneeName}</Text>
        <Text style={styles.meta}>{done ? "Done" : "Open"}</Text>
        <Text style={styles.meta}>{points}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: "#000000",
    borderRadius: 8,
    padding: 12,
    marginVertical: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000000",
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 8,
  },
  meta: {
    fontSize: 12,
    color: "#666666",
  },
});
