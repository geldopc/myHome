/**
 * myHome mobile app
 *
 * @format
 */

import { NavigationContainer } from "@react-navigation/native";
import { StatusBar, useColorScheme } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { TRPCProvider } from "./src/lib/TRPCProvider";
import { RootNavigator } from "./src/navigation";

function App() {
  const isDarkMode = useColorScheme() === "dark";

  return (
    <TRPCProvider>
      <SafeAreaProvider>
        <StatusBar barStyle={isDarkMode ? "light-content" : "dark-content"} />
        <NavigationContainer>
          <RootNavigator />
        </NavigationContainer>
      </SafeAreaProvider>
    </TRPCProvider>
  );
}

export default App;
