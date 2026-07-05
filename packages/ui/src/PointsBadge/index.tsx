import { StyleSheet, Text, View } from 'react-native';

export type PointsBadgeProps = {
  points: number;
  label?: string;
  muted?: boolean;
  id?: string;
  testID?: string;
};

export function PointsBadge({ points, label, muted = false, id, testID }: PointsBadgeProps) {
  return (
    <View
      id={id}
      testID={testID}
      style={[styles.container, muted ? styles.containerMuted : null]}
    >
      <Text style={[styles.text, muted ? styles.textMuted : null]}>
        {label ? `${label} ` : ''}
        {points}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#000000',
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#FFFFFF',
  },
  containerMuted: {
    borderColor: '#CCCCCC',
  },
  text: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000000',
  },
  textMuted: {
    color: '#999999',
  },
});
