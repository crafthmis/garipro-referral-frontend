/** One problem with a submitted form, keyed by the field name (data.fields of a 400 validation_failed). */
export interface FieldError {
  field: string;
  message: string;
}

/** List reply shape shared by tests, attempts and payments (offset based). */
export interface OffsetPage<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}
