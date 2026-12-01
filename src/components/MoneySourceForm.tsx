import { useState, type FormEvent } from 'react'
import type { MoneySourceInput } from '../data'

export function MoneySourceForm({ onSubmit, error, disabled, isSaving, autoFocus = true, fixedKind }: {
  onSubmit: (input: MoneySourceInput) => void
  error?: string
  disabled?: boolean
  isSaving?: boolean
  autoFocus?: boolean
  fixedKind?: MoneySourceInput['kind']
}) {
  const [selectedKind, setKind] = useState<MoneySourceInput['kind']>('bank_account')
  const [validationError, setValidationError] = useState('')
  const message = validationError || error
  const kind = fixedKind ?? selectedKind

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const name = String(fields.get('name') ?? '').trim()
    const balance = Number(fields.get('balance'))
    const restriction = String(fields.get('restriction') ?? '').trim()
    if (!name) {
      setValidationError('Ingresa un nombre para la fuente.')
      return
    }
    setValidationError('')
    onSubmit({ name, kind, balance, restriction })
  }

  return (
    <form className="modal-form" onSubmit={submit}>
      <label>Nombre<input autoFocus={autoFocus} name="name" maxLength={80} placeholder={kind === 'benefit' ? 'Ej. Beneficio alimentación' : 'Ej. Cuenta principal'} required /></label>
      {!fixedKind && (
        <label>Tipo de fuente
          <select name="kind" value={kind} onChange={(event) => setKind(event.target.value as MoneySourceInput['kind'])}>
            <option value="bank_account">Cuenta bancaria</option>
            <option value="benefit">Beneficio</option>
          </select>
        </label>
      )}
      <label>Saldo actual
        <span className="modal-input-wrap"><span aria-hidden="true">$</span><input name="balance" type="number" min="0" max="99999999999999" step="1" placeholder="0" required /></span>
      </label>
      {kind === 'benefit' && (
        <label>Restricción (opcional)<input name="restriction" maxLength={160} placeholder="Ej. Solo alimentación" /></label>
      )}
      {message && <p className="dialog-message" role="alert">{message}</p>}
      <button className="button button-primary modal-submit" type="submit" disabled={disabled}>{isSaving ? 'Guardando…' : 'Guardar fuente'}</button>
    </form>
  )
}
