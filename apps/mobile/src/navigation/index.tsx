import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { PointsAwardedFeedback } from '../screens/PointsAwardedFeedback';
import { TaskCompleteConfirm } from '../screens/TaskCompleteConfirm';
import { TaskCreate } from '../screens/TaskCreate';
import { TaskDetail } from '../screens/TaskDetail';
import { TaskList } from '../screens/TaskList';

export type RootStackParamList = {
  TaskList: undefined;
  TaskCreate: undefined;
  TaskDetail: undefined;
  TaskCompleteConfirm: undefined;
  PointsAwardedFeedback: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  return (
    <Stack.Navigator initialRouteName="TaskList">
      <Stack.Screen name="TaskList" component={TaskList} />
      <Stack.Screen name="TaskCreate" component={TaskCreate} />
      <Stack.Screen name="TaskDetail" component={TaskDetail} />
      <Stack.Screen
        name="TaskCompleteConfirm"
        component={TaskCompleteConfirm}
        options={{ presentation: 'modal' }}
      />
      <Stack.Screen
        name="PointsAwardedFeedback"
        component={PointsAwardedFeedback}
      />
    </Stack.Navigator>
  );
}
