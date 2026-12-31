import { buildJourneyMap } from '../src/models/journey/journeyMap';
import { JOURNEY_PATH_FIXTURE } from './fixtures/journeyPath';

test('builds the pathway, chapters and topic banners from the backend path', () => {
  const map = buildJourneyMap(JOURNEY_PATH_FIXTURE, { learnerName: 'سارا' });
  expect(map.pathway.title).toBe('زبانِ قرآن');
  expect(map.learner.greeting).toBe('السلام علیکم، سارا');
  expect(map.learner.xpLabel).toBe('۱۲۰ XP');
  expect(map.learner.levelLabel).toBe('سطح ۲');
  expect(map.chapters.map(c => c.id)).toEqual(['m1', 'm2', 'm3']);
  expect(map.activeModuleId).toBe('m1');
  expect(map.activeModule).toMatchObject({
    title: 'پہلا قدم', region: 'بنیاد', tagline: 'حروف اور حرکات',
    symbol: 'ا', moduleLabel: 'ماڈیول ۱ از ۳', progressLabel: '۱ از ۴ اسباق',
  });
  expect(map.topics.map(t => t.id)).toEqual(['t1', 't2']);
  expect(map.topics.map(t => t.bannerState)).toEqual(['started', 'untouched']);
  expect(map.topics[0].progressLabel).toBe('۱ از ۳ مکمل');
});

test('maps lesson circles, icons and next-lesson dock', () => {
  const map = buildJourneyMap(JOURNEY_PATH_FIXTURE);
  const [t1, t2] = map.topics;
  expect(t1.lessons[0]).toMatchObject({ id: 'l1', status: 'completed', icon: 'ا', numberLabel: '۱', canOpen: true, isCurrent: false });
  expect(t1.lessons[1]).toMatchObject({ id: 'l2', status: 'available', icon: 'ب', numberLabel: '۲', canOpen: true, isCurrent: true });
  expect(t1.lessons[2]).toMatchObject({ id: 'l3', status: 'locked', icon: '✦', numberLabel: '۳', canOpen: false });
  expect(t2.lessons[0].numberLabel).toBe('۴');
  expect(map.nextLesson).toMatchObject({
    lessonId: 'l2', lessonTitle: 'حرکات سیکھیں', topicTitle: 'حروف و حرکات', moduleTitle: 'پہلا قدم', icon: 'ب',
  });
  expect(map.dock).toMatchObject({
    eyebrow: 'اگلا سبق', title: 'حرکات سیکھیں', stepTitle: 'حروف و حرکات',
    canStart: true, buttonLabel: 'شروع کریں', lessonId: 'l2',
  });
});

test('selected module must be unlocked; completed modules can be viewed', () => {
  const m2 = buildJourneyMap(JOURNEY_PATH_FIXTURE, { selectedModuleId: 'm2' });
  expect(m2.activeModuleId).toBe('m2');
  expect(m2.topics[0]).toMatchObject({ bannerState: 'completed', progressLabel: '۱ از ۱ مکمل' });
  expect(m2.chapters.find(c => c.id === 'm2')?.selected).toBe(true);

  const locked = buildJourneyMap(JOURNEY_PATH_FIXTURE, { selectedModuleId: 'm3' });
  expect(locked.activeModuleId).toBe('m1');
  expect(locked.topics[0].id).toBe('t1');
});

test('handles empty, blocked and completed pathways without a next lesson', () => {
  const empty = buildJourneyMap({
    ...JOURNEY_PATH_FIXTURE, modules: [], activeModuleId: null,
    nextLessonId: null, completedLessons: 0, totalLessons: 0,
  });
  expect(empty.activeModuleId).toBeNull();
  expect(empty.activeModule).toBeNull();
  expect(empty.topics).toEqual([]);
  expect(empty.nextLesson).toBeNull();
  expect(empty.dock).toMatchObject({
    eyebrow: 'سفر کا آغاز',
    title: 'کوئی سبق شائع نہیں ہوا',
    stepTitle: 'ابھی کوئی سبق دستیاب نہیں',
    icon: '✦',
    canStart: false,
    buttonLabel: 'دستیاب نہیں',
    lessonId: null,
  });

  const blocked = buildJourneyMap({ ...JOURNEY_PATH_FIXTURE, nextLessonId: null });
  expect(blocked.nextLesson).toBeNull();
  expect(blocked.dock).toMatchObject({
    eyebrow: 'اگلا قدم',
    title: 'اگلا سبق مقفل',
    stepTitle: 'پچھلے اسباق مکمل کریں',
    icon: '✦',
    canStart: false,
    buttonLabel: 'دستیاب نہیں',
    lessonId: null,
  });

  const done = buildJourneyMap({
    ...JOURNEY_PATH_FIXTURE,
    nextLessonId: null,
    completedLessons: 6,
    totalLessons: 6,
  });
  expect(done.nextLesson).toBeNull();
  expect(done.dock).toMatchObject({
    eyebrow: 'سفر مکمل',
    title: 'زبانِ قرآن مکمل',
    stepTitle: 'تمام اسباق مکمل',
    icon: '✦',
    canStart: false,
    buttonLabel: 'زبانِ قرآن مکمل',
    lessonId: null,
  });
});
