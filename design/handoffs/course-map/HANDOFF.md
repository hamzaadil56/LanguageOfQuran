# Mobile Handoff — Course map

- **Screen ID:** `course-map`
- **Group:** `course`
- **Frame:** `portal/src/screens/frames/course-map/screen.tsx`
- **Source:** `mobile/src/pages/course/CourseMapPage.tsx`

## Manifest

```json
{
  "id": "course-map",
  "title": "Course map",
  "group": "course",
  "description": "Journey map with the course title, learner greeting, XP and level, the active module banner, one topic station board (3D banner with an extruded edge, beveled face, and two shaded cylindrical rods, no wrapping card, no progress label), two lesson nodes (lesson 1 completed, lesson 2 current), and the start button in a footer at the bottom of the screen. Learner stats and lesson progress are sample data.",
  "source": "mobile/src/pages/course/CourseMapPage.tsx",
  "hotspots": [
    {
      "id": "start",
      "label": "شروع کریں"
    }
  ]
}
```

## Hotspots

| Hotspot | Label |
| --- | --- |
| `start` | شروع کریں |

## Flow connections

### Activity tour (`activity-tour`)

Flow file: `portal/src/flows/activity-tour.json`

**Outgoing**
- `course-map.start → lesson-explanation`

**Incoming**
- `lesson-result.exit → course-map`
- `lesson-explanation.exit → course-map`
- `lesson-explore-collection.exit → course-map`
- `lesson-mcq.exit → course-map`
- `lesson-classification.exit → course-map`
- `lesson-matching.exit → course-map`
- `lesson-listening.exit → course-map`
- `lesson-speaking.exit → course-map`
- `lesson-fill-blank.exit → course-map`
- `lesson-ordering.exit → course-map`
- `lesson-diagram.exit → course-map`
- `lesson-image-question.exit → course-map`
- `lesson-word-selection.exit → course-map`
- `lesson-comparison.exit → course-map`
- `lesson-scenario.exit → course-map`
- `lesson-feedback-correct.exit → course-map`
- `lesson-toast.exit → course-map`

### Lesson: Huruf (`lesson-huruf`)

Flow file: `portal/src/flows/lesson-huruf.json`

**Outgoing**
- `course-map.start → lesson-mcq`

**Incoming**
- `lesson-result.exit → course-map`
- `lesson-mcq.exit → course-map`
- `lesson-feedback-correct.exit → course-map`
- `lesson-explanation.exit → course-map`
- `lesson-explore-collection.exit → course-map`
- `lesson-classification.exit → course-map`
- `lesson-matching.exit → course-map`
- `lesson-ordering.exit → course-map`
- `lesson-word-selection.exit → course-map`
- `lesson-listening.exit → course-map`
- `lesson-toast.exit → course-map`

### Onboarding (`onboarding`)

Flow file: `portal/src/flows/onboarding.json`

**Outgoing**
- _None._

**Incoming**
- `dua.continue → course-map`

## Mapping

See [portal/docs/mobile-handoff.md](../../../portal/docs/mobile-handoff.md) for the Tailwind to React Native token and primitive mapping, target file layout, and acceptance checks.

## Before mobile implementation

- [x] Target feature/module and destination files confirmed
- [x] Route entry and exit points confirmed
- [x] Data source, API, and state ownership confirmed
- [x] Copy and assets finalized
