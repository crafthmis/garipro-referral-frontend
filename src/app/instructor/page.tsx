import { Mail, Users } from 'lucide-react';
import DashboardTiles from '@/components/Dashboard';
import PageShell from '@/components/PageShell';

export default function InstructorDashboardPage() {
  return (
    <PageShell title="Instructor dashboard" subtitle="Your students and invitations.">
      <DashboardTiles
        heading="Quick actions"
        tiles={[
          { title: 'Invites', description: 'Invite students to learn with you.', href: '/instructor/invites', icon: Mail, isComingSoon: true },
          { title: 'My students', description: 'See how your students are doing.', href: '/instructor', icon: Users, isComingSoon: true },
        ]}
      />
    </PageShell>
  );
}
