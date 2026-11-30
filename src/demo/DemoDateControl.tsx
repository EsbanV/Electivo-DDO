import { useRef, type FormEvent } from 'react'
import { Icon } from '../components/Icon'

const dateFormat = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeZone: 'UTC' })

export function DemoDateControl({ today, simulated, onChange }: {
  today: string
  simulated: boolean
  onChange: (date: string | null) => void
}) {
  const popover = useRef<HTMLDivElement>(null)
  const dateInput = useRef<HTMLInputElement>(null)

  function applyDate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const date = dateInput.current?.value
    if (!date) return
    onChange(date)
    popover.current?.hidePopover()
  }

  return (
    <>
      <button
        className="button button-quiet demo-date-trigger"
        type="button"
        popoverTarget="demo-date-popover"
        onClick={() => { if (dateInput.current) dateInput.current.value = today }}
      >
        <Icon name="calendar" size={16} /> Cambiar fecha
        {simulated && <time dateTime={today}>{dateFormat.format(new Date(today + 'T00:00:00Z'))}</time>}
      </button>
      <div id="demo-date-popover" className="surface demo-date-popover" popover="auto" ref={popover} role="dialog" aria-labelledby="demo-date-title">
        <div className="section-heading">
          <h2 id="demo-date-title">Fecha de la demo</h2>
          <button className="icon-button" type="button" popoverTarget="demo-date-popover" popoverTargetAction="hide" aria-label="Cerrar">
            <Icon name="close" size={16} />
          </button>
        </div>
        <form className="modal-form" onSubmit={applyDate}>
          <label>Fecha simulada
            <input ref={dateInput} type="date" defaultValue={today} max="9999-12-31" required autoFocus />
          </label>
          <p className="modal-note">La fecha se usa en los cálculos y en los movimientos nuevos de la demo.</p>
          <div className="demo-date-actions">
            <button className="button button-quiet" type="button" onClick={() => {
              onChange(null)
              popover.current?.hidePopover()
            }}>Usar hoy</button>
            <button className="button button-primary" type="submit">Aplicar</button>
          </div>
        </form>
      </div>
    </>
  )
}
