import { StyleSheet, View } from "react-native";
import { colors, radii } from "../tokens";

export type ProgressBarProps = {
  percent: number;
  id?: string;
  testID?: string;
};

export function ProgressBar({ percent, id, testID }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, percent));
  return (
    <View id={id} testID={testID} style={styles.track}>
      <View style={[styles.fill, { width: `${clamped}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 10,
    borderRadius: radii.full,
    backgroundColor: colors.gray100,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    backgroundColor: colors.black,
  },
});
