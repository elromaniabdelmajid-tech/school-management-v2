import api from '../api/axios';

export const classService = {
  getAll: (params) => api.get('/classes', { params }).then(r => r.data),
  getById: (id) => api.get(`/classes/${id}`).then(r => r.data),
  getStudents: (id) => api.get(`/classes/${id}/students`).then(r => r.data),
  create: (data) => api.post('/classes', data).then(r => r.data),
  update: (id, data) => api.put(`/classes/${id}`, data).then(r => r.data),
  delete: (id) => api.delete(`/classes/${id}`).then(r => r.data),
};