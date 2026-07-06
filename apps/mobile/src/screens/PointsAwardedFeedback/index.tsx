import { StyleSheet, Text, View } from "react-native";

export function PointsAwardedFeedback() {
  return (
    <View
      id="points-awarded-feedback-screen"
      testID="points-awarded-feedback-screen"
      style={styles.container}
    >
      <Text style={styles.text}>Points awarded!</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontSize: 18,
  },
});
