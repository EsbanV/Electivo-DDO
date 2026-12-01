import { useState } from 'react'
import type { MoneySourceInput } from '../data'
import { Icon } from './Icon'
import { MoneySourceForm } from './MoneySourceForm'

const sourceTypes = [
  {
    kind: 'bank_account',
    name: 'Cuenta bancaria',
    description: 'Registra tu saldo y reserva plata para tus cuentas por pagar.',
  },
  {
    kind: 'benefit',
    name: 'Beneficio',
    description: 'Separa un saldo de uso restringido, como el de alimentación.',
  },
] as const

export function FirstAccessOnboarding({ name, onSubmit, error, disabled, isSaving }: {
  name?: string
  onSubmit: (input: MoneySourceInput) => void
  error?: string
  disabled?: boolean
  isSaving?: boolean
}) {
  const [kind, setKind] = useState<MoneySourceInput['kind'] | null>(null)
  const selected = sourceTypes.find((option) => option.kind === kind)

  return (
    <section className="surface source-onboarding first-access" aria-labelledby="first-access-title">
      <div>
        <span className="decorative-icon"><Icon name="wallet" size={21} /></span>
        <h2 id="first-access-title">{selected ? 'Registra el saldo inicial' : 'Agrega tu primera fuente'}</h2>
        <p>{selected
          ? selected.description
          : `${name ? `Hola, ${name}. ` : ''}Elige con qué tipo de fuente quieres comenzar.`}</p>
      </div>
      {selected ? (
        <div className="first-access-details">
          <div className="section-heading">
            <h3>{selected.name}</h3>
            <button className="text-action" type="button" onClick={() => setKind(null)} disabled={disabled}>Cambiar tipo</button>
          </div>
          <MoneySourceForm fixedKind={selected.kind} onSubmit={onSubmit} error={error} disabled={disabled} isSaving={isSaving} />
        </div>
      ) : (
        <div className="first-access-options" role="group" aria-label="Tipo de primera fuente">
          {sourceTypes.map((option) => (
            <button className="first-access-option" key={option.kind} type="button" onClick={() => setKind(option.kind)} disabled={disabled}>
              <span><strong>{option.name}</strong><span>{option.description}</span></span>
              <Icon name="arrow" size={17} />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
