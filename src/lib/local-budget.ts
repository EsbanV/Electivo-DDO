import { addCalendarDays, endOfCalendarMonth, type Bill, type Expense, type ExpenseCategory, type MoneySource, type MoneySourceInput, type QuickExpensePreset } from '../data'
import type { DashboardData } from './budget-api'
import { getLocalSession, sessionBudgetKey } from './local-session'

type MovementInput = Pick<Expense, 'amount' | 'label' | 'sourceId'>
type LocalIncome = MovementInput & { occurredAt: string }
// Los pagos antiguos guardaban solo la fecha y no registraban un descuento automático.
type BillPayment = string | { paidAt: string }
type Budget = {
  sources: MoneySource[]
  bills: Bill[]
  expenses: Expense[]
  incomes: LocalIncome[]
  payments: Record<string, BillPayment>
}

const categories: ExpenseCategory[] = [
  { id: 'small', name: 'Compras pequeñas', sortOrder: 0 },
  { id: 'food', name: 'Colación', sortOrder: 1 },
  { id: 'transport', name: 'Transporte', sortOrder: 2 },
  { id: 'other', name: 'Otros', sortOrder: 3 },
]
const presets: QuickExpensePreset[] = [
  { id: 'chocolate', label: 'Chocolate', categoryId: 'small', categoryName: 'Compras pequeñas' },
  { id: 'drink', label: 'Bebida', categoryId: 'small', categoryName: 'Compras pequeñas' },
  { id: 'snack', label: 'Colación', categoryId: 'food', categoryName: 'Colación' },
  { id: 'transit', label: 'Transporte', categoryId: 'transport', categoryName: 'Transporte' },
  { id: 'another', label: 'Otro gasto', categoryId: 'other', categoryName: 'Otros' },
]
const chileCalendar = new Intl.DateTimeFormat('es-CL', {
  timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit',
})

function chileDate(date: Date) {
  const parts = Object.fromEntries(chileCalendar.formatToParts(date).map(({ type, value }) => [type, value]))
  return `${parts.year.padStart(4, '0')}-${parts.month}-${parts.day}`
}

function budgetLocation() {
  const session = getLocalSession()
  if (!session) throw new Error('Inicia sesión para continuar.')
  return session.runId
    ? { storage: sessionStorage, key: sessionBudgetKey(session.runId) }
    : { storage: localStorage, key: 'saldo-claro.budget.v1:' + session.email }
}

function readBudget({ storage, key }: ReturnType<typeof budgetLocation>): Budget {
  const saved = storage.getItem(key)
  return saved ? JSON.parse(saved) as Budget : { sources: [], bills: [], expenses: [], incomes: [], payments: {} }
}

async function updateBudget<T>(update: (budget: Budget) => T): Promise<T> {
  const location = budgetLocation()
  function save() {
    if (budgetLocation().key !== location.key) throw new Error('La sesión cambió. Vuelve a intentarlo.')
    const budget = readBudget(location)
    const result = update(budget)
    location.storage.setItem(location.key, JSON.stringify(budget))
    return result
  }
  return navigator.locks ? navigator.locks.request(location.key, save) : save()
}

function findSource(budget: Budget, sourceId: string) {
  const source = budget.sources.find(({ id }) => id === sourceId)
  if (!source) throw new Error('No encontramos esa fuente.')
  return source
}

function checkAmount(amount: number, minimum = 1) {
  if (!Number.isSafeInteger(amount) || amount < minimum || amount > 99_999_999_999_999) {
    throw new Error('Ingresa un monto válido en pesos enteros.')
  }
}

function setRecordedBalance(source: MoneySource, amount: number) {
  if (!Number.isSafeInteger(amount)) throw new Error('Ingresa un saldo válido en pesos enteros.')
  source.balance = amount
}

function applyMovement(budget: Budget, sourceId: string, amount: number) {
  const source = findSource(budget, sourceId)
  setRecordedBalance(source, source.balance + amount)
}

function billOccurrences(bills: Bill[], lastDueDate: string) {
  return bills.flatMap((bill): Bill[] => {
    if (bill.frequency === 'once') return bill.dueDate <= lastDueDate ? [bill] : []
    const occurrences: Bill[] = []
    const day = Number(bill.dueDate.slice(8))
    for (let month = bill.dueDate.slice(0, 7) + '-01'; month <= lastDueDate;) {
      const lastDay = endOfCalendarMonth(month)
      const dueDate = addCalendarDays(month, Math.min(day, Number(lastDay.slice(8))) - 1)
      if (dueDate <= lastDueDate) {
        occurrences.push({ ...bill, id: dueDate === bill.dueDate ? bill.id : bill.id + ':' + dueDate, dueDate })
      }
      const nextMonth = addCalendarDays(lastDay, 1)
      if (nextMonth <= month) break
      month = nextMonth
    }
    return occurrences
  })
}

function lastVisibleDueDate(today: string) {
  const monthEnd = endOfCalendarMonth(today)
  const windowEnd = addCalendarDays(today, 29)
  return monthEnd > windowEnd ? monthEnd : windowEnd
}

export async function loadDashboard(): Promise<DashboardData> {
  const budget = readBudget(budgetLocation())
  const today = chileDate(new Date())
  const month = today.slice(0, 7)
  const isThisMonth = (occurredAt: string) => chileDate(new Date(occurredAt)).startsWith(month)
  const monthlyMovements: DashboardData['monthlyMovements'] = {}
  const movementsFor = (sourceId: string) => monthlyMovements[sourceId] ??= { incomeTotal: 0, paidBillTotal: 0 }
  for (const income of budget.incomes) {
    if (isThisMonth(income.occurredAt)) movementsFor(income.sourceId).incomeTotal += income.amount
  }

  const bills = billOccurrences(budget.bills, lastVisibleDueDate(today)).flatMap((bill): Bill[] => {
    const payment = budget.payments[bill.id]
    const paidAt = typeof payment === 'string' ? payment : payment?.paidAt
    if (!paidAt) return [bill]
    const paidThisMonth = isThisMonth(paidAt)
    if (paidThisMonth) movementsFor(bill.sourceId).paidBillTotal += bill.amount
    return paidThisMonth || bill.dueDate >= month + '-01' ? [{ ...bill, paid: true }] : []
  })

  return {
    today, sources: budget.sources, categories, presets, bills, monthlyMovements,
    expenses: budget.expenses.filter((expense) => isThisMonth(expense.occurredAt)),
  }
}

export function addMoneySource(input: MoneySourceInput) {
  return updateBudget((budget) => {
    checkAmount(input.balance, 0)
    const id = crypto.randomUUID()
    const isBenefit = input.kind === 'benefit'
    budget.sources.push({
      id, name: input.name, balance: input.balance, kind: isBenefit ? 'benefit' : 'bank',
      canPayBills: !isBenefit, restriction: isBenefit ? input.restriction || undefined : undefined,
    })
    return id
  })
}

export function updateBalance(sourceId: string, amount: number) {
  return updateBudget((budget) => {
    setRecordedBalance(findSource(budget, sourceId), amount)
  })
}

export function addExpense(input: MovementInput & Pick<Expense, 'categoryId'>) {
  return updateBudget((budget) => {
    checkAmount(input.amount)
    applyMovement(budget, input.sourceId, -input.amount)
    budget.expenses.unshift({
      id: crypto.randomUUID(), label: input.label, amount: input.amount, sourceId: input.sourceId,
      categoryId: input.categoryId, occurredAt: new Date().toISOString(),
    })
  })
}

export function addIncome(input: MovementInput) {
  return updateBudget((budget) => {
    checkAmount(input.amount)
    applyMovement(budget, input.sourceId, input.amount)
    budget.incomes.unshift({ ...input, occurredAt: new Date().toISOString() })
  })
}

export function addBill(input: Omit<Bill, 'id' | 'paid' | 'dueDate'> & { dueOn: string }) {
  return updateBudget((budget) => {
    checkAmount(input.amount)
    if (!input.name.trim()) throw new Error('Ingresa un nombre para la cuenta.')
    if (!findSource(budget, input.sourceId).canPayBills) throw new Error('Este beneficio tiene un uso restringido.')
    const { dueOn, ...bill } = input
    budget.bills.push({ ...bill, name: bill.name.trim(), id: crypto.randomUUID(), dueDate: dueOn, paid: false })
  })
}

export function setBillPaid(billId: string, paid: boolean) {
  return updateBudget((budget) => {
    const now = new Date()
    const bills = billOccurrences(budget.bills, lastVisibleDueDate(chileDate(now)))
    const bill = bills.find(({ id }) => id === billId)
    if (!bill) throw new Error('No encontramos esa cuenta.')
    const payment = budget.payments[billId]
    if (paid === Boolean(payment)) return

    if (paid) {
      applyMovement(budget, bill.sourceId, -bill.amount)
      budget.payments[billId] = { paidAt: now.toISOString() }
    } else {
      if (typeof payment === 'object') applyMovement(budget, bill.sourceId, bill.amount)
      delete budget.payments[billId]
    }
  })
}
