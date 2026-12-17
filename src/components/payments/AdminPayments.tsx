'use client';

import React, { useState } from 'react';
import { getAllPayments } from '@/api/paymentService';
import Pagination from '@/components/common/Pagination/Pagination';
import Select from '@/components/common/Form/Select';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import PageShell from '@/components/PageShell';
import PaymentsTable from '@/components/payments/PaymentsTable';
import { useAsyncData } from '@/hooks/useAsyncData';
import type { MpesaStatus } from '@/types/payment';

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'completed', label: 'Completed' },
  { value: 'pending', label: 'Pending' },
  { value: 'failed', label: 'Failed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const PAGE_SIZE = 25;

const AdminPayments = () => {
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useAsyncData(
    () => getAllPayments({ status: status === '' ? undefined : (status as MpesaStatus), limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
    [status, page],
  );

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setStatus(e.target.value);
    setPage(1);
  };

  return (
    <PageShell title="Payments" subtitle="Every M-Pesa payment made in the referral system.">
      <Panel>
        <Select label="Status" name="status" value={status} options={STATUS_OPTIONS} onChange={handleStatusChange} />
        {error && <Notice tone="error">Payments could not be loaded. Try again in a moment.</Notice>}
        <PaymentsTable payments={data?.payments ?? []} isLoading={isLoading} />
        {data && data.total_count > PAGE_SIZE && (
          <Pagination currentPage={page} totalItems={data.total_count} itemsPerPage={PAGE_SIZE} onPageChange={setPage} />
        )}
      </Panel>
    </PageShell>
  );
};

export default AdminPayments;
