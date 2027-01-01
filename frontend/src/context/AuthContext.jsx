import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { authAPI } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('smartcv_user')
      return saved ? JSON.parse(saved) : null
    } catch {
      return null
    }
  })
  const [token, setToken] = useState(() => localStorage.getItem('smartcv_token'))
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('smartcv_token')))

  const saveSession = useCallback((nextToken, nextUser) => {
    localStorage.setItem('smartcv_token', nextToken)
    localStorage.setItem('smartcv_user', JSON.stringify(nextUser))
    setToken(nextToken)
    setUser(nextUser)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('smartcv_token')
    localStorage.removeItem('smartcv_user')
    setToken(null)
    setUser(null)
  }, [])

  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }
    let mounted = true
    authAPI
      .me()
      .then((res) => {
        if (mounted && res.data?.user) {
          setUser(res.data.user)
          localStorage.setItem('smartcv_user', JSON.stringify(res.data.user))
        }
      })
      .catch(() => {
        if (mounted) logout()
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [token, logout])

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password })
    saveSession(res.data.access_token, res.data.user)
    return res.data.user
  }

  const register = async (payload) => {
    const res = await authAPI.register(payload)
    saveSession(res.data.access_token, res.data.user)
    return res.data.user
  }

  const refreshUser = (nextUser) => {
    setUser(nextUser)
    localStorage.setItem('smartcv_user', JSON.stringify(nextUser))
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
