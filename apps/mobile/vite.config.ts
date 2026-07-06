import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react({ include: /\.(js|jsx|ts|tsx)$/ })],
  resolve: {
    alias: [
      // More specific than the react-native -> react-native-web rewrite
      // below, so it must be matched first: react-native-web has no native
      // codegen, but react-native-safe-area-context's spec files still
      // import it, so bundlers need something resolvable there.
      {
        find: "react-native/Libraries/Utilities/codegenNativeComponent",
        replacement: path.resolve(dirname, "src/web/codegenNativeComponentStub.ts"),
      },
      { find: "react-native", replacement: "react-native-web" },
    ],
    extensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js"],
  },
  define: {
    global: "globalThis",
  },
});
