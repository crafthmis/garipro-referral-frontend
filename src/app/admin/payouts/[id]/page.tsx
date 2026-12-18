'use client';

import { useParams } from 'next/navigation';
import NotFound from '@/components/common/NotFound/NotFound';
import BatchDetail from '@/components/payouts/BatchDetail';

export default function AdminPayoutBatchPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  if (!Number.isInteger(id) || id <= 0) return <NotFound title="Batch not found" description="That payout batch does not exist." />;
  return <BatchDetail batchId={id} />;
}
