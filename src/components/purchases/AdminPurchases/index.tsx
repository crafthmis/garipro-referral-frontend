'use client';

import React, { useEffect, useState } from 'react';
import { getLicenceCategories } from '@/api/lovService';
import { getPurchases } from '@/api/purchaseService';
import Button from '@/components/common/Form/Button';
import Select from '@/components/common/Form/Select';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import PageShell from '@/components/PageShell';
import RefundDialog from '@/components/purchases/RefundDialog';
import PurchasesTable from '@/components/purchases/PurchasesTable';
import { useAsyncData } from '@/hooks/useAsyncData';
import type { Purchase, PurchaseStatus } from '@/types/purchase';
import styles from './AdminPurchases.module.css';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'failed', label: 'Failed' },
  { value: 'refunded', label: 'Refunded' },
];

const PAGE_SIZE = 25;

const AdminPurchases = () => {
  const [status, setStatus] = useState('');
  const [category, setCategory] = useState('');
  const [offset, setOffset] = useState(0);
  const [refunding, setRefunding] = useState<Purchase | null>(null);
  const [categoryOptions, setCategoryOptions] = useState([{ value: '', label: 'All categories' }]);

  useEffect(() => {
    getLicenceCategories()
      .then((values) => setCategoryOptions([{ value: '', label: 'All categories' }, ...values.map((v) => ({ value: v.code, label: v.name }))]))
      .catch((err: unknown) => console.error('[AdminPurchases] Categories failed:', err));
  }, []);

  const { data, isLoading, error, reload } = useAsyncData(
    () =>
      getPurchases({
        status: status === '' ? undefined : (status as PurchaseStatus),
        category_code: category === '' ? undefined : category,
        limit: PAGE_SIZE,
        offset,
      }),
    [status, category, offset],
  );

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setStatus(e.target.value);
    setOffset(0);
  };

  const handleCategoryChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCategory(e.target.value);
    setOffset(0);
  };

  const hasNext = data !== null && data.count === PAGE_SIZE;

  return (
    <PageShell title="Purchases" subtitle="Every licence category purchase made by students.">
      <Panel>
        <div className={styles.filters}>
          <Select label="Status" name="status" value={status} options={STATUS_OPTIONS} onChange={handleStatusChange} />
          <Select label="Category" name="category" value={category} options={categoryOptions} onChange={handleCategoryChange} />
        </div>
        {error && <Notice tone="error">Purchases could not be loaded. Try again in a moment.</Notice>}
        <PurchasesTable
          purchases={data?.purchases ?? []}
          isLoading={isLoading}
          renderActions={(p) =>
            p.status === 'paid' ? (
              <Button variant="danger" size="xsText" fullWidth={false} aria-label={`Refund purchase #${p.purchase_id}`} onClick={() => setRefunding(p)}>
                Refund
              </Button>
            ) : null
          }
        />
        <div className={styles.paging}>
          <Button variant="secondary" size="sm" fullWidth={false} disabled={offset === 0 || isLoading} onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}>
            Previous
          </Button>
          <Button variant="secondary" size="sm" fullWidth={false} disabled={!hasNext || isLoading} onClick={() => setOffset(offset + PAGE_SIZE)}>
            Next
          </Button>
        </div>
      </Panel>
      <RefundDialog key={refunding?.purchase_id ?? 'none'} purchase={refunding} onClose={() => setRefunding(null)} onRefunded={reload} />
    </PageShell>
  );
};

export default AdminPurchases;
