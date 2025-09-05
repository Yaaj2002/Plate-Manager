import React, { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { api } from '../api'

const DAMAGED_REASONS = ['Torn', 'Worn', 'Corroded', 'Cut', 'Nicked']
const PROCESS_REASONS = ['Operator Error', 'Bad Material']

export default function ReportDamage() {
  const { user } = useOutletContext()
  const [form, setForm] = useState({
    part_number: '',
    plate_id: '',
    color: '',
    damage_type: 'Damaged',
    reason: '',
    comment: '',
    datetime_damaged: new Date().toISOString().slice(0,16) // yyyy-MM-ddTHH:mm
  })
  const [last, setLast] = useState(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(false)

  const reasons = form.damage_type === 'Damaged' ? DAMAGED_REASONS : PROCESS_REASONS

  const update = (k, v) => setForm(prev => ({ ...prev, [k]: v }))

  const loadReports = async (q = '') => {
    setLoading(true)
    try {
      const items = await api.listDamagedReports(q)
      setReports(items)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadReports('') }, [])

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const payload = {
        ...form,
        datetime_damaged: new Date(form.datetime_damaged).toISOString()
      }
      const created = await api.createDamagedReport(payload)
      setLast(created)
      setForm({
        part_number: '',
        plate_id: '',
        color: '',
        damage_type: 'Damaged',
        reason: '',
        comment: '',
        datetime_damaged: new Date().toISOString().slice(0,16),
      })
      await loadReports(query)
    } catch (e) {
      setError('Failed to save. Check required fields.')
    }
  }

  const search = async (e) => {
    e.preventDefault()
    await loadReports(query)
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-xl font-semibold mb-4">Report Damaged Flexo Plate</h1>
        <form onSubmit={submit} className="grid sm:grid-cols-2 gap-4 bg-white p-4 rounded shadow">
          <div>
            <label className="text-sm">Part Number</label>
            <input className="w-full border rounded p-2" value={form.part_number} onChange={e=>update('part_number', e.target.value)} placeholder="e.g., 190-22238-01" required/>
          </div>
          <div>
            <label className="text-sm">Plate ID</label>
            <input className="w-full border rounded p-2" value={form.plate_id} onChange={e=>update('plate_id', e.target.value)} placeholder="e.g., PLA9853" required/>
          </div>
          <div>
            <label className="text-sm">Color</label>
            <input className="w-full border rounded p-2" value={form.color} onChange={e=>update('color', e.target.value)} placeholder="e.g., P185" required/>
          </div>
          <div>
            <label className="text-sm">Damage Type</label>
            <select className="w-full border rounded p-2" value={form.damage_type} onChange={e=>update('damage_type', e.target.value)}>
              <option>Damaged</option>
              <option>Process Error</option>
            </select>
          </div>
          <div>
            <label className="text-sm">Reason</label>
            <select className="w-full border rounded p-2" value={form.reason} onChange={e=>update('reason', e.target.value)} required>
              <option value="">Select...</option>
              {reasons.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm">Date & Time Damaged</label>
            <input type="datetime-local" className="w-full border rounded p-2" value={form.datetime_damaged} onChange={e=>update('datetime_damaged', e.target.value)} required/>
          </div>
          <div className="sm:col-span-2">
            <label className="text-sm">Comment</label>
            <textarea className="w-full border rounded p-2" value={form.comment} onChange={e=>update('comment', e.target.value)} placeholder="Optional details..."/>
          </div>
          <div className="sm:col-span-2 flex items-center justify-between">
            <div className="text-sm text-gray-600">Operator Reporting: <strong>{user.name}</strong></div>
            <button className="px-4 py-2 rounded bg-blue-600 text-white hover:bg-blue-700">Submit Report</button>
          </div>
        </form>

        {last && (
          <div className="mt-4 bg-green-50 border border-green-200 text-green-800 p-3 rounded">
            Saved report #{last.id} for Plate <strong>{last.plate_id}</strong> ({last.part_number}).
          </div>
        )}
      </div>

      <div>
        <div className="flex items-end justify-between gap-3 mb-2">
          <h2 className="text-lg font-semibold">Damaged Plates (Reference)</h2>
          <form onSubmit={search} className="flex gap-2">
            <input className="border rounded p-2" placeholder="Search part #, plate id, color" value={query} onChange={e=>setQuery(e.target.value)} />
            <button className="px-3 py-2 rounded bg-gray-800 text-white">Search</button>
          </form>
        </div>

        <div className="overflow-auto">
          <table className="min-w-full bg-white shadow rounded">
            <thead>
              <tr className="text-left text-sm">
                <th className="p-2">Part Number</th>
                <th className="p-2">Plate ID</th>
                <th className="p-2">Color</th>
                <th className="p-2">Damage Type</th>
                <th className="p-2">Reason</th>
                <th className="p-2">Date & Time Damaged</th>
                <th className="p-2">Operator</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {reports.map(r => (
                <tr key={r.id} className="text-sm">
                  <td className="p-2">{r.part_number}</td>
                  <td className="p-2">{r.plate_id}</td>
                  <td className="p-2">{r.color}</td>
                  <td className="p-2">{r.damage_type}</td>
                  <td className="p-2">{r.reason || '-'}</td>
                  <td className="p-2">{new Date(r.datetime_damaged).toLocaleString()}</td>
                  <td className="p-2">{r.operator_name}</td>
                </tr>
              ))}
              {reports.length === 0 && (
                <tr><td colSpan="7" className="p-2 text-sm text-gray-500">{loading ? 'Loading…' : 'No reports found.'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
