export const planSections = [
  { value: 'budgets', label: 'Budgets', description: 'Monthly spending limits' },
  { value: 'savings', label: 'Savings', description: 'Goals & emergency funds' },
  { value: 'categories', label: 'Categories', description: 'Organize labels & icons' },
] as const

export type PlanSection = (typeof planSections)[number]['value']

export function resolvePlanSection(tab: string | null | undefined): PlanSection {
  return planSections.some((section) => section.value === tab) ? (tab as PlanSection) : 'budgets'
}
