// Formats a number as Indian Rupee using the en-IN locale.
// ₹1,00,000 — note the Indian numbering system (lakh, crore).
export function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
