import client from './client.js'

export const dashboardApi = { get: () => client.get('/dashboard') }
export const inventoryApi = {
  structure: (propertyId) => client.get(`/inventory/properties/${propertyId}/structure`),
  addFloor: (propertyId, body) => client.post(`/inventory/properties/${propertyId}/floors`, body),
  addRoom: (propertyId, body) => client.post(`/inventory/properties/${propertyId}/rooms`, body),
  addBed: (propertyId, body) => client.post(`/inventory/properties/${propertyId}/beds`, body),
  updateBed: (id, body) => client.patch(`/inventory/beds/${id}`, body),
  removeFloor: (id) => client.delete(`/inventory/floors/${id}`),
  removeRoom: (id) => client.delete(`/inventory/rooms/${id}`),
  removeBed: (id) => client.delete(`/inventory/beds/${id}`),
}
export const bookingsApi = {
  create: (body) => client.post('/bookings', body),
  list: (status) => client.get('/bookings/my', { params: status ? { status } : {} }),
  approve: (id) => client.patch(`/bookings/${id}/approve`),
  reject: (id, reason) => client.patch(`/bookings/${id}/reject`, reason ? { reason } : {}),
  confirm: (id) => client.patch(`/bookings/${id}/confirm`),
  cancel: (id) => client.patch(`/bookings/${id}/cancel`),
  complete: (id) => client.patch(`/bookings/${id}/complete`),
}
export const rentalsApi = {
  inspections: () => client.get('/rentals/inspections'),
  createInspection: (body) => client.post('/rentals/inspections', body),
  confirmInspection: (id, body) => client.patch(`/rentals/inspections/${id}/confirm`, body),
  deposits: () => client.get('/rentals/deposits'),
  createDeposit: (body) => client.post('/rentals/deposits', body),
  updateDeposit: (id, body) => client.patch(`/rentals/deposits/${id}`, body),
  complaints: () => client.get('/rentals/complaints'),
  createComplaint: (body) => client.post('/rentals/complaints', body),
  updateComplaint: (id, body) => client.patch(`/rentals/complaints/${id}`, body),
  reopenComplaint: (id, body) => client.patch(`/rentals/complaints/${id}/reopen`, body),
  notifications: () => client.get('/rentals/notifications'),
  readNotification: (id) => client.patch(`/rentals/notifications/${id}/read`),
  readAllNotifications: () => client.patch('/rentals/notifications/read-all'),
  favourites: () => client.get('/rentals/favourites'),
  toggleFavourite: (id) => client.patch(`/rentals/favourites/${id}`),
  preferences: () => client.get('/rentals/preferences'),
  savePreferences: (body) => client.put('/rentals/preferences', body),
}
