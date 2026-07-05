import { StyleSheet, Text, View } from 'react-native';

export type PointsAwardedBannerProps = {
  points: number;
  taskTitle: string;
  id?: string;
  testID?: string;
};

export function PointsAwardedBanner({
  points,
  taskTitle,
  id,
  testID,
}: PointsAwardedBannerProps) {
  return (
    <View id={id} testID={testID} style={styles.container}>
      <Text style={styles.points}>{`+${points}`}</Text>
      <Text style={styles.taskTitle}>{taskTitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  points: {
    fontSize: 32,
    fontWeight: '700',
    color: '#000000',
  },
  taskTitle: {
    marginTop: 8,
    fontSize: 15,
    color: '#000000',
  },
});
