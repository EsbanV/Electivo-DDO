import type { MoneySource } from '../data'
import { dateInputValue, formatCLP } from '../data'
import { AnimatedAmount } from './AnimatedAmount'
import { InfoTip } from './InfoTip'

function getMonthWindow(today: string) {
  const date = new Date(today + 'T00:00:00Z')
  const lastDay = new Date(date)
  lastDay.setUTCMonth(date.getUTCMonth() + 1, 0)
  const daysRemaining = lastDay.getUTCDate() - date.getUTCDate() + 1
  const monthEnd = new Intl.DateTimeFormat('es-CL', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(lastDay)

  return { daysRemaining, monthEnd }
}

export function DailySpendingGuide({ available, source, today = dateInputValue() }: {
  available: number
  source: MoneySource
  today?: string
}) {
  const { daysRemaining, monthEnd } = getMonthWindow(today)
  const spendable = Math.max(0, available)
  const dailyAmount = Math.floor(spendable / daysRemaining)
  const hasShortfall = available < 0
  const isBenefit = source.kind === 'benefit'
  const shortfall = isBenefit ? 'El saldo disponible es negativo.'
    : source.balance < 0 ? 'El saldo registrado es negativo.' : 'Las cuentas pendientes superan el saldo registrado.'

  return (
    <section className="surface daily-guide" aria-labelledby="daily-guide-title">
      <div className="daily-guide-heading">
        <div>
          <h2 id="daily-guide-title">Para gastar cada día</h2>
          <InfoTip text={isBenefit
            ? 'Divide tu saldo disponible entre los días que quedan del mes. Considera la restricción: ' + (source.restriction || 'uso definido por el beneficio') + '.'
            : 'Divide tu saldo libre entre los días que quedan del mes. Se calcula con el saldo ingresado menos las cuentas pendientes, así que actualiza el saldo cuando cambie.'} />
        </div>
      </div>

      <p className="daily-guide-amount">
        <strong><AnimatedAmount value={dailyAmount} /></strong>
        <span>al día</span>
      </p>
      <p className="daily-guide-formula">
        {hasShortfall
          ? shortfall
          : `${formatCLP(spendable)} disponibles ÷ ${daysRemaining} días, hasta el ${monthEnd}.`}
      </p>
    </section>
  )
}
