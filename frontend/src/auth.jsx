import { createContext, useContext, useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { api, post, setToken } from './api'
import { PageSkeleton } from './components/Skeletons'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined)
  const [config, setConfig] = useState({})
  const [dialog, setDialog] = useState(null)
  const openAuth = (mode = 'login', options = {}) => setDialog({ mode, ...options })
  const closeAuth = () => setDialog(null)

  useEffect(() => {
    api('auth/me')
      .then((u) => {
        if (!u) setToken(null)
        setUser(u)
      })
      .catch(() => setUser(null))
    api('config').then(setConfig).catch(() => {})
  }, [])

  const signIn = ({ user, token }) => {
    setToken(token)
    setUser(user)
    return user
  }
  const login = async (email, password) => signIn(await post('auth/login', { email, password }))
  const register = async (form) => signIn(await post('auth/register', form))
  const logout = async () => {
    setToken(null)
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, setUser, config, login, register, logout, dialog, setDialog, openAuth, closeAuth }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

export const homeFor = (user) => ({ owner: '/console/owner', admin: '/console/admin' })[user?.role] || '/'

export function RequireRole({ roles, children }) {
  const { user, openAuth } = useAuth()
  const location = useLocation()
  useEffect(() => {
    if (user === null) openAuth('login', { from: location.pathname, required: true })
  }, [user, location.pathname])
  if (!user) return <PageSkeleton />
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user)} replace />
  return children
}
