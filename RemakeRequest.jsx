import React, { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { api } from '../api'

export default function RemakeRequest() {
  const { user } = useOutletContext()
  const [query, setQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [requests, setRequests] = useState([])
  const [message, setMessage] = useState('')

  const doSearch = async (e) => {
    e?.preventDefault()
    const items = await api.listDamagedReports(query)
    setSearchResults(items)
  }

  const loadRequests = async () => {
    const items = await api.listRemakeRequests()
    setRequests(items)
  }

  useEffect(() => { loadRequests() }, [])

  const requestRemake = async (dr) => {
    setMessage('')
    const created = await api.requestRemake({ damaged_report_id: dr.id })
    setMessage(`Remake request #${created.id} created for Plate ${created.plate_id}`)
    await loadRequests()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold mb-2">Request a Remake</h1>
        <form onSubmit={doSearch} className="flex gap-2">
          <input className="border rounded p-2 flex-1" placeholder="Search damaged plates by part number, plate id, or color" value={query} onChange={e=>setQuery(e.target.value)} />
          <button className="px-3 py-2 rounded bg-blue-600 text-white">Search</button>
        </form>
        <div className="mt-3 bg-white rounded shadow divide-y">
          {searchResults.map(dr => (
            <div key={dr.id} className="p-3 flex items-center justify-between">
              <div className="text-sm">
                <div><strong>{dr.plate_id}</strong> • {dr.part_number} • {dr.color}</div>
                <div className="text-gray-600">Damaged: {new Date(dr.datetime_damaged).toLocaleString()} • by {dr.operator_name}</div>
              </div>
              <button onClick={()=>requestRemake(dr)} className="px-3 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-700">Request Remake</button>
            </div>
          ))}
          {searchResults.length === 0 && <div className="p-3 text-sm text-gray-500">No results yet. Try a search.</div>}
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-2">Remake Requests</h2>
        {message && <div className="mb-2 text-green-700 bg-green-50 border border-green-200 rounded p-2">{message}</div>}
        <div className="overflow-auto">
          <table className="min-w-full bg-white shadow rounded">
            <thead>
              <tr className="text-left text-sm">
                <th className="p-2">Part Number</th>
                <th className="p-2">Plate ID</th>
                <th className="p-2">Color</th>
                <th className="p-2">Status</th>
                <th className="p-2">Date & Time Requested</th>
                <th className="p-2">Operator</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {requests.map(r => (
                <tr key={r.id} className="text-sm">
                  <td className="p-2">{r.part_number}</td>
                  <td className="p-2">{r.plate_id}</td>
                  <td className="p-2">{r.color}</td>
                  <td className="p-2">{r.status}</td>
                  <td className="p-2">{new Date(r.requested_at).toLocaleString()}</td>
                  <td className="p-2">{r.requested_by_name}</td>
                </tr>
              ))}
              {requests.length === 0 && (
                <tr><td colSpan="6" className="p-2 text-sm text-gray-500">No remake requests yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
