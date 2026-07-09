import { Platform } from "react-native";

// Fill in after creating native OAuth clients in Google Cloud Console
// (APIs & Services > Credentials > Create Credentials > OAuth client ID —
// separate from the "Web application" client the gateway already uses):
//   - Android: type "Android", package name "com.myhome.mobile", SHA-1
//     from `cd apps/mobile/android && ./gradlew signingReport` (debug
//     variant's SHA1 line).
//   - iOS: type "iOS", bundle ID "com.myhome.mobile". Google's console
//     shows an "iOS URL scheme" on that client's details page — copy it
//     into apps/mobile/ios/MyHomeMobile/Info.plist's CFBundleURLSchemes
//     (see the placeholder comment already there).
// Also add both client IDs to GOOGLE_NATIVE_CLIENT_IDS in .env
// (comma-separated) so the gateway accepts their ID tokens as a valid
// audience.
const GOOGLE_IOS_CLIENT_ID = "";
const GOOGLE_ANDROID_CLIENT_ID = "";

const GOOGLE_CLIENT_ID = Platform.select({
  ios: GOOGLE_IOS_CLIENT_ID,
  default: GOOGLE_ANDROID_CLIENT_ID,
});

export const GOOGLE_AUTH_CONFIG = {
  issuer: "https://accounts.google.com",
  clientId: GOOGLE_CLIENT_ID ?? "",
  redirectUrl: "com.myhome.mobile:/oauth2redirect",
  scopes: ["openid", "profile", "email"],
};

export const GOOGLE_AUTH_CONFIGURED = GOOGLE_CLIENT_ID !== "" && GOOGLE_CLIENT_ID !== undefined;
