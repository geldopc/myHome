import { Pressable, StyleSheet, Text, View } from 'react-native';

export type AssigneeOption = {
  id: string;
  name: string;
};

export type AssigneePickerProps = {
  label: string;
  options: AssigneeOption[];
  selectedId?: string;
  onSelect: (optionId: string) => void;
  errorMessage?: string;
  emptyMessage?: string;
  id?: string;
  testID?: string;
};

export function AssigneePicker({
  label,
  options,
  selectedId,
  onSelect,
  errorMessage,
  emptyMessage,
  id,
  testID,
}: AssigneePickerProps) {
  return (
    <View id={id} testID={testID} style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      {options.length === 0 && emptyMessage ? (
        <Text style={styles.emptyMessage}>{emptyMessage}</Text>
      ) : (
        options.map((option) => {
          const isSelected = option.id === selectedId;
          return (
            <Pressable
              key={option.id}
              onPress={() => onSelect(option.id)}
              style={[styles.option, isSelected ? styles.optionSelected : null]}
            >
              <Text style={styles.optionText}>{option.name}</Text>
            </Pressable>
          );
        })
      )}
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
  option: {
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 6,
  },
  optionSelected: {
    borderColor: '#000000',
  },
  optionText: {
    fontSize: 14,
    color: '#000000',
  },
  emptyMessage: {
    fontSize: 13,
    color: '#666666',
  },
  error: {
    marginTop: 4,
    fontSize: 12,
    color: '#000000',
  },
});
