import { Button, colors, spacing } from "@myhome/ui";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { authorize } from "react-native-app-auth";
import { authClient } from "../../lib/authClient";
import { GOOGLE_AUTH_CONFIG, GOOGLE_AUTH_CONFIGURED } from "../../lib/googleAuthConfig";

// Tela Onboarding/Login (Épico 8, P0) — Google login only for now. Criar
// casa / entrar via QR is separate scope, not built yet: a signed-in user
// currently still lands on the placeholder household used throughout
// Épico 8's other screens, until that flow exists.
//
// react-native-app-auth runs the OAuth2/PKCE flow directly against Google
// (no Expo dependency — see googleAuthConfig.ts for the native client IDs
// this needs); the resulting ID token is handed to better-auth via
// authClient.signIn.social's idToken flow, which verifies it server-side
// and returns a bearer session token (see authClient.ts).
export function OnboardingScreen() {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogleSignIn() {
    setIsSigningIn(true);
    setError(null);
    try {
      const result = await authorize(GOOGLE_AUTH_CONFIG);
      const signInResult = await authClient.signIn.social({
        provider: "google",
        idToken: { token: result.idToken, accessToken: result.accessToken },
      });
      if (signInResult.error) {
        setError(signInResult.error.message ?? "Não foi possível entrar com o Google.");
      }
    } catch {
      setError("Não foi possível entrar com o Google.");
    } finally {
      setIsSigningIn(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>myHome</Text>
      <Text style={styles.subtitle}>Organize as tarefas da casa em equipe.</Text>
      <View style={styles.actionRow}>
        <Button
          label={isSigningIn ? "Entrando..." : "Entrar com Google"}
          onPress={handleGoogleSignIn}
          disabled={isSigningIn || !GOOGLE_AUTH_CONFIGURED}
          testID="google-sign-in-button"
        />
      </View>
      {!GOOGLE_AUTH_CONFIGURED ? (
        <Text style={styles.error} testID="config-missing-warning">
          Configuração do Google ainda incompleta (ver googleAuthConfig.ts).
        </Text>
      ) : null}
      {error ? (
        <Text style={styles.error} testID="sign-in-error">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    padding: spacing.xl,
    backgroundColor: colors.white,
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
    color: colors.black,
    textAlign: "center",
  },
  subtitle: {
    marginTop: spacing.sm,
    fontSize: 16,
    color: colors.gray600,
    textAlign: "center",
  },
  actionRow: {
    marginTop: spacing.xxl,
    alignItems: "center",
  },
  error: {
    marginTop: spacing.md,
    fontSize: 13,
    color: colors.black,
    textAlign: "center",
  },
});
