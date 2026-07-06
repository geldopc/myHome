import { View } from "react-native";

// react-native-web has no native codegen. Components reached through this
// path (e.g. react-native-safe-area-context's and @react-navigation/
// native-stack's internal spec files) need a real renderable component as
// their element type on web — returning `null` breaks any JSX using it
// ("Element type is invalid"). `View` is a reasonable stand-in: it accepts
// arbitrary style/children props, same as any native host component would.
export default function codegenNativeComponent() {
  return View;
}
