const sessionKey = 'saldo-claro.session.v1'
const profileKey = (email: string) => 'saldo-claro.profile.v1:' + email

export function getLocalSession() {
  const email = sessionStorage.getItem(sessionKey)
  return email ? { email, name: localStorage.getItem(profileKey(email)) ?? '' } : null
}

export function startLocalSession(email: string, name?: string) {
  const address = email.trim().toLowerCase()
  if (!address) throw new Error('Ingresa un correo de prueba.')
  if (name !== undefined) {
    const displayName = name.trim()
    if (!displayName) throw new Error('Ingresa un nombre para este perfil.')
    localStorage.setItem(profileKey(address), displayName)
  }
  sessionStorage.setItem(sessionKey, address)
}

export function endLocalSession() {
  sessionStorage.removeItem(sessionKey)
}
