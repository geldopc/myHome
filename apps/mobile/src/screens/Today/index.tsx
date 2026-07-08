import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  ListItem,
  ScreenHeader,
  spacing,
} from "@myhome/ui";
import { useTranslation } from "react-i18next";
import { FlatList, StyleSheet, View } from "react-native";
import { trpc } from "../../lib/trpc";
import { mondayOfCurrentWeek } from "../../lib/week";
import { HouseholdLink } from "../../navigation/HouseholdLink";

function greetingForHour(hour: number): string {
  if (hour < 12) {
    return "Bom dia";
  }
  if (hour < 18) {
    return "Boa tarde";
  }
  return "Boa noite";
}

function todayLabel(): string {
  const now = new Date();
  const date = now.toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  return `${greetingForHour(now.getHours())} · ${date}`;
}

export type TodayTask = {
  id: string;
  title: string;
  status: "PENDING" | "DOING" | "DONE" | "EXPIRED";
  pointValue: number;
  startedAt: string | null;
};

export type TodayTaskListProps = {
  tasks: TodayTask[];
  onAdvanceStatus: (taskId: string, nextStatus: "DOING" | "DONE") => void;
};

const STATUS_LABEL: Record<TodayTask["status"], string> = {
  PENDING: "A fazer",
  DOING: "Em andamento",
  DONE: "Concluída",
  EXPIRED: "Vencida",
};

function nextStatusFor(status: TodayTask["status"]): "DOING" | "DONE" | null {
  if (status === "PENDING") {
    return "DOING";
  }
  if (status === "DOING") {
    return "DONE";
  }
  return null;
}

// Presentational list, exported separately so it can be previewed/tested
// with mock data without a real tRPC session — see TodayScreen below for
// why that split matters right now.
export function TodayTaskList({ tasks, onAdvanceStatus }: TodayTaskListProps) {
  return (
    <FlatList
      testID="today-task-list"
      style={styles.flex}
      contentContainerStyle={styles.list}
      data={tasks}
      keyExtractor={(task) => task.id}
      ListEmptyComponent={
        <EmptyState title="Nenhuma tarefa por aqui" description="Aproveite o dia livre." />
      }
      renderItem={({ item }) => {
        const next = nextStatusFor(item.status);
        return (
          <Card>
            <ListItem
              title={item.title}
              subtitle={
                item.startedAt
                  ? `Iniciada às ${new Date(item.startedAt).toLocaleTimeString()}`
                  : undefined
              }
              left={<Badge label={String(item.pointValue)} />}
              right={
                <Badge
                  label={STATUS_LABEL[item.status]}
                  variant={item.status === "DONE" ? "inverted" : "default"}
                />
              }
            />
            {next ? (
              <View style={styles.actionRow}>
                <Button
                  label={next === "DOING" ? "Iniciar" : "Concluir"}
                  onPress={() => onAdvanceStatus(item.id, next)}
                  testID={`advance-${item.id}`}
                />
              </View>
            ) : null}
          </Card>
        );
      }}
    />
  );
}

// Tela Hoje: tarefas do dia, timer início/fim (Épico 8, P0). Real tRPC
// wiring against tasks.week — filtered to non-terminal tasks, which is the
// closest fit to "hoje" the current data model supports (Task only carries
// a weekly dueAt, not a per-day assignment). Swipe-to-advance is not
// implemented — tap-to-advance instead, since gesture handling can't be
// meaningfully verified without a real device. End-to-end data flow is
// also unverified here: it needs an authenticated session, which is
// blocked on the same external OAuth setup as Épico 2.
export function TodayScreen({ householdId }: { householdId: string }) {
  const { t } = useTranslation();
  const weekStart = mondayOfCurrentWeek();
  const utils = trpc.useUtils();
  const query = trpc.task.week.useQuery({ householdId, weekStart });
  const setStatus = trpc.task.setStatus.useMutation({
    onSuccess: () => utils.task.week.invalidate({ householdId, weekStart }),
  });

  const header = <ScreenHeader title="Hoje" subtitle={todayLabel()} action={<HouseholdLink />} />;

  if (query.isPending) {
    return (
      <View style={styles.flex}>
        {header}
        <EmptyState title={t("loading")} />
      </View>
    );
  }

  if (query.isError) {
    return (
      <View style={styles.flex}>
        {header}
        <ErrorState title="Não foi possível carregar as tarefas de hoje." />
      </View>
    );
  }

  const tasks: TodayTask[] = query.data.tasks
    .filter((task) => task.status === "PENDING" || task.status === "DOING")
    .map((task) => ({
      id: task.id,
      title: task.title,
      status: task.status,
      pointValue: task.pointValue,
      startedAt: task.startedAt,
    }));

  return (
    <View style={styles.flex}>
      {header}
      <TodayTaskList
        tasks={tasks}
        onAdvanceStatus={(taskId, status) => setStatus.mutate({ taskId, status })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: spacing.md, gap: spacing.sm },
  actionRow: { marginTop: spacing.sm, alignItems: "flex-end" },
});
