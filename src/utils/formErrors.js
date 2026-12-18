// First validation error for forms: a missing choice is reported before the amount.
const badAmount = (amount) => !amount || !(+amount > 0)

export function paymentError({ direction, customer, supplier, amount }) {
  if (direction === 'in' && !customer) return 'Select a customer.'
  if (direction === 'out' && !supplier) return 'Select a supplier.'
  if (badAmount(amount)) return 'Enter a valid amount.'
  return null
}

export function expenseError({ category, amount }) {
  if (!category) return 'Select a category.'
  if (badAmount(amount)) return 'Enter a valid amount.'
  return null
}
