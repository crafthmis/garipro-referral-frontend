'use client';

import React, { useEffect, useRef, useState } from 'react';
import { searchSchools } from '@/api/schoolService';
import { schoolErrorMessage } from '@/api/schoolErrors';
import Button from '@/components/common/Form/Button';
import Input from '@/components/common/Form/Input';
import Notice from '@/components/common/Panel/Notice';
import Ribbon from '@/components/common/Ribbon';
import CountySelect from '@/components/schools/CountySelect';
import { useDebounce } from '@/hooks/useDebounce';
import type { NewSchoolInput, School, SchoolSelection } from '@/types/school';
import styles from './SchoolPicker.module.css';

export interface SchoolPickerProps {
  value: SchoolSelection;
  onChange: (value: SchoolSelection) => void;
  disabled?: boolean;
  /** Problems by field: `school`, `new_school_name`, `new_school_county`. */
  errors?: Record<string, string>;
}

const SEARCH_DELAY_MS = 300;
const MIN_QUERY_LENGTH = 2;
const RESULT_LIMIT = 10;
const EMPTY_NEW_SCHOOL: NewSchoolInput = { name: '', county: '', town: '', licence_number: '' };

export const VerifiedBadge: React.FC<{ status: School['status'] }> = ({ status }) =>
  status === 'verified' ? (
    <Ribbon tone="success">Verified</Ribbon>
  ) : (
    <Ribbon tone="warning">Not yet verified</Ribbon>
  );

/**
 * Picks an existing school from the registry as the user types. Text that matches nothing (or that the user does not
 * pick a match for) becomes a proposed school automatically: the typed text is its name, and the user adds the county
 * (staff verify it later). Controlled: value and onChange carry {schoolId, newSchool}, never both.
 */
const SchoolPicker: React.FC<SchoolPickerProps> = ({ value, onChange, disabled = false, errors = {} }) => {
  const [text, setText] = useState(value.newSchool?.name ?? '');
  // The latest typed text, read by the search callback so an old answer never picks for newer text.
  const latestText = useRef(text);
  const query = useDebounce(text.trim(), SEARCH_DELAY_MS);
  // Only set from the request callbacks, so the effect below never sets state synchronously.
  const [searched, setSearched] = useState<{ query: string; schools: School[]; error: string } | null>(null);
  const [chosen, setChosen] = useState<School | null>(null);

  const shown = chosen && chosen.school_id === value.schoolId ? chosen : null;
  const isProposing = value.newSchool !== null;
  const searchActive = !shown && query.length >= MIN_QUERY_LENGTH;
  const searchCurrent = searchActive && searched?.query === query ? searched : null;
  const isSearching = searchActive && searchCurrent === null;
  const results = searchCurrent?.schools ?? [];
  const searchError = searchCurrent?.error ?? '';

  // The latest onChange, so the search effect does not restart when the parent passes a new function each render.
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (query.length < MIN_QUERY_LENGTH) return;
    let cancelled = false;
    searchSchools({ q: query, limit: RESULT_LIMIT })
      .then((schools) => {
        if (cancelled) return;
        const open = schools.filter((s) => s.status !== 'merged');
        setSearched({ query, schools: open, error: '' });
        // Text that is exactly an existing school's name picks that school instead of proposing a duplicate.
        const typed = latestText.current.trim().toLowerCase();
        const exact = typed === query.toLowerCase() ? open.find((s) => s.name.trim().toLowerCase() === typed) : undefined;
        if (exact) {
          setChosen(exact);
          onChangeRef.current({ schoolId: exact.school_id, newSchool: null });
        }
      })
      .catch((err) => {
        console.error('[SchoolPicker] Search failed:', err);
        if (!cancelled) setSearched({ query, schools: [], error: schoolErrorMessage(err, 'Schools could not be searched.') });
      });
    return () => {
      cancelled = true;
    };
  }, [query]);

  const pickSchool = (school: School) => {
    setChosen(school);
    onChange({ schoolId: school.school_id, newSchool: null });
  };

  const clear = () => {
    setChosen(null);
    latestText.current = '';
    setText('');
    onChange({ schoolId: null, newSchool: null });
  };

  /** Typing picks nothing: 2 or more characters become the proposed school's name, fewer clear the proposal. */
  const typeSchool = (next: string) => {
    latestText.current = next;
    setText(next);
    setChosen(null);
    const name = next.trim();
    onChange({ schoolId: null, newSchool: name.length >= MIN_QUERY_LENGTH ? { ...(value.newSchool ?? EMPTY_NEW_SCHOOL), name } : null });
  };

  const setNew = (key: keyof NewSchoolInput) => (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!value.newSchool) return;
    onChange({ schoolId: null, newSchool: { ...value.newSchool, [key]: e.target.value } });
  };

  const setCounty = (code: string) => {
    if (!value.newSchool) return;
    onChange({ schoolId: null, newSchool: { ...value.newSchool, county: code } });
  };

  return (
    <div className={styles.picker}>
      {shown ? (
        <div className={styles.chosen}>
          <div className={styles.schoolText}>
            <span className={styles.schoolName}>{shown.name}</span>
            <span className={styles.schoolPlace}>
              {shown.town}, {shown.county_name}
            </span>
          </div>
          <VerifiedBadge status={shown.status} />
          <Button variant="ghost" size="xsText" fullWidth={false} onClick={clear} disabled={disabled}>
            Change
          </Button>
        </div>
      ) : (
        <>
          <Input
            label="Find your school"
            name="school_search"
            value={text}
            onChange={(e) => typeSchool(e.target.value)}
            placeholder="School name or town"
            autoComplete="off"
            disabled={disabled}
            error={errors.school ?? errors.new_school_name}
          />
          {searchError && <Notice tone="error">{searchError}</Notice>}
          {isSearching && <p className={styles.hint}>Searching...</p>}
          {searchActive && !isSearching && !searchError && results.length === 0 && (
            <p className={styles.hint}>No school matches that. It will be sent as a new school for staff to check.</p>
          )}
          {results.length > 0 && (
            <ul className={styles.results} aria-label="Matching schools">
              {results.map((s) => (
                <li key={s.school_id}>
                  <Button variant="secondary" className={styles.result} onClick={() => pickSchool(s)} disabled={disabled}>
                    <span className={styles.schoolText}>
                      <span className={styles.schoolName}>{s.name}</span>
                      <span className={styles.schoolPlace}>
                        {s.town}, {s.county_name}
                      </span>
                    </span>
                    <VerifiedBadge status={s.status} />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {isProposing && value.newSchool && (
            <div className={styles.proposal}>
              <p className={styles.hint}>
                {results.length > 0 ? 'Not one of these? Keep typing the full name and add its county. ' : ''}
                New school: <strong>{value.newSchool.name}</strong>. Staff check new schools before they are marked verified.
              </p>
              <CountySelect
                name="new_school_county"
                value={value.newSchool.county}
                onChange={setCounty}
                error={errors.new_school_county}
                disabled={disabled}
              />
              <details className={styles.more}>
                <summary className={styles.moreSummary}>More details (optional)</summary>
                <div className={styles.moreBody}>
                  <Input label="Town" name="new_school_town" value={value.newSchool.town ?? ''} onChange={setNew('town')} disabled={disabled} />
                  <Input
                    label="School licence number"
                    name="new_school_licence_number"
                    value={value.newSchool.licence_number ?? ''}
                    onChange={setNew('licence_number')}
                    disabled={disabled}
                  />
                </div>
              </details>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default SchoolPicker;
