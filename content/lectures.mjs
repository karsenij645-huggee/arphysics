// Each verified lesson is recorded once: {id, title, grade, lesson?, duration?}.
// A paragraph lists lessons in viewing order: [{id, focus?, start?}].
// focus describes a partial match. start is a verified offset in seconds.
export const lectures = [];
export const lectureMatches = {};
