import client from './client.js'

export const authApi = {
  register: (body) => client.post('/auth/register', body),
  login: (body) => client.post('/auth/login', body),
  me: () => client.get('/auth/me'),
  updateProfile: (body) => client.patch('/auth/me/profile', body),
  changePassword: (body) => client.patch('/auth/me/password', body),
  forgotPassword: (body) => client.post('/auth/forgot-password', body),
  resetPassword: (body) => client.post('/auth/reset-password', body),
  demoSwitch: (user) => client.post('/auth/demo-switch', { user }),
}
