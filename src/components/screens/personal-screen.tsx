"use client";

import { useEffect, useState } from "react";
import { useApp } from "@/components/app-provider";
import { Banner, Button, Card, Field, PageHeader, Select, TextInput } from "@/components/ui";
import { EXPENSE_CATEGORIES } from "@/lib/constants";
import {
  deleteById,
  insertExpense,
  insertProLabore,
  listExpenses,
  listGoals,
  listProLabore,
  setExpensePaid,
  upsertGoal,
} from "@/lib/data/queries";
import { humanizeError } from "@/lib/errors";
import { personalSummary } from "@/lib/finance/calc";
import { formatBRL, parseBRLToCents } from "@/lib/money";
import { createClient } from "@/lib/supabase/client";
import type { ExpenseRow, GoalRow, ProLaboreRow } from "@/lib/types";
import { currentMonthValue, todayInputValue } from "@/lib/time";

export function PersonalScreen() {
  const { userId } = useApp();
  const [month, setMonth] = useState(currentMonthValue());
  const [transfers, setTransfers] = useState<ProLaboreRow[]>([]);
  const [expenses, setExpenses] = useState<ExpenseRow[]>([]);
  const [goals, setGoals] = useState<GoalRow[]>([]);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>(EXPENSE_CATEGORIES[0]);
  const [billAmount, setBillAmount] = useState("");
  const [dueOn, setDueOn] = useState(todayInputValue());
  const [goalLabel, setGoalLabel] = useState("Reserva do mês");
  const [goalAmount, setGoalAmount] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();
    if (!supabase) return;
    let cancelled = false;
    void Promise.all([listProLabore(supabase, userId), listExpenses(supabase, userId), listGoals(supabase, userId)])
      .then(([nextTransfers, nextExpenses, nextGoals]) => {
        if (cancelled) return;
        setTransfers(nextTransfers as ProLaboreRow[]);
        setExpenses(nextExpenses as ExpenseRow[]);
        setGoals(nextGoals as GoalRow[]);
      })
      .catch((caught) => {
        if (!cancelled) setError(humanizeError(caught));
      });
    return () => {
      cancelled = true;
    };
  }, [userId, reloadKey]);

  const [year, monthNumber] = month.split("-").map(Number);
  const monthKey = `${month}-01`;
  const goal = goals.find((row) => row.month.startsWith(month) && !row.label.startsWith("EXEMPLO")) ?? goals.find((row) => row.month.startsWith(month));
  const summary = personalSummary({
    year,
    month: monthNumber,
    goalTargetCents: goal?.target_cents ?? 0,
    proLabore: transfers.map((row) => ({ amountCents: row.amount_cents, transferredOn: row.transferred_on })),
    expenses: expenses.map((row) => ({
      amountCents: row.amount_cents,
      dueOn: row.due_on,
      paid: row.paid,
      paidOn: row.paid_on,
    })),
  });
  const monthBills = expenses.filter((row) => row.due_on.startsWith(month));
  const monthTransfers = transfers.filter((row) => row.transferred_on.startsWith(month));
  const bar = Math.min(summary.goalRatio, 1) * 100;

  async function mutate(action: () => Promise<void>) {
    setError(null);
    try {
      await action();
      setReloadKey((value) => value + 1);
    } catch (caught) {
      setError(humanizeError(caught));
    }
  }

  return (
    <div>
      <PageHeader
        title="Pessoal"
        lede="Pró-labore é o dinheiro que sai do estúdio e entra na sua vida. Contas da casa não mexem no lucro da manicure."
        action={<TextInput type="month" className="max-w-44" value={month} onChange={(event) => setMonth(event.target.value)} />}
      />
      {error ? (
        <div className="mb-4">
          <Banner tone="danger">{error}</Banner>
        </div>
      ) : null}
      <div className="grid gap-3 md:grid-cols-3">
        <Card>
          <p className="text-sm text-ink-soft">Entrou (pró-labore)</p>
          <p className="font-sans font-semibold tracking-tight text-3xl">{formatBRL(summary.incomeCents)}</p>
        </Card>
        <Card>
          <p className="text-sm text-ink-soft">Contas pagas no mês</p>
          <p className="font-sans font-semibold tracking-tight text-3xl">{formatBRL(summary.paidExpensesCents)}</p>
        </Card>
        <Card>
          <p className="text-sm text-ink-soft">Saldo</p>
          <p className="font-sans font-semibold tracking-tight text-3xl">{formatBRL(summary.balanceCents)}</p>
        </Card>
      </div>
      <Card className="mt-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-sm text-ink-soft">Meta de guardar</p>
            <p className="font-sans font-semibold tracking-tight text-2xl">{goal ? goal.label : "Nenhuma meta neste mês"}</p>
          </div>
          <p className="text-sm">
            {formatBRL(summary.savedCents)} de {formatBRL(summary.goalTargetCents)}
          </p>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper-deep">
          <div className="h-full rounded-full bg-primary" style={{ width: `${bar}%` }} />
        </div>
        <p className="mt-2 text-sm text-ink-soft">
          {summary.goalRemainingCents === 0 && summary.goalTargetCents > 0
            ? "Meta batida com o que sobrou depois das contas pagas."
            : `Faltam ${formatBRL(summary.goalRemainingCents)}.`}
        </p>
      </Card>
      <div className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card>
          <h2 className="font-sans font-bold tracking-tight text-2xl">Passar para a conta pessoal</h2>
          <form
            className="mt-3 grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              const cents = parseBRLToCents(amount);
              if (!userId || cents === null || cents <= 0) {
                setError("Informe um valor de pró-labore.");
                return;
              }
              void mutate(async () => {
                const supabase = createClient();
                if (!supabase) return;
                await insertProLabore(supabase, {
                  professionalId: userId,
                  amountCents: cents,
                  transferredOn: todayInputValue(),
                  note,
                });
                setAmount("");
                setNote("");
              });
            }}
          >
            <Field label="Valor">
              <TextInput value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="300,00" />
            </Field>
            <Field label="Nota">
              <TextInput value={note} onChange={(event) => setNote(event.target.value)} />
            </Field>
            <Button type="submit">Registrar</Button>
          </form>
          <ul className="mt-4 grid gap-2 text-sm">
            {monthTransfers.map((row) => (
              <li key={row.id} className="flex justify-between gap-2">
                <span>
                  {formatBRL(row.amount_cents)} · {row.transferred_on}
                </span>
                <button type="button" className="text-ink-soft underline" onClick={() => void mutate(async () => {
                  const supabase = createClient();
                  if (!supabase) return;
                  await deleteById(supabase, "pro_labore", row.id);
                })}>
                  Apagar
                </button>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-sans font-bold tracking-tight text-2xl">Conta da casa</h2>
          <form
            className="mt-3 grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              const cents = parseBRLToCents(billAmount);
              if (!userId || !description.trim() || cents === null) {
                setError("Descrição e valor da conta são obrigatórios.");
                return;
              }
              void mutate(async () => {
                const supabase = createClient();
                if (!supabase) return;
                await insertExpense(supabase, {
                  professionalId: userId,
                  description: description.trim(),
                  category,
                  amountCents: cents,
                  dueOn,
                });
                setDescription("");
                setBillAmount("");
              });
            }}
          >
            <Field label="Descrição">
              <TextInput value={description} onChange={(event) => setDescription(event.target.value)} />
            </Field>
            <Field label="Categoria">
              <Select value={category} onChange={(event) => setCategory(event.target.value)}>
                {EXPENSE_CATEGORIES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </Select>
            </Field>
            <Field label="Valor">
              <TextInput value={billAmount} onChange={(event) => setBillAmount(event.target.value)} />
            </Field>
            <Field label="Vencimento">
              <TextInput type="date" value={dueOn} onChange={(event) => setDueOn(event.target.value)} />
            </Field>
            <Button type="submit">Adicionar</Button>
          </form>
          <ul className="mt-4 grid gap-2 text-sm">
            {monthBills.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-2">
                <span>
                  {row.description} · {formatBRL(row.amount_cents)}
                </span>
                <button
                  type="button"
                  className="underline"
                  onClick={() =>
                    void mutate(async () => {
                      const supabase = createClient();
                      if (!supabase) return;
                      await setExpensePaid(supabase, row.id, !row.paid, todayInputValue());
                    })
                  }
                >
                  {row.paid ? "Paga" : "Marcar paga"}
                </button>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-sans font-bold tracking-tight text-2xl">Meta do mês</h2>
          <form
            className="mt-3 grid gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              const cents = parseBRLToCents(goalAmount);
              if (!userId || !goalLabel.trim() || cents === null) {
                setError("Dê um nome e um valor para a meta.");
                return;
              }
              void mutate(async () => {
                const supabase = createClient();
                if (!supabase) return;
                await upsertGoal(supabase, {
                  professionalId: userId,
                  month: monthKey,
                  label: goalLabel.trim(),
                  targetCents: cents,
                });
                setGoalAmount("");
              });
            }}
          >
            <Field label="Nome">
              <TextInput value={goalLabel} onChange={(event) => setGoalLabel(event.target.value)} />
            </Field>
            <Field label="Quanto quero guardar">
              <TextInput value={goalAmount} onChange={(event) => setGoalAmount(event.target.value)} placeholder="200,00" />
            </Field>
            <Button type="submit">Salvar meta</Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
