import { json, withUser } from './_lib/http.js'

export const GET = withUser(async (_request, { db }) => {
  const { data, error } = await db.rpc('load_dashboard_with_monthly_movements')
  if (error) throw error
  return json(data)
})
