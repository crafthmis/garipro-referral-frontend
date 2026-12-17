import { apiRequest } from './http';
import type { MyPermissions } from '@/types/auth';

// Failures throw ApiError (or an Http*Error).

/** The signed-in user's role and permission list (`resource.action` words). */
export const getMyPermissions = (): Promise<MyPermissions> => apiRequest<MyPermissions>('/api/auth/permissions');
