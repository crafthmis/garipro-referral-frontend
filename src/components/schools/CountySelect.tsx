'use client';

import React from 'react';
import Select from '@/components/common/Form/Select';
import { useCounties } from '@/hooks/useCounties';

interface CountySelectProps {
  /** The county code ("" when none is chosen). */
  value: string;
  onChange: (code: string) => void;
  label?: string;
  name?: string;
  error?: string;
  disabled?: boolean;
  /** The name of the current value (county_name), shown when that county is no longer in the enabled list. */
  currentName?: string | null;
}

/** A county picker: shows the county name and gives the code. Only enabled counties are offered for new input. */
const CountySelect: React.FC<CountySelectProps> = ({ value, onChange, label = 'County', name = 'county', error, disabled = false, currentName }) => {
  const { counties, error: loadError, nameOf } = useCounties();
  const options = [
    { value: '', label: 'Select county' },
    ...counties.filter((c) => c.enabled).map((c) => ({ value: c.code, label: c.name })),
  ];
  // An existing value that is disabled (or not listed) keeps showing its name so it is not lost on edit.
  if (value && !options.some((o) => o.value === value)) {
    options.push({ value, label: currentName || nameOf(value) });
  }
  return (
    <Select
      label={label}
      name={name}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      options={options}
      error={error ?? (loadError ? 'The counties could not be loaded. Reload the page.' : undefined)}
      disabled={disabled}
    />
  );
};

export default CountySelect;
