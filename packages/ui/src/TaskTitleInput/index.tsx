import { StyleSheet, Text, TextInput, View } from 'react-native';

export type TaskTitleInputProps = {
  label: string;
  placeholder?: string;
  value: string;
  onChangeText: (value: string) => void;
  errorMessage?: string;
  id?: string;
  testID?: string;
};

export function TaskTitleInput({
  label,
  placeholder,
  value,
  onChangeText,
  errorMessage,
  id,
  testID,
}: TaskTitleInputProps) {
  return (
    <View id={id} style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        testID={testID}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        style={styles.input}
      />
      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 4,
  },
  input: {
    borderWidth: 1,
    borderColor: '#000000',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: '#000000',
  },
  error: {
    marginTop: 4,
    fontSize: 12,
    color: '#000000',
  },
});
