import { Platform, useWindowDimensions } from "react-native";

export type DeviceType = "phone" | "tablet" | "tv";

const TABLET_MIN_WIDTH = 768;

// useLayout() (Épico 8, P0) — the single source of truth for
// phone/tablet/tv branching (e.g. the tablet master-detail split view).
// Width-based breakpoint for tablet since RN has no CSS media queries;
// Platform.isTV takes priority since apps/tv shares this package too.
export function useLayout(): { deviceType: DeviceType; width: number; height: number } {
  const { width, height } = useWindowDimensions();

  let deviceType: DeviceType = "phone";
  if (Platform.isTV) {
    deviceType = "tv";
  } else if (width >= TABLET_MIN_WIDTH) {
    deviceType = "tablet";
  }

  return { deviceType, width, height };
}
