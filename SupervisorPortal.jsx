import React, { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { api } from '../api'

const BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001'

export default function SupervisorPortal() {
  const { user } = useOutletContext()
  const [pending, setPending] = useState([])
  const [allRequests, setAllRequests] = useState([])
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [exportError, setExportError] = useState('')

  const refresh = async () => {
    setPending(await api.listRemakeRequests('Pending'))
    setAllRequests(await api.listRemakeRequests())
  }

  useEffect(() => { refresh() }, [])

  const approve = async (id) => { await api.approveRemake(id); await refresh() }
  const reject  = async (id) => { await api.rejectRemake(id); await refresh() }

  const buildHref = (path) => {
    const url = new URL(`${BASE}${path}`)
    if (from) url.searchParams.set('from', new Date(from).toISOString())
    if (to)   url.searchParams.set('to', new Date(to).toISOString())
    url.searchParams.set('_ts', Date.now().toString())
    return url.toString()
  }

  const damagedHref = buildHref('/api/damaged-reports/export.xlsx')
  const remakeHref  = buildHref('/api/remake-requests/export.xlsx')

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold mb-2">Supervisor / Lead Portal</h1>
        <div className="flex flex-wrap items-end gap-2">
          <div className="flex items-center gap-2">
            <div className="text-sm">From</div>
            <input type="date" className="border rounded p-2" value={from} onChange={e=>setFrom(e.target.value)} />
            <div className="text-sm">To</div>
            <input type="date" className="border rounded p-2" value={to} onChange={e=>setTo(e.target.value)} />
          </div>
          <a href={damagedHref} target="_blank" rel="noopener" className="px-3 py-2 rounded bg-gray-800 text-white inline-block">Export Damaged Reports (Excel)</a>
          <a href={remakeHref}  target="_blank" rel="noopener" className="px-3 py-2 rounded bg-gray-800 text-white inline-block">Export Remake Requests (Excel)</a>
        </div>
        {exportError && <div className="text-red-700 bg-red-50 border border-red-200 rounded p-2 text-sm mt-2">{exportError}</div>}
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-2">Approval Queue</h2>
        <div className="bg-white rounded shadow divide-y">
          {pending.map(r => (
            <div key={r.id} className="p-3 flex items-center justify-between text-sm">
              <div>
                <div><strong>{r.plate_id}</strong> • {r.part_number} • {r.color}</div>
                <div className="text-gray-600">Requested {new Date(r.requested_at).toLocaleString()} by {r.requested_by_name}</div>
              </div>
              <div className="flex gap-2">
                <button onClick={()=>approve(r.id)} className="px-3 py-1 rounded bg-emerald-600 text-white">Approve</button>
                <button onClick={()=>reject(r.id)} className="px-3 py-1 rounded bg-red-600 text-white">Reject</button>
              </div>
            </div>
          ))}
          {pending.length === 0 && <div className="p-3 text-sm text-gray-500">Nothing pending.</div>}
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-2">All Remake Requests</h2>
        <div className="overflow-auto">
          <table className="min-w-full bg-white shadow rounded">
            <thead>
              <tr className="text-left text-sm">
                <th className="p-2">Part Number</th>
                <th className="p-2">Plate ID</th>
                <th className="p-2">Color</th>
                <th className="p-2">Status</th>
                <th className="p-2">Requested</th>
                <th className="p-2">Operator</th>
                <th className="p-2">Approved By</th>
                <th className="p-2">Approved At</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {allRequests.map(r => (
                <tr key={r.id} className="text-sm">
                  <td className="p-2">{r.part_number}</td>
                  <td className="p-2">{r.plate_id}</td>
                  <td className="p-2">{r.color}</td>
                  <td className="p-2">{r.status}</td>
                  <td className="p-2">{new Date(r.requested_at).toLocaleString()}</td>
                  <td className="p-2">{r.requested_by_name}</td>
                  <td className="p-2">{r.approved_by_name || '-'}</td>
                  <td className="p-2">{r.approved_at ? new Date(r.approved_at).toLocaleString() : '-'}</td>
                </tr>
              ))}
              {allRequests.length === 0 && (
                <tr><td colSpan="8" className="p-2 text-sm text-gray-500">No requests yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
