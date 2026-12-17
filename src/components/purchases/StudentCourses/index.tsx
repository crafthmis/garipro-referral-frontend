'use client';

import React, { useState } from 'react';
import { getLicenceCategories } from '@/api/lovService';
import { getMyPurchases } from '@/api/purchaseService';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import PageShell from '@/components/PageShell';
import BuyDialog from '@/components/purchases/BuyDialog';
import CategoryCards from '@/components/purchases/CategoryCards';
import MyPurchases from '@/components/purchases/MyPurchases';
import siteConfig from '@/config/siteConfig';
import { useAsyncData } from '@/hooks/useAsyncData';

interface Category {
  code: string;
  label: string;
}

/** The student's "Buy a category" screen: the categories, the buy dialog and the purchase list. */
const StudentCourses = () => {
  const categories = useAsyncData(() => getLicenceCategories(), []);
  const purchases = useAsyncData(() => getMyPurchases(), []);
  const [selected, setSelected] = useState<Category | null>(null);

  const list = purchases.data?.purchases ?? [];

  return (
    <PageShell title="Buy a category" subtitle="Pay with M-Pesa for each licence category you need.">
      <Panel title="Licence categories">
        <p>{`KES ${siteConfig.studentPriceKes.toLocaleString()} per category, VAT included`}</p>
        {categories.error && <Notice tone="error">The categories could not be loaded. Try again in a moment.</Notice>}
        <CategoryCards
          categories={(categories.data ?? []).map((c) => ({ code: c.code, label: c.name }))}
          purchases={list}
          isLoading={categories.isLoading || purchases.isLoading}
          onBuy={setSelected}
        />
      </Panel>
      <Panel title="My purchases">
        {purchases.error && <Notice tone="error">Your purchases could not be loaded. Try again in a moment.</Notice>}
        <MyPurchases purchases={list} isLoading={purchases.isLoading} />
      </Panel>
      {selected && <BuyDialog key={selected.code} category={selected} onClose={() => setSelected(null)} onFinished={purchases.reload} />}
    </PageShell>
  );
};

export default StudentCourses;
