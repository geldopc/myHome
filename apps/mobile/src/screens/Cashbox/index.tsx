import {
  Badge,
  Button,
  Card,
  colors,
  EmptyState,
  ErrorState,
  ListItem,
  ProgressBar,
  ScreenHeader,
  spacing,
} from "@myhome/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { trpc } from "../../lib/trpc";
import { HouseholdLink } from "../../navigation/HouseholdLink";

function formatCents(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

// Tela Caixa: saldo, contribuições, confirmações, prêmio (Épico 8, P1).
// Real tRPC wiring against cashbox.get/listEntries/addEntry/confirmEntry
// and awards.list/markPaid. The server is the source of truth for
// role checks (addEntry rejects VIEWER, confirmEntry/markPaid require
// TREASURER/ADMIN) — the client always shows the actions and surfaces the
// server's rejection rather than trying to guess the acting member's role
// client-side, since there's no session to read it from yet (same OAuth
// blocker as the rest of Épico 8).
export function CashboxScreen({ householdId }: { householdId: string }) {
  const { t } = useTranslation();
  const [amountInput, setAmountInput] = useState("");
  const utils = trpc.useUtils();

  const householdQuery = trpc.household.get.useQuery({ householdId });
  const cashboxQuery = trpc.cashbox.get.useQuery({ householdId });
  const entriesQuery = trpc.cashbox.listEntries.useQuery({ householdId });
  const awardsQuery = trpc.awards.list.useQuery({ householdId });

  const addEntry = trpc.cashbox.addEntry.useMutation({
    onSuccess: () => {
      setAmountInput("");
      utils.cashbox.listEntries.invalidate({ householdId });
    },
  });
  const confirmEntry = trpc.cashbox.confirmEntry.useMutation({
    onSuccess: () => {
      utils.cashbox.listEntries.invalidate({ householdId });
      utils.cashbox.get.invalidate({ householdId });
    },
  });
  const markPaid = trpc.awards.markPaid.useMutation({
    onSuccess: () => utils.awards.list.invalidate({ householdId }),
  });

  const header = (
    <ScreenHeader title="Caixa" subtitle={householdQuery.data?.name} action={<HouseholdLink />} />
  );

  if (cashboxQuery.isPending) {
    return (
      <View style={styles.flex}>
        {header}
        <EmptyState title={t("loading")} />
      </View>
    );
  }

  if (cashboxQuery.isError) {
    return (
      <View style={styles.flex}>
        {header}
        <ErrorState title="Não foi possível carregar o caixa da casa." />
      </View>
    );
  }

  const cashbox = cashboxQuery.data;
  const percentOfGoal = cashbox.monthlyGoal
    ? Math.round((cashbox.balance / cashbox.monthlyGoal) * 100)
    : null;

  return (
    <View style={styles.flex}>
      {header}
      <ScrollView style={styles.flex} contentContainerStyle={styles.list} testID="cashbox-screen">
        <Card>
          <Text style={styles.balanceLabel}>Saldo do caixa</Text>
          <Text style={styles.balanceValue}>{formatCents(cashbox.balance)}</Text>
          {percentOfGoal !== null ? (
            <>
              <ProgressBar percent={percentOfGoal} />
              <Text style={styles.meta}>
                {formatCents(cashbox.balance)} de {formatCents(cashbox.monthlyGoal ?? 0)} (
                {percentOfGoal}
                %)
              </Text>
            </>
          ) : null}
        </Card>

        <Card>
          <Text style={styles.sectionTitle}>Nova contribuição</Text>
          <TextInput
            testID="cashbox-amount-input"
            style={styles.input}
            keyboardType="numeric"
            placeholder="Valor (R$)"
            value={amountInput}
            onChangeText={setAmountInput}
          />
          <View style={styles.actionRow}>
            <Button
              label="Registrar"
              testID="cashbox-add-entry-button"
              onPress={() => {
                const cents = Math.round(Number.parseFloat(amountInput.replace(",", ".")) * 100);
                if (Number.isFinite(cents) && cents > 0) {
                  addEntry.mutate({ householdId, amount: cents });
                }
              }}
            />
          </View>
          {addEntry.isError ? (
            <Text style={styles.errorText}>
              Não foi possível registrar (talvez você seja VIEWER).
            </Text>
          ) : null}
        </Card>

        <Text style={styles.sectionTitle}>Contribuições</Text>
        {entriesQuery.data?.length === 0 ? <EmptyState title="Nenhuma contribuição ainda" /> : null}
        {entriesQuery.data?.map((entry) => (
          <Card key={entry.id}>
            <ListItem
              title={formatCents(entry.amount)}
              subtitle={entry.note ?? undefined}
              right={
                <Badge
                  label={entry.confirmed ? "Confirmada" : "Pendente"}
                  variant={entry.confirmed ? "inverted" : "default"}
                />
              }
            />
            {!entry.confirmed ? (
              <View style={styles.actionRow}>
                <Button
                  label="Confirmar"
                  variant="secondary"
                  testID={`confirm-entry-${entry.id}`}
                  onPress={() => confirmEntry.mutate({ householdId, entryId: entry.id })}
                />
              </View>
            ) : null}
          </Card>
        ))}

        <Text style={styles.sectionTitle}>Prêmios do mês</Text>
        {awardsQuery.data?.length === 0 ? <EmptyState title="Nenhum prêmio ainda" /> : null}
        {awardsQuery.data?.map((award) => (
          <Card key={award.id}>
            <ListItem
              title={award.month}
              subtitle={`${award.totalPoints} pontos`}
              right={
                <Badge
                  label={award.paidAt ? "Pago" : "A pagar"}
                  variant={award.paidAt ? "inverted" : "default"}
                />
              }
            />
            {!award.paidAt ? (
              <View style={styles.actionRow}>
                <Button
                  label="Marcar como pago"
                  variant="secondary"
                  testID={`mark-paid-${award.id}`}
                  onPress={() => markPaid.mutate({ householdId, awardId: award.id })}
                />
              </View>
            ) : null}
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  list: { padding: spacing.md, gap: spacing.sm },
  balanceLabel: { fontSize: 12, color: colors.gray600 },
  balanceValue: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.black,
    marginTop: 4,
  },
  meta: { marginTop: spacing.xs, fontSize: 12, color: colors.gray600 },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.black,
    marginTop: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: 8,
    padding: spacing.sm,
    marginTop: spacing.sm,
  },
  actionRow: { marginTop: spacing.sm, alignItems: "flex-end" },
  errorText: { marginTop: spacing.xs, fontSize: 12, color: colors.black },
});
