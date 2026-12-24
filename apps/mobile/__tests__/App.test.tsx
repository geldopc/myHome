/**
 * @format
 */

import ReactTestRenderer from "react-test-renderer";
import App from "../App";

// The auth client talks to the gateway over the network, so the test
// replaces it with a signed-out session.
jest.mock("../src/lib/authClient", () => ({
  authClient: { useSession: () => ({ data: null, isPending: false }) },
  getStoredToken: async () => undefined,
}));

// The real provider renders nothing until native code reports the insets.
jest.mock(
  "react-native-safe-area-context",
  () => require("react-native-safe-area-context/jest/mock").default,
);

test("shows the login screen when there is no session", async () => {
  let renderer: ReactTestRenderer.ReactTestRenderer | undefined;
  await ReactTestRenderer.act(() => {
    renderer = ReactTestRenderer.create(<App />);
  });

  expect(renderer?.root.findAllByProps({ testID: "google-sign-in-button" })).not.toHaveLength(0);
});
