import api from '../api/axios';

export const notificationService = {
  sendPaymentReminder: (paymentId) => api.post(`/notifications/payment-reminder/${paymentId}`).then(r => r.data),
  sendBulletin: (studentId) => api.post(`/notifications/send-bulletin/${studentId}`).then(r => r.data),
  sendCustomEmail: (to, subject, message) => api.post('/notifications/send', { to, subject, message }).then(r => r.data),
};