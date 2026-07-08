import { colors, spacing, useLayout } from "@myhome/ui";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Pressable, StyleSheet, Text, View } from "react-native";

const TAB_LABEL: Record<string, string> = {
  Today: "Hoje",
  Week: "Semana",
  Ranking: "Ranking",
  Cashbox: "Caixa",
};

// Custom tab bar (Épico 8, P0) — bottom bar on phone, left rail on tablet
// (useLayout()'s width >= 768 breakpoint), replacing the previously
// programmatic-only navigation between Today/Week/Ranking/Cashbox.
export function TabBar({ state, navigation }: BottomTabBarProps) {
  const { deviceType } = useLayout();
  const isTablet = deviceType === "tablet" || deviceType === "tv";

  return (
    <View style={[styles.container, isTablet ? styles.rail : styles.bar]} testID="root-tab-bar">
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const label = TAB_LABEL[route.name] ?? route.name;
        return (
          <Pressable
            key={route.key}
            testID={`tab-${route.name}`}
            onPress={() => {
              const event = navigation.emit({
                type: "tabPress",
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            }}
            style={[
              styles.tab,
              isTablet ? styles.tabTablet : styles.tabPhone,
              isFocused ? styles.tabActive : null,
            ]}
          >
            <Text style={[styles.label, isFocused ? styles.labelActive : null]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.white,
    borderColor: colors.gray100,
  },
  bar: {
    flexDirection: "row",
    borderTopWidth: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  rail: {
    flexDirection: "column",
    borderRightWidth: 1,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.sm,
    gap: spacing.xs,
  },
  tab: {
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
  },
  tabPhone: {
    flex: 1,
    paddingVertical: spacing.sm,
  },
  tabTablet: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  tabActive: {
    backgroundColor: colors.black,
  },
  label: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.gray600,
  },
  labelActive: {
    color: colors.white,
  },
});
