import { Icon } from './Icon'

export function MoneySourceEmptyState({ onAdd, disabled }: { onAdd: () => void; disabled?: boolean }) {
  return (
    <section className="surface source-empty-state">
      <span className="decorative-icon"><Icon name="wallet" size={21} /></span>
      <div>
        <h2>Agrega una cuenta o beneficio</h2>
        <p>Ingresa el saldo manualmente. No conectamos con tu banco ni guardamos datos de tarjetas.</p>
      </div>
      <button className="button button-primary" type="button" disabled={disabled} onClick={onAdd}>
        <Icon name="plus" size={17} /> Agregar fuente
      </button>
    </section>
  )
}
