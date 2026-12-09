/** Student calls that fail in a row before the run stops: one is a flaky call, a streak is a broken setup (most often a sandbox that cannot start). */
export const MAX_CONSECUTIVE_STUDENT_FAILURES = 3;

export class StudentKeepsFailing extends Error {}

/** The streak after one more student call: a success resets it, a failure extends it. */
export const nextFailureStreak = (streak: number, failed: boolean): number => (failed ? streak + 1 : 0);

export const streakIsFatal = (streak: number): boolean => streak >= MAX_CONSECUTIVE_STUDENT_FAILURES;
