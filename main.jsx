import React from 'react'
import ReactDOM from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import Login from './pages/Login.jsx'
import ReportDamage from './pages/ReportDamage.jsx'
import RemakeRequest from './pages/RemakeRequest.jsx'
import SupervisorPortal from './pages/SupervisorPortal.jsx'

const router = createBrowserRouter([
  { path: '/', element: <App />,
    children: [
      { path: '/', element: <ReportDamage /> },
      { path: '/remake', element: <RemakeRequest /> },
      { path: '/supervisor', element: <SupervisorPortal /> },
    ]
  },
  { path: '/login', element: <Login /> }
])

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>,
)
