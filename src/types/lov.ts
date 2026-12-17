// Shapes of the lists of values in docs/instructor_api.md (GET /api/lov/:type), snake_case as the backend sends them.

export type LovTypeName = 'identification_documents' | 'application_documents' | 'counties' | 'licence_categories';

export interface LovValue<M> {
  lov_id: number;
  type: LovTypeName;
  /** The stable key (lower case letters, digits, underscore); it never changes. */
  code: string;
  name: string;
  description: string | null;
  enabled: boolean;
  metadata: M;
}

/** The accepted file formats of an upload. */
export type DocumentFormat = 'jpeg' | 'png' | 'pdf';

export interface IdentificationMetadata {
  /** A regular expression the cleaned number (no spaces, upper case) must match. */
  pattern: string;
  hint: string;
}

export interface DocumentMetadata {
  mandatory: boolean;
  image_only: boolean;
  max_bytes: number;
  formats: DocumentFormat[];
}

export interface CountyMetadata {
  display_name: string;
  sort_order: number;
}

/** A county: the code ("001".."047") is what schools and applications store; the name is what people see. */
export type County = LovValue<CountyMetadata>;

/** An ID type (national_id, passport, alien_id ...). */
export type IdentificationType = LovValue<IdentificationMetadata>;

/** An upload the application asks for; its code is the form field and the file kind. */
export type ApplicationDocumentType = LovValue<DocumentMetadata>;
