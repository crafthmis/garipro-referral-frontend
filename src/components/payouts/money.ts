/** An amount as KES with two decimals, e.g. KES 1,250.00. */
export const kes = (value: number | null | undefined): string =>
  `KES ${(Number.isFinite(value) ? (value as number) : 0).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
