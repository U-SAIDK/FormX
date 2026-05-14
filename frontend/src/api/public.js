import api from './client'

export const getPublicForm = (id) =>
  api.get(`/public/forms/${id}`).then((r) => r.data)

export const submitResponse = (id, answers) =>
  api.post(`/public/forms/${id}/submit`, { answers }).then((r) => r.data)
