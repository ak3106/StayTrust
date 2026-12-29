import axios from 'axios'

const TOKEN_KEY = 'staytrust_token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  headers: { 'Content-Type': 'application/json' },
})

client.interceptors.request.use((config) => {
  const token = tokenStore.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const payload = error.response?.data
    const normalized = new Error(payload?.message || error.message || 'Something went wrong')
    normalized.status = error.response?.status
    normalized.errors = payload?.errors || []
    normalized.response = error.response
    return Promise.reject(normalized)
  },
)

export default client
