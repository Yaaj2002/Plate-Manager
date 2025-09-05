import React, { useEffect, useState } from 'react'
import { Outlet, useNavigate, Link, useLocation } from 'react-router-dom'
import { api, getMe, logout } from './api'

export default function App() {
  const [user, setUser] = useState(null)
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    getMe().then(u => {
      if (!u) navigate('/login')
      setUser(u)
    })
  }, [location.pathname])

  const doLogout = async () => {
    await logout()
    setUser(null)
    navigate('/login')
  }

  if (!user) return null

  const isSupervisor = user.role === 'supervisor' || user.role === 'lead'

  return (
    <div>
      <nav className="bg-white shadow p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="font-semibold">Flexo Plate Manager</span>
          <Link className="text-sm text-blue-600 hover:underline" to="/">Report Damage</Link>
          <Link className="text-sm text-blue-600 hover:underline" to="/remake">Remake Requests</Link>
          {isSupervisor && <Link className="text-sm text-blue-600 hover:underline" to="/supervisor">Supervisor/Lead Portal</Link>}
        </div>
        <div className="text-sm flex items-center gap-4">
          <span>Signed in as <strong>{user.name}</strong> ({user.role})</span>
          <button onClick={doLogout} className="px-3 py-1 rounded bg-gray-200 hover:bg-gray-300">Logout</button>
        </div>
      </nav>
      <main className="max-w-5xl mx-auto p-4">
        <Outlet context={{ user, setUser }} />
      </main>
    </div>
  )
}
