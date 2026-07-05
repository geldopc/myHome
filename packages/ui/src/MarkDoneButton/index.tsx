import { Pressable, StyleSheet, Text } from 'react-native';

export type MarkDoneButtonProps = {
  label: string;
  onPress: () => void;
  id?: string;
  testID?: string;
};

export function MarkDoneButton({ label, onPress, id, testID }: MarkDoneButtonProps) {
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
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
