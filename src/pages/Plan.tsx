import { useSearchParams } from 'react-router-dom'

import { planSections, resolvePlanSection } from '@/lib/plan'
import Budgets from './Budgets'
import Savings from './Savings'
import Categories from './Categories'

/**
 * Plan — Budgets, Savings, and Categories folded into one page. The active
 * section comes from `?tab=` (the nav's Plan switcher drives it); old routes
 * (/budgets, /savings, /categories) redirect here.
 */
export default function Plan() {
  const [params] = useSearchParams()
  const tab = resolvePlanSection(params.get('tab'))
  const section = planSections.find((item) => item.value === tab) ?? planSections[0]

  return (
    <div className="mx-auto w-full max-w-[1500px] [animation:page-in_0.24s_ease_both] px-[18px] pt-[18px] pb-14 min-[761px]:px-[30px] min-[761px]:pt-5 min-[761px]:pb-[72px] min-[901px]:pt-[28px] min-[1281px]:px-9 min-[1281px]:pt-[30px] min-[1281px]:pb-20">
      <span className="sr-only">{section.label} — Plan</span>
      {tab === 'budgets' && <Budgets />}
      {tab === 'savings' && <Savings />}
      {tab === 'categories' && <Categories />}
    </div>
  )
}
