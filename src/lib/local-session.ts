const sessionKey = 'saldo-claro.session.v2'
const legacySessionKey = 'saldo-claro.session.v1'
const profileKey = (email: string) => 'saldo-claro.profile.v1:' + email
export const sessionBudgetKey = (runId: string) => 'saldo-claro.session-budget.v1:' + runId

type SessionIdentity = { email: string; runId: string | null }

function getSessionIdentity(): SessionIdentity | null {
  const saved = sessionStorage.getItem(sessionKey)
  if (saved) return JSON.parse(saved) as SessionIdentity
  // Una pestaña con la versión anterior puede terminar su sesión antes de empezar desde cero.
  const email = sessionStorage.getItem(legacySessionKey)
  return email ? { email, runId: null } : null
}

export function getLocalSession() {
  const identity = getSessionIdentity()
  return identity ? { ...identity, name: localStorage.getItem(profileKey(identity.email)) ?? '' } : null
}

export function startLocalSession(email: string, name?: string) {
  const address = email.trim().toLowerCase()
  if (!address) throw new Error('Ingresa un correo de prueba.')
  if (name !== undefined) {
    const displayName = name.trim()
    if (!displayName) throw new Error('Ingresa un nombre para este perfil.')
    localStorage.setItem(profileKey(address), displayName)
  }
  const previous = getSessionIdentity()
  const session: SessionIdentity = { email: address, runId: crypto.randomUUID() }
  sessionStorage.setItem(sessionKey, JSON.stringify(session))
  sessionStorage.removeItem(legacySessionKey)
  if (previous?.runId) sessionStorage.removeItem(sessionBudgetKey(previous.runId))
}

export function endLocalSession() {
  const session = getSessionIdentity()
  sessionStorage.removeItem(sessionKey)
  sessionStorage.removeItem(legacySessionKey)
  if (session?.runId) sessionStorage.removeItem(sessionBudgetKey(session.runId))
}
