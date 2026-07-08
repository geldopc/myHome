/**
 * myHome mobile app — web preview variant
 *
 * react-native-safe-area-context's native SafeAreaProvider doesn't resolve
 * cleanly under a Vite/react-native-web setup (its spec files reach for
 * native codegen that has no web equivalent). Safe-area insets aren't a
 * meaningful concept on web anyway, so this variant skips it entirely.
 *
 * @format
 */

import { initI18n } from "@myhome/ui";
import { NavigationContainer } from "@react-navigation/native";
import { StatusBar, useColorScheme } from "react-native";
import { TRPCProvider } from "./src/lib/TRPCProvider";
import { RootNavigator } from "./src/navigation";

initI18n();

function App() {
  const isDarkMode = useColorScheme() === "dark";

  return (
    <TRPCProvider>
      <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />
      <NavigationContainer>
        <RootNavigator />
      </NavigationContainer>
    </TRPCProvider>
  );
}

export default App;
