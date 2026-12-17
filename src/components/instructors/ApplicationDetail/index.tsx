'use client';

import React, { useState } from 'react';
import { instructorErrorMessage } from '@/api/instructorErrors';
import { approveApplication, getApplication, getApplicationFileLink, rejectApplication } from '@/api/instructorService';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import Button from '@/components/common/Form/Button';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import Ribbon from '@/components/common/Ribbon';
import EditApplicationDialog from '@/components/instructors/EditApplicationDialog';
import ReasonDialog from '@/components/instructors/ReasonDialog';
import PageShell from '@/components/PageShell';
import { staffListPath } from '@/components/SideBar/menuItems';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsyncData } from '@/hooks/useAsyncData';
import { fileLabel } from '@/utils/applicationForm';
import { applicationSchoolLabel, formatBytes, formatDateTime, fullName } from '@/utils/format';
import type { ApplicationFile, ApplicationStatus } from '@/types/instructor';
import styles from './ApplicationDetail.module.css';

interface ApplicationDetailProps {
  applicationId: number;
  onBack: () => void;
}

const STATUS_TONE: Record<ApplicationStatus, 'warning' | 'success' | 'danger'> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
};

const Field: React.FC<{ term: string; children: React.ReactNode }> = ({ term, children }) => (
  <div>
    <dt className={styles.term}>{term}</dt>
    <dd className={styles.value}>{children}</dd>
  </div>
);

/** One application: details, document links, edit history and the actions the user's permissions allow. */
const ApplicationDetail: React.FC<ApplicationDetailProps> = ({ applicationId, onBack }) => {
  const toast = useToast();
  const { hasPermission, role } = useAuth();
  const { data, isLoading, error, reload } = useAsyncData(() => getApplication(applicationId), [applicationId]);
  const [openingFile, setOpeningFile] = useState<number | null>(null);
  const [isApproving, setIsApproving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);

  const isPending = data?.status === 'pending';
  const canEdit = hasPermission('applications.edit') && isPending;
  const canApprove = hasPermission('applications.approve') && isPending;
  const canReject = hasPermission('applications.reject') && isPending;
  const canReadFiles = hasPermission('applications.read_files');

  /** The window opens first (inside the click) so a popup blocker allows it, then goes to the signed link. */
  const handleOpenFile = async (file: ApplicationFile) => {
    const win = window.open('', '_blank');
    if (win) win.opener = null;
    setOpeningFile(file.file_id);
    try {
      const link = await getApplicationFileLink(applicationId, file.file_id);
      if (win) win.location.href = link.url;
      else window.open(link.url, '_blank', 'noopener');
    } catch (err) {
      console.error('[ApplicationDetail] File link failed:', err);
      win?.close();
      toast.error(instructorErrorMessage(err, 'The file could not be opened.'));
    } finally {
      setOpeningFile(null);
    }
  };

  const handleApprove = async () => {
    setIsApproving(true);
    try {
      const result = await approveApplication(applicationId);
      toast.success(result.linked ? 'Approved. The instructor was linked to their existing account.' : 'Approved. The instructor account was created.');
      reload();
    } catch (err) {
      console.error('[ApplicationDetail] Approve failed:', err);
      toast.error(instructorErrorMessage(err, 'The application could not be approved.'));
      reload();
    } finally {
      setIsApproving(false);
    }
  };

  const fileColumns: Array<DataTableColumn<ApplicationFile>> = [
    { key: 'kind', header: 'Document', rowHeader: true, render: (f) => fileLabel(f.kind) },
    { key: 'name', header: 'File', render: (f) => f.file_name },
    { key: 'size', header: 'Size', lowPriority: true, render: (f) => formatBytes(f.size_bytes) },
    {
      key: 'actions',
      header: 'Actions',
      stickyEnd: true,
      render: (f) =>
        canReadFiles ? (
          <Button size="xsText" variant="secondary" fullWidth={false} isLoading={openingFile === f.file_id} onClick={() => handleOpenFile(f)}>
            Open
          </Button>
        ) : null,
    },
  ];

  return (
    <PageShell
      trail={[{ label: 'Applications', href: staffListPath(role, 'applications'), onClick: onBack }]}
      title={data ? `Application from ${fullName(data)}` : 'Application'}
      subtitle={`Application #${applicationId}`}
      actions={
        <Button variant="ghost" fullWidth={false} onClick={onBack}>
          Back to the list
        </Button>
      }
    >
      {error && <Notice tone="error">The application could not be loaded. Try again in a moment.</Notice>}
      {isLoading && !data && <p className={styles.muted}>Loading...</p>}
      {data && (
        <div className={styles.stack}>
          <Panel title="Applicant">
            <dl className={styles.details}>
              <Field term="Status">
                <Ribbon tone={STATUS_TONE[data.status]} size="md">
                  {data.status}
                </Ribbon>
              </Field>
              <Field term="Sent">{formatDateTime(data.date_created)}</Field>
              <Field term="Name">{fullName(data)}</Field>
              <Field term="Email">{data.email}</Field>
              <Field term="Phone">{data.phone}</Field>
              <Field term={data.id_type_name || 'ID number'}>{data.national_id_number}</Field>
              <Field term="Instructor licence number">{data.licence_number}</Field>
              <Field term="School">{applicationSchoolLabel(data)}</Field>
              <Field term="Branch">{data.branch_text || '-'}</Field>
              {data.new_school && (
                <Field term="Proposed school">
                  {data.new_school.name}, {data.new_school.town ? `${data.new_school.town}, ` : ''}
                  {data.new_school.county_name || data.new_school.county}
                  {data.new_school.licence_number ? ` (licence ${data.new_school.licence_number})` : ''}
                </Field>
              )}
              {data.status !== 'pending' && (
                <>
                  <Field term="Decided by">{data.decided_by_name ?? '-'}</Field>
                  <Field term="Decided">{formatDateTime(data.decided_at)}</Field>
                  {data.decision_reason && <Field term="Reason">{data.decision_reason}</Field>}
                </>
              )}
            </dl>
            {(canEdit || canApprove || canReject) && (
              <div className={styles.actions}>
                {canApprove && (
                  <Button fullWidth={false} isLoading={isApproving} onClick={handleApprove}>
                    Approve
                  </Button>
                )}
                {canEdit && (
                  <Button variant="secondary" fullWidth={false} onClick={() => setIsEditing(true)}>
                    Edit details
                  </Button>
                )}
                {canReject && (
                  <Button variant="danger" fullWidth={false} onClick={() => setIsRejecting(true)}>
                    Reject
                  </Button>
                )}
              </div>
            )}
          </Panel>

          <Panel title="Documents">
            {!canReadFiles && <p className={styles.muted}>You do not have permission to open the documents.</p>}
            <DataTable columns={fileColumns} data={data.files} rowKey={(f) => f.file_id} emptyMessage="No documents." caption="Application documents" />
          </Panel>

          {data.related.length > 0 && (
            <Panel title="Other applications with the same national ID">
              <ul className={styles.list}>
                {data.related.map((r) => (
                  <li key={r.application_id}>
                    Application #{r.application_id}, {r.status}, sent {formatDateTime(r.date_created)}
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <Panel title="Changes made by staff">
            {data.edits.length === 0 ? (
              <p className={styles.muted}>Nobody has edited this application.</p>
            ) : (
              <ul className={styles.list}>
                {data.edits.map((edit) => (
                  <li key={`${edit.date_created}-${edit.edited_by}`}>
                    {formatDateTime(edit.date_created)}, {edit.edited_by_name} changed {edit.fields.join(', ')}: {edit.reason}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      )}

      <EditApplicationDialog
        key={data ? `${data.application_id}-${data.last_updated}-${isEditing ? 'open' : 'closed'}` : 'none'}
        application={isEditing ? (data ?? null) : null}
        onClose={() => setIsEditing(false)}
        onSaved={() => {
          toast.success('Application updated. The applicant was told.');
          setIsEditing(false);
          reload();
        }}
      />
      <ReasonDialog
        isOpen={isRejecting}
        title="Reject application"
        intro="The applicant is told the application was rejected, with your reason."
        confirmLabel="Reject"
        onClose={() => setIsRejecting(false)}
        onConfirm={async ({ reason }) => {
          await rejectApplication(applicationId, { reason });
          toast.success('Application rejected.');
          reload();
        }}
      />
    </PageShell>
  );
};

export default ApplicationDetail;
