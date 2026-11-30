import { useState } from 'react'
import { Paginador } from '../components/Paginador'
import { dateInputValue, formatCLP, type Expense, type ExpenseCategory } from '../data'

export type DemoIncome = Omit<Expense, 'categoryId'>

const pageSize = 6
const dateFormat = new Intl.DateTimeFormat('es-CL', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const filters = [
  { id: 'all', label: 'Todos' },
  { id: 'income', label: 'Ingresos' },
  { id: 'expense', label: 'Gastos' },
] as const

type Filter = typeof filters[number]['id']
type Movement = DemoIncome & { type: Exclude<Filter, 'all'>; category?: string }

const emptyMessages: Record<Filter, string> = {
  all: 'Aún no hay movimientos en esta fuente.',
  income: 'Aún no hay ingresos registrados en esta fuente.',
  expense: 'Aún no hay gastos registrados en esta fuente.',
}

export function DemoMovementHistory({ sourceName, expenses, incomes, categories }: {
  sourceName: string
  expenses: Expense[]
  incomes: DemoIncome[]
  categories: ExpenseCategory[]
}) {
  const [filter, setFilter] = useState<Filter>('all')
  const [page, setPage] = useState(0)
  const categoryNames = new Map(categories.map((category) => [category.id, category.name]))
  const movements: Movement[] = [
    ...incomes.map((income): Movement => ({ ...income, type: 'income' })),
    ...expenses.map((expense): Movement => ({
      ...expense,
      type: 'expense',
      category: categoryNames.get(expense.categoryId) ?? 'Otros',
    })),
  ]
  const filtered = movements
    .filter((movement) => filter === 'all' || movement.type === filter)
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
  const pageCount = Math.ceil(filtered.length / pageSize)
  const currentPage = Math.min(page, Math.max(pageCount - 1, 0))
  const visible = filtered.slice(currentPage * pageSize, (currentPage + 1) * pageSize)

  return (
    <section id="detalle-movimientos" className="surface demo-movement-history" aria-labelledby="demo-movement-title" tabIndex={-1}>
      <div className="demo-movement-header">
        <div>
          <h2 id="demo-movement-title">Detalle de movimientos</h2>
          <p>{sourceName}</p>
        </div>
        <div className="demo-movement-filters" role="group" aria-label="Filtrar movimientos">
          {filters.map(({ id, label }) => (
            <button
              key={id}
              className="button button-quiet"
              type="button"
              aria-pressed={filter === id}
              onClick={() => { setFilter(id); setPage(0) }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visible.length ? (
        <ul className="demo-movement-list">
          {visible.map((movement) => {
            const income = movement.type === 'income'
            const date = new Date(movement.occurredAt)
            return (
              <li key={movement.id} className="demo-movement-row">
                <time dateTime={dateInputValue(date)}>{dateFormat.format(date)}</time>
                <div className="demo-movement-label">
                  <strong>{movement.label}</strong>
                  <span>{income ? 'Ingreso' : `Gasto · ${movement.category}`}</span>
                </div>
                <strong className={income ? 'demo-movement-income' : 'demo-movement-expense'}>
                  {income ? '+' : '−'}{formatCLP(movement.amount)}
                </strong>
              </li>
            )
          })}
        </ul>
      ) : <p className="demo-movement-empty" role="status">{emptyMessages[filter]}</p>}

      <Paginador pagina={currentPage} totalPaginas={pageCount} onCambiar={setPage} />
    </section>
  )
}
