import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Icon } from '../components/Icon'
import { formatCLP, type MoneySource } from '../data'

export type BalanceAction = 'adjust' | 'income'

export function DemoBalanceDialog({ action, source, onConfirm, onClose }: {
  action: BalanceAction
  source: MoneySource
  onConfirm: (amount: number, label: string) => void
  onClose: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState('')
  const isAdjustment = action === 'adjust'
  const title = isAdjustment ? 'Ajustar saldo' : 'Registrar ingreso'

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])

  function close() {
    dialog.current?.close()
    onClose()
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const amount = Number(form.get('amount'))
    const balance = isAdjustment ? amount : source.balance + amount
    if (!Number.isSafeInteger(amount) || !Number.isSafeInteger(balance) || (!isAdjustment && amount <= 0)) {
      setError('Ingresa un monto válido en pesos enteros.')
      return
    }
    onConfirm(amount, String(form.get('label') ?? '').trim() || 'Ingreso extra')
    close()
  }

  return (
    <dialog
      ref={dialog}
      className="modal"
      aria-labelledby="demo-balance-title"
      onCancel={(event) => { event.preventDefault(); close() }}
    >
      <div className="modal-heading">
        <div>
          <h2 id="demo-balance-title">{title}</h2>
          <p className="modal-note">{source.name} · Saldo actual {formatCLP(source.balance)}</p>
        </div>
        <button className="icon-button" type="button" onClick={close} aria-label="Cerrar">
          <Icon name="close" size={19} />
        </button>
      </div>

      <form className="modal-form" onSubmit={submit}>
        <label>
          {isAdjustment ? 'Saldo correcto' : 'Monto recibido'}
          <span className="modal-input-wrap">
            <span aria-hidden="true">$</span>
            <input
              autoFocus
              name="amount"
              type="number"
              step="1"
              min={isAdjustment ? undefined : 1}
              defaultValue={isAdjustment ? source.balance : ''}
              required
            />
          </span>
        </label>

        {!isAdjustment && (
          <label>
            Motivo (opcional)
            <input name="label" maxLength={60} placeholder="Ej. Trabajo extra" />
          </label>
        )}

        <p className="modal-note">
          {isAdjustment
            ? 'El ajuste se aplica solo al saldo. Escribe el total que ves en tu cuenta o beneficio.'
            : 'El monto se suma al saldo y a los ingresos de este mes.'}
        </p>
        {error && <p className="dialog-message" role="alert">{error}</p>}
        <button className="button button-primary modal-submit" type="submit">
          {isAdjustment ? 'Guardar saldo' : 'Guardar ingreso'}
        </button>
      </form>
    </dialog>
  )
}
