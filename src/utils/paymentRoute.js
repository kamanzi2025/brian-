// How other screens open Record Payment, and how Record Payment reads that.
export const PAYMENT_ROUTE = '/payments/new'

/** Navigation target for "pay this supplier" (from a purchase or a supplier page). */
export function supplierPaymentTarget(supplierId) {
  return { to: PAYMENT_ROUTE, options: { state: { direction: 'out', supplierId: supplierId ?? null } } }
}

/** Initial Record Payment setup from the router state. Plain entry = received from customer. */
export function initialPayment(state) {
  const supplierId = state?.supplierId ?? null
  const direction = state?.direction === 'out' || supplierId ? 'out' : 'in'
  return { direction, supplierId: direction === 'out' ? supplierId : null }
}
