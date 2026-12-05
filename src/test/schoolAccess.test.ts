import { describe, expect, it } from 'vitest';
import { canAccessBoardQuestions } from '@/lib/schoolAccess';
import { buildStudentLearningContext, shouldBlockBoardQuestions } from '../../supabase/functions/_shared/student-learning';
describe('saved class board-question policy', () => {
  it.each([6,7,8])('Class %i cannot open Board questions', (value) => {
    expect(canAccessBoardQuestions(value)).toBe(false);
    expect(shouldBlockBoardQuestions(value, 'ঢাকা বোর্ডের প্রশ্ন দাও')).toBe(true);
    expect(buildStudentLearningContext(value)).toContain('have no Board Questions');
  });
  it.each([9,10])('Class %i may use verified Board questions', (value) => {
    expect(canAccessBoardQuestions(value)).toBe(true);
    expect(shouldBlockBoardQuestions(value, 'Board questions')).toBe(false);
  });
  it('keeps Class 6 textbook practice available', () => expect(shouldBlockBoardQuestions(6, 'গণিতের অনুশীলন দাও')).toBe(false));
  it('cannot use a Board mode to bypass Class 7', () => expect(shouldBlockBoardQuestions(7, 'দাও', 'board-question')).toBe(true));
});