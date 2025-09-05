const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export async function login(username, password) {
  const res = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ username, password })
  })
  if (!res.ok) throw new Error('Login failed')
  return (await res.json()).user
}

export async function logout() {
  await fetch(`${BASE}/api/auth/logout`, { method: 'POST', credentials: 'include' })
}

export async function getMe() {
  const res = await fetch(`${BASE}/api/auth/me`, { credentials: 'include' })
  const data = await res.json()
  return data.user
}

async function downloadExcel(url, filename) {
  const res = await fetch(url, { credentials: 'include' })
  if (!res.ok) {
    let message = `Export failed (${res.status})`
    try {
      const j = await res.json()
      if (j?.error) message += `: ${j.error}`
    } catch {}
    throw new Error(message)
  }
  const blob = await res.blob()
  const a = document.createElement('a')
  const objectUrl = URL.createObjectURL(blob)
  a.href = objectUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(objectUrl)
}

export const api = {
  async createDamagedReport(payload) {
    const res = await fetch(`${BASE}/api/damaged-reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload)
    })
    if (!res.ok) throw new Error('Failed to create report')
    return (await res.json()).report
  },
  async listDamagedReports(q = '') {
    const url = new URL(`${BASE}/api/damaged-reports`)
    if (q) url.searchParams.set('q', q)
    const res = await fetch(url, { credentials: 'include' })
    return (await res.json()).reports
  },
    async exportDamagedReports(from = '', to = '') {
    const url = new URL(`${BASE}/api/damaged-reports/export.xlsx`)
    if (from) url.searchParams.set('from', new Date(from).toISOString())
    if (to)   url.searchParams.set('to', new Date(to).toISOString())
    await downloadExcel(url.toString(), 'damaged_reports.xlsx')
  },
  async requestRemake(payload) {
    const res = await fetch(`${BASE}/api/remake-requests`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(payload)
    })
    if (!res.ok) throw new Error('Failed to request remake')
    return (await res.json()).request
  },
  async listRemakeRequests(status = '') {
    const url = new URL(`${BASE}/api/remake-requests`)
    if (status) url.searchParams.set('status', status)
    const res = await fetch(url, { credentials: 'include' })
    return (await res.json()).requests
  },
    async exportRemakeRequests(from = '', to = '') {
    const url = new URL(`${BASE}/api/remake-requests/export.xlsx`)
    if (from) url.searchParams.set('from', new Date(from).toISOString())
    if (to)   url.searchParams.set('to', new Date(to).toISOString())
    await downloadExcel(url.toString(), 'remake_requests.xlsx')
  },
  async approveRemake(id) {
    const res = await fetch(`${BASE}/api/remake-requests/${id}/approve`, {
      method: 'POST',
      credentials: 'include'
    })
    if (!res.ok) throw new Error('Failed to approve')
    return (await res.json()).request
  },
  async rejectRemake(id) {
    const res = await fetch(`${BASE}/api/remake-requests/${id}/reject`, {
      method: 'POST',
      credentials: 'include'
    })
    if (!res.ok) throw new Error('Failed to reject')
    return (await res.json()).request
  }
}
