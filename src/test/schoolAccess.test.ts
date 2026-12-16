import { describe, expect, it } from 'vitest';
import { canAccessBoardQuestions, schoolBookScope } from '@/lib/schoolAccess';
import { buildStudentLearningContext, shouldBlockBoardQuestions } from '../../supabase/functions/_shared/student-learning';
describe('saved class board-question policy', () => {
  it.each([6,7,8])('Class %i cannot open Board questions', (value) => {
    expect(canAccessBoardQuestions(value)).toBe(false);
    expect(shouldBlockBoardQuestions(value, 'ঢাকা বোর্ডের প্রশ্ন দাও', '', 'school')).toBe(true);
    expect(buildStudentLearningContext(value, 'school')).toContain('have no Board Questions');
  });
  it.each([9,10])('Class %i may use verified Board questions', (value) => {
    expect(canAccessBoardQuestions(value)).toBe(true);
    expect(shouldBlockBoardQuestions(value, 'Board questions', '', 'school')).toBe(false);
  });
  it('keeps Class 6 textbook practice available', () => expect(shouldBlockBoardQuestions(6, 'গণিতের অনুশীলন দাও')).toBe(false));
  it('cannot use a Board mode to bypass Class 7', () => expect(shouldBlockBoardQuestions(7, 'দাও', 'board-question', 'school')).toBe(true));
});

describe('class and board book scope', () => {
  it('keeps Madrasa books separate from School books', () => {
    expect(schoolBookScope({ student_class: 8, education_type: 'madrasa' })).toEqual({ studentClass: 8, educationType: 'madrasa', edition: 2026, medium: 'bn' });
    expect(schoolBookScope({ student_class: 8, education_type: 'school' })).toEqual({ studentClass: 8, educationType: 'school', edition: 2026, medium: 'bn' });
    expect(schoolBookScope({ student_class: 8, education_type: null })).toBeNull();
    expect(schoolBookScope({ student_class: 8, education_type: "invalid" })).toBeNull();
  });
  it('requires an explicit School/Madrasa choice and rejects an unknown class', () => {
    expect(schoolBookScope({ student_class: '10', education_type: null })).toBeNull();
    expect(schoolBookScope({ student_class: '10', education_type: 'school' })?.educationType).toBe('school');
    expect(schoolBookScope({ student_class: 11, education_type: 'madrasa' })).toBeNull();
  });
});