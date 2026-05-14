import api from './client'

export const listForms = () => api.get('/forms').then((r) => r.data)

export const createForm = (data) => api.post('/forms', data).then((r) => r.data)

export const getForm = (id) => api.get(`/forms/${id}`).then((r) => r.data)

export const updateForm = (id, data) => api.put(`/forms/${id}`, data).then((r) => r.data)

export const deleteForm = (id) => api.delete(`/forms/${id}`).then((r) => r.data)

export const addQuestion = (formId, data) =>
  api.post(`/forms/${formId}/questions`, data).then((r) => r.data)

export const updateQuestion = (formId, questionId, data) =>
  api.put(`/forms/${formId}/questions/${questionId}`, data).then((r) => r.data)

export const deleteQuestion = (formId, questionId) =>
  api.delete(`/forms/${formId}/questions/${questionId}`).then((r) => r.data)

export const reorderQuestions = (formId, questions) =>
  api.put(`/forms/${formId}/questions/reorder`, { questions }).then((r) => r.data)
