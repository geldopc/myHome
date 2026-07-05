import { Pressable, StyleSheet, Text, View } from 'react-native';

export type PointsValueInputProps = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  step?: number;
  id?: string;
  testID?: string;
};

export function PointsValueInput({
  label,
  value,
  onChange,
  step = 1,
  id,
  testID,
}: PointsValueInputProps) {
  return (
    <View id={id} testID={testID} style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.stepper}>
        <Pressable onPress={() => onChange(value - step)} style={styles.stepButton}>
          <Text style={styles.stepButtonText}>-</Text>
        </Pressable>
        <Text style={styles.value}>{value}</Text>
        <Pressable onPress={() => onChange(value + step)} style={styles.stepButton}>
          <Text style={styles.stepButtonText}>+</Text>
        </Pressable>
      </View>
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
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepButton: {
    width: 32,
    height: 32,
    borderWidth: 1,
    borderColor: '#000000',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepButtonText: {
    fontSize: 16,
    color: '#000000',
  },
  value: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
    marginHorizontal: 16,
  },
});
