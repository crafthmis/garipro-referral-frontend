import React from 'react';
import Notice from '@/components/common/Panel/Notice';
import NavigationLink from '@/components/NavigationLink';
import styles from './ApplyForm.module.css';

interface ApplyClosedProps {
  title?: string;
  /** What to tell the visitor; the default explains that sign-up is by invitation. */
  message?: string;
  tone?: 'warning' | 'error';
}

/** Shown instead of the form when there is no invitation link, or the link cannot be used. */
const ApplyClosed: React.FC<ApplyClosedProps> = ({
  title = 'Sign-up is by invitation only',
  message = 'To sign up as an instructor you need the invitation link that GariPro or another instructor sent you by email and SMS. Open that link to start.',
  tone = 'warning',
}) => (
  <div className={styles.page}>
    <div className={styles.card}>
      <div className={styles.success}>
        <h1 className={styles.title}>{title}</h1>
        <Notice tone={tone}>{message}</Notice>
        <p className={styles.successText}>Already approved? You can sign in with your email or phone number.</p>
        <NavigationLink href="/login" className={styles.link}>
          Go to sign in
        </NavigationLink>
      </div>
    </div>
  </div>
);

export default ApplyClosed;
