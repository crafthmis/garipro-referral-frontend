import React, { useLayoutEffect, useRef, useState } from 'react';
import Pagination from '@/components/common/Pagination/Pagination';
import styles from './DataTable.module.css';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  render?: (row: T) => React.ReactNode;
  /** Hidden while the table does not fit its container, for columns that can go when space is short. */
  lowPriority?: boolean;
  /** Pinned to the right edge while the table scrolls sideways, so the actions stay reachable. */
  stickyEnd?: boolean;
  /** Renders this column's body cells as row headers (th scope="row") so screen readers announce the row. */
  rowHeader?: boolean;
  /** The header becomes a button that calls onSortChange(key); the table does not sort, the caller does. */
  sortable?: boolean;
}

export interface DataTableSort {
  key: string;
  direction: 'asc' | 'desc';
}

export interface DataTablePagination {
  currentPage: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  /** When provided (alongside pageSizeOptions), renders a page-size selector next to Pagination. */
  onItemsPerPageChange?: (size: number) => void;
  /** Choices for the page-size selector. Defaults to [10, 25, 50, 100]. */
  pageSizeOptions?: number[];
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey: (row: T) => string | number;
  isLoading?: boolean;
  emptyMessage?: string;
  /** When provided, renders a Pagination control below the table. */
  pagination?: DataTablePagination;
  /** Optional per-row className, e.g. to dim an inactive record. */
  rowClassName?: (row: T) => string | undefined;
  /** Tighter horizontal cell padding, for tables with many columns. */
  dense?: boolean;
  /** Accessible table caption, visually hidden. */
  caption?: string;
  /** aria-label for the table when no caption is given. */
  ariaLabel?: string;
  /** The column the caller has sorted by; sets aria-sort on its header. */
  sort?: DataTableSort;
  /** Called with the column key when a sortable header is pressed. */
  onSortChange?: (key: string) => void;
  /** One closing row (a total): cell content by column key. */
  footer?: Partial<Record<string, React.ReactNode>>;
  /** Makes a row clickable with the mouse; give the row a real control too, for the keyboard. */
  onRowClick?: (row: T) => void;
  /** Marks the row as the picked one (gold edge). */
  isRowSelected?: (row: T) => boolean;
}

function alignClass(align?: 'left' | 'right' | 'center'): string | undefined {
  if (align === 'right') return styles.alignRight;
  if (align === 'center') return styles.alignCenter;
  return undefined;
}

function cellClass<T>(col: DataTableColumn<T>): string | undefined {
  const names = [
    alignClass(col.align),
    col.lowPriority ? styles.lowPriority : undefined,
    col.stickyEnd ? styles.stickyEnd : undefined,
  ].filter(Boolean);
  return names.length ? names.join(' ') : undefined;
}

export default function DataTable<T>({
  columns,
  data,
  rowKey,
  isLoading = false,
  emptyMessage = 'No records found.',
  pagination,
  rowClassName,
  dense = false,
  caption,
  ariaLabel,
  sort,
  onSortChange,
  footer,
  onRowClick,
  isRowSelected,
}: DataTableProps<T>) {
  // Only tables that opt in (a lowPriority or stickyEnd column) are measured; every other table renders as before.
  const usesFit = columns.some((col) => col.lowPriority || col.stickyEnd);
  const hasLowPriority = columns.some((col) => col.lowPriority);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const hideLowRef = useRef(false);
  const neededWidthRef = useRef(0);
  const [scrollable, setScrollable] = useState(false);
  const [hideLow, setHideLow] = useState(false);

  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    if (!usesFit || !wrapper) return;
    const table = wrapper.querySelector('table');

    const measure = () => {
      const overflows = wrapper.scrollWidth > wrapper.clientWidth + 1;
      if (hasLowPriority) {
        // Hide low-priority columns once the table no longer fits, remembering the width it needed,
        // and show them again only when that width fits, so the columns do not flicker on and off.
        if (!hideLowRef.current && overflows) {
          neededWidthRef.current = wrapper.scrollWidth;
          hideLowRef.current = true;
          setHideLow(true);
          return;
        }
        if (hideLowRef.current && wrapper.clientWidth >= neededWidthRef.current) {
          // The full table fits again. Its width can stay the same (100% of the wrapper), so the
          // observer may not fire again: clear the pinned state here as well.
          hideLowRef.current = false;
          setHideLow(false);
          setScrollable(false);
          return;
        }
      }
      setScrollable(overflows);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrapper);
    if (table) observer.observe(table);
    return () => observer.disconnect();
  }, [usesFit, hasLowPriority]);

  const wrapperClass = [styles.tableWrapper, scrollable && styles.scrollable, hideLow && styles.hideLow]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={wrapperClass} ref={usesFit ? wrapperRef : undefined}>
      <table className={dense ? `${styles.table} ${styles.dense}` : styles.table} aria-label={ariaLabel}>
        {caption && <caption className={styles.srOnly}>{caption}</caption>}
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                className={cellClass(col)}
                aria-sort={col.sortable ? (sort?.key === col.key ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none') : undefined}
              >
                {col.sortable ? (
                  <button type="button" className={styles.sortButton} onClick={() => onSortChange?.(col.key)}>
                    {col.header}
                    {sort?.key === col.key && <span aria-hidden="true">{sort.direction === 'asc' ? ' ▲' : ' ▼'}</span>}
                  </button>
                ) : (
                  col.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            <tr>
              <td colSpan={columns.length} className={styles.statusCell}>
                Loading…
              </td>
            </tr>
          ) : data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className={styles.statusCell}>
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row) => (
              <tr
                key={rowKey(row)}
                className={[rowClassName?.(row), onRowClick ? styles.clickable : undefined, isRowSelected?.(row) ? styles.selected : undefined].filter(Boolean).join(' ') || undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((col) => {
                  const content = col.render ? col.render(row) : String((row as Record<string, unknown>)[col.key] ?? '');
                  return col.rowHeader ? (
                    <th key={col.key} scope="row" className={[styles.rowHeader, cellClass(col)].filter(Boolean).join(' ')}>
                      {content}
                    </th>
                  ) : (
                    <td key={col.key} className={cellClass(col)}>
                      {content}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
        {footer && (
          <tfoot>
            <tr>
              {columns.map((col) => (
                <td key={col.key} className={cellClass(col)}>
                  {footer[col.key]}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>

      {pagination && pagination.totalItems > 0 && (
        <div className={styles.paginationWrap}>
          {pagination.onItemsPerPageChange && (
            <label className={styles.pageSizeField}>
              Rows per page
              <select
                value={pagination.itemsPerPage}
                onChange={(e) => pagination.onItemsPerPageChange!(Number(e.target.value))}
              >
                {(pagination.pageSizeOptions ?? [10, 25, 50, 100]).map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Pagination
            currentPage={pagination.currentPage}
            totalItems={pagination.totalItems}
            itemsPerPage={pagination.itemsPerPage}
            onPageChange={pagination.onPageChange}
          />
        </div>
      )}
    </div>
  );
}
