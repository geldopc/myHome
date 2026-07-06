import { StyleSheet, Text, View } from "react-native";

export type AssigneeTagProps = {
  name: string;
  initials?: string;
  id?: string;
  testID?: string;
};

export function AssigneeTag({ name, initials, id, testID }: AssigneeTagProps) {
  const resolvedInitials = initials ?? name.slice(0, 2).toUpperCase();

  return (
    <View id={id} testID={testID} style={styles.container}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{resolvedInitials}</Text>
      </View>
      <Text style={styles.name}>{name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  avatarText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#000000",
  },
  name: {
    fontSize: 14,
    color: "#000000",
  },
});
