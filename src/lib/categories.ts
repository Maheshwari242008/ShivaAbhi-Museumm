// The ONE place that lists album categories. The dashboard dropdowns and the Gallery buttons both read this.
// To add a category, add a line here. Nothing else needs changing.
export const CATEGORIES = [
  ['festival', 'Festival'],
  ['celebration', 'Celebration'],
  ['shivabhi-wedding', 'Shivabhi-wedding'],
  ['vacation', 'Vacation'],
  ['other', 'Other'],
] as const

export const DEFAULT_CATEGORY = CATEGORIES[0][0]
export const isKnownCategory = (id: string) => CATEGORIES.some(([c]) => c === id)
export const categoryLabel = (id: string) => CATEGORIES.find(([c]) => c === id)?.[1] ?? id