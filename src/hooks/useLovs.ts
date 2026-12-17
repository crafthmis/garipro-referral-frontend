import { getApplicationDocumentTypes, getIdentificationTypes } from '@/api/lovService';
import { useAsyncData } from '@/hooks/useAsyncData';
import type { FormLists } from '@/utils/applicationForm';

interface UseLovsResult {
  lists: FormLists | null;
  isLoading: boolean;
  error: Error | null;
  reload: () => void;
}

/** Loads the ID types and the application document types once; the sign-up and staff forms are built from them. */
export function useLovs(): UseLovsResult {
  const { data, isLoading, error, reload } = useAsyncData(
    async (): Promise<FormLists> => {
      const [idTypes, docTypes] = await Promise.all([getIdentificationTypes(), getApplicationDocumentTypes()]);
      return { idTypes, docTypes };
    },
    [],
  );
  return { lists: data, isLoading, error, reload };
}
