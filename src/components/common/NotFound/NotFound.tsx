'use client';

import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { buttonClassName } from '@/components/common/Form/Button';
import NavigationLink from '@/components/NavigationLink';
import styles from './NotFound.module.css';

interface NotFoundProps {
  title?: string;
  description?: string;
  showButton?: boolean;
}

const NotFound: React.FC<NotFoundProps> = ({
  title = '404 - Page Not Found',
  description = 'Oops! The page you are looking for does not exist or has been moved.',
  showButton = true,
}) => {
  return (
    <div className={styles.page}>
      <AlertTriangle className={styles.icon} size={56} />
      <h1 className={styles.title}>{title}</h1>
      <p className={styles.description}>{description}</p>
      {showButton && (
        <NavigationLink href="/" className={buttonClassName({ fullWidth: false })}>
          Go Back Home
        </NavigationLink>
      )}
    </div>
  );
};

export default NotFound;
