import api from '../api/axios';

export const scheduleService = {
  getByClass: (classId) => api.get(`/schedules/class/${classId}`).then(r => r.data),
  getByTeacher: (teacherId) => api.get(`/schedules/teacher/${teacherId}`).then(r => r.data),
  getAvailableSlots: (classId) => api.get(`/schedules/available/${classId}`).then(r => r.data),
  create: (data) => api.post('/schedules', data).then(r => r.data),
  createBulk: (schedules) => api.post('/schedules/bulk', { schedules }).then(r => r.data),
  update: (id, data) => api.put(`/schedules/${id}`, data).then(r => r.data),
  delete: (id) => api.delete(`/schedules/${id}`).then(r => r.data),
};