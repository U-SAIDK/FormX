import api from './client'

// Exams
export const listExams = () => api.get('/exams').then((r) => r.data)
export const createExam = (data) => api.post('/exams', data).then((r) => r.data)
export const getExam = (id) => api.get(`/exams/${id}`).then((r) => r.data)
export const updateExam = (id, data) => api.put(`/exams/${id}`, data).then((r) => r.data)
export const publishExam = (id) => api.put(`/exams/${id}/publish`).then((r) => r.data)
export const unpublishExam = (id) => api.put(`/exams/${id}/unpublish`).then((r) => r.data)
export const deleteExam = (id) => api.delete(`/exams/${id}`).then((r) => r.data)
export const getExamResponses = (id) => api.get(`/exams/${id}/responses`).then((r) => r.data)

// Sections
export const addSection = (examId, data) =>
  api.post(`/exams/${examId}/sections`, data).then((r) => r.data)
export const updateSection = (examId, sectionId, data) =>
  api.put(`/exams/${examId}/sections/${sectionId}`, data).then((r) => r.data)
export const deleteSection = (examId, sectionId) =>
  api.delete(`/exams/${examId}/sections/${sectionId}`).then((r) => r.data)
export const reorderSections = (examId, sections) =>
  api.put(`/exams/${examId}/sections/reorder`, { sections }).then((r) => r.data)

// Questions
export const addQuestion = (examId, sectionId, data) =>
  api.post(`/exams/${examId}/sections/${sectionId}/questions`, data).then((r) => r.data)
export const updateQuestion = (examId, sectionId, questionId, data) =>
  api.put(`/exams/${examId}/sections/${sectionId}/questions/${questionId}`, data).then((r) => r.data)
export const deleteQuestion = (examId, sectionId, questionId) =>
  api.delete(`/exams/${examId}/sections/${sectionId}/questions/${questionId}`).then((r) => r.data)
export const reorderQuestions = (examId, sectionId, questions) =>
  api.put(`/exams/${examId}/sections/${sectionId}/questions/reorder`, { questions }).then((r) => r.data)

// Question Bank
export const listBank = (params) =>
  api.get('/question-bank', { params }).then((r) => r.data)
export const addToBank = (data) =>
  api.post('/question-bank', data).then((r) => r.data)
export const deleteFromBank = (id) =>
  api.delete(`/question-bank/${id}`).then((r) => r.data)
export const useFromBank = (bankId, examId, sectionId) =>
  api.post(`/question-bank/${bankId}/use`, { examId, sectionId }).then((r) => r.data)

// Public exam (no auth)
export const getPublicExam = (id) =>
  api.get(`/public/exams/${id}`).then((r) => r.data)
export const startPublicExam = (id, data) =>
  api.post(`/public/exams/${id}/start`, data).then((r) => r.data)
export const submitPublicExam = (id, data) =>
  api.post(`/public/exams/${id}/submit`, data).then((r) => r.data)
