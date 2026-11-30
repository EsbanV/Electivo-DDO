import type { MoneySourceInput } from '../data'
import { Icon } from './Icon'
import { MoneySourceForm } from './MoneySourceForm'

export function MoneySourceOnboarding({ name, onSubmit, error, disabled, isSaving }: {
  name?: string
  onSubmit: (input: MoneySourceInput) => void
  error?: string
  disabled?: boolean
  isSaving?: boolean
}) {
  return (
    <section className="surface source-onboarding" aria-labelledby="source-onboarding-title">
      <div>
        <span className="decorative-icon"><Icon name="wallet" size={21} /></span>
        <h2 id="source-onboarding-title">Agrega tu primera fuente</h2>
        <p>{name ? `Hola, ${name}. ` : ''}Elige cómo quieres registrar tu plata y anota el saldo que tienes hoy.</p>
        <dl className="source-onboarding-types">
          <div>
            <dt>Cuenta bancaria</dt>
            <dd>Para registrar tu saldo y reservar plata para cuentas por pagar.</dd>
          </div>
          <div>
            <dt>Beneficio</dt>
            <dd>Para un saldo de uso restringido, como un beneficio de alimentación.</dd>
          </div>
        </dl>
      </div>
      <MoneySourceForm onSubmit={onSubmit} error={error} disabled={disabled} isSaving={isSaving} autoFocus={false} />
    </section>
  )
}
