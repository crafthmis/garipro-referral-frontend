import React, { ReactNode, CSSProperties } from 'react';
import styles from './Card.module.css';

interface CardProps {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  maxWidth?: string | number;
}

const Card = ({ children, className = '', style, maxWidth = '420px' }: CardProps) => {
  const cardStyle: CSSProperties = {
    ...style,
    maxWidth: maxWidth,
  };

  return (
    <div className={`${styles.card} ${className}`} style={cardStyle}>
      {children}
    </div>
  );
};

export default Card; 