'use client';

import React, { useState } from 'react';
import { instructorErrorMessage } from '@/api/instructorErrors';
import { changeMyBranch, changeMySchool, getMyApplicationFileLink, getMyInstructor } from '@/api/instructorService';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import Ribbon from '@/components/common/Ribbon';
import PageShell from '@/components/PageShell';
import SchoolPicker from '@/components/schools/SchoolPicker';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsyncData } from '@/hooks/useAsyncData';
import { fileLabel } from '@/utils/applicationForm';
import { applicationSchoolLabel, formatDateTime } from '@/utils/format';
import type { ApplicationFile, ChangeMySchoolInput } from '@/types/instructor';
import type { SchoolSelection } from '@/types/school';
import styles from './MyPlacement.module.css';

const EMPTY_SELECTION: SchoolSelection = { schoolId: null, newSchool: null };

const placeText = (school: string | null, branch: string | null): string => (branch ? `${school ?? 'no school'}, ${branch}` : (school ?? 'no school'));

/** The instructor's own school and branch, with their history, and the forms to change them (no reason needed). */
const MyPlacement = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const { data, isLoading, error, reload } = useAsyncData(() => getMyInstructor(), []);
  const [school, setSchool] = useState<SchoolSelection>(EMPTY_SELECTION);
  const [schoolBranch, setSchoolBranch] = useState('');
  const [schoolError, setSchoolError] = useState('');
  const [isMovingSchool, setIsMovingSchool] = useState(false);
  const [branch, setBranch] = useState<string | null>(null);
  const [branchError, setBranchError] = useState('');
  const [isSavingBranch, setIsSavingBranch] = useState(false);
  const [openingFile, setOpeningFile] = useState<number | null>(null);

  const canChangeSchool = hasPermission('instructors.change_own_school');
  const canChangeBranch = hasPermission('instructors.change_own_branch');
  // Until the user types, the branch box shows the saved value.
  const branchValue = branch ?? data?.branch_text ?? '';

  const handleChangeSchool = async () => {
    setSchoolError('');
    const input: ChangeMySchoolInput = {};
    if (school.schoolId !== null) input.school_id = school.schoolId;
    else if (school.newSchool) {
      if (!school.newSchool.name.trim() || !school.newSchool.county) {
        setSchoolError('Enter the school name and choose a county from the list.');
        return;
      }
      input.new_school = { ...school.newSchool, name: school.newSchool.name.trim() };
    } else {
      setSchoolError('Choose your new school first.');
      return;
    }
    if (schoolBranch.trim()) input.branch_text = schoolBranch.trim();

    setIsMovingSchool(true);
    try {
      await changeMySchool(input);
      toast.success('Your school was changed.');
      setSchool(EMPTY_SELECTION);
      setSchoolBranch('');
      setBranch(null);
      reload();
    } catch (err) {
      console.error('[MyPlacement] School change failed:', err);
      setSchoolError(instructorErrorMessage(err, 'Your school could not be changed.'));
    } finally {
      setIsMovingSchool(false);
    }
  };

  const handleSaveBranch = async (value: string | null) => {
    setBranchError('');
    setIsSavingBranch(true);
    try {
      await changeMyBranch({ branch_text: value && value.trim() ? value.trim() : null });
      toast.success(value && value.trim() ? 'Your branch was saved.' : 'Your branch was cleared.');
      setBranch(null);
      reload();
    } catch (err) {
      console.error('[MyPlacement] Branch change failed:', err);
      setBranchError(instructorErrorMessage(err, 'Your branch could not be saved.'));
    } finally {
      setIsSavingBranch(false);
    }
  };

  /** The window opens first (inside the click) so a popup blocker allows it, then goes to the signed link. */
  const handleOpenFile = async (applicationId: number, file: ApplicationFile) => {
    const win = window.open('', '_blank');
    if (win) win.opener = null;
    setOpeningFile(file.file_id);
    try {
      const link = await getMyApplicationFileLink(applicationId, file.file_id);
      if (win) win.location.href = link.url;
      else window.open(link.url, '_blank', 'noopener');
    } catch (err) {
      console.error('[MyPlacement] File link failed:', err);
      win?.close();
      toast.error(instructorErrorMessage(err, 'The file could not be opened.'));
    } finally {
      setOpeningFile(null);
    }
  };

  return (
    <PageShell title="My school" subtitle="The driving school and branch you teach at, and how it changed over time.">
      {error && <Notice tone="error">Your details could not be loaded. Try again in a moment.</Notice>}
      {isLoading && !data && <p className={styles.muted}>Loading...</p>}
      {data && (
        <div className={styles.stack}>
          <Panel title="Where you teach">
            <dl className={styles.details}>
              <div>
                <dt className={styles.term}>School</dt>
                <dd className={styles.value}>{data.school_name}</dd>
              </div>
              <div>
                <dt className={styles.term}>Branch</dt>
                <dd className={styles.value}>{data.branch_text || '-'}</dd>
              </div>
              <div>
                <dt className={styles.term}>Status</dt>
                <dd className={styles.value}>
                  <Ribbon tone={data.status === 'active' ? 'success' : 'danger'} size="md">
                    {data.status}
                  </Ribbon>
                </dd>
              </div>
            </dl>
          </Panel>

          {canChangeBranch && (
            <Panel title="Change my branch">
              <div className={styles.form}>
                {branchError && <Notice tone="error">{branchError}</Notice>}
                <Input
                  label="Branch (free text)"
                  name="branch_text"
                  value={branchValue}
                  onChange={(e) => setBranch(e.target.value)}
                  disabled={isSavingBranch}
                />
                <div className={styles.actions}>
                  <Button fullWidth={false} isLoading={isSavingBranch} onClick={() => handleSaveBranch(branchValue)}>
                    Save branch
                  </Button>
                  <Button variant="secondary" fullWidth={false} disabled={isSavingBranch || !data.branch_text} onClick={() => handleSaveBranch(null)}>
                    Clear branch
                  </Button>
                </div>
              </div>
            </Panel>
          )}

          {canChangeSchool && (
            <Panel title="Change my school">
              <div className={styles.form}>
                <p className={styles.muted}>Your branch is cleared unless you enter one for the new school.</p>
                {schoolError && <Notice tone="error">{schoolError}</Notice>}
                <SchoolPicker value={school} onChange={setSchool} disabled={isMovingSchool} />
                <Input
                  label="Branch at the new school (optional)"
                  name="school_branch_text"
                  value={schoolBranch}
                  onChange={(e) => setSchoolBranch(e.target.value)}
                  disabled={isMovingSchool}
                />
                <div className={styles.actions}>
                  <Button fullWidth={false} isLoading={isMovingSchool} onClick={handleChangeSchool}>
                    Change school
                  </Button>
                </div>
              </div>
            </Panel>
          )}

          <Panel title="History">
            {data.placement_changes.length === 0 ? (
              <p className={styles.muted}>Your school and branch were never changed.</p>
            ) : (
              <ul className={styles.list}>
                {data.placement_changes.map((change) => (
                  <li key={`${change.date_created}-${change.new_school_id}`}>
                    {formatDateTime(change.date_created)}, from {placeText(change.old_school_name, change.old_branch_text)} to{' '}
                    {placeText(change.new_school_name, change.new_branch_text)}
                    {change.reason ? `. Changed by ${change.changed_by_name}: ${change.reason}` : ''}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="My applications">
            <ul className={styles.list}>
              {data.applications.map((a) => (
                <li key={a.application_id}>
                  <div>
                    Application #{a.application_id}, {a.status}, {applicationSchoolLabel(a)}, sent {formatDateTime(a.date_created)}
                  </div>
                  <div className={styles.fileRow}>
                    {a.files.map((f) => (
                      <Button
                        key={f.file_id}
                        size="xsText"
                        variant="secondary"
                        fullWidth={false}
                        isLoading={openingFile === f.file_id}
                        onClick={() => handleOpenFile(a.application_id, f)}
                      >
                        {fileLabel(f.kind)}
                      </Button>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      )}
    </PageShell>
  );
};

export default MyPlacement;
