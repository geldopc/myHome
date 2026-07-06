import { StyleSheet, Text, View } from "react-native";

export function TaskCompleteConfirm() {
  return (
    <View
      id="task-complete-confirm-screen"
      testID="task-complete-confirm-screen"
      style={styles.container}
    >
      <Text style={styles.text}>Mark task as done?</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontSize: 18,
  },
});
