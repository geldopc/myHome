import { StyleSheet, Text, View } from 'react-native';

export function TaskList() {
  return (
    <View
      id="task-list-screen"
      testID="task-list-screen"
      style={styles.container}
    >
      <Text style={styles.text}>Tasks</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 18,
  },
});
