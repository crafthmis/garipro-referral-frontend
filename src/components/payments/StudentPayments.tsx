'use client';

import React from 'react';
import { getMyPayments } from '@/api/paymentService';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import PageShell from '@/components/PageShell';
import PaymentsTable from '@/components/payments/PaymentsTable';
import MpesaPayForm from '@/components/payments/MpesaPayForm';
import { useAsyncData } from '@/hooks/useAsyncData';

const StudentPayments = () => {
  const { data, isLoading, error, reload } = useAsyncData(() => getMyPayments({ limit: 50 }), []);

  return (
    <PageShell title="Payments" subtitle="Pay with M-Pesa and see your payment history.">
      <Panel title="Pay with M-Pesa">
        <MpesaPayForm onFinished={reload} />
      </Panel>
      <Panel title="My payments">
        {error && <Notice tone="error">Your payments could not be loaded. Try again in a moment.</Notice>}
        <PaymentsTable payments={data?.payments ?? []} isLoading={isLoading} />
      </Panel>
    </PageShell>
  );
};

export default StudentPayments;
