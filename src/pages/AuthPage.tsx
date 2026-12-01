import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Icon } from '../components/Icon'
import { getLocalSession, startLocalSession } from '../lib/local-session'
import '../AuthPage.css'

type AuthMode = 'login' | 'register'

export function AuthPage() {
  const [mode, setMode] = useState<AuthMode>('login')
  const [error, setError] = useState('')
  const isRegister = mode === 'register'

  // Si ya hay una sesión abierta, pasa directo al resumen.
  useEffect(() => {
    Promise.resolve().then(getLocalSession).then((session) => {
      if (session) window.location.replace('/')
    }).catch(() => setError('Habilita el almacenamiento del navegador para usar Saldo Claro.'))
  }, [])

  function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    try {
      const form = new FormData(event.currentTarget)
      const email = String(form.get('email'))
      startLocalSession(email, isRegister ? String(form.get('name')) : undefined)
      window.location.replace('/')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No pudimos completar el acceso. Inténtalo de nuevo.')
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode)
    setError('')
  }

  return (
    <main className="auth-page">
      <header className="auth-page-header">
        <div className="brand" aria-label="Saldo Claro">
          <span className="brand-mark"><Icon name="wallet" size={19} /></span>
          <span>saldo<span className="brand-light">claro</span></span>
        </div>
        <a className="auth-demo-link" href="/demo/">Ver demo</a>
      </header>

      <div className="auth-layout">
        <section className="auth-story" aria-label="Sobre Saldo Claro">
          <h1>Que tus cuentas no te tomen por sorpresa.</h1>
          <p>Tu saldo libre, tus pagos próximos y tus gastos del día en un solo lugar.</p>
          {/* Decoración: la regla de 30 días que se ve en el resumen */}
          <ol className="auth-ruler" aria-hidden="true">
            {Array.from({ length: 30 }, (_, dia) => (
              <li className={dia === 0 ? 'today' : dia === 6 || dia === 17 || dia === 24 ? 'bill' : ''} key={dia} style={{ '--i': dia } as React.CSSProperties} />
            ))}
          </ol>
        </section>

        <section className="auth-form-side">
          <div className="auth-content">
            <div className="auth-connection-note">
              <span className="connection-dot" />
              Acceso simulado · sin contraseña
            </div>

            <div className="auth-switch" role="group" aria-label="Tipo de acceso">
              <button
                className={!isRegister ? 'selected' : ''}
                type="button"
                aria-pressed={!isRegister}
                onClick={() => changeMode('login')}
              >
                Iniciar sesión
              </button>
              <button
                className={isRegister ? 'selected' : ''}
                type="button"
                aria-pressed={isRegister}
                onClick={() => changeMode('register')}
              >
                Crear cuenta
              </button>
            </div>

            <h2 id="auth-title">{isRegister ? 'Crea tu cuenta' : 'Inicia sesión'}</h2>
            <p className="auth-intro">
              {isRegister
                ? 'Crea un perfil de prueba para empezar a ordenar tu plata.'
                : 'Ingresa un correo de prueba para abrir tu resumen.'}
            </p>

            <form className="auth-form" onSubmit={submitAuth}>
              {isRegister && (
                <label htmlFor="auth-name">
                  Nombre
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Tu nombre"
                    maxLength={80}
                    required
                  />
                </label>
              )}
              <label htmlFor="auth-email">
                Correo electrónico
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="nombre@example.com"
                  maxLength={254}
                  required
                />
              </label>
              {error && <p className="auth-error" role="alert">{error}</p>}
              <button className="button button-primary auth-submit" type="submit">
                {isRegister ? 'Crear cuenta' : 'Iniciar sesión'}
                <Icon name="arrow" size={16} />
              </button>
            </form>

            <p className="auth-footnote">
              Cada acceso comienza con un resumen vacío. Las fuentes que guardes se mantienen al recargar durante la sesión.
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
