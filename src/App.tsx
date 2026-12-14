import { Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/AppShell'
import Dashboard from './pages/Dashboard'
import Transactions from './pages/Transactions'
import Plan from './pages/Plan'
import Analytics from './pages/Analytics'
import Accounts from './pages/Accounts'
import Settings from './pages/Settings'
import ComponentShowcase from './pages/ComponentShowcase'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Dashboard />} />
        <Route path="transactions" element={<Transactions />} />
        <Route path="plan" element={<Plan />} />
        {/* Folded into Plan — keep old URLs working */}
        <Route path="budgets" element={<Navigate to="/plan?tab=budgets" replace />} />
        <Route path="savings" element={<Navigate to="/plan?tab=savings" replace />} />
        <Route path="categories" element={<Navigate to="/plan?tab=categories" replace />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="accounts" element={<Accounts />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
      {/* Style guide for the Tailwind component library (src/components/ui) */}
      <Route path="components" element={<ComponentShowcase />} />
    </Routes>
  )
}
