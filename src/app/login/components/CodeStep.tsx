'use client';

import React, { useEffect, useRef, useState } from 'react';
import Button from '@/components/common/Form/Button';
import type { ChangeEvent, ClipboardEvent, KeyboardEvent } from 'react';
import styles from './LoginComponents.module.css';

interface CodeStepProps {
  identifier: string;
  onCodeSubmit: (code: string) => Promise<void>;
  onGoBack: () => void;
  onResendCode: () => Promise<void>;
  isLoading: boolean;
  resendCooldown: number;
  /** The server's last answer to a code (wrong code, expired, attempts left), shown under the boxes. */
  serverError?: string;
  /** Bumped by the page when a wrong code was refused, so the boxes empty and a new code can be tried. */
  resetToken: number;
}

const CODE_LENGTH = 6;
const emptyCode = (): string[] => Array<string>(CODE_LENGTH).fill('');

const CodeStep = ({ identifier, onCodeSubmit, onGoBack, onResendCode, isLoading, resendCooldown, serverError, resetToken }: CodeStepProps) => {
  const [code, setCode] = useState<string[]>(emptyCode);
  const [error, setError] = useState('');
  const [isResending, setIsResending] = useState(false);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const lastSubmittedRef = useRef('');
  const onCodeSubmitRef = useRef(onCodeSubmit);
  useEffect(() => {
    onCodeSubmitRef.current = onCodeSubmit;
  }, [onCodeSubmit]);

  // A refused code empties the boxes so the next one can be typed straight away.
  useEffect(() => {
    if (resetToken === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reacts to the page's refusal signal
    setCode(emptyCode());
    lastSubmittedRef.current = '';
    inputsRef.current[0]?.focus();
  }, [resetToken]);

  // Sign in as soon as the sixth digit is in.
  useEffect(() => {
    const fullCode = code.join('');
    if (fullCode.length !== CODE_LENGTH || isLoading || fullCode === lastSubmittedRef.current) return;
    const timer = setTimeout(() => {
      lastSubmittedRef.current = fullCode;
      void onCodeSubmitRef.current(fullCode);
    }, 150);
    return () => clearTimeout(timer);
  }, [code, isLoading]);

  const updateCode = (next: string[]) => {
    setCode(next);
    lastSubmittedRef.current = '';
    if (error) setError('');
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>, index: number) => {
    const value = e.target.value;
    if (!/^[0-9]$/.test(value)) return;
    const next = [...code];
    next[index] = value;
    updateCode(next);
    if (index < CODE_LENGTH - 1) inputsRef.current[index + 1]?.focus();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const next = [...code];
      if (code[index]) {
        next[index] = '';
        updateCode(next);
      } else if (index > 0) {
        next[index - 1] = '';
        updateCode(next);
        inputsRef.current[index - 1]?.focus();
      }
    }
    if (e.key === 'ArrowLeft' && index > 0) inputsRef.current[index - 1]?.focus();
    if (e.key === 'ArrowRight' && index < CODE_LENGTH - 1) inputsRef.current[index + 1]?.focus();
  };

  const handlePaste = (e: ClipboardEvent<HTMLElement>) => {
    e.preventDefault();
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, CODE_LENGTH);
    if (!digits) return;
    const next = emptyCode();
    for (let i = 0; i < digits.length; i++) next[i] = digits[i];
    updateCode(next);
    inputsRef.current[Math.min(digits.length, CODE_LENGTH - 1)]?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fullCode = code.join('');
    if (fullCode.length !== CODE_LENGTH) {
      setError('Please enter the complete 6-digit code.');
      return;
    }
    if (fullCode === lastSubmittedRef.current || isLoading) return;
    lastSubmittedRef.current = fullCode;
    await onCodeSubmit(fullCode);
  };

  const handleResend = async () => {
    if (resendCooldown > 0 || isResending) return;
    setIsResending(true);
    setError('');
    try {
      await onResendCode();
      setCode(emptyCode());
      lastSubmittedRef.current = '';
      inputsRef.current[0]?.focus();
    } finally {
      setIsResending(false);
    }
  };

  const shownError = error || serverError || '';

  return (
    <div>
      <div className={styles.checkEmail}>
        <h2>Enter your code</h2>
        <p>Enter the 6-digit code sent to</p>
        <span>{identifier}</span>
      </div>
      <form onSubmit={handleSubmit}>
        <div className={styles.codeContainer} onPaste={handlePaste}>
          {code.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputsRef.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={1}
              value={digit}
              onChange={(e) => handleInputChange(e, index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className={styles.codeInput}
              aria-label={`Digit ${index + 1} of ${CODE_LENGTH}`}
              autoComplete="one-time-code"
              autoFocus={index === 0}
            />
          ))}
        </div>
        {shownError && <p className={styles.codeError} role="alert">{shownError}</p>}
        <Button type="submit" isLoading={isLoading} className={styles.submitSpacing}>
          Verify code
        </Button>
      </form>
      <div className={styles.noFind}>
        <p>Did not get a code? Check your spam folder or ask for a new one.</p>
        <Button
          variant="secondary"
          size="sm"
          fullWidth={false}
          onClick={handleResend}
          disabled={resendCooldown > 0 || isResending}
          type="button"
        >
          {isResending ? 'Sending...' : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend code'}
        </Button>
      </div>
      <Button variant="ghost" size="sm" fullWidth={false} onClick={onGoBack} type="button" className={styles.goBack}>
        &lt; Use another email or phone
      </Button>
    </div>
  );
};

export default CodeStep;
