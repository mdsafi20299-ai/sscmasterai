export const STUDY_TIMER_MINUTES = [30, 60, 120, 180] as const;

export type StudyTimerMinutes = (typeof STUDY_TIMER_MINUTES)[number];