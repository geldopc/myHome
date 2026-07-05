import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

export type ConfirmButtonProps = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  id?: string;
  testID?: string;
};

export function ConfirmButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  id,
  testID,
}: ConfirmButtonProps) {
  return (
    <Pressable
      id={id}
      testID={testID}
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.container, disabled || loading ? styles.containerDisabled : null]}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text style={styles.text}>{label}</Text>
      )}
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
  containerDisabled: {
    backgroundColor: '#CCCCCC',
  },
  text: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
