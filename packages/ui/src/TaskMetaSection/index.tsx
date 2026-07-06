import { StyleSheet, Text, View } from "react-native";

export type TaskMetaSectionProps = {
  assigneeName: string;
  statusLabel: string;
  points: number;
  id?: string;
  testID?: string;
};

export function TaskMetaSection({
  assigneeName,
  statusLabel,
  points,
  id,
  testID,
}: TaskMetaSectionProps) {
  return (
    <View id={id} testID={testID} style={styles.container}>
      <Text style={styles.row}>{assigneeName}</Text>
      <Text style={styles.row}>{statusLabel}</Text>
      <Text style={styles.row}>{points}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
  },
  row: {
    fontSize: 14,
    color: "#000000",
    marginVertical: 4,
  },
});
