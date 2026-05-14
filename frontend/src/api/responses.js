import api from './client'

export const getResponses = (formId) =>
  api.get(`/responses/form/${formId}`).then((r) => r.data)
