import path from "node:path";
import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const dirname = path.dirname(fileURLToPath(import.meta.url));

const codegenStubPath = path.resolve(dirname, "src/web/codegenNativeComponentStub.ts");

export default defineConfig({
  server: { port: 5180, strictPort: true },
  plugins: [react({ include: /\.(js|jsx|ts|tsx)$/ })],
  resolve: {
    alias: [
      // More specific than the react-native -> react-native-web rewrite
      // below, so it must be matched first: react-native-web has no native
      // codegen, but react-native-safe-area-context's spec files still
      // import it, so bundlers need something resolvable there.
      {
        find: "react-native/Libraries/Utilities/codegenNativeComponent",
        replacement: codegenStubPath,
      },
      { find: "react-native", replacement: "react-native-web" },
    ],
    extensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js"],
  },
  define: {
    global: "globalThis",
  },
  optimizeDeps: {
    // This Vite build uses Rolldown, not esbuild, for dependency
    // pre-bundling — that scanner has its own resolution pass that doesn't
    // reliably honor the specific alias above ahead of the general
    // react-native -> react-native-web one, and its cache doesn't always
    // invalidate when only this config or the stub file changes — force a
    // fresh optimize on every start and give it the same alias explicitly.
    force: true,
    exclude: [
      "expo-secure-store",
      "expo-web-browser",
      "expo-linking",
      "expo-network",
      "expo-constants",
      "@better-auth/expo/client",
    ],
    rolldownOptions: {
      resolve: {
        alias: {
          "react-native/Libraries/Utilities/codegenNativeComponent": codegenStubPath,
          "react-native": "react-native-web",
        },
        // Same reason as the alias above: Rolldown's scanner doesn't fall
        // back to the top-level `resolve.extensions` — packages that ship
        // platform-specific files with no plain `.js` fallback (e.g.
        // react-native-screens' Tabs* components: only `.ios.js`/
        // `.android.js`/`.web.js`) fail to resolve during dep
        // optimization without this repeated here.
        extensions: [".web.tsx", ".web.ts", ".web.js", ".tsx", ".ts", ".js"],
      },
    },
  },
});
