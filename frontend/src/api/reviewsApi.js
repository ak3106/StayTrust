import client from './client.js'

export const reviewsApi = {
  submit: (body) => client.post('/reviews', body),
  byStay: (stayId) => client.get(`/reviews/stay/${stayId}`),
  report: (id, reason) => client.post(`/reviews/${id}/report`, { reason }),
}
