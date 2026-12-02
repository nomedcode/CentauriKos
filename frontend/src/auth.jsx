import { createContext, useContext, useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { api, post } from './api'
import { PageSkeleton } from './components/Skeletons'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined)
  const [config, setConfig] = useState({})
  const [dialog, setDialog] = useState(null)
  const openAuth = (mode = 'login', options = {}) => setDialog({ mode, ...options })
  const closeAuth = () => setDialog(null)

  useEffect(() => {
    api('auth/me.php').then(setUser).catch(() => setUser(null))
    api('config.php').then(setConfig).catch(() => {})
  }, [])

  const login = async (email, password) => {
    const u = await post('auth/login.php', { email, password })
    setUser(u)
    return u
  }
  const register = async (form) => {
    const u = await post('auth/register.php', form)
    setUser(u)
    return u
  }
  const logout = async () => {
    await post('auth/logout.php')
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, setUser, config, login, register, logout, dialog, setDialog, openAuth, closeAuth }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

export const homeFor = (user) => ({ owner: '/owner', admin: '/admin' })[user?.role] || '/'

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
