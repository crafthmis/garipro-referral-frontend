import { Suspense } from 'react';
import StudentRegisterForm from '@/components/students/StudentRegisterForm';

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <StudentRegisterForm />
    </Suspense>
  );
}
