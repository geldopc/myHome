import { Pressable, StyleSheet, Text } from 'react-native';

export type CreateTaskButtonProps = {
  label: string;
  onPress: () => void;
  id?: string;
  testID?: string;
};

export function CreateTaskButton({ label, onPress, id, testID }: CreateTaskButtonProps) {
  return (
    <Pressable id={id} testID={testID} onPress={onPress} style={styles.container}>
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#000000',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
