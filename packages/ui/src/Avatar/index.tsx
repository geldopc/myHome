import { Image, StyleSheet, Text, View } from "react-native";
import { colors, radii } from "../tokens";

export type AvatarSize = "sm" | "md" | "lg";

export type AvatarProps = {
  name: string;
  imageUri?: string;
  size?: AvatarSize;
  id?: string;
  testID?: string;
};

const SIZE_PX: Record<AvatarSize, number> = { sm: 28, md: 40, lg: 56 };
const FONT_SIZE: Record<AvatarSize, number> = { sm: 12, md: 16, lg: 20 };

function initialsFrom(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return "?";
  }
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

export function Avatar({ name, imageUri, size = "md", id, testID }: AvatarProps) {
  const dimension = SIZE_PX[size];
  const circleStyle = { width: dimension, height: dimension, borderRadius: radii.full };

  if (imageUri) {
    return (
      <Image
        id={id}
        testID={testID}
        source={{ uri: imageUri }}
        style={[styles.image, circleStyle]}
      />
    );
  }

  return (
    <View id={id} testID={testID} style={[styles.fallback, circleStyle]}>
      <Text style={[styles.initials, { fontSize: FONT_SIZE[size] }]}>{initialsFrom(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: colors.gray100,
  },
  fallback: {
    backgroundColor: colors.black,
    alignItems: "center",
    justifyContent: "center",
  },
  initials: {
    color: colors.white,
    fontWeight: "700",
  },
});
