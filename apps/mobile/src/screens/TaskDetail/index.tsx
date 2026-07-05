import { StyleSheet, Text, View } from 'react-native';

export function TaskDetail() {
  return (
    <View
      id="task-detail-screen"
      testID="task-detail-screen"
      style={styles.container}
    >
      <Text style={styles.text}>Task Detail</Text>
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
