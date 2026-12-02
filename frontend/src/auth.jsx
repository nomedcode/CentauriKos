import { createContext, useContext, useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Box, CircularProgress } from '@mui/material'
import { api, post } from './api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined)
  const [config, setConfig] = useState({})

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

  return <AuthContext.Provider value={{ user, setUser, config, login, register, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

export const homeFor = (user) => ({ owner: '/pemilik', admin: '/admin' })[user?.role] || '/'

export function RequireRole({ roles, children }) {
  const { user } = useAuth()
  const location = useLocation()
  if (user === undefined) {
    return <Box sx={{ display: 'flex', justifyContent: 'center', py: 10 }}><CircularProgress /></Box>
  }
  if (!user) return <Navigate to="/masuk" state={{ from: location.pathname }} replace />
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user)} replace />
  return children
}
