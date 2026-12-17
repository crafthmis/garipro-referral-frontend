'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { questionErrorMessage, questionFieldErrors } from '@/api/questionErrors';
import { createQuestion } from '@/api/questionService';
import { ActionButton } from '@/components/common/Form/ActionButton';
import Button from '@/components/common/Form/Button';
import Checkbox from '@/components/common/Form/Checkbox';
import Input from '@/components/common/Form/Input';
import Select from '@/components/common/Form/Select';
import Textarea from '@/components/common/Form/Textarea';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import PageShell from '@/components/PageShell';
import { useToast } from '@/contexts/ToastContext';
import { LICENCE_CATEGORIES, type LicenceCategory, type QuestionType } from '@/types/question';
import styles from './QuestionForm.module.css';

interface OptionDraft {
  text: string;
  isCorrect: boolean;
}

const OPTION_COUNT = 4;
const emptyOptions = (): OptionDraft[] => Array.from({ length: OPTION_COUNT }, () => ({ text: '', isCorrect: false }));

const CATEGORY_OPTIONS = LICENCE_CATEGORIES.map((c) => ({ value: c, label: c }));
const TYPE_OPTIONS = [
  { value: 'general', label: 'General' },
  { value: 'sign', label: 'Road sign' },
];

const QuestionForm = () => {
  const router = useRouter();
  const toast = useToast();
  const [category, setCategory] = useState<LicenceCategory>('B1');
  const [type, setType] = useState<QuestionType>('general');
  const [name, setName] = useState('');
  const [questionText, setQuestionText] = useState('');
  const [explanation, setExplanation] = useState('');
  const [options, setOptions] = useState<OptionDraft[]>(emptyOptions);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const updateOption = (index: number, change: Partial<OptionDraft>) => {
    setOptions((prev) => prev.map((option, i) => (i === index ? { ...option, ...change } : option)));
  };

  const validate = (): Record<string, string> => {
    const found: Record<string, string> = {};
    if (!name.trim()) found.name = 'Give the question a short name.';
    if (!questionText.trim()) found.questionText = 'Write the question.';
    if (options.filter((o) => o.text.trim()).length < 2) found.options = 'Fill in at least two answer options.';
    return found;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = validate();
    setErrors(found);
    setFormError('');
    if (Object.keys(found).length > 0) return;
    setIsSaving(true);
    try {
      await createQuestion({
        licence_category: category,
        question_type: type,
        name: name.trim(),
        data: {
          questionText: questionText.trim(),
          options: options.filter((o) => o.text.trim()).map((o) => ({ text: o.text.trim(), isCorrect: o.isCorrect })),
          ...(explanation.trim() ? { explanation: explanation.trim() } : {}),
        },
      });
      toast.success('Question saved as a draft.');
      router.push('/content-creator');
    } catch (err) {
      console.error('[QuestionForm] Saving failed:', err);
      const fields = questionFieldErrors(err);
      if (fields.length > 0) setErrors(Object.fromEntries(fields.map((f) => [f.field, f.message])));
      setFormError(questionErrorMessage(err, 'The question could not be saved.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <PageShell
      trail={[{ label: 'Questions', href: '/content-creator' }]}
      title="New question"
      subtitle="It is saved as a draft until you publish it."
      actions={<ActionButton action="close" href="/content-creator">Back to questions</ActionButton>}
    >
      <Panel>
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          {formError && <Notice tone="error">{formError}</Notice>}
          <Select
            label="Licence category"
            name="category"
            value={category}
            options={CATEGORY_OPTIONS}
            onChange={(e) => setCategory(e.target.value as LicenceCategory)}
            error={errors.licence_category}
          />
          <Select
            label="Question type"
            name="type"
            value={type}
            options={TYPE_OPTIONS}
            onChange={(e) => setType(e.target.value as QuestionType)}
          />
          <Input label="Name" name="name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} />
          <Textarea
            label="Question"
            name="questionText"
            rows={3}
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            error={errors.questionText}
          />
          <p className={styles.optionsTitle}>Answer options</p>
          {options.map((option, index) => (
            <div key={index} className={styles.optionRow}>
              <Input
                label={`Option ${index + 1}`}
                name={`option-${index}`}
                value={option.text}
                onChange={(e) => updateOption(index, { text: e.target.value })}
              />
              <Checkbox
                label="Correct"
                name={`correct-${index}`}
                checked={option.isCorrect}
                onChange={(e) => updateOption(index, { isCorrect: e.target.checked })}
              />
            </div>
          ))}
          {errors.options && <Notice tone="error">{errors.options}</Notice>}
          <Textarea
            label="Explanation (shown after the test)"
            name="explanation"
            rows={2}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
          />
          <div className={styles.footer}>
            <Button type="submit" fullWidth={false} isLoading={isSaving}>
              Save question
            </Button>
          </div>
        </form>
      </Panel>
    </PageShell>
  );
};

export default QuestionForm;
