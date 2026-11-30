import { useEffect, useRef, useState } from 'react'
import { BalancePanel } from '../components/BalancePanel'
import { BillsPanel } from '../components/BillsPanel'
import { DailySpendingGuide } from '../components/DailySpendingGuide'
import { Icon } from '../components/Icon'
import { MoneySourceEmptyState } from '../components/MoneySourceEmptyState'
import { MoneySourceForm, type MoneySourceInput } from '../components/MoneySourceForm'
import { QuickExpensePanel } from '../components/QuickExpensePanel'
import { SpendingSummary } from '../components/SpendingSummary'
import {
  addCalendarDays,
  calendarDaysBetween,
  dateInputValue,
  formatCLP,
  formatCurrentMonth,
  formatShortDate,
  type Bill,
  type Expense,
  type ExpenseCategory,
  type MoneySource,
  type QuickExpensePreset,
} from '../data'
import { DemoBalanceDialog, type BalanceAction } from './DemoBalanceDialog'
import { DemoDateControl } from './DemoDateControl'
import { DemoMovementHistory, type DemoIncome } from './DemoMovementHistory'
import '../App.css'
import './DemoPage.css'

// Fechas de vencimiento de ejemplo: cinco días repartidos entre hoy y el fin de este mes,
// para que la demo muestre el mismo mes que el resto de la pantalla.
function monthEnd(date: string) {
  const end = new Date(date + 'T00:00:00Z')
  end.setUTCMonth(end.getUTCMonth() + 1, 0)
  return end.toISOString().slice(0, 10)
}

function sampleDates() {
  const today = dateInputValue()
  const daysRemaining = calendarDaysBetween(today, monthEnd(today))
  return [1, 2, 3, 4, 5].map((part) => addCalendarDays(today, Math.round((daysRemaining * part) / 5)))
}

function movementTimestamp(simulatedDate: string | null) {
  const now = new Date()
  if (simulatedDate) {
    const [year, month, day] = simulatedDate.split('-').map(Number)
    now.setFullYear(year, month - 1, day)
  }
  return now.toISOString()
}

const initialSources: MoneySource[] = [
  { id: 'demo-bank', name: 'Cuenta principal', kind: 'bank', balance: 128000, canPayBills: true },
  { id: 'demo-benefit', name: 'Beneficio alimentación', kind: 'benefit', balance: 47_000, canPayBills: false, restriction: 'Solo alimentación' },
]

type DemoBill = Bill & { paidAt?: string }
type DemoSource = MoneySource & { registeredBalance?: number }
type DemoData = { sources: DemoSource[]; bills: DemoBill[]; expenses: Expense[]; incomes: DemoIncome[] }

const paidBillCategory = { id: 'demo-paid-bills', name: 'Cuentas pagadas', sortOrder: 6 }

const categories: ExpenseCategory[] = [
  { id: 'demo-small', name: 'Compras pequeñas', sortOrder: 0 },
  { id: 'demo-food', name: 'Colación', sortOrder: 1 },
  { id: 'demo-transport', name: 'Transporte', sortOrder: 2 },
  { id: 'demo-other', name: 'Otros', sortOrder: 3 },
  { id: 'demo-fun', name: 'Entretención', sortOrder: 4 },
  { id: 'demo-study', name: 'Material de estudio', sortOrder: 5 },
]

const presets: QuickExpensePreset[] = [
  { id: 'demo-chocolate', label: 'Chocolate', categoryId: 'demo-small', categoryName: 'Compras pequeñas' },
  { id: 'demo-drink', label: 'Bebida', categoryId: 'demo-small', categoryName: 'Compras pequeñas' },
  { id: 'demo-snack', label: 'Colación', categoryId: 'demo-food', categoryName: 'Colación' },
  { id: 'demo-transit', label: 'Transporte', categoryId: 'demo-transport', categoryName: 'Transporte' },
  { id: 'demo-other-expense', label: 'Otro gasto', categoryId: 'demo-other', categoryName: 'Otros' },
]

function initialBills(): DemoBill[] {
  const [cellphoneDate, electricityDate, internetDate, streamingDate, gymDate] = sampleDates()
  return [
    { id: 'demo-cellphone', name: 'Plan de celular', amount: 14990, dueDate: cellphoneDate, paid: false, sourceId: 'demo-bank', frequency: 'monthly' },
    { id: 'demo-electricity', name: 'Electricidad', amount: 18000, dueDate: electricityDate, paid: false, sourceId: 'demo-bank', frequency: 'monthly' },
    { id: 'demo-internet', name: 'Internet', amount: 12990, dueDate: internetDate, paid: false, sourceId: 'demo-bank', frequency: 'monthly' },
    { id: 'demo-streaming', name: 'Streaming', amount: 6990, dueDate: streamingDate, paid: false, sourceId: 'demo-bank', frequency: 'monthly' },
    { id: 'demo-gym', name: 'Gimnasio', amount: 19990, dueDate: gymDate, paid: false, sourceId: 'demo-bank', frequency: 'monthly' },
  ]
}

function initialExpenses(): Expense[] {
  const now = new Date().toISOString()
  return [
    { id: 'demo-expense-1', label: 'Chocolate', amount: 1200, categoryId: 'demo-small', sourceId: 'demo-bank', occurredAt: now },
    { id: 'demo-expense-2', label: 'Bebida', amount: 1500, categoryId: 'demo-small', sourceId: 'demo-bank', occurredAt: now },
    { id: 'demo-expense-3', label: 'Colación', amount: 3200, categoryId: 'demo-food', sourceId: 'demo-benefit', occurredAt: now },
    { id: 'demo-expense-4', label: 'Transporte', amount: 900, categoryId: 'demo-transport', sourceId: 'demo-bank', occurredAt: now },
    { id: 'demo-expense-6', label: 'Cine', amount: 5500, categoryId: 'demo-fun', sourceId: 'demo-bank', occurredAt: now },
    { id: 'demo-expense-7', label: 'Fotocopias', amount: 2100, categoryId: 'demo-study', sourceId: 'demo-bank', occurredAt: now },
    { id: 'demo-expense-5', label: 'Almuerzo', amount: 2800, categoryId: 'demo-food', sourceId: 'demo-benefit', occurredAt: now },
  ]
}

function initialDemoData(): DemoData {
  const expenses = initialExpenses()
  const sources = initialSources.map((source) => {
    if (source.kind !== 'benefit') return source
    const spent = expenses
      .filter((expense) => expense.sourceId === source.id)
      .reduce((sum, expense) => sum + expense.amount, 0)
    return { ...source, registeredBalance: source.balance, balance: source.balance - spent }
  })
  return { sources, bills: initialBills(), expenses, incomes: [] }
}

function updateSourceBalance(sources: DemoSource[], sourceId: string, update: (balance: number) => number) {
  return sources.map((source) => source.id === sourceId ? { ...source, balance: update(source.balance) } : source)
}

export function DemoPage() {
  const [selectedSourceIndex, setSelectedSourceIndex] = useState(0)
  const [data, setData] = useState(initialDemoData)
  const [isSourceDialogOpen, setIsSourceDialogOpen] = useState(false)
  const sourceDialog = useRef<HTMLDialogElement>(null)
  const addSourceTrigger = useRef<HTMLButtonElement>(null)
  const [balanceAction, setBalanceAction] = useState<BalanceAction | null>(null)
  const balanceTrigger = useRef<HTMLButtonElement>(null)
  const [message, setMessage] = useState('')
  const [resetCounter, setResetCounter] = useState(0)
  const [simulatedDate, setSimulatedDate] = useState<string | null>(null)
  const selectedSource: DemoSource | undefined = data.sources[selectedSourceIndex]
  const sourceId = selectedSource?.id ?? ''
  const sourceBills = data.bills.filter((bill) => bill.sourceId === sourceId)
  const reserved = sourceBills.filter((bill) => !bill.paid).reduce((sum, bill) => sum + bill.amount, 0)
  const today = simulatedDate ?? dateInputValue()
  const currentMonth = today.slice(0, 7)
  const paidBills = sourceBills.flatMap((bill): Expense[] => {
    if (!bill.paidAt) return []
    return [{
      id: bill.id, label: bill.name, amount: bill.amount, categoryId: paidBillCategory.id,
      sourceId, occurredAt: bill.paidAt,
    }]
  })
  const isThisMonth = (occurredAt: string) => dateInputValue(new Date(occurredAt)).startsWith(currentMonth)
  const sourceExpenses = data.expenses.filter((expense) => expense.sourceId === sourceId)
  const sourceIncomes = data.incomes.filter((income) => income.sourceId === sourceId)
  const monthExpenses = sourceExpenses.filter((expense) => isThisMonth(expense.occurredAt))
  const incomeTotal = sourceIncomes.filter((income) => isThisMonth(income.occurredAt)).reduce((sum, income) => sum + income.amount, 0)
  const paidBillTotal = paidBills.filter((expense) => isThisMonth(expense.occurredAt)).reduce((sum, expense) => sum + expense.amount, 0)
  const expenseTotal = monthExpenses.reduce((sum, expense) => sum + expense.amount, paidBillTotal)
  const panelKey = `${sourceId}-${resetCounter}`

  useEffect(() => {
    if (!isSourceDialogOpen) return
    const dialog = sourceDialog.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [isSourceDialogOpen])

  function closeSourceDialog() {
    sourceDialog.current?.close()
    setIsSourceDialogOpen(false)
  }

  function addSource(input: MoneySourceInput) {
    const isBenefit = input.kind === 'benefit'
    const source: DemoSource = {
      id: `demo-new-source-${data.sources.length}`,
      name: input.name,
      kind: isBenefit ? 'benefit' : 'bank',
      balance: input.balance,
      canPayBills: !isBenefit,
      restriction: input.restriction || undefined,
      registeredBalance: isBenefit ? input.balance : undefined,
    }
    setData((current) => ({ ...current, sources: [...current.sources, source] }))
    setSelectedSourceIndex(data.sources.length)
    setMessage('Fuente agregada a la demo: ' + source.name + '.')
    closeSourceDialog()
    if (!selectedSource) addSourceTrigger.current?.focus()
  }

  function startWithoutSources() {
    setSelectedSourceIndex(0)
    setData({ sources: [], bills: [], expenses: [], incomes: [] })
    setMessage('Así se ve el resumen al entrar por primera vez.')
    addSourceTrigger.current?.focus()
  }

  function switchSource(direction: number) {
    setSelectedSourceIndex((index) => (index + direction + data.sources.length) % data.sources.length)
    setMessage('')
  }

  function resetDemo() {
    setSelectedSourceIndex(0)
    setSimulatedDate(null)
    setData(initialDemoData())
    setResetCounter((count) => count + 1)
    setMessage('Demo restablecida. Puedes volver a explorarla.')
  }

  function changeDemoDate(date: string | null) {
    setSimulatedDate(date)
    setMessage(date ? 'Fecha de la demo cambiada al ' + formatShortDate(date) + '.' : 'La demo vuelve a usar la fecha de hoy.')
  }

  function openBalance(action: BalanceAction, trigger: HTMLButtonElement) {
    balanceTrigger.current = trigger
    setBalanceAction(action)
  }

  function closeBalance() {
    setBalanceAction(null)
    balanceTrigger.current?.focus()
  }

  function confirmBalance(amount: number, label: string) {
    if (!selectedSource) return
    if (balanceAction === 'adjust') {
      setData((current) => ({
        ...current,
        sources: current.sources.map((source) => {
          if (source.id !== sourceId) return source
          if (source.kind === 'benefit') return { ...source, balance: amount, registeredBalance: amount }
          return { ...source, balance: amount }
        }),
      }))
      setMessage('Saldo ajustado a ' + formatCLP(amount) + '.')
      return
    }
    const occurredAt = movementTimestamp(simulatedDate)
    setData((current) => ({
      ...current,
      sources: updateSourceBalance(current.sources, sourceId, (balance) => balance + amount),
      incomes: [{ id: `demo-income-${current.incomes.length}`, sourceId, label, amount, occurredAt }, ...current.incomes],
    }))
    setMessage('Ingreso registrado en ' + selectedSource.name + ' por ' + formatCLP(amount) + '.')
  }

  function addBill() {
    const dueDate = monthEnd(today)
    setData((current) => ({
      ...current,
      bills: [...current.bills, {
        id: `demo-new-bill-${current.bills.length}`, name: 'Cuenta de ejemplo', amount: 9900,
        dueDate, paid: false, sourceId, frequency: 'once',
      }],
    }))
    setMessage('Agregamos una cuenta de ejemplo solo a esta demo.')
  }

  function toggleBillPaid(id: string) {
    const bill = sourceBills.find((item) => item.id === id)
    if (!bill || !selectedSource) return
    const delta = bill.paid ? bill.amount : -bill.amount
    if (!Number.isSafeInteger(selectedSource.balance + delta)) {
      setMessage('Ajusta el saldo antes de cambiar el estado de la cuenta.')
      return
    }
    const paidAt = bill.paid ? undefined : movementTimestamp(simulatedDate)
    setData((current) => ({
      ...current,
      sources: updateSourceBalance(current.sources, sourceId, (balance) => balance + delta),
      bills: current.bills.map((item) => item.id === id ? { ...item, paid: !bill.paid, paidAt } : item),
    }))
    setMessage(bill.paid
      ? 'Pago deshecho. La cuenta vuelve a estar pendiente.'
      : 'Pago registrado. El monto se descontó del saldo y se agregó a los gastos del mes.')
  }

  async function addExpense({ label, amount, categoryId }: { label: string; amount: number; categoryId: string }) {
    if (!selectedSource || !Number.isSafeInteger(amount) || amount <= 0 || !Number.isSafeInteger(selectedSource.balance - amount)) {
      throw new Error('Ingresa un monto válido en pesos enteros.')
    }
    const occurredAt = movementTimestamp(simulatedDate)
    setData((current) => ({
      ...current,
      sources: updateSourceBalance(current.sources, sourceId, (balance) => balance - amount),
      expenses: [{ id: `demo-new-expense-${current.expenses.length}`, label, amount, categoryId, sourceId, occurredAt }, ...current.expenses],
    }))
    setMessage('Gasto registrado en ' + selectedSource.name + ' por ' + formatCLP(amount) + '.')
  }

  return (
    <div className="app-shell demo-shell">
      <header className="topbar demo-topbar">
        <a className="brand" href="/auth/" aria-label="Saldo Claro, volver al acceso">
          <span className="brand-mark"><Icon name="wallet" size={19} /></span>
          <span>saldo<span className="brand-light">claro</span></span>
        </a>
        <nav aria-label="Navegación principal">
          <a className="nav-link active" href="#resumen" aria-current="page">Demo interactiva</a>
        </nav>
        <div className="topbar-right demo-topbar-actions">
          <span className="demo-status"><span aria-hidden="true" /> Datos ficticios</span>
          <a className="button button-quiet demo-access-link" href="/auth/">Ir al acceso</a>
        </div>
      </header>

      <main id="resumen" className="main-content demo-content">
        <section className="page-intro" aria-labelledby="demo-title">
          <div>
            <h1 id="demo-title">Tu plata, con más claridad.</h1>
          </div>
          <div className="page-actions">
            <button ref={addSourceTrigger} className="button button-primary" type="button" onClick={() => setIsSourceDialogOpen(true)}>
              <Icon name="plus" size={17} /> {selectedSource ? 'Agregar fuente' : 'Agregar cuenta o beneficio'}
            </button>
            {selectedSource && <a className="button button-secondary" href="#detalle-movimientos">Ver movimientos</a>}
            <DemoDateControl today={today} simulated={simulatedDate !== null} onChange={changeDemoDate} />
            {selectedSource && (
              <button className="button button-quiet" type="button" onClick={startWithoutSources}>Probar primer acceso</button>
            )}
            <button className="button button-quiet demo-reset" type="button" onClick={resetDemo}>Restablecer demo</button>
          </div>
        </section>

        <div className="demo-notice" role="note">
          <strong>Versión de muestra.</strong>
          <span>Tus cambios son temporales y no se guardan en ninguna cuenta.</span>
        </div>
        {message && <p className="demo-feedback" role="status">{message}</p>}

        {selectedSource ? (
          <>
            <div className="dashboard-grid">
              <BalancePanel
                source={selectedSource}
                bills={sourceBills}
                index={selectedSourceIndex}
                total={data.sources.length}
                reserved={reserved}
                registeredBalance={selectedSource.registeredBalance}
                expenseTotal={expenseTotal}
                incomeTotal={incomeTotal}
                today={today}
                onPrevious={() => switchSource(-1)}
                onNext={() => switchSource(1)}
              >
                <div className="balance-actions">
                  <button className="button button-quiet" type="button" onClick={(event) => openBalance('adjust', event.currentTarget)}>
                    <Icon name="wallet" size={16} /> Ajustar saldo
                  </button>
                  <button className="button button-secondary" type="button" onClick={(event) => openBalance('income', event.currentTarget)}>
                    <Icon name="plus" size={16} /> Registrar ingreso
                  </button>
                </div>
              </BalancePanel>
              <BillsPanel
                key={`bills-${panelKey}`}
                bills={sourceBills}
                source={selectedSource}
                today={today}
                onAdd={addBill}
                onTogglePaid={toggleBillPaid}
              />
              <DailySpendingGuide
                source={selectedSource}
                today={today}
                available={selectedSource.balance - reserved}
              />
              <QuickExpensePanel
                key={`quick-expense-${panelKey}`}
                presets={presets}
                onAdd={addExpense}
              />
              <SpendingSummary
                key={`summary-${panelKey}`}
                expenses={monthExpenses}
                categories={categories}
                monthLabel={selectedSource.name + ' · ' + formatCurrentMonth(today)}
                paidBillTotal={paidBillTotal}
              />
            </div>

            <DemoMovementHistory
              key={panelKey}
              sourceName={selectedSource.name}
              expenses={[...sourceExpenses, ...paidBills]}
              incomes={sourceIncomes}
              categories={[...categories, paidBillCategory]}
            />
          </>
        ) : (
          <MoneySourceEmptyState onAdd={() => setIsSourceDialogOpen(true)} />
        )}

        <footer className="page-footer demo-footer">
          <span className="footer-lock" aria-hidden="true">●</span>
          Valores de ejemplo. No representan información financiera real.
        </footer>
      </main>
      {isSourceDialogOpen && (
        <dialog
          ref={sourceDialog}
          className="modal"
          aria-labelledby="demo-source-title"
          onCancel={(event) => { event.preventDefault(); closeSourceDialog() }}
          onClick={(event) => { if (event.target === event.currentTarget) closeSourceDialog() }}
        >
          <div className="modal-heading">
            <h2 id="demo-source-title">Agregar cuenta o beneficio</h2>
            <button className="icon-button" type="button" onClick={closeSourceDialog} aria-label="Cerrar">
              <Icon name="close" size={19} />
            </button>
          </div>
          <MoneySourceForm onSubmit={addSource} />
        </dialog>
      )}
      {balanceAction && selectedSource && (
        <DemoBalanceDialog action={balanceAction} source={selectedSource} onConfirm={confirmBalance} onClose={closeBalance} />
      )}
    </div>
  )
}
