import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { Transaction, TxType } from './types'

interface TransactionModalState {
  open: boolean
  transaction: Transaction | null
  type: TxType
}

interface UIContextValue {
  searchOpen: boolean
  openSearch: () => void
  closeSearch: () => void
  transactionModal: TransactionModalState
  openTransaction: (transaction?: Transaction, type?: TxType) => void
  closeTransaction: () => void
}

const UIContext = createContext<UIContextValue | null>(null)

export function UIProvider({ children }: { children: ReactNode }) {
  const [searchOpen, setSearchOpen] = useState(false)
  const [transactionModal, setTransactionModal] = useState<TransactionModalState>({
    open: false,
    transaction: null,
    type: 'expense',
  })

  const openSearch = useCallback(() => setSearchOpen(true), [])
  const closeSearch = useCallback(() => setSearchOpen(false), [])

  const openTransaction = useCallback((transaction?: Transaction, type?: TxType) => {
    setTransactionModal({
      open: true,
      transaction: transaction ?? null,
      type: type ?? transaction?.type ?? 'expense',
    })
  }, [])

  const closeTransaction = useCallback(() => {
    setTransactionModal((current) => ({ ...current, open: false }))
  }, [])

  const value = useMemo(
    () => ({
      searchOpen,
      openSearch,
      closeSearch,
      transactionModal,
      openTransaction,
      closeTransaction,
    }),
    [searchOpen, openSearch, closeSearch, transactionModal, openTransaction, closeTransaction],
  )

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>
}

export function useUI() {
  const context = useContext(UIContext)
  if (!context) throw new Error('useUI must be used inside UIProvider')
  return context
}
