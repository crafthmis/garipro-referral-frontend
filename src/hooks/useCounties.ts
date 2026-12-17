import { getCounties } from '@/api/lovService';
import { useAsyncData } from '@/hooks/useAsyncData';
import type { County } from '@/types/lov';

// One request per page load, shared by every county select and county label; a failure is not kept.
let cached: Promise<County[]> | null = null;
const _load = (): Promise<County[]> => {
  if (!cached) {
    cached = getCounties().catch((err) => {
      cached = null;
      throw err;
    });
  }
  return cached;
};

interface UseCountiesResult {
  /** Every county the backend returned, in its sort order. */
  counties: County[];
  isLoading: boolean;
  error: Error | null;
  /** The name of a county code, or the code itself when it is not in the list (or the list is not loaded). */
  nameOf: (code: string) => string;
}

/** Loads the counties list of values (public) once. */
export function useCounties(): UseCountiesResult {
  const { data, isLoading, error } = useAsyncData(_load, []);
  const counties = data ?? [];
  const nameOf = (code: string): string => counties.find((c) => c.code === code)?.name ?? code;
  return { counties, isLoading, error, nameOf };
}
