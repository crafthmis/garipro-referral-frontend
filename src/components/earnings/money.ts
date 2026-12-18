/** KES with two decimals and thousands separators; a negative amount (a clawback) keeps its minus sign. */
export const formatKes = (value: number | null | undefined): string => {
  if (value === null || value === undefined || Number.isNaN(value)) return '-';
  return `KES ${value.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};
