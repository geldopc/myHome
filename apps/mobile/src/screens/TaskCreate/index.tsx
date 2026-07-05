import { StyleSheet, Text, View } from 'react-native';

export function TaskCreate() {
  return (
    <View
      id="task-create-screen"
      testID="task-create-screen"
      style={styles.container}
    >
      <Text style={styles.text}>New Task</Text>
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
