import { useEffect, useRef } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { UIProvider, useUI } from '../ui'
import { TopNav } from './TopNav'
import { SearchDialog } from './SearchDialog'
import { TransactionModal } from './TransactionModal'
import { Toast } from './Toast'
import { useApp } from '../store'

export function AppShell() {
  return (
    <UIProvider>
      <Shell />
    </UIProvider>
  )
}

function Shell() {
  const location = useLocation()
  const navigate = useNavigate()
  const { openSearch } = useUI()
  const {
    state: { settings },
  } = useApp()
  const startApplied = useRef(false)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [location.pathname])

  useEffect(() => {
    if (startApplied.current) return
    startApplied.current = true
    if (settings.startPage === 'transactions' && location.pathname === '/') {
      navigate('/transactions', { replace: true })
    }
    // This only applies to a fresh app load, not later navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        openSearch()
      }
    }
    window.addEventListener('keydown', handleShortcut)
    return () => window.removeEventListener('keydown', handleShortcut)
  }, [openSearch])

  return (
    <>
      <a
        className="sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[200] focus:h-auto focus:w-auto focus:rounded-[10px] focus:bg-primary focus:px-3 focus:py-2 focus:text-xs focus:text-primary-foreground"
        href="#main"
      >
        Skip to content
      </a>

      <TopNav />

      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>

      <SearchDialog />
      <TransactionModal />
      <Toast />
    </>
  )
}
