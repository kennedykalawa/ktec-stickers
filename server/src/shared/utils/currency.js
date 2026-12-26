export function formatKes(amount) {
  const value = Number(amount || 0);
  return `KES ${value.toLocaleString('en-KE', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}
