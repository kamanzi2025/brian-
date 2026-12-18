// Readable names for stored codes (the stored values never change).
const PAYMENT_METHOD_LABELS = {
  cash: 'Cash',
  mobile_money: 'Mobile Money',
  credit: 'Credit',
  alipay: 'AliPay',
  bank: 'Bank Transfer',
}

export function paymentMethodLabel(code) {
  if (!code) return ''
  return PAYMENT_METHOD_LABELS[code] ?? String(code).replace(/_/g, ' ')
}
