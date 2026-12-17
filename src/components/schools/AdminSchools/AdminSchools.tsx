'use client';

import React, { useEffect, useState } from 'react';
import { getAdminSchools, mergeSchool, searchSchools, verifySchool } from '@/api/schoolService';
import { schoolErrorMessage } from '@/api/schoolErrors';
import DataTable, { type DataTableColumn } from '@/components/common/DataTable';
import Dialog from '@/components/common/Dialog/Dialog';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import TabBar from '@/components/common/TabBar/TabBar';
import PageShell from '@/components/PageShell';
import AddSchoolDialog from '@/components/schools/SchoolPicker/AddSchoolDialog';
import { VerifiedBadge } from '@/components/schools/SchoolPicker';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useAsyncData } from '@/hooks/useAsyncData';
import { useDebounce } from '@/hooks/useDebounce';
import type { School, SchoolStatus } from '@/types/school';
import EditSchoolDialog from './EditSchoolDialog';
import styles from './AdminSchools.module.css';

const PAGE_SIZE = 25;
const SEARCH_DELAY_MS = 300;

const TABS: Array<{ value: SchoolStatus; label: string }> = [
  { value: 'unverified', label: 'Unverified' },
  { value: 'verified', label: 'Verified' },
  { value: 'merged', label: 'Merged' },
];

/** Verified schools first, then by name. */
const byVerifiedFirst = (a: School, b: School): number => {
  if (a.status !== b.status) return a.status === 'verified' ? -1 : 1;
  return a.name.localeCompare(b.name);
};

const AdminSchools = () => {
  const toast = useToast();
  const { hasPermission } = useAuth();
  const canVerify = hasPermission('schools.verify');
  const canMerge = hasPermission('schools.merge');
  const canEdit = hasPermission('schools.edit');
  const canCreate = hasPermission('schools.create');

  const [status, setStatus] = useState<SchoolStatus>('unverified');
  const [page, setPage] = useState(1);
  const schools = useAsyncData(
    () => getAdminSchools({ status, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
    [status, page],
  );
  const [busyId, setBusyId] = useState<number | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<School | null>(null);

  const [mergeSource, setMergeSource] = useState<School | null>(null);
  const [targetText, setTargetText] = useState('');
  const targetQuery = useDebounce(targetText.trim(), SEARCH_DELAY_MS);
  const [found, setFound] = useState<{ query: string; schools: School[] } | null>(null);
  const [target, setTarget] = useState<School | null>(null);
  const [mergeError, setMergeError] = useState('');
  const [isMerging, setIsMerging] = useState(false);

  const sourceId = mergeSource?.school_id ?? null;
  const targets = sourceId !== null && found?.query === targetQuery ? found.schools.filter((s) => s.school_id !== sourceId) : [];

  useEffect(() => {
    if (sourceId === null || targetQuery.length < 2) return;
    let cancelled = false;
    searchSchools({ q: targetQuery, limit: 10 })
      .then((list) => {
        if (!cancelled) setFound({ query: targetQuery, schools: list.filter((s) => s.status !== 'merged').sort(byVerifiedFirst) });
      })
      .catch((err) => {
        console.error('[AdminSchools] Target search failed:', err);
        if (!cancelled) setMergeError(schoolErrorMessage(err, 'Schools could not be searched.'));
      });
    return () => {
      cancelled = true;
    };
  }, [targetQuery, sourceId]);

  const closeMerge = () => {
    setMergeSource(null);
    setTargetText('');
    setFound(null);
    setTarget(null);
    setMergeError('');
  };

  const handleVerify = async (school: School) => {
    setBusyId(school.school_id);
    try {
      await verifySchool(school.school_id);
      toast.success(`${school.name} verified.`);
      schools.reload();
    } catch (err) {
      console.error('[AdminSchools] Verify failed:', err);
      toast.error(schoolErrorMessage(err, 'The school could not be verified.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleMerge = async () => {
    if (!mergeSource || !target) return;
    setIsMerging(true);
    setMergeError('');
    try {
      await mergeSchool(mergeSource.school_id, { into_school_id: target.school_id });
      toast.success(`${mergeSource.name} merged into ${target.name}.`);
      closeMerge();
      schools.reload();
    } catch (err) {
      console.error('[AdminSchools] Merge failed:', err);
      setMergeError(schoolErrorMessage(err, 'The schools could not be merged.'));
    } finally {
      setIsMerging(false);
    }
  };

  const schoolColumns: Array<DataTableColumn<School>> = [
    { key: 'name', header: 'School', rowHeader: true, render: (s) => s.name },
    { key: 'place', header: 'Town', render: (s) => `${s.town}, ${s.county_name}` },
    { key: 'licence', header: 'Licence', lowPriority: true, render: (s) => s.licence_number || '-' },
    {
      key: 'status',
      header: 'Status',
      render: (s) => (s.status === 'merged' ? `Merged into #${s.merged_into ?? '?'}` : <VerifiedBadge status={s.status} />),
    },
    {
      key: 'actions',
      header: 'Actions',
      stickyEnd: true,
      render: (s) =>
        s.status === 'merged' ? null : (
          <div className={styles.actions}>
            {canVerify && s.status === 'unverified' && (
              <Button size="xsText" fullWidth={false} isLoading={busyId === s.school_id} onClick={() => handleVerify(s)}>
                Verify
              </Button>
            )}
            {canEdit && (
              <Button size="xsText" variant="secondary" fullWidth={false} onClick={() => setEditing(s)}>
                Edit
              </Button>
            )}
            {canMerge && (
              <Button size="xsText" variant="secondary" fullWidth={false} onClick={() => setMergeSource(s)}>
                Merge
              </Button>
            )}
          </div>
        ),
    },
  ];

  return (
    <PageShell
      title="Schools"
      subtitle="Check schools that instructors added, correct their details and merge duplicates."
      actions={
        canCreate ? (
          <Button fullWidth={false} onClick={() => setIsAdding(true)}>
            Add school
          </Button>
        ) : undefined
      }
    >
      <Panel>
        <TabBar
          ariaLabel="School status"
          value={status}
          options={TABS}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />
        {schools.error && <Notice tone="error">Schools could not be loaded. Try again in a moment.</Notice>}
        <DataTable
          columns={schoolColumns}
          data={schools.data?.items ?? []}
          rowKey={(s) => s.school_id}
          isLoading={schools.isLoading}
          emptyMessage="No schools in this list."
          caption="Schools"
          pagination={{
            currentPage: page,
            totalItems: schools.data?.total ?? 0,
            itemsPerPage: PAGE_SIZE,
            onPageChange: setPage,
          }}
        />
      </Panel>

      <AddSchoolDialog
        isOpen={isAdding}
        onClose={() => setIsAdding(false)}
        onSaved={(result) => {
          toast.success(result.existing ? `${result.school.name} is already registered.` : `${result.school.name} added.`);
          schools.reload();
        }}
      />

      <EditSchoolDialog
        key={editing?.school_id ?? 'none'}
        school={editing}
        onClose={() => setEditing(null)}
        onSaved={(saved) => {
          toast.success(`${saved.name} updated.`);
          setEditing(null);
          schools.reload();
        }}
      />

      <Dialog
        isOpen={mergeSource !== null}
        onClose={closeMerge}
        dismissible={!isMerging}
        title="Merge school"
        footer={
          <>
            <Button variant="ghost" fullWidth={false} onClick={closeMerge} disabled={isMerging}>
              Cancel
            </Button>
            <Button fullWidth={false} onClick={handleMerge} isLoading={isMerging} disabled={target === null}>
              Merge
            </Button>
          </>
        }
      >
        <div className={styles.dialogBody}>
          <p className={styles.dialogText}>
            Search for the school that should be kept. The instructors of {mergeSource?.name} move to it and are told by email and SMS.
          </p>
          {mergeError && <Notice tone="error">{mergeError}</Notice>}
          <Input label="Target school" name="merge_target" value={targetText} onChange={(e) => setTargetText(e.target.value)} autoComplete="off" />
          {targets.length > 0 && (
            <ul className={styles.targets} aria-label="Matching schools">
              {targets.map((s) => (
                <li key={s.school_id}>
                  <Button
                    variant={target?.school_id === s.school_id ? 'primary' : 'secondary'}
                    className={styles.target}
                    aria-pressed={target?.school_id === s.school_id}
                    onClick={() => setTarget(s)}
                  >
                    <span className={styles.targetName}>
                      {s.name}, {s.town}, {s.county_name}
                    </span>
                    <VerifiedBadge status={s.status} />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {target && mergeSource && (
            <Notice tone="warning">
              Merge {mergeSource.name} into {target.name}? This is final and cannot be undone.
            </Notice>
          )}
        </div>
      </Dialog>
    </PageShell>
  );
};

export default AdminSchools;
