import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { authApi } from '../api/authApi.js'
import { tokenStore } from '../api/client.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(Boolean(tokenStore.get()))

  useEffect(() => {
    const token = tokenStore.get()
    if (!token) return
    authApi.me()
      .then(({ data }) => setUser(data.data.user))
      .catch(() => {
        tokenStore.clear()
        setUser(null)
      })
      .finally(() => setIsLoading(false))
  }, [])

  const finishAuth = (response) => {
    const session = response.data.data
    tokenStore.set(session.token)
    setUser(session.user)
    return session.user
  }

  const value = useMemo(() => ({
    user,
    isLoading,
    isAuthenticated: Boolean(user),
    setUser,
    refreshMe: async () => {
      const { data } = await authApi.me()
      setUser(data.data.user)
      return data.data.user
    },
    login: async (body) => finishAuth(await authApi.login(body)),
    register: async (body) => finishAuth(await authApi.register(body)),
    demoSwitch: async (name) => finishAuth(await authApi.demoSwitch(name)),
    logout: () => {
      tokenStore.clear()
      setUser(null)
    },
  }), [user, isLoading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}
