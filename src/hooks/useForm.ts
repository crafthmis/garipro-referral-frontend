import { useState, useCallback } from 'react';

interface ValidationErrors {
  [key: string]: string;
}

interface UseForm<T> {
  values: T;
  errors: ValidationErrors;
  handleChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  handleSubmit: (callback: (values: T) => void) => (e: React.FormEvent) => void;
  setFieldValue: (field: keyof T, value: T[keyof T]) => void;
  resetForm: () => void;
}

export function useForm<T>(initialState: T): UseForm<T> {
  const [values, setValues] = useState<T>(initialState);
  const [errors, setErrors] = useState<ValidationErrors>({});

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    
    // Handle checkboxes
    const isCheckbox = type === 'checkbox';
    const finalValue = isCheckbox ? (e.target as HTMLInputElement).checked : value;

    setValues(prevValues => ({
      ...prevValues,
      [name]: finalValue,
    }));
  }, []);

  const setFieldValue = useCallback((field: keyof T, value: T[keyof T]) => {
    setValues(prevValues => ({
      ...prevValues,
      [field]: value,
    }));
  }, []);

  const handleSubmit = useCallback((callback: (values: T) => void) => (e: React.FormEvent) => {
    e.preventDefault();
    // Here you could add validation logic before calling the callback
    // For now, we'll just call it directly.
    callback(values);
  }, [values]);

  const resetForm = useCallback(() => {
    setValues(initialState);
    setErrors({});
  }, [initialState]);

  return {
    values,
    errors,
    handleChange,
    handleSubmit,
    setFieldValue,
    resetForm,
  };
}

