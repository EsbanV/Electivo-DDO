import type { Bill, MoneySource } from '../data'
import type { ReactNode } from 'react'
import { addCalendarDays, calendarDaysBetween, dateInputValue, formatCLP, formatShortDate } from '../data'
import { AnimatedAmount } from './AnimatedAmount'
import { Icon } from './Icon'
import { InfoTip } from './InfoTip'

const DIAS_REGLA = 30

// Regla de los próximos 30 días: una marca por día, empezando hoy.
// Las marcas altas son vencimientos de cuentas de esta fuente.
function ReglaDeDias({ bills, today }: { bills: Bill[]; today: string }) {
  // Posición de cada cuenta en la regla (0 = hoy). Las atrasadas quedan en hoy.
  const cuentasPorDia = new Map<number, Bill>()
  for (const bill of bills) {
    const dias = Math.max(calendarDaysBetween(today, bill.dueDate), 0)
    const cuenta = cuentasPorDia.get(dias)
    if (dias < DIAS_REGLA && (!cuenta || cuenta.paid)) cuentasPorDia.set(dias, bill)
  }

  const proxima = bills
    .filter((bill) => !bill.paid)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]

  return (
    <div className="ruler-block">
      <ol className="ruler" aria-label="Próximos 30 días con vencimientos">
        {Array.from({ length: DIAS_REGLA }, (_, dia) => {
          const bill = cuentasPorDia.get(dia)
          const fecha = addCalendarDays(today, dia)
          const diaDelMes = Number(fecha.slice(8, 10))
          const clases = ['tick', dia === 0 && 'today', bill && 'bill', bill?.paid && 'paid'].filter(Boolean).join(' ')
          return (
            <li className={clases} key={dia} style={{ '--i': dia } as React.CSSProperties} title={bill?.name}>
              {(dia === 0 || bill) && <span className="tick-label">{dia === 0 ? 'hoy' : diaDelMes === 1 ? formatShortDate(fecha) : diaDelMes}</span>}
            </li>
          )
        })}
      </ol>
      <p className="ruler-next">
        {proxima
          ? <><b>Lo próximo: {proxima.name}</b> <span>el {formatShortDate(proxima.dueDate)} · {formatCLP(proxima.amount)}</span></>
          : <span>No tienes cuentas pendientes en esta fuente.</span>}
      </p>
    </div>
  )
}

type BalancePanelProps = {
  source: MoneySource
  bills: Bill[]
  index: number
  total: number
  reserved: number
  registeredBalance?: number
  expenseTotal: number
  incomeTotal: number
  today?: string
  onPrevious: () => void
  onNext: () => void
  children?: ReactNode
}

export function BalancePanel({
  source, bills, index, total, reserved, registeredBalance = source.balance, expenseTotal, incomeTotal,
  today = dateInputValue(), onPrevious, onNext, children,
}: BalancePanelProps) {
  const available = source.kind === 'bank' ? source.balance - reserved : source.balance
  const isBenefit = source.kind === 'benefit'

  return (
    <section className="balance-card" aria-label="Cuentas y beneficios" aria-roledescription="carrusel">
      <div className="balance-head">
        <div className="source-switcher">
          <button className="source-arrow" type="button" aria-label="Ver fuente anterior" onClick={onPrevious} disabled={total < 2}>
            <Icon name="chevron-left" size={19} />
          </button>
          <div className="source-details" aria-live="polite" aria-atomic="true">
            <span className="source-kind">{isBenefit ? 'Beneficio' : 'Cuenta'}</span>
            <strong>{source.name}</strong>
            <span className="source-position">Fuente {index + 1} de {total}</span>
          </div>
          <button className="source-arrow" type="button" aria-label="Ver fuente siguiente" onClick={onNext} disabled={total < 2}>
            <Icon name="chevron-right" size={19} />
          </button>
        </div>
        <span className="estimate-tag"><span />Estimado</span>
      </div>

      <p className="balance-label">
        {isBenefit ? 'Saldo disponible del beneficio' : 'Libre después de tus cuentas'}
        <InfoTip text={isBenefit
          ? (source.restriction || 'Uso restringido') + '. No se considera para pagar cuentas.'
          : 'Tu saldo registrado menos las cuentas que aún no pagas. La regla de abajo muestra los próximos 30 días y cuándo vence cada cuenta.'} />
      </p>
      <p className="available-amount"><AnimatedAmount value={available} /></p>

      <ReglaDeDias bills={bills} today={today} />

      <dl className="balance-breakdown">
        <div>
          <dt className="breakdown-label">Saldo registrado</dt>
          <dd>{formatCLP(registeredBalance)}</dd>
        </div>
        <div>
          <dt className="breakdown-label">{isBenefit ? 'Uso permitido' : 'Cuentas pendientes'}</dt>
          <dd>{isBenefit ? 'Restringido' : formatCLP(reserved)}</dd>
        </div>
        <div className="monthly-total-expenses">
          <dt className="breakdown-label">Gasto del mes</dt>
          <dd>−{formatCLP(expenseTotal)}</dd>
        </div>
        <div className="monthly-total-incomes">
          <dt className="breakdown-label">Ingreso del mes</dt>
          <dd>+{formatCLP(incomeTotal)}</dd>
        </div>
      </dl>
      {children}
    </section>
  )
}
