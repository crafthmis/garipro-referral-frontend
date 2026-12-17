import { formatBytes } from '@/utils/format';
import type { ApplicationFileKind, ApplicationFormInput } from '@/types/instructor';
import type { ApplicationDocumentType, DocumentFormat, IdentificationType } from '@/types/lov';
import type { SchoolSelection } from '@/types/school';

export const MAX_REASON_LENGTH = 500;

/** The lists of values the sign-up form is built from. */
export interface FormLists {
  idTypes: IdentificationType[];
  docTypes: ApplicationDocumentType[];
}

const MIME_BY_FORMAT: Record<DocumentFormat, string> = {
  jpeg: 'image/jpeg',
  png: 'image/png',
  pdf: 'application/pdf',
};

const FORMAT_LABEL: Record<DocumentFormat, string> = { jpeg: 'JPEG', png: 'PNG', pdf: 'PDF' };

/** The formats a document type takes: image-only types leave PDF out. */
export const allowedFormats = (doc: ApplicationDocumentType): DocumentFormat[] =>
  doc.metadata.image_only ? doc.metadata.formats.filter((f) => f !== 'pdf') : doc.metadata.formats;

/** The `accept` value of a file input for the document type. */
export const acceptFor = (doc: ApplicationDocumentType): string =>
  allowedFormats(doc)
    .map((f) => MIME_BY_FORMAT[f])
    .join(',');

/** The formats and size of a document type in words, for the hint under the field. */
export const documentHint = (doc: ApplicationDocumentType): string => {
  const formats = allowedFormats(doc).map((f) => FORMAT_LABEL[f]);
  const list = formats.length > 1 ? `${formats.slice(0, -1).join(', ')} or ${formats[formats.length - 1]}` : (formats[0] ?? 'a file');
  return `${list}, up to ${formatBytes(doc.metadata.max_bytes)}${doc.metadata.mandatory ? '' : ', optional'}`;
};

/** Names of the seeded document types, used where the list of values is not loaded (the staff detail views). */
export const FILE_LABEL: Record<string, string> = {
  id_front: 'ID card, front',
  id_back: 'ID card, back',
  licence: 'Instructor licence',
  photo: 'Passport photo',
};

/** The name of a document type: from the loaded list, else the seeded name, else the code itself. */
export const fileLabel = (kind: ApplicationFileKind, docTypes: ApplicationDocumentType[] = []): string =>
  docTypes.find((d) => d.code === kind)?.name ?? FILE_LABEL[kind] ?? kind;

/** The problem with a chosen file, or '' when it is fine (the backend checks again by content). */
export const checkFile = (doc: ApplicationDocumentType, file: File): string => {
  const allowed = allowedFormats(doc).map((f) => MIME_BY_FORMAT[f]);
  if (!allowed.includes(file.type)) {
    const names = allowedFormats(doc).map((f) => FORMAT_LABEL[f]);
    return `Use a ${names.length > 1 ? `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}` : (names[0] ?? 'supported')} file.`;
  }
  if (file.size > doc.metadata.max_bytes) return `The file is larger than ${formatBytes(doc.metadata.max_bytes)}.`;
  if (file.size === 0) return 'The file is empty.';
  return '';
};

/** An ID number as the backend stores it: no whitespace, upper case. */
export const normaliseIdNumber = (value: string): string => value.replace(/\s+/g, '').toUpperCase();

/** The ID type of the draft; before one is chosen, National ID (or the first type of the list). */
export const effectiveIdType = (idType: string, idTypes: IdentificationType[]): string =>
  idType || (idTypes.find((t) => t.code === 'national_id') ?? idTypes[0])?.code || '';

/** The problem with an ID number for its type (the type's pattern, after cleaning), or '' when it is fine. */
export const idNumberProblem = (type: IdentificationType | undefined, value: string): string => {
  const number = normaliseIdNumber(value);
  if (!number) return 'Enter the ID number.';
  if (!type) return '';
  try {
    return new RegExp(type.metadata.pattern).test(number) ? '' : type.metadata.hint || 'That ID number does not look right.';
  } catch {
    // A pattern the browser cannot read is left to the backend to judge.
    return '';
  }
};

/** The problem with a reason text, or '' when it is fine (1 to 500 characters after trimming). */
export const reasonProblem = (value: string): string => {
  const text = value.trim();
  if (!text) return 'Enter a reason.';
  if (text.length > MAX_REASON_LENGTH) return `Keep the reason under ${MAX_REASON_LENGTH} characters.`;
  return '';
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The problem with an email address, or ''. */
export const emailProblem = (value: string): string => (EMAIL_PATTERN.test(value.trim()) ? '' : 'Enter a valid email address.');

/** Everything the sign-up and staff-create forms hold. */
export interface ApplicationDraft {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  /** The code of the ID type; empty until one is chosen (see effectiveIdType). */
  id_type: string;
  national_id_number: string;
  licence_number: string;
  branch_text: string;
  school: SchoolSelection;
  /** The chosen files by document type code. */
  files: Record<ApplicationFileKind, File>;
}

export const EMPTY_DRAFT: ApplicationDraft = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  id_type: '',
  national_id_number: '',
  licence_number: '',
  branch_text: '',
  school: { schoolId: null, newSchool: null },
  files: {},
};

const REQUIRED_TEXT: Array<[keyof ApplicationDraft & string, string]> = [
  ['first_name', 'Enter the first name.'],
  ['last_name', 'Enter the last name.'],
  ['phone', 'Enter the phone number.'],
  ['licence_number', 'Enter the instructor licence number.'],
];

/** Licence numbers are stored upper case with spaces, hyphens and slashes removed. */
export const normaliseLicence = (value: string): string => value.replace(/[\s\-/]/g, '').toUpperCase();

/** A problem with the licence number after cleaning, or null when it is acceptable. */
export const licenceProblem = (value: string): string | null =>
  /^[A-Z0-9]{3,30}$/.test(normaliseLicence(value)) ? null : `Enter 3 to 30 letters or numbers. Spaces, hyphens and slashes are ignored.`;

/** Problems by field name; an empty object means the draft can be sent. */
export const validateDraft = (draft: ApplicationDraft, lists: FormLists): Record<string, string> => {
  const errors: Record<string, string> = {};
  for (const [key, message] of REQUIRED_TEXT) {
    if (!String(draft[key]).trim()) errors[key] = message;
  }
  if (!errors.licence_number) {
    const licenceError = licenceProblem(draft.licence_number);
    if (licenceError) errors.licence_number = licenceError;
  }
  const emailError = emailProblem(draft.email);
  if (emailError) errors.email = emailError;

  const idType = lists.idTypes.find((t) => t.code === effectiveIdType(draft.id_type, lists.idTypes));
  const idError = idNumberProblem(idType, draft.national_id_number);
  if (idError) errors.national_id_number = idError;

  const { schoolId, newSchool } = draft.school;
  if (schoolId === null) {
    if (!newSchool) {
      errors.school = "Type your school's name and pick it, or add its county.";
    } else {
      if (!newSchool.name.trim()) errors.new_school_name = 'Enter the school name.';
      if (!newSchool.county.trim()) errors.new_school_county = 'Choose a county from the list.';
    }
  }

  for (const doc of lists.docTypes) {
    const file = draft.files[doc.code];
    if (file) errors[doc.code] = checkFile(doc, file);
    else if (doc.metadata.mandatory) errors[doc.code] = `Add the ${doc.name.toLowerCase()}.`;
    if (!errors[doc.code]) delete errors[doc.code];
  }
  return errors;
};

/** The request input for a draft that passed validateDraft; null when a mandatory file is missing. */
export const toFormInput = (draft: ApplicationDraft, lists: FormLists): ApplicationFormInput | null => {
  const files: Record<ApplicationFileKind, File> = {};
  for (const doc of lists.docTypes) {
    const file = draft.files[doc.code];
    if (file) files[doc.code] = file;
    else if (doc.metadata.mandatory) return null;
  }
  const branch = draft.branch_text.trim();
  const { schoolId, newSchool } = draft.school;
  return {
    first_name: draft.first_name.trim(),
    last_name: draft.last_name.trim(),
    email: draft.email.trim(),
    phone: draft.phone.trim(),
    id_type: effectiveIdType(draft.id_type, lists.idTypes),
    national_id_number: normaliseIdNumber(draft.national_id_number),
    licence_number: normaliseLicence(draft.licence_number),
    ...(branch ? { branch_text: branch } : {}),
    ...(schoolId !== null
      ? { school_id: schoolId }
      : newSchool
        ? {
            new_school: {
              name: newSchool.name.trim(),
              county: newSchool.county.trim(),
              ...(newSchool.town?.trim() ? { town: newSchool.town.trim() } : {}),
              ...(newSchool.licence_number?.trim() ? { licence_number: newSchool.licence_number.trim() } : {}),
            },
          }
        : {}),
    files,
  };
};

/** The wizard steps of the sign-up, in order. */
export const APPLICATION_STEPS = ['confirm', 'details', 'school', 'documents', 'review'] as const;
export type ApplicationStep = (typeof APPLICATION_STEPS)[number];

/** The fields each step owns (the confirm step checks its own fields; the review step owns none). */
export const STEP_FIELDS: Record<ApplicationStep, string[]> = {
  confirm: [],
  details: ['first_name', 'last_name', 'email', 'phone', 'national_id_number', 'licence_number'],
  school: ['school', 'new_school_name', 'new_school_county', 'branch_text'],
  documents: [],
  review: [],
};

/** Problems in the fields of one step only (the documents step owns one field per document type of the list). */
export const validateStep = (draft: ApplicationDraft, step: ApplicationStep, lists: FormLists): Record<string, string> => {
  const all = validateDraft(draft, lists);
  const own = new Set(step === 'documents' ? lists.docTypes.map((d) => d.code) : STEP_FIELDS[step]);
  return Object.fromEntries(Object.entries(all).filter(([field]) => own.has(field)));
};

/** The step that holds a field, or null for a field no step owns. */
export const stepOfField = (field: string, lists: FormLists): ApplicationStep | null => {
  if (lists.docTypes.some((d) => d.code === field)) return 'documents';
  return APPLICATION_STEPS.find((step) => STEP_FIELDS[step].includes(field)) ?? null;
};

/** The earliest step with a problem among the given errors, or null when none belongs to a step. */
export const firstStepWithError = (errors: Record<string, string>, lists: FormLists): ApplicationStep | null => {
  const steps = new Set(Object.keys(errors).map((field) => stepOfField(field, lists)));
  return APPLICATION_STEPS.find((step) => steps.has(step)) ?? null;
};
