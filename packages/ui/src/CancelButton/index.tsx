import { Pressable, StyleSheet, Text } from "react-native";

export type CancelButtonProps = {
  label: string;
  onPress: () => void;
  id?: string;
  testID?: string;
};

export function CancelButton({ label, onPress, id, testID }: CancelButtonProps) {
  return (
    <Pressable id={id} testID={testID} onPress={onPress} style={styles.container}>
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderColor: "#000000",
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000000",
  },
});
