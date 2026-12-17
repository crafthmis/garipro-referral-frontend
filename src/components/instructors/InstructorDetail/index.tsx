'use client';

import React, { useState } from 'react';
import { getInstructor, reinstateInstructor, suspendInstructor } from '@/api/instructorService';
import Button from '@/components/common/Form/Button';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import Ribbon from '@/components/common/Ribbon';
import PlacementDialog from '@/components/instructors/PlacementDialog';
import ReasonDialog from '@/components/instructors/ReasonDialog';
import PageShell from '@/components/PageShell';
import { staffListPath } from '@/components/SideBar/menuItems';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsyncData } from '@/hooks/useAsyncData';
import { applicationSchoolLabel, formatDateTime, fullName } from '@/utils/format';
import type { PlacementChange } from '@/types/instructor';
import styles from './InstructorDetail.module.css';

interface InstructorDetailProps {
  instructorId: number;
  onBack: () => void;
}

type OpenDialog = 'suspend' | 'reinstate' | 'placement' | null;

const Field: React.FC<{ term: string; children: React.ReactNode }> = ({ term, children }) => (
  <div>
    <dt className={styles.term}>{term}</dt>
    <dd className={styles.value}>{children}</dd>
  </div>
);

const placeText = (school: string | null, branch: string | null): string => {
  const name = school ?? 'no school';
  return branch ? `${name}, ${branch}` : name;
};

const placementLine = (change: PlacementChange): string => {
  const who = change.reason === null ? 'the instructor' : change.changed_by_name;
  const why = change.reason ? `: ${change.reason}` : '';
  return `${formatDateTime(change.date_created)}, ${who} moved them from ${placeText(change.old_school_name, change.old_branch_text)} to ${placeText(change.new_school_name, change.new_branch_text)}${why}`;
};

/** One instructor: details, status history, placement history, applications and the actions the user's permissions allow. */
const InstructorDetail: React.FC<InstructorDetailProps> = ({ instructorId, onBack }) => {
  const toast = useToast();
  const { hasPermission, role } = useAuth();
  const { data, isLoading, error, reload } = useAsyncData(() => getInstructor(instructorId), [instructorId]);
  const [dialog, setDialog] = useState<OpenDialog>(null);

  const isSuspended = data?.status === 'suspended';
  const canSuspend = hasPermission('instructors.suspend') && !isSuspended;
  const canReinstate = hasPermission('instructors.reinstate') && isSuspended;
  const canMove = hasPermission('instructors.change_placement');

  return (
    <PageShell
      trail={[{ label: 'Instructors', href: staffListPath(role, 'instructors'), onClick: onBack }]}
      title={data ? fullName(data) : 'Instructor'}
      subtitle={`Instructor #${instructorId}`}
      actions={
        <Button variant="ghost" fullWidth={false} onClick={onBack}>
          Back to the list
        </Button>
      }
    >
      {error && <Notice tone="error">The instructor could not be loaded. Try again in a moment.</Notice>}
      {isLoading && !data && <p className={styles.muted}>Loading...</p>}
      {data && (
        <div className={styles.stack}>
          <Panel title="Instructor">
            <dl className={styles.details}>
              <Field term="Status">
                <Ribbon tone={isSuspended ? 'danger' : 'success'} size="md">
                  {data.status}
                </Ribbon>
              </Field>
              <Field term="Since">{formatDateTime(data.date_created)}</Field>
              <Field term="Email">{data.email}</Field>
              <Field term="Phone">{data.phone}</Field>
              <Field term="ID number">{data.national_id_number}</Field>
              <Field term="Instructor licence number">{data.licence_number}</Field>
              <Field term="School">{data.school_name}</Field>
              <Field term="Branch">{data.branch_text || '-'}</Field>
            </dl>
            {(canSuspend || canReinstate || canMove) && (
              <div className={styles.actions}>
                {canSuspend && (
                  <Button variant="danger" fullWidth={false} onClick={() => setDialog('suspend')}>
                    Suspend
                  </Button>
                )}
                {canReinstate && (
                  <Button fullWidth={false} onClick={() => setDialog('reinstate')}>
                    Reinstate
                  </Button>
                )}
                {canMove && (
                  <Button variant="secondary" fullWidth={false} onClick={() => setDialog('placement')}>
                    Change placement
                  </Button>
                )}
              </div>
            )}
          </Panel>

          <Panel title="Suspensions and reinstatements">
            {data.status_events.length === 0 ? (
              <p className={styles.muted}>This instructor was never suspended.</p>
            ) : (
              <ul className={styles.list}>
                {data.status_events.map((event) => (
                  <li key={`${event.date_created}-${event.action}`}>
                    {formatDateTime(event.date_created)}, {event.acted_by_name} {event.action === 'suspend' ? 'suspended' : 'reinstated'} them: {event.reason} (source: {event.source})
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="School and branch history">
            {data.placement_changes.length === 0 ? (
              <p className={styles.muted}>The placement was never changed.</p>
            ) : (
              <ul className={styles.list}>
                {data.placement_changes.map((change) => (
                  <li key={`${change.date_created}-${change.new_school_id}`}>{placementLine(change)}</li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Applications">
            <ul className={styles.list}>
              {data.applications.map((a) => (
                <li key={a.application_id}>
                  Application #{a.application_id}, {a.status}, {applicationSchoolLabel(a)}, sent {formatDateTime(a.date_created)}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}

      <ReasonDialog
        isOpen={dialog === 'suspend'}
        title="Suspend instructor"
        intro="A suspended instructor cannot use the referral system until they are reinstated."
        confirmLabel="Suspend"
        askSource
        onClose={() => setDialog(null)}
        onConfirm={async (input) => {
          await suspendInstructor(instructorId, input);
          toast.success('Instructor suspended.');
          reload();
        }}
      />
      <ReasonDialog
        isOpen={dialog === 'reinstate'}
        title="Reinstate instructor"
        intro="The instructor can use the referral system again."
        confirmLabel="Reinstate"
        askSource
        onClose={() => setDialog(null)}
        onConfirm={async (input) => {
          await reinstateInstructor(instructorId, input);
          toast.success('Instructor reinstated.');
          reload();
        }}
      />
      <PlacementDialog
        key={data ? `${data.usr_id}-${data.last_updated}-${dialog === 'placement' ? 'open' : 'closed'}` : 'none'}
        instructor={dialog === 'placement' ? (data ?? null) : null}
        onClose={() => setDialog(null)}
        onSaved={() => {
          toast.success('Placement changed.');
          setDialog(null);
          reload();
        }}
      />
    </PageShell>
  );
};

export default InstructorDetail;
