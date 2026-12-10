export const STUDY_TIMER_MINUTES = [30, 60, 120, 180] as const;

export type StudyTimerMinutes = (typeof STUDY_TIMER_MINUTES)[number];
/** Window event other screens dispatch (detail = minutes) to choose the daily study goal. */
export const STUDY_GOAL_EVENT = "ssc-study-goal";
export const chooseStudyGoal = (minutes: number) => window.dispatchEvent(new CustomEvent(STUDY_GOAL_EVENT, { detail: minutes }));
