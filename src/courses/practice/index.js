// practice: course wrapper around the existing practice written test
// (src/exam.js + pack.json "exams"). This is NOT a drill course: it has no
// items/levels of its own, no new content and no fact-check beyond what each
// sampled course already checked. Selecting it from the landing page or
// catalog opens the pack's `written` exam directly (see src/app.js
// courseFromHash / landingCard, which redirect a course with an `exam` id to
// examHash({kind:'exam', id: course.exam}) instead of loading a drill).
//
// It stays a registered COURSES entry (not a FUTURE_COURSES/catalog-only
// idea) so the catalog/landing derive "released" the normal way: a row whose
// id is registered shows Released by itself (src/catalog-data.js).
//
// The question pool, weights, scoring and area report are owned entirely by
// src/exam.js and packs/aviation/pack.json `exams[].weights`; nothing here
// duplicates that logic. Every real-aviation released course must have a
// weight > 0 in pack.json so the practice test never misses or double-counts
// one (checked in test/exam-coverage.test.mjs, which also runs at release
// whenever the course list changes, not just for this course).

const BY_ID = new Map();

export default {
  id: 'practice',
  title: 'Practice knowledge test',
  summary: 'A full-length practice written test mixed from every released course, like the FAA Private Pilot Airplane knowledge test (PAR). No new content: it reuses the already fact-checked questions of the courses it draws from.',
  exam: 'written', // pack.json exams[].id this course opens (src/exam.js owns the engine)
  items: [],
  levels: [],
  itemById: (id) => BY_ID.get(id) || null,
  sources: [
    { title: "Pilot's Handbook of Aeronautical Knowledge (FAA-H-8083-25)", url: 'https://www.faa.gov/regulations_policies/handbooks_manuals/aviation/phak' },
    { title: 'FAA Airman Knowledge Testing Matrix', url: 'https://www.faa.gov/training_testing/testing/testing_matrix' }
  ]
};
