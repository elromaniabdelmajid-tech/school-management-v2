import api from '../api/axios';

export const subjectService = {
  getAll: (params) => api.get('/subjects', { params }).then(r => r.data),
  getById: (id) => api.get(`/subjects/${id}`).then(r => r.data),
  getByClass: (classId) => api.get(`/subjects/class/${classId}`).then(r => r.data),
  create: (data) => api.post('/subjects', data).then(r => r.data),
  update: (id, data) => api.put(`/subjects/${id}`, data).then(r => r.data),
  delete: (id) => api.delete(`/subjects/${id}`).then(r => r.data),
};