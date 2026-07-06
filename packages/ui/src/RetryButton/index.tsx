import { Pressable, StyleSheet, Text } from "react-native";

export type RetryButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  id?: string;
  testID?: string;
};

export function RetryButton({ label, onPress, disabled = false, id, testID }: RetryButtonProps) {
  return (
    <Pressable
      id={id}
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      style={[styles.container, disabled ? styles.containerDisabled : null]}
    >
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
  containerDisabled: {
    borderColor: "#CCCCCC",
  },
  text: {
    fontSize: 14,
    fontWeight: "600",
    color: "#000000",
  },
});
