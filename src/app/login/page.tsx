'use client';

import React, { useEffect, useState } from 'react';
import localFont from 'next/font/local';
import { formatWait } from '@/api/authErrors';
import NavigationLink from '@/components/NavigationLink';
import siteConfig from '@/config/siteConfig';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import CodeStep from './components/CodeStep';
import IdentifierStep from './components/IdentifierStep';
import type { AuthFailure } from '@/api/authErrors';
import styles from './login.module.css';

const leckerliOne = localFont({ src: '../../fonts/LeckerliOne-Regular-latin.woff2', weight: '400', style: 'normal', display: 'swap' });

type LoginStep = 'identifier' | 'code';

const RESEND_COOLDOWN_SECONDS = 60;

/** A wait the visitor has to sit out, or a delivery problem: shown once as an orange banner, not as a toast. */
function bannerFor(failure: AuthFailure): string {
  switch (failure.code) {
    case 'otp_locked':
      return failure.waitSeconds
        ? `Too many wrong codes. You can try again in ${formatWait(failure.waitSeconds)}.`
        : 'Too many wrong codes. Please wait a few minutes, then try again.';
    case 'otp_rate_limited':
      return failure.waitSeconds
        ? `Too many codes requested. You can ask for another in ${formatWait(failure.waitSeconds)}.`
        : 'Too many codes requested. Please wait a little before asking for another.';
    case 'otp_delivery_failed':
      return 'We could not send the code to you. Check the email or phone number and try again in a moment.';
    case 'account_disabled':
      return 'Your account has been disabled. Contact support.';
    default:
      return '';
  }
}

const LoginPage = () => {
  const { sendOtp, signInWithCode } = useAuth();
  const toast = useToast();
  const [step, setStep] = useState<LoginStep>('identifier');
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [codeError, setCodeError] = useState('');
  const [banner, setBanner] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resetToken, setResetToken] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => setResendCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  /** Shows a failed send: a wait or delivery problem as the banner (and starts the cooldown), anything else inline. */
  const showSendFailure = (failure: AuthFailure) => {
    const notice = bannerFor(failure);
    if (notice) {
      setBanner(notice);
      if (failure.waitSeconds) setResendCooldown(failure.waitSeconds);
      return;
    }
    setError(failure.message);
    toast.error(failure.message);
  };

  const handleIdentifierSubmit = async (submitted: string) => {
    setIsLoading(true);
    setError('');
    setBanner('');
    const result = await sendOtp(submitted);
    if (result.ok) {
      setIdentifier(submitted);
      setCodeError('');
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
      toast.success('We sent you a sign-in code.');
      setStep('code');
    } else {
      showSendFailure(result.failure);
    }
    setIsLoading(false);
  };

  const handleResend = async () => {
    if (!identifier || resendCooldown > 0) return;
    setBanner('');
    setCodeError('');
    const result = await sendOtp(identifier);
    if (result.ok) {
      toast.success('New code sent.');
      setResendCooldown(RESEND_COOLDOWN_SECONDS);
    } else {
      showSendFailure(result.failure);
    }
  };

  const handleCodeSubmit = async (code: string) => {
    setIsLoading(true);
    setCodeError('');
    setBanner('');
    const result = await signInWithCode(identifier, code);
    if (result === true) {
      toast.success('Login successful.');
    } else {
      const notice = bannerFor(result);
      if (notice) {
        setBanner(notice);
      } else {
        setCodeError(result.message);
        toast.error(result.message);
      }
      setResetToken((prev) => prev + 1);
    }
    // On success the AuthContext opens the role's home page.
    setIsLoading(false);
  };

  const handleGoBack = () => {
    setStep('identifier');
    setCodeError('');
    setBanner('');
    setResendCooldown(0);
  };

  return (
    <div className={styles.page}>
      <div className={styles.brand}>
        <div className={styles.logoCircle}>
          <span className={`${leckerliOne.className} ${styles.logoInitials}`}>GP</span>
        </div>
        <h1 className={`${leckerliOne.className} ${styles.brandName}`}>{siteConfig.name}</h1>
        <p className={styles.brandTagline}>{siteConfig.tagline}</p>
      </div>
      <div className={styles.card}>
        {banner && (
          <div className={styles.waitBanner} role="status">
            <span className={styles.waitIcon} aria-hidden="true">!</span>
            <p className={styles.waitText}>{banner}</p>
          </div>
        )}
        {step === 'identifier' ? (
          <IdentifierStep
            onSubmit={handleIdentifierSubmit}
            isLoading={isLoading}
            waitSeconds={banner && resendCooldown > 0 ? resendCooldown : 0}
            serverError={error}
          />
        ) : (
          <CodeStep
            identifier={identifier}
            onCodeSubmit={handleCodeSubmit}
            onGoBack={handleGoBack}
            onResendCode={handleResend}
            isLoading={isLoading}
            resendCooldown={resendCooldown}
            serverError={codeError}
            resetToken={resetToken}
          />
        )}
      </div>
      <p className={styles.applyLine}>
        Instructor sign-up is by invitation only.{' '}
        <NavigationLink href="/apply" className={styles.applyLink}>
          How to join as an instructor
        </NavigationLink>
        {' · '}
        <NavigationLink href="/register" className={styles.applyLink}>
          Create a student account
        </NavigationLink>
      </p>
    </div>
  );
};

export default LoginPage;
