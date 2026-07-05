import { Pressable, StyleSheet, Text } from 'react-native';

export type SaveTaskButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  id?: string;
  testID?: string;
};

export function SaveTaskButton({
  label,
  onPress,
  disabled = false,
  id,
  testID,
}: SaveTaskButtonProps) {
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
    backgroundColor: '#000000',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  containerDisabled: {
    backgroundColor: '#CCCCCC',
  },
  text: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
