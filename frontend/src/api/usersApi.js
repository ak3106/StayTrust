import client from './client.js'

export const usersApi = {
  profile: (id) => client.get(`/users/${id}/profile`),
}
