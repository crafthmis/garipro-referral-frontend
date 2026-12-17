'use client';

import React, { useState } from 'react';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import styles from '../login.module.css';

interface IdentifierStepProps {
  onSubmit: (identifier: string) => Promise<void>;
  isLoading: boolean;
  /** Seconds the visitor still has to wait before another code can be asked for (rate limit). */
  waitSeconds: number;
  serverError?: string;
}

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;
const PHONE_PATTERN = /^\+?[0-9\s-]{9,15}$/;

const IdentifierStep = ({ onSubmit, isLoading, waitSeconds, serverError }: IdentifierStepProps) => {
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = identifier.trim();
    if (!value) {
      setError('Enter your email address or phone number.');
      return;
    }
    if (!EMAIL_PATTERN.test(value) && !PHONE_PATTERN.test(value)) {
      setError('Enter a valid email address or phone number.');
      return;
    }
    setError('');
    await onSubmit(value);
  };

  return (
    <form onSubmit={handleSubmit}>
      <Input
        label="Email or phone number"
        id="identifier"
        name="identifier"
        type="text"
        placeholder="you@example.com or 0712 345 678"
        value={identifier}
        onChange={(e) => setIdentifier(e.target.value)}
        error={error || serverError || ''}
        autoComplete="username"
      />
      <Button type="submit" isLoading={isLoading} disabled={waitSeconds > 0} className={styles.submitSpacing}>
        {waitSeconds > 0 ? `Try again in ${waitSeconds}s` : 'Send sign-in code'}
      </Button>
      <p className={styles.hint}>We will send a 6-digit code to sign you in.</p>
    </form>
  );
};

export default IdentifierStep;
