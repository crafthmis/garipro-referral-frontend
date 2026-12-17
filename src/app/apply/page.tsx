import { Suspense } from 'react';
import ApplyForm from '@/components/instructors/ApplyForm';

export default function ApplyPage() {
  // The form reads the invitation token from the address, which needs a Suspense boundary at build time.
  return (
    <Suspense fallback={null}>
      <ApplyForm />
    </Suspense>
  );
}
