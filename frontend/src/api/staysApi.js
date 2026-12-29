import client from './client.js'

export const staysApi = {
  create: (body) => client.post('/stays', body),
  list: (status) => client.get('/stays/my', { params: status ? { status } : {} }),
  accept: (id) => client.patch(`/stays/${id}/accept`),
  cancel: (id) => client.patch(`/stays/${id}/cancel`),
  moveOut: (id) => client.patch(`/stays/${id}/move-out`),
}
