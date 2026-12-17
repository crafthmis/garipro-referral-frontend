import React from 'react';
import Button from '@/components/common/Form/Button';
import StatusPill from '@/components/common/Form/StatusPill';
import type { Purchase } from '@/types/purchase';
import styles from './CategoryCards.module.css';

interface CategoryItem {
  code: string;
  label: string;
}

interface CategoryCardsProps {
  categories: CategoryItem[];
  purchases: Purchase[];
  isLoading: boolean;
  onBuy: (category: CategoryItem) => void;
}

/** One card per licence category; the state comes from the student's purchases (a failed one does not block). */
const CategoryCards = ({ categories, purchases, isLoading, onBuy }: CategoryCardsProps) => {
  if (isLoading) return <p className={styles.empty}>Loading...</p>;
  if (categories.length === 0) return <p className={styles.empty}>No categories are available yet.</p>;

  return (
    <ul className={styles.grid}>
      {categories.map((category) => {
        const mine = purchases.filter((p) => p.category_code === category.code);
        const isPaid = mine.some((p) => p.status === 'paid');
        const isPending = !isPaid && mine.some((p) => p.status === 'pending');
        return (
          <li key={category.code} className={styles.card}>
            <h3 className={styles.label}>{category.label}</h3>
            {isPaid && <StatusPill text="Paid" variant="success" />}
            {isPending && (
              <>
                <StatusPill text="Pending" variant="warning" />
                <p className={styles.hint}>A payment is waiting. Check My purchases below.</p>
              </>
            )}
            {!isPaid && !isPending && (
              <Button type="button" fullWidth={false} onClick={() => onBuy(category)}>
                Buy
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default CategoryCards;
