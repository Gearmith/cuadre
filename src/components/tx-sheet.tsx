"use client";

import { ArrowLeftRight, CalendarDays, ChevronLeft, ChevronRight, LoaderCircle, Pencil, Plus, Repeat2, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { createContext, use, useActionState, useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Link, usePathname } from "@/i18n/navigation";
import { deleteTransaction, deleteTransfer, saveTransaction, saveTransfer } from "@/lib/actions/transactions";
import { CATEGORIES } from "@/lib/categories";
import { formatDayMonth, shiftDay } from "@/lib/dates";
import { categoryForNote } from "@/lib/entry-hints";
import { typedAmount } from "@/lib/amount-input";
import { amountToInput, parseAmount } from "@/lib/money";
import { formatUsd, fullBalance, usdToCop } from "@/lib/usd";
import type { ActionState, Entry, Transaction, Transfer, TxType } from "@/lib/types";
import { AccountList, AccountSwatch, orderedAccounts } from "./account-picker";
import { ConfirmDelete } from "./confirm-delete";
import { DateStep } from "./date-step";
import { BigAmount, Keypad } from "./keypad";
import { useMoney, usePrefs, type AccountLite } from "./prefs";
import { RadioSegments } from "./segmented";
import { focusMain, Sheet } from "./sheet";
import { useTrm } from "./use-trm";
import { buttonStyles, inputClass, roundButton } from "./styles";
import { useToast } from "./toast";
import { FormAlert } from "./ui";

type Mode = TxType | "transfer";

/** Valores sugeridos al abrir el formulario (p. ej. "Registrar rendimientos"). */
export type EntryPreset = { amount?: number; usd?: boolean; category?: string; note?: string; toAccountId?: string };

type SheetState = {
  session: number;
  mode: Mode;
  tx: Transaction | null;
  transfer: Transfer | null;
  accountId?: string;
  preset?: EntryPreset;
} | null;

type TxSheetApi = {
  openNew: (mode?: Mode, accountId?: string, preset?: EntryPreset) => void;
  openEdit: (entry: Entry) => void;
};

const TxSheetContext = createContext<TxSheetApi | null>(null);

export function useTxSheet() {
  const ctx = use(TxSheetContext);
  if (!ctx) throw new Error("useTxSheet must be used inside TxSheetProvider");
  return ctx;
}

const LAST_ACCOUNT_KEY = "cuadre:last-account";

function readLastAccount() {
  try {
    return localStorage.getItem(LAST_ACCOUNT_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

function rememberAccount(id: string) {
  try {
    localStorage.setItem(LAST_ACCOUNT_KEY, id);
  } catch {
    // Sin almacenamiento (modo privado): no pasa nada.
  }
}

export function TxSheetProvider({ children }: { children: ReactNode }) {
  const t = useTranslations("tx");
  const [state, setState] = useState<SheetState>(null);
  const [open, setOpen] = useState(false);

  const api = useMemo<TxSheetApi>(
    () => ({
      openNew: (mode = "expense", accountId, preset) => {
        setState((s) => ({ session: (s?.session ?? 0) + 1, mode, tx: null, transfer: null, accountId, preset }));
        setOpen(true);
      },
      openEdit: (entry) => {
        setState((s) =>
          entry.kind === "tx"
            ? { session: (s?.session ?? 0) + 1, mode: entry.type, tx: entry, transfer: null }
            : { session: (s?.session ?? 0) + 1, mode: "transfer", tx: null, transfer: entry },
        );
        setOpen(true);
      },
    }),
    [],
  );
  const close = useCallback(() => setOpen(false), []);

  // Atajo del ícono instalado ("Agregar gasto"): abre el formulario al entrar.
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("add") !== "expense") return;
    url.searchParams.delete("add");
    window.history.replaceState(null, "", url);
    api.openNew("expense");
  }, [api]);

  const editing = state?.tx ?? state?.transfer;
  const mode = state?.mode ?? "expense";
  const titles: Record<Mode, [string, string]> = {
    expense: [t("addExpense"), t("editExpense")],
    income: [t("addIncome"), t("editIncome")],
    transfer: [t("addTransfer"), t("editTransfer")],
  };
  const title = titles[mode][editing ? 1 : 0];

  return (
    <TxSheetContext value={api}>
      {children}
      <Sheet open={open} onClose={close} title={title} bare>
        {state ? (
          <EntryForm
            key={state.session}
            state={state}
            title={title}
            onDone={close}
            onModeChange={(m) => setState((s) => (s && !s.tx && !s.transfer ? { ...s, mode: m } : s))}
          />
        ) : null}
      </Sheet>
    </TxSheetContext>
  );
}

type Step = "form" | "account" | "from" | "to" | "date" | "note";

/** Una sola hoja para gasto, ingreso y mover plata. Cuenta, fecha y nota se eligen en pasos sin perder lo escrito. */
function EntryForm({ state: initial, title, onDone, onModeChange }: { state: NonNullable<SheetState>; title: string; onDone: () => void; onModeChange: (m: Mode) => void }) {
  const t = useTranslations();
  const toast = useToast();
  const money = useMoney();
  const { openNew } = useTxSheet();
  const { accounts, locale, today, hints } = usePrefs();
  const { tx, transfer, preset } = initial;
  const editing = tx ?? transfer;
  const active = orderedAccounts(accounts, tx?.account_id);
  const pick = (id?: string | null) => (id && active.some((a) => a.id === id) ? id : undefined);

  const [mode, setMode] = useState<Mode>(initial.mode);
  const [step, setStep] = useState<Step>("form");
  const startAmount = tx?.usd_amount ?? editing?.amount ?? preset?.amount;
  const [amount, setAmount] = useState(startAmount ? amountToInput(startAmount, locale) : "");
  const [category, setCategory] = useState(tx?.category ?? preset?.category ?? "");
  const [note, setNote] = useState(editing?.note ?? preset?.note ?? "");
  const [date, setDate] = useState(editing?.occurred_on ?? today);
  const [accountId, setAccountId] = useState(() => tx?.account_id ?? pick(initial.accountId) ?? pick(readLastAccount()) ?? active[0]?.id ?? "");
  const [from, setFrom] = useState(() => transfer?.from_account_id ?? pick(initial.accountId) ?? active.find((a) => a.id !== preset?.toAccountId)?.id ?? "");
  const [to, setTo] = useState(transfer?.to_account_id ?? preset?.toAccountId ?? "");
  const [currency, setCurrency] = useState<"cop" | "usd">(tx?.usd_amount || preset?.usd ? "usd" : "cop");
  // Tasa escrita a mano o guardada con la compra. Al cambiar la fecha vuelve a mandar la TRM de ese día.
  const [ownRate, setOwnRate] = useState<string | null>(tx?.usd_amount ? amountToInput(tx.amount / tx.usd_amount, locale) : null);
  // La sugerencia por nota nunca cambia una categoría que la persona ya eligió.
  const [suggesting, setSuggesting] = useState(!category);
  // El orden se fija al abrir: que los botones no se muevan bajo el dedo.
  const [fixedHints] = useState(hints);
  const notesId = useId();
  const canUseUsd = mode !== "transfer" && accounts.find((a) => a.id === accountId)?.usd_balance != null;
  const isUsd = canUseUsd && currency === "usd";
  const trm = useTrm(date, isUsd && ownRate === null);
  const rate = ownRate ?? (trm.rate ? amountToInput(trm.rate, locale) : "");

  const [state, formAction, pending] = useActionState(
    (prev: ActionState, form: FormData) => (form.get("mode") === "transfer" ? saveTransfer(prev, form) : saveTransaction(prev, form)),
    {},
  );
  // Un error deja de mostrarse cuando la persona corrige ese dato.
  const [fixed, setFixed] = useState<{ state: ActionState; keys: string[] }>({ state, keys: [] });
  const fix = (key: string) => setFixed((f) => ({ state, keys: f.state === state ? [...f.keys, key] : [key] }));
  const err = (key: string) => (state.fieldErrors?.[key] && !(fixed.state === state && fixed.keys.includes(key)) ? t(state.fieldErrors[key]) : undefined);

  useEffect(() => {
    if (!state.ok) return;
    if (state.message) toast(t(state.message));
    onDone();
  }, [state, toast, t, onDone]);

  const formRef = useRef<HTMLFormElement>(null);
  const noteRef = useRef<HTMLInputElement>(null);
  const categoriesRef = useRef<HTMLDivElement>(null);
  // En pantallas bajas el dato con error puede quedar fuera de la vista.
  useEffect(() => {
    if (state.fieldErrors || state.error) formRef.current?.querySelector('[role="alert"]')?.scrollIntoView({ block: "nearest" });
  }, [state]);
  const wasStep = useRef<Step>("form");
  useEffect(() => {
    if (step === "form" && wasStep.current !== "form" && !focusMain(formRef.current)) formRef.current?.focus({ preventScroll: true });
    wasStep.current = step;
  }, [step]);
  useEffect(() => {
    // Sólo de lado: `scrollIntoView` también puede mover la hoja y la página.
    const row = categoriesRef.current;
    const chosen = row?.querySelector("input:checked")?.parentElement;
    if (row && chosen) row.scrollLeft = chosen.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2;
  }, [category, step, mode]);

  if (!active.length) {
    return (
      <div className="flex h-full flex-col p-3.5">
        <button type="button" onClick={onDone} className={roundButton} aria-label={t("tx.close")}>
          <X size={20} strokeWidth={2.2} aria-hidden />
        </button>
        <div className="my-auto flex flex-col gap-4 text-center">
          <p>{t("tx.needAccount")}</p>
          <Link href="/accounts" className={buttonStyles.primary} onClick={onDone}>
            {t("tx.goToAccounts")}
          </Link>
        </div>
      </div>
    );
  }

  const type: TxType = mode === "income" ? "income" : "expense";
  const { categories: used, repeats, notes } = fixedHints[type];
  const rank = (key: string) => (used.includes(key) ? used.indexOf(key) : used.length);
  const categories = [...CATEGORIES[type]].sort((a, b) => rank(a.key) - rank(b.key));
  const byId = (id: string) => accounts.find((a) => a.id === id);
  const pickAccount = (id: string) => {
    // "25" dólares no son "25" pesos: al pasar a una cuenta sin dólares se escribe de nuevo.
    if (isUsd && byId(id)?.usd_balance == null) {
      setCurrency("cop");
      setAmount("");
    }
    setAccountId(id);
  };
  const usdValue = parseAmount(amount, locale);
  const rateValue = parseAmount(rate, locale);
  const showRepeats = mode !== "transfer" && !isUsd && !editing && !preset && repeats.length > 0;
  const back = () => setStep("form");
  // El iPhone sólo abre el teclado si el campo se enfoca dentro del mismo toque.
  const openNote = () => {
    flushSync(() => setStep("note"));
    noteRef.current?.focus({ preventScroll: true });
  };

  const changeMode = (next: Mode) => {
    setMode(next);
    onModeChange(next);
    // Las categorías de gasto e ingreso son distintas.
    if (next !== "transfer" && !CATEGORIES[next].some((c) => c.key === category)) {
      setCategory("");
      setSuggesting(true);
    }
  };
  const changeNote = (text: string) => {
    setNote(text);
    if (!suggesting || mode === "transfer") return;
    const match = categoryForNote(notes, text);
    if (match) {
      setCategory(match);
      fix("category");
    }
  };

  const dateLabel = date === today ? t("summary.today") : date === shiftDay(today, -1) ? t("tx.yesterday") : formatDayMonth(date, locale);
  const saveLabel = editing ? t("tx.saveChanges") : t(mode === "transfer" ? "tx.saveTransfer" : mode === "income" ? "tx.saveIncome" : "tx.saveExpense");
  const modes: Mode[] = editing ? ["expense", "income"] : ["expense", "income", "transfer"];
  const modeLabel: Record<Mode, string> = { expense: t("tx.expense"), income: t("tx.income"), transfer: t("tx.transfer") };

  return (
    <form
      ref={formRef}
      action={(form) => {
        if (mode !== "transfer") rememberAccount(accountId);
        formAction(form);
      }}
      tabIndex={-1}
      className="flex h-full flex-col p-3.5 outline-none!"
      noValidate
    >
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="occurred_on" value={date} />
      <input type="hidden" name="note" value={note} />
      {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
      {step === "form" ? null : <input type="hidden" name="amount" value={amount} />}
      {isUsd ? (
        <>
          <input type="hidden" name="currency" value="usd" />
          <input type="hidden" name="rate" value={rate} />
        </>
      ) : null}
      {mode === "transfer" ? (
        <>
          <input type="hidden" name="mode" value="transfer" />
          <input type="hidden" name="from_account_id" value={from} />
          <input type="hidden" name="to_account_id" value={to} />
        </>
      ) : (
        <>
          <input type="hidden" name="type" value={mode} />
          <input type="hidden" name="account_id" value={accountId} />
        </>
      )}

      {step === "form" ? (
        <>
          <div className="flex shrink-0 items-center gap-2.5">
            <button type="button" onClick={onDone} className={roundButton} aria-label={t("tx.close")}>
              <X size={20} strokeWidth={2.2} aria-hidden />
            </button>
            {transfer ? (
              <h2 className="min-w-0 text-[1.25rem] leading-tight font-bold tracking-[-0.02em]">{title}</h2>
            ) : (
              <RadioSegments name="kind" legend={t("tx.type")} value={mode} options={modes.map((m) => ({ value: m, label: modeLabel[m] }))} onChange={changeMode} />
            )}
          </div>

          <div className="-mx-3.5 flex min-h-0 flex-1 flex-col gap-3 overflow-x-hidden overflow-y-auto px-3.5 py-3 [@media(max-height:700px)]:gap-2 [@media(max-height:700px)]:py-1.5">
            <div className="my-auto shrink-0">
              {tx ? <h2 className="text-center font-semibold">{title}</h2> : null}
              {canUseUsd ? (
                <div className="mx-auto mb-1 max-w-56">
                  <RadioSegments
                    name="currency_pick"
                    legend={t("tx.currency")}
                    value={currency}
                    options={[
                      { value: "cop", label: t("tx.cop") },
                      { value: "usd", label: t("tx.usd") },
                    ]}
                    onChange={setCurrency}
                  />
                </div>
              ) : null}
              <BigAmount
                usd={isUsd}
                label={t("tx.amount")}
                value={amount}
                onChange={(v) => {
                  setAmount(v);
                  fix("amount");
                }}
                error={err("amount")}
              />
              {isUsd && usdValue && rateValue ? <p className="num text-center text-support text-ink-soft">{t("tx.usdValue", { amount: money(usdToCop(usdValue, rateValue)) })}</p> : null}
            </div>

            {showRepeats ? (
              <div role="group" aria-labelledby={`${notesId}-repeats`} className="shrink-0">
                <p id={`${notesId}-repeats`} className="mb-1.5 text-detail text-ink-soft [@media(max-height:700px)]:sr-only">
                  {t("tx.repeats")}
                </p>
                <div className="scroll-x -mx-3.5 flex gap-2 px-3.5 py-0.5">
                  {repeats.map((r) => {
                    const Icon = CATEGORIES[type].find((c) => c.key === r.category)?.icon ?? Repeat2;
                    return (
                      <button
                        key={`${r.category}|${r.note}`}
                        type="button"
                        onClick={() => {
                          setAmount(amountToInput(r.amount, locale));
                          setCurrency("cop");
                          setNote(r.note);
                          setCategory(r.category);
                          setSuggesting(false);
                          fix("amount");
                          fix("category");
                          if (!initial.accountId && pick(r.accountId)) setAccountId(r.accountId!);
                        }}
                        className="num flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full bg-cell px-3.5 text-support whitespace-nowrap hover:bg-cell-hover active:brightness-90"
                      >
                        <Icon size={19} strokeWidth={1.75} aria-hidden />
                        <span className="max-w-40 truncate font-semibold">{r.note}</span>
                        {money(r.amount)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {editing ? (
              <div className={`grid shrink-0 gap-2 ${tx ? "grid-cols-2" : ""}`}>
                {tx ? (
                  <button
                    type="button"
                    className={`${buttonStyles.secondary} px-2!`}
                    onClick={() => openNew(tx.type, tx.account_id ?? undefined, { amount: tx.usd_amount ?? tx.amount, usd: tx.usd_amount !== null, category: tx.category, note: tx.note ?? "" })}
                  >
                    <Repeat2 size={19} aria-hidden />
                    {t("tx.repeat")}
                  </button>
                ) : null}
                <ConfirmDelete
                  action={tx ? deleteTransaction : deleteTransfer}
                  fields={tx ? { id: tx.id, type: tx.type } : { id: editing.id }}
                  label={t("tx.delete")}
                  icon={<Trash2 size={19} aria-hidden />}
                  title={t(tx ? (tx.type === "income" ? "tx.askDeleteIncome" : "tx.askDeleteExpense") : "tx.askDeleteTransfer")}
                  question={t("tx.confirmDelete", { what: tx ? t(`categories.${tx.type}.${tx.category}`) : t("tx.transfers"), amount: money(editing.amount) })}
                  triggerClassName={`${buttonStyles.dangerQuiet} px-2!`}
                  onDone={onDone}
                />
              </div>
            ) : null}

            {transfer?.usd_amount ? <p className="shrink-0 text-support text-ink-soft">{t("tx.usdPayment", { amount: formatUsd(transfer.usd_amount, locale) })}</p> : null}
            <div className="shrink-0 rounded-card bg-cell px-3.5">
              {mode === "transfer" ? (
                <>
                  <AccountRow label={t("tx.fromAccount")} account={byId(from)} error={err("from_account_id")} onClick={() => setStep("from")} />
                  <AccountRow label={t("tx.toAccount")} account={byId(to)} error={err("to_account_id")} onClick={() => setStep("to")} divided />
                </>
              ) : (
                <AccountRow label={t(mode === "income" ? "tx.toAccount" : "tx.fromAccount")} account={byId(accountId)} error={err("account_id")} onClick={() => setStep("account")} />
              )}
              {isUsd ? (
                <label className="flex min-h-[54px] items-center gap-3 border-t border-line py-1.5">
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{t("tx.rate")}</span>
                    <span className={`block text-detail ${err("rate") || trm.failed ? "font-semibold text-danger" : "text-ink-soft"}`} role={err("rate") ? "alert" : "status"}>
                      {err("rate") ?? (ownRate !== null ? t("tx.trmOwn") : trm.failed ? t("tx.trmFailed") : trm.rate ? t("tx.trmOf", { date: formatDayMonth(date, locale) }) : t("tx.trmLoading"))}
                    </span>
                  </span>
                  <input
                    inputMode="decimal"
                    autoComplete="off"
                    value={rate}
                    onChange={(e) => {
                      setOwnRate(typedAmount(e.target.value, locale));
                      fix("rate");
                    }}
                    className={`${inputClass} num w-32! text-right font-semibold`}
                  />
                </label>
              ) : null}
              <div className="flex gap-3.5 border-t border-line">
                <button type="button" onClick={() => setStep("date")} className="flex min-h-[46px] shrink-0 cursor-pointer items-center gap-2" aria-label={`${t("tx.date")}: ${dateLabel}`}>
                  <CalendarDays size={20} strokeWidth={1.75} aria-hidden />
                  {dateLabel}
                </button>
                <button type="button" onClick={openNote} className={`flex min-h-[46px] min-w-0 flex-1 cursor-pointer items-center gap-2 text-left ${note ? "" : "text-ink-soft"}`}>
                  <Pencil size={20} strokeWidth={1.75} className="shrink-0" aria-hidden />
                  <span className="truncate">{note || t("tx.addNote")}</span>
                </button>
              </div>
            </div>
            {err("occurred_on") ? <FieldError>{err("occurred_on")}</FieldError> : null}

            {mode === "transfer" ? null : (
              <fieldset className="shrink-0" aria-describedby={err("category") ? "cat-err" : undefined}>
                <legend className="sr-only">{t("tx.category")}</legend>
                <div ref={categoriesRef} className="scroll-x relative -mx-3.5 flex gap-1 px-3.5 py-[3px]">
                  {categories.map(({ key, icon: Icon }) => (
                    <label
                      key={key}
                      className={`relative flex min-w-[76px] shrink-0 cursor-pointer flex-col items-center gap-1.5 rounded-[18px] px-2 pt-2 pb-1.5 text-[0.8125rem] font-medium whitespace-nowrap [@media(max-height:700px)]:min-h-11 [@media(max-height:700px)]:flex-row [@media(max-height:700px)]:px-3 [@media(max-height:700px)]:py-1 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-primary ${
                        category === key ? "bg-ink text-bg" : "hover:bg-cell"
                      }`}
                    >
                      <input
                        type="radio"
                        name="category"
                        value={key}
                        checked={category === key}
                        onChange={() => {
                          setCategory(key);
                          setSuggesting(false);
                          fix("category");
                        }}
                        className="sr-only"
                      />
                      <Icon size={23} strokeWidth={1.75} aria-hidden />
                      {t(`categories.${type}.${key}`)}
                    </label>
                  ))}
                </div>
                {err("category") ? <FieldError id="cat-err">{err("category")}</FieldError> : null}
              </fieldset>
            )}
            {state.error ? <FormAlert tone="error">{t(state.error)}</FormAlert> : null}
          </div>

          <Keypad
            usd={isUsd}
            value={amount}
            onChange={(v) => {
              setAmount(v);
              fix("amount");
            }}
          />
          <button type="submit" disabled={pending} aria-busy={pending || undefined} className={`${buttonStyles.primary} mt-2 min-h-[52px] w-full shrink-0`}>
            {pending ? <LoaderCircle size={21} className="animate-spin" aria-hidden /> : null}
            {pending ? t("tx.saving") : saveLabel}
          </button>
        </>
      ) : null}

      {step === "account" || step === "from" || step === "to" ? (
        <>
          <StepHeader title={t(step === "to" || (step === "account" && mode === "income") ? "tx.whereTo" : "tx.whereFrom")} onBack={back} />
          <div className="-mx-3.5 min-h-0 flex-1 overflow-y-auto px-3.5">
            <AccountList
              accounts={accounts}
              value={step === "account" ? accountId : step === "from" ? from : to}
              disabledId={step === "from" ? to : step === "to" ? from : undefined}
              onPick={(id) => {
                if (step === "account") pickAccount(id);
                else if (step === "from") setFrom(id);
                else setTo(id);
                fix(step === "account" ? "account_id" : `${step}_account_id`);
                back();
              }}
            />
          </div>
        </>
      ) : null}

      {step === "date" ? (
        <>
          <StepHeader title={t("tx.when")} onBack={back} />
          <div className="-mx-3.5 min-h-0 flex-1 overflow-y-auto px-3.5">
            <DateStep
              value={date}
              onPick={(d) => {
                if (d !== date) setOwnRate(null);
                setDate(d);
                fix("occurred_on");
                back();
              }}
            />
          </div>
        </>
      ) : null}

      {step === "note" ? (
        <>
          <div className="flex shrink-0 items-center justify-between">
            <button type="button" onClick={back} className={roundButton} aria-label={t("tx.back")}>
              <ChevronLeft size={22} aria-hidden />
            </button>
            <button type="button" onClick={back} className={`${buttonStyles.primary} min-h-[50px]`}>
              {t("tx.done")}
            </button>
          </div>
          <div className="mt-6 flex flex-col">
            <p className="figure text-title font-semibold!">{isUsd ? `US$${amount || "0"}` : amount ? money(0).replace("0", amount) : money(0)}</p>
            <p className="mb-5 text-ink-soft">
              {[mode === "transfer" ? t("tx.transfers") : category ? t(`categories.${type}.${category}`) : "", byId(mode === "transfer" ? from : accountId)?.name].filter(Boolean).join(", ")}
            </p>
            <label htmlFor={`${notesId}-note`} className="mb-2 font-semibold">
              {t("tx.note")}
            </label>
            <input
              id={`${notesId}-note`}
              maxLength={200}
              list={mode === "transfer" ? undefined : notesId}
              autoComplete="off"
              ref={noteRef}
              enterKeyHint="done"
              value={note}
              onChange={(e) => changeNote(e.target.value)}
              onKeyDown={(e) => {
                if (e.key !== "Enter") return;
                e.preventDefault();
                back();
              }}
              placeholder={t("tx.notePlaceholder")}
              className={inputClass}
            />
            <datalist id={notesId}>
              {notes.map((n) => (
                <option key={n.key} value={n.note} />
              ))}
            </datalist>
          </div>
        </>
      ) : null}
    </form>
  );
}

function StepHeader({ title, onBack }: { title: string; onBack: () => void }) {
  const t = useTranslations("tx");
  return (
    <div className="flex shrink-0 items-center gap-3 pb-2.5">
      <button type="button" autoFocus onClick={onBack} className={roundButton} aria-label={t("back")}>
        <ChevronLeft size={22} aria-hidden />
      </button>
      <h2 className="text-[1.25rem] font-bold tracking-[-0.02em]">{title}</h2>
    </div>
  );
}

function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} role="alert" className="text-support font-semibold text-danger">
      {children}
    </p>
  );
}

function AccountRow({ label, account, error, divided = false, onClick }: { label: string; account?: AccountLite; error?: string; divided?: boolean; onClick: () => void }) {
  const t = useTranslations("tx");
  const money = useMoney();
  return (
    <button type="button" onClick={onClick} className={`flex min-h-[54px] w-full cursor-pointer items-center gap-3 py-1.5 text-left ${divided ? "border-t border-line" : ""}`}>
      {account ? <AccountSwatch account={account} /> : <span className="h-6 w-[34px] shrink-0 rounded-md border-[1.5px] border-dashed border-rail" aria-hidden />}
      <span className="min-w-0 flex-1">
        <span className="block text-[0.8125rem] text-ink-soft">{label}</span>
        <span className={`block truncate font-medium ${account ? "" : "text-primary"}`}>{account?.name ?? t("pickAccount")}</span>
        {error ? <span className="block text-detail font-semibold text-danger">{error}</span> : null}
      </span>
      {account ? <span className="num text-support max-[359px]:hidden">{money(fullBalance(account))}</span> : null}
      <ChevronRight size={18} strokeWidth={1.75} className="shrink-0" aria-hidden />
    </button>
  );
}

/** Botón redondo de agregar, junto a la barra del celular. En una cuenta, la deja elegida. */
export function AddFab() {
  const t = useTranslations("nav");
  const { openNew } = useTxSheet();
  const pathname = usePathname();
  const accountId = pathname.startsWith("/accounts/") ? pathname.split("/")[2] : undefined;
  return (
    <button
      type="button"
      onClick={() => openNew("expense", accountId)}
      aria-label={t("add")}
      className="flex size-[62px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-primary text-on-primary shadow-[0_8px_22px_rgb(0_0_0/.22)] transition duration-150 ease-smooth-out motion-safe:not-disabled:active:scale-[0.95] active:duration-80 hover:bg-primary-hover active:brightness-90"
    >
      <Plus size={28} strokeWidth={2.2} aria-hidden />
    </button>
  );
}

/** Acciones de la cabecera en computador. */
export function AddButtons() {
  const t = useTranslations("tx");
  const { openNew } = useTxSheet();
  return (
    <div className="hidden flex-wrap gap-2 md:flex">
      <button type="button" className={buttonStyles.secondary} onClick={() => openNew("transfer")}>
        {t("addTransfer")}
      </button>
      <button type="button" className={buttonStyles.secondary} onClick={() => openNew("income")}>
        {t("addIncome")}
      </button>
      <button type="button" className={buttonStyles.primary} onClick={() => openNew("expense")}>
        {t("addExpense")}
      </button>
    </div>
  );
}

/** Gasto, Ingreso y Mover para una cuenta, sobre su tarjeta. */
export function QuickActions({ accountId, className = "" }: { accountId: string; className?: string }) {
  const t = useTranslations("tx");
  const { openNew } = useTxSheet();
  return (
    <div className={`grid grid-cols-3 gap-2 ${className}`}>
      {(["expense", "income", "transfer"] as const).map((mode) => (
        <button key={mode} type="button" className={`${buttonStyles.secondary} px-1!`} onClick={() => openNew(mode, accountId)}>
          {t(mode)}
        </button>
      ))}
    </div>
  );
}

/** Fila de movimientos: al tocarla se abre para editar. */
export function EditEntryButton({ entry, label, children }: { entry: Entry; label: string; children: ReactNode }) {
  const { openEdit } = useTxSheet();
  return (
    <button
      type="button"
      onClick={() => openEdit(entry)}
      aria-label={label}
      className="flex min-h-[62px] w-full cursor-pointer items-center gap-3 rounded-lg py-2 text-left transition-colors duration-150 hover:bg-cell active:bg-cell"
    >
      {children}
    </button>
  );
}

/** Abre un ingreso ya listo con el rendimiento estimado de una cuenta o cajita. */
export function RegisterYieldButton({ accountId, amount, note }: { accountId: string; amount: number; note: string }) {
  const t = useTranslations("accounts");
  const { openNew } = useTxSheet();
  return (
    <button type="button" className={buttonStyles.secondary} onClick={() => openNew("income", accountId, { amount: Math.round(amount), category: "investment", note })}>
      {t("registerYield")}
    </button>
  );
}

/** Abre "Mover plata" con el destino ya puesto. */
export function MoveMoneyButton({ to, from, label }: { to: string; from?: string; label: string }) {
  const { openNew } = useTxSheet();
  return (
    <button type="button" className={buttonStyles.primary} onClick={() => openNew("transfer", from, { toAccountId: to })}>
      <ArrowLeftRight size={18} strokeWidth={1.75} aria-hidden />
      {label}
    </button>
  );
}
