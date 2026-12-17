'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { finishAttempt, getAttempt, getAttemptResult, startAttempt, submitAnswer } from '@/api/attemptService';
import { questionErrorCode, questionErrorMessage } from '@/api/questionErrors';
import { getTest } from '@/api/testService';
import { ActionButton } from '@/components/common/Form/ActionButton';
import Button from '@/components/common/Form/Button';
import Checkbox from '@/components/common/Form/Checkbox';
import StatusPill from '@/components/common/Form/StatusPill';
import Panel from '@/components/common/Panel';
import Notice from '@/components/common/Panel/Notice';
import PageShell from '@/components/PageShell';
import { useAsyncData } from '@/hooks/useAsyncData';
import type { AttemptResult } from '@/types/attempt';
import type { Test, TestItem } from '@/types/test';
import styles from './TestRunner.module.css';

/** The page a test belongs to, shown between Home and the test title. */
const TESTS_TRAIL = [{ label: 'Practice tests', href: '/student/tests' }];

interface RunnerStart {
  test: Test;
  attemptId: number;
  /** Questions still to answer (a resumed attempt skips the answered ones). */
  todo: TestItem[];
}

/** Opens the test, starts or resumes the caller's attempt and lists what is left to answer. */
async function loadRunner(testId: number): Promise<RunnerStart> {
  const test = await getTest(testId);
  const attempt = await startAttempt(testId);
  const clock = await getAttempt(attempt.tta_id);
  const answered = new Set(clock.answered_qst_ids);
  const todo = [...(test.questions ?? [])].sort((a, b) => a.sort_order - b.sort_order).filter((q) => !answered.has(q.qst_id));
  return { test, attemptId: attempt.tta_id, todo };
}

const TestRunner = () => {
  const params = useParams<{ id: string }>();
  const testId = Number(params.id);
  const { data, isLoading, error } = useAsyncData(() => loadRunner(testId), [testId]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [result, setResult] = useState<AttemptResult | null>(null);

  const finish = async (attemptId: number) => {
    await finishAttempt(attemptId);
    setResult(await getAttemptResult(attemptId));
  };

  const handleNext = async () => {
    if (!data) return;
    const question = data.todo[index];
    setIsSaving(true);
    setSaveError('');
    try {
      try {
        await submitAnswer(data.attemptId, { qst_id: question.qst_id, selected_option_indices: selected });
      } catch (err) {
        // The answer is already stored (a retried request): carry on.
        if (questionErrorCode(err) !== 'duplicate_answer') throw err;
      }
      setSelected([]);
      if (index + 1 < data.todo.length) {
        setIndex(index + 1);
      } else {
        await finish(data.attemptId);
      }
    } catch (err) {
      console.error('[TestRunner] Saving the answer failed:', err);
      setSaveError(questionErrorMessage(err, 'Your answer could not be saved. Try again.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleFinishNow = async () => {
    if (!data) return;
    setIsSaving(true);
    setSaveError('');
    try {
      await finish(data.attemptId);
    } catch (err) {
      console.error('[TestRunner] Finishing failed:', err);
      setSaveError(questionErrorMessage(err, 'The test could not be submitted. Try again.'));
    } finally {
      setIsSaving(false);
    }
  };

  const toggleOption = (optionIndex: number) => {
    setSelected((prev) => (prev.includes(optionIndex) ? prev.filter((i) => i !== optionIndex) : [...prev, optionIndex]));
  };

  const backLink = <ActionButton action="close" href="/student/tests">Back to tests</ActionButton>;

  if (result) {
    return (
      <PageShell trail={TESTS_TRAIL} title={result.test_title} subtitle={`Attempt ${result.attempt_no}`} actions={backLink}>
        <Panel title="Your result">
          <p className={styles.score}>
            {result.total_score ?? 0} / {result.total_questions ?? 0}
          </p>
          <StatusPill text={result.passed ? 'Passed' : 'Not passed'} variant={result.passed ? 'success' : 'danger'} />
          <ul className={styles.reviewList}>
            {result.review.map((item) => (
              <li key={item.qst_id} className={styles.reviewItem}>
                <span>{item.data.questionText}</span>
                <StatusPill text={item.is_correct ? 'Correct' : item.answered ? 'Wrong' : 'Skipped'} variant={item.is_correct ? 'success' : 'danger'} />
              </li>
            ))}
          </ul>
        </Panel>
      </PageShell>
    );
  }

  if (isLoading) {
    return (
      <PageShell trail={TESTS_TRAIL} title="Loading test">
        <Panel>
          <p className={styles.progress}>Opening the test...</p>
        </Panel>
      </PageShell>
    );
  }

  if (error || !data) {
    return (
      <PageShell trail={TESTS_TRAIL} title="Test" actions={backLink}>
        <Panel>
          <Notice tone="error">{questionErrorMessage(error, 'This test could not be opened.')}</Notice>
        </Panel>
      </PageShell>
    );
  }

  const question = data.todo[index];

  if (!question) {
    return (
      <PageShell trail={TESTS_TRAIL} title={data.test.title}>
        <Panel>
          <p className={styles.progress}>Every question is answered.</p>
          {saveError && <Notice tone="error">{saveError}</Notice>}
          <Button fullWidth={false} onClick={handleFinishNow} isLoading={isSaving}>
            Submit test
          </Button>
        </Panel>
      </PageShell>
    );
  }

  return (
    <PageShell trail={TESTS_TRAIL} title={data.test.title} subtitle={data.test.description}>
      <Panel>
        <div className={styles.question}>
          <p className={styles.progress}>
            Question {index + 1} of {data.todo.length}
          </p>
          <h2 className={styles.questionText}>{question.data.questionText}</h2>
          <div className={styles.options}>
            {question.data.options.map((option, optionIndex) => (
              <Checkbox
                key={optionIndex}
                label={option.text ?? `Option ${optionIndex + 1}`}
                name={`option-${optionIndex}`}
                checked={selected.includes(optionIndex)}
                onChange={() => toggleOption(optionIndex)}
              />
            ))}
          </div>
          {saveError && <Notice tone="error">{saveError}</Notice>}
          <div className={styles.footer}>
            <Button fullWidth={false} onClick={handleNext} isLoading={isSaving} disabled={selected.length === 0}>
              {index + 1 < data.todo.length ? 'Save and next' : 'Save and finish'}
            </Button>
          </div>
        </div>
      </Panel>
    </PageShell>
  );
};

export default TestRunner;
