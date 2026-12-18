import type { WhtScheduleLine } from '@/types/payout';

const _cell = (value: string): string => (/[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

const _money = (value: number): string => (Number.isFinite(value) ? value.toFixed(2) : '0.00');

/** The withholding schedule as a CSV for the iTax return: KRA PIN, Gross, WHT, Net; CRLF line endings. */
export const whtScheduleCsv = (schedule: WhtScheduleLine[]): string => {
  const rows = [['KRA PIN', 'Gross', 'WHT', 'Net']];
  for (const line of schedule) {
    rows.push([line.kra_pin, _money(line.gross_amount), _money(line.wht_amount), _money(line.net_amount)]);
  }
  return rows.map((row) => row.map(_cell).join(',')).join('\r\n') + '\r\n';
};

/** The download name for a batch's schedule, e.g. wht-schedule-2026-12-25.csv. */
export const whtCsvFileName = (whtDueDate: string): string => {
  const day = (whtDueDate ?? '').slice(0, 10).replace(/[^0-9-]/g, '');
  return day ? `wht-schedule-${day}.csv` : 'wht-schedule.csv';
};
