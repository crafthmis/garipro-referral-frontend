'use client';

import React, { ReactNode, useTransition } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useLoading } from '@/contexts/LoadingContext';

export interface NavigationLinkProps {
  href: string;
  children: ReactNode;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
  prefetch?: boolean;
  replace?: boolean;
  'aria-current'?: React.AriaAttributes['aria-current'];
}

const NavigationLink: React.FC<NavigationLinkProps> = ({
  href,
  children,
  className = '',
  onClick,
  prefetch = false,
  replace = false,
  'aria-current': ariaCurrent,
}) => {
  const [isPending, startTransition] = useTransition();
  const router = useRouter();
  const pathname = usePathname();
  const { startNavigation, finishNavigation } = useLoading();

  const isSamePage = (() => {
    if (typeof window !== 'undefined') {
      try {
        const target = new URL(href, window.location.origin);
        return window.location.pathname === target.pathname && window.location.search === target.search;
      } catch {
        return pathname === href;
      }
    }

    return pathname === href;
  })();

  const handleClick = (e: React.MouseEvent) => {
    // Call original onClick if provided
    if (onClick) {
      onClick(e);
    }

    // Don't navigate if it's the same page
    if (isSamePage) {
      e.preventDefault();
      return;
    }

    // Handle navigation with loading state
    e.preventDefault();
    startNavigation();

    startTransition(() => {
      if (replace) {
        router.replace(href);
      } else {
        router.push(href);
      }
    });
  };

  // Listen for navigation completion
  React.useEffect(() => {
    if (!isPending) {
      finishNavigation();
    }
  }, [isPending, finishNavigation]);

  return (
    <Link
      href={href}
      className={className}
      onClick={handleClick}
      prefetch={prefetch}
      aria-current={ariaCurrent}
    >
      {children}
    </Link>
  );
};

export default NavigationLink; 