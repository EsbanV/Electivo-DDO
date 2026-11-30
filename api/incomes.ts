import { apiError, json, readJson, requiredAmount, requiredText, withUser } from './_lib/http.js'

export const POST = withUser(async (request, { db, user }) => {
  const body = await readJson(request)
  const amount = requiredAmount(body.amount, 'El monto')
  if (amount > 99_999_999_999_999) return apiError('El monto es demasiado alto.')
  const { error } = await db.from('incomes').insert({
    user_id: user.id,
    money_source_id: requiredText(body.sourceId, 'La fuente'),
    label: requiredText(body.label, 'El motivo', 60),
    amount,
  })
  if (error) throw error
  return json({ saved: true }, 201)
})
