export type Bill = {
  id: string
  name: string
  amount: number
  dueDate: string
  paid: boolean
  sourceId: string
  frequency: 'monthly' | 'once'
}

export type MoneySource = {
  id: string
  name: string
  kind: 'bank' | 'benefit'
  balance: number
  canPayBills: boolean
  restriction?: string
}

export type MoneySourceInput = {
  name: string
  kind: 'bank_account' | 'benefit'
  balance: number
  restriction: string
}

export type ExpenseCategory = {
  id: string
  name: string
  sortOrder: number
}

export type Expense = {
  id: string
  label: string
  amount: number
  categoryId: string
  sourceId: string
  occurredAt: string
}

export type QuickExpensePreset = {
  id: string
  label: string
  categoryId: string
  categoryName: string
}

export function formatCLP(amount: number) {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatShortDate(date: string) {
  return new Intl.DateTimeFormat('es-CL', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(new Date(date + 'T00:00:00Z'))
}

export function formatCurrentMonth(date = dateInputValue()) {
  return new Intl.DateTimeFormat('es-CL', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(date + 'T00:00:00Z'))
}

const millisecondsPerDay = 86_400_000

export function addCalendarDays(date: string, days: number) {
  return new Date(Date.parse(date) + days * millisecondsPerDay).toISOString().slice(0, 10)
}

export function endOfCalendarMonth(date: string) {
  const end = new Date(date + 'T00:00:00Z')
  end.setUTCMonth(end.getUTCMonth() + 1, 0)
  return end.toISOString().slice(0, 10)
}

export function calendarDaysBetween(from: string, to: string) {
  return (Date.parse(to) - Date.parse(from)) / millisecondsPerDay
}

export function dateInputValue(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}
