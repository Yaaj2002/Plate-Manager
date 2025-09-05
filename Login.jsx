import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { login } from '../api'

export default function Login() {
  const [username, setUsername] = useState('operator1')
  const [password, setPassword] = useState('password123')
  const [error, setError] = useState('')
  const navigate = useNavigate()

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      await login(username, password)
      navigate('/')
    } catch (e) {
      setError('Invalid credentials')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <form onSubmit={submit} className="bg-white shadow rounded p-6 w-full max-w-sm">
        <h1 className="text-xl font-semibold mb-4">Sign in</h1>
        {error && <div className="text-red-600 text-sm mb-2">{error}</div>}
        <label className="text-sm">Username</label>
        <input className="w-full border rounded p-2 mb-3" value={username} onChange={e => setUsername(e.target.value)} />
        <label className="text-sm">Password</label>
        <input type="password" className="w-full border rounded p-2 mb-4" value={password} onChange={e => setPassword(e.target.value)} />
        <button className="w-full bg-blue-600 text-white py-2 rounded hover:bg-blue-700">Sign in</button>
        <p className="text-xs text-gray-500 mt-3">Try operator1/supervisor1/lead1 with password123</p>
      </form>
    </div>
  )
}
