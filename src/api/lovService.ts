import { apiRequest } from './http';
import type { ApplicationDocumentType, County, IdentificationType, LovTypeName, LovValue } from '@/types/lov';

// Failures throw ApiError (or an Http*Error); classify them with instructorErrors.ts.

/** Public: the enabled values of a list of values. */
export const getLovValues = <M>(type: LovTypeName): Promise<Array<LovValue<M>>> =>
  apiRequest<Array<LovValue<M>>>(`/api/lov/${type}`, {}, false);

/** Public: the counties (code "001".."047" and name). */
export const getCounties = (): Promise<County[]> => apiRequest<County[]>('/api/lov/counties', {}, false);

/** Public: the ID types a person can sign up with. */
export const getIdentificationTypes = (): Promise<IdentificationType[]> =>
  apiRequest<IdentificationType[]>('/api/lov/identification_documents', {}, false);

/** Public: the uploads an application asks for (mandatory, formats and size per type). */
export const getApplicationDocumentTypes = (): Promise<ApplicationDocumentType[]> =>
  apiRequest<ApplicationDocumentType[]>('/api/lov/application_documents', {}, false);
