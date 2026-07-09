import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAuthClient } from "better-auth/react";
import { GATEWAY_URL } from "./gatewayUrl";

const TOKEN_STORAGE_KEY = "myhome.auth.token";

// In-memory cache alongside AsyncStorage: the token getter below is called
// synchronously-ish on every request via a Promise, but reading
// AsyncStorage is itself async — caching avoids an extra round trip once
// the first read has happened this session.
let cachedToken: string | null | undefined;

export async function getStoredToken(): Promise<string | undefined> {
  if (cachedToken === undefined) {
    cachedToken = await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
  }
  return cachedToken ?? undefined;
}

async function setStoredToken(token: string | null): Promise<void> {
  cachedToken = token;
  if (token) {
    await AsyncStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

// Google login (Épico 2 + 8, P0). react-native-app-auth performs the
// OAuth2/PKCE flow directly against Google (system browser/Custom Tabs,
// no Expo dependency — see googleAuthConfig.ts and Onboarding/index.tsx),
// then this client posts the resulting ID token to /sign-in/social.
// better-auth's bearer() plugin (server-side) returns a session token in
// the "set-auth-token" response header on success — captured here and
// attached as "Authorization: Bearer <token>" on every subsequent
// request, since RN has no cookie jar.
export const authClient = createAuthClient({
  baseURL: GATEWAY_URL,
  fetchOptions: {
    auth: {
      type: "Bearer",
      token: getStoredToken,
    },
    onSuccess: (ctx) => {
      const authToken = ctx.response.headers.get("set-auth-token");
      if (authToken) {
        setStoredToken(authToken);
      }
    },
  },
});

export async function signOut(): Promise<void> {
  await authClient.signOut();
  await setStoredToken(null);
}
