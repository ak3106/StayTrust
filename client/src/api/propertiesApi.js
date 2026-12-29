import client from './client.js'

export const propertiesApi = {
  list: (params = {}) => client.get('/properties', { params }),
  get: (id) => client.get(`/properties/${id}`),
  create: (body) => client.post('/properties', body),
  update: (id, body) => client.patch(`/properties/${id}`, body),
}
