import api from '../api/axios';

export const settingsService = {
  getProfile: () => api.get('/settings/profile').then(r => r.data),
  updateProfile: (data) => api.put('/settings/profile', data).then(r => r.data),
  changePassword: (data) => api.put('/settings/password', data).then(r => r.data),
  getUsers: (params) => api.get('/settings/users', { params }).then(r => r.data),
  toggleUserStatus: (id) => api.patch(`/settings/users/${id}/toggle`).then(r => r.data),
  getSchoolInfo: () => api.get('/settings/school').then(r => r.data),
};