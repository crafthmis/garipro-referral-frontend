'use client';

import React from 'react';
import { Clock } from 'lucide-react';
import styles from './ComingSoon.module.css';

interface ComingSoonProps {
  title: string;
  description?: string;
}

const ComingSoon: React.FC<ComingSoonProps> = ({ 
  title, 
  description = "We're working hard to bring you this feature. Please check back soon!" 
}) => {
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.iconWrap}>
          <Clock className={styles.icon} />
        </div>
        <h1 className={styles.title}>{title}</h1>
        <p className={styles.description}>{description}</p>
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Coming Soon</h2>
          <p className={styles.cardText}>
            We're currently developing this section of our platform.
            <br />
            Thank you for your patience!
          </p>
        </div>
      </div>
    </div>
  );
};

export default ComingSoon; 