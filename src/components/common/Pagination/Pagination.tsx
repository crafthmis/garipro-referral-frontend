import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import styles from './Pagination.module.css';

interface PaginationProps {
  currentPage: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
}

export default function Pagination({
  currentPage,
  totalItems,
  itemsPerPage,
  onPageChange,
}: PaginationProps) {
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startItem = totalItems === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endItem = Math.min(currentPage * itemsPerPage, totalItems);

  const handlePrevious = () => {
    if (currentPage > 1) {
      onPageChange(currentPage - 1);
    }
  };

  const handleNext = () => {
    if (currentPage < totalPages) {
      onPageChange(currentPage + 1);
    }
  };

  const isPreviousDisabled = currentPage <= 1;
  const isNextDisabled = currentPage >= totalPages || totalItems === 0;

  return (
    <div className={styles.paginationContainer}>
      <button
        onClick={handlePrevious}
        disabled={isPreviousDisabled}
        className={`${styles.navButton} ${isPreviousDisabled ? styles.navButtonDisabled : ''}`}
      >
        <ChevronLeft />
      </button>

      <span className={styles.paginationText}>
        Page <span className={styles.currentPage}>{currentPage}</span> · Showing <span className={styles.paginationNumbers}>{startItem}-{endItem}</span> of <span className={styles.paginationNumbers}>{totalItems}</span>
      </span>

      <button
        onClick={handleNext}
        disabled={isNextDisabled}
        className={`${styles.navButton} ${isNextDisabled ? styles.navButtonDisabled : ''}`}
      >
        <ChevronRight />
      </button>
    </div>
  );
}
