import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { PointsAwardedFeedback } from "../screens/PointsAwardedFeedback";
import { TaskCompleteConfirm } from "../screens/TaskCompleteConfirm";
import { TaskCreate } from "../screens/TaskCreate";
import { TaskDetail } from "../screens/TaskDetail";
import { TaskList } from "../screens/TaskList";
import { TodayScreen } from "../screens/Today";

export type RootStackParamList = {
  Today: undefined;
  TaskList: undefined;
  TaskCreate: undefined;
  TaskDetail: undefined;
  TaskCompleteConfirm: undefined;
  PointsAwardedFeedback: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// householdId is hardcoded until Onboarding/Login (Épico 8, blocked on
// native OAuth) resolves a real session and household.
function Today() {
  return <TodayScreen householdId="placeholder-household-id" />;
}

export function RootNavigator() {
  return (
    <Stack.Navigator initialRouteName="Today">
      <Stack.Screen name="Today" component={Today} />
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
