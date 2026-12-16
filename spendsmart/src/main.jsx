import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import App from './App'
import { StoreProvider } from './context/Store'
import './index.css'
// The hosted preview runs inside a sandboxed frame, so it uses in-memory routing.
const Router = import.meta.env.VITE_PREVIEW ? MemoryRouter : BrowserRouter
createRoot(document.getElementById('root')).render(<Router><StoreProvider><App /></StoreProvider></Router>)
