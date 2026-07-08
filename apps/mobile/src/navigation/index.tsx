import { useLayout } from "@myhome/ui";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { CashboxScreen } from "../screens/Cashbox";
import { HouseholdProfileScreen } from "../screens/HouseholdProfile";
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

// householdId is hardcoded until Onboarding/Login (Épico 8, blocked on
// native OAuth) resolves a real session and household.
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

export function RootNavigator() {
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
