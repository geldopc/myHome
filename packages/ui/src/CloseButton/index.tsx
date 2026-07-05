import { Pressable, StyleSheet, Text } from 'react-native';

export type CloseButtonProps = {
  label?: string;
  onPress: () => void;
  id?: string;
  testID?: string;
};

export function CloseButton({ label = '✕', onPress, id, testID }: CloseButtonProps) {
  return (
    <Pressable id={id} testID={testID} onPress={onPress} style={styles.container}>
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 16,
    color: '#000000',
  },
});
