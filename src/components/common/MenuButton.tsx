'use client';

import React from 'react';
import { Menu, X } from 'lucide-react';
import Button from '@/components/common/Form/Button';
import styles from './MenuButton.module.css';

interface MenuButtonProps {
  onClick: () => void;
  /** Sidebar open state. When true, the button shows an X (close) icon. */
  isOpen?: boolean;
}

const MenuButton: React.FC<MenuButtonProps> = ({ onClick, isOpen = false }) => (
  <Button
    variant="secondary"
    size="icon"
    fullWidth={false}
    className={styles.menuButton}
    onClick={onClick}
    aria-label={isOpen ? 'Close menu' : 'Open menu'}
    aria-expanded={isOpen}
  >
    {isOpen ? <X size={20} /> : <Menu size={20} />}
  </Button>
);

export default MenuButton;
