import { colors } from "@myhome/ui";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { Pressable, StyleSheet, Text } from "react-native";
import type { RootStackParamList } from "./index";

// Header action slot (Épico 8, P0) — the backlog item asked for the slot
// to be left ready for a future profile/house icon, not implemented yet.
// Casa/Perfil already exists by the time this was built, though, so
// wiring a plain text link costs little and beats a dead slot.
export function HouseholdLink() {
  const navigation = useNavigation();
  const parent = navigation.getParent<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <Pressable testID="household-link" onPress={() => parent?.navigate("HouseholdProfile")}>
      <Text style={styles.label}>Casa</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: colors.black,
  },
});
