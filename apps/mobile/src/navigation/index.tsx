import { EmptyState, useLayout } from "@myhome/ui";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { authClient } from "../lib/authClient";
import { CashboxScreen } from "../screens/Cashbox";
import { HouseholdProfileScreen } from "../screens/HouseholdProfile";
import { OnboardingScreen } from "../screens/Onboarding";
import { PointsAwardedFeedback } from "../screens/PointsAwardedFeedback";
import { RankingScreen } from "../screens/Ranking";
import { TaskCompleteConfirm } from "../screens/TaskCompleteConfirm";
import { TaskCreate } from "../screens/TaskCreate";
import { TaskDetail } from "../screens/TaskDetail";
import { TaskList } from "../screens/TaskList";
import { TodayScreen } from "../screens/Today";
import { WeekScreen } from "../screens/Week";
import { TabBar } from "./TabBar";

export type TabParamList = {
  Today: undefined;
  Week: undefined;
  Ranking: undefined;
  Cashbox: undefined;
};

export type RootStackParamList = {
  Tabs: undefined;
  HouseholdProfile: undefined;
  TaskList: undefined;
  TaskCreate: undefined;
  TaskDetail: undefined;
  TaskCompleteConfirm: undefined;
  PointsAwardedFeedback: undefined;
};

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();
const AuthStack = createNativeStackNavigator();

// householdId is still hardcoded — Onboarding now resolves a real Google
// session (see RootNavigator below), but "criar casa / entrar via QR" is
// separate, not-yet-built scope, so there's no real household to read yet.
const PLACEHOLDER_HOUSEHOLD_ID = "placeholder-household-id";

function Today() {
  return <TodayScreen householdId={PLACEHOLDER_HOUSEHOLD_ID} />;
}

function Week() {
  return <WeekScreen householdId={PLACEHOLDER_HOUSEHOLD_ID} />;
}

function Ranking() {
  return <RankingScreen householdId={PLACEHOLDER_HOUSEHOLD_ID} />;
}

function Cashbox() {
  return <CashboxScreen householdId={PLACEHOLDER_HOUSEHOLD_ID} />;
}

function HouseholdProfile() {
  return <HouseholdProfileScreen householdId={PLACEHOLDER_HOUSEHOLD_ID} />;
}

// Persistent tab bar (phone) / rail (tablet, width >= 768 via useLayout())
// linking Today/Week/Ranking/Cashbox — replaces the previous
// programmatic-only navigation between these 4 screens (Épico 8, P0).
function TabsNavigator() {
  const { deviceType } = useLayout();
  const tabBarPosition = deviceType === "tablet" || deviceType === "tv" ? "left" : "bottom";

  return (
    <Tab.Navigator
      initialRouteName="Today"
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ tabBarPosition, headerShown: false }}
    >
      <Tab.Screen name="Today" component={Today} />
      <Tab.Screen name="Week" component={Week} />
      <Tab.Screen name="Ranking" component={Ranking} />
      <Tab.Screen name="Cashbox" component={Cashbox} />
    </Tab.Navigator>
  );
}

// Session-gated root: shows Onboarding (Google login) until a real
// session exists, then swaps to the authenticated stack. Remounting the
// whole navigator tree on session change (rather than juggling
// initialRouteName post-mount) is the standard React Navigation
// auth-flow pattern.
export function RootNavigator() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return <EmptyState title="Carregando..." />;
  }

  if (!session) {
    return (
      <AuthStack.Navigator screenOptions={{ headerShown: false }}>
        <AuthStack.Screen name="Onboarding" component={OnboardingScreen} />
      </AuthStack.Navigator>
    );
  }

  return (
    <Stack.Navigator initialRouteName="Tabs" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={TabsNavigator} />
      <Stack.Screen
        name="HouseholdProfile"
        component={HouseholdProfile}
        options={{ headerShown: true }}
      />
      <Stack.Screen name="TaskList" component={TaskList} options={{ headerShown: true }} />
      <Stack.Screen name="TaskCreate" component={TaskCreate} options={{ headerShown: true }} />
      <Stack.Screen name="TaskDetail" component={TaskDetail} options={{ headerShown: true }} />
      <Stack.Screen
        name="TaskCompleteConfirm"
        component={TaskCompleteConfirm}
        options={{ presentation: "modal", headerShown: true }}
      />
      <Stack.Screen
        name="PointsAwardedFeedback"
        component={PointsAwardedFeedback}
        options={{ headerShown: true }}
      />
    </Stack.Navigator>
  );
}
