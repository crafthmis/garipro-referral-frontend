import { ClipboardList, CreditCard } from 'lucide-react';
import DashboardTiles from '@/components/Dashboard';
import PageShell from '@/components/PageShell';

export default function StudentDashboardPage() {
  return (
    <PageShell title="My courses" subtitle="Practise for your licence and pay for your lessons.">
      <DashboardTiles
        heading="Quick actions"
        tiles={[
          { title: 'Practice tests', description: 'Answer questions and see how you score.', href: '/student/tests', icon: ClipboardList },
          { title: 'Payments', description: 'Pay with M-Pesa and see your payments.', href: '/student/payments', icon: CreditCard },
        ]}
      />
    </PageShell>
  );
}
