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

export type RootStackParamList = {
  Today: undefined;
  Week: undefined;
  Ranking: undefined;
  Cashbox: undefined;
  HouseholdProfile: undefined;
  TaskList: undefined;
  TaskCreate: undefined;
  TaskDetail: undefined;
  TaskCompleteConfirm: undefined;
  PointsAwardedFeedback: undefined;
};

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

export function RootNavigator() {
  return (
    <Stack.Navigator initialRouteName="Today">
      <Stack.Screen name="Today" component={Today} />
      <Stack.Screen name="Week" component={Week} />
      <Stack.Screen name="Ranking" component={Ranking} />
      <Stack.Screen name="Cashbox" component={Cashbox} />
      <Stack.Screen name="HouseholdProfile" component={HouseholdProfile} />
      <Stack.Screen name="TaskList" component={TaskList} />
      <Stack.Screen name="TaskCreate" component={TaskCreate} />
      <Stack.Screen name="TaskDetail" component={TaskDetail} />
      <Stack.Screen
        name="TaskCompleteConfirm"
        component={TaskCompleteConfirm}
        options={{ presentation: "modal" }}
      />
      <Stack.Screen name="PointsAwardedFeedback" component={PointsAwardedFeedback} />
    </Stack.Navigator>
  );
}
