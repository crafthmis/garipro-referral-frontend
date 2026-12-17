'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ROLE_HOME, toAppRole } from '@/components/SideBar/menuItems';
import { useAuth } from '@/contexts/AuthContext';

/** The root address has no page of its own: it sends the signed-in user to their role's home. */
const HomeRedirect = () => {
  const { user } = useAuth();
  const router = useRouter();
  const role = toAppRole(user?.role);

  useEffect(() => {
    if (role) router.replace(ROLE_HOME[role]);
  }, [role, router]);

  return null;
};

export default HomeRedirect;
