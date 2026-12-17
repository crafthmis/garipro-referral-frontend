import type { Application } from '@/types/instructor';

/** A backend timestamp as a short local date and time; the original text when it cannot be read. */
export const formatDateTime = (value: string | null | undefined): string => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
};

export const fullName = (person: { first_name: string; last_name: string }): string =>
  [person.first_name, person.last_name].filter(Boolean).join(' ');

/** The school of an application: the registry school, or the new one the applicant proposed. */
export const applicationSchoolLabel = (application: Pick<Application, 'school_name' | 'new_school'>): string => {
  if (application.school_name) return application.school_name;
  if (application.new_school) return `${application.new_school.name} (new school)`;
  return '-';
};

export const formatBytes = (bytes: number): string => (bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
