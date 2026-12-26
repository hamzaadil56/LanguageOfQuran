import { ACTIVITY_TYPES, type ActivityInput, type ActivityType } from '@loq/contracts';
import { uid } from './format';

export function shortId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 7)}`;
}

export function localizedExample(): Record<string, string> {
  return { ur: '', en: '' };
}

export function defaultPayload(type: ActivityType): any {
  switch (type) {
    case 'explanation':
      return {
        blocks: {
          version: 1,
          blocks: [{ type: 'paragraph', text: { ur: 'وضاحت یہاں لکھیں۔', en: 'Write the explanation here.' } }],
        },
      };
    case 'explore_collection':
      return {
        layout: 'cards',
        items: [
          {
            id: shortId('item'),
            primary: 'ا',
            secondary: { ur: 'الف', en: 'Alif' },
          },
        ],
      };
    case 'mcq':
      return {
        options: [
          { id: shortId('opt'), label: { ur: 'پہلا آپشن', en: 'First option' } },
          { id: shortId('opt'), label: { ur: 'دوسرا آپشن', en: 'Second option' } },
        ],
        selectionMode: 'single',
        correctOptionIds: [],
      };
    case 'classification':
      return {
        categories: [
          { id: shortId('cat'), label: { ur: 'حروف', en: 'Huruf' } },
          { id: shortId('cat'), label: { ur: 'حرکات', en: 'Harakat' } },
        ],
        items: [
          { id: shortId('cls'), text: 'ا', correctCategoryId: '' },
        ],
      };
    case 'matching':
      return {
        left: [
          { id: shortId('l'), text: { ur: 'ا', en: 'Alif' }, arabic: 'ا' },
          { id: shortId('l'), text: { ur: 'ب', en: 'Ba' }, arabic: 'ب' },
        ],
        right: [
          { id: shortId('r'), text: { ur: 'الف', en: 'Alif' } },
          { id: shortId('r'), text: { ur: 'با', en: 'Ba' } },
        ],
        correctMatches: {},
      };
    case 'listening':
      return {
        audioAssetId: null,
        replayLimit: 2,
        transcript: { ur: '', en: '' },
        showTranscriptAfterSubmit: true,
        options: [
          { id: shortId('opt'), label: { ur: 'پہلا آپشن', en: 'First option' } },
          { id: shortId('opt'), label: { ur: 'دوسرا آپشن', en: 'Second option' } },
        ],
        correctOptionId: '',
      };
    case 'speaking':
      return {
        targetText: 'بِسْمِ اللَّهِ',
        targetTransliteration: { ur: 'بسم اللہ', en: 'Bismillah' },
        note: { ur: '', en: '' },
        maxSeconds: 15,
        provider: 'manual',
        passScore: 0.7,
      };
    case 'fill_blank':
      return {
        parts: [
          { kind: 'text', text: { ur: 'حروفِ ہجاء میں ', en: 'There are ' } },
          {
            kind: 'blank',
            id: shortId('blank'),
            acceptedAnswers: ['28'],
            inputMode: 'text',
          },
          { kind: 'text', text: { ur: ' حروف ہیں۔', en: ' letters.' } },
        ],
      };
    case 'ordering':
      return {
        items: [
          { id: shortId('ord'), text: { ur: 'پہلا', en: 'First' } },
          { id: shortId('ord'), text: { ur: 'دوسرا', en: 'Second' } },
        ],
        correctOrderIds: [],
      };
    case 'diagram':
      return {
        layout: 'tree',
        interactive: true,
        nodes: [
          { id: shortId('dn'), label: { ur: 'مرکزی', en: 'Root' }, parentId: null },
        ],
        edges: [],
      };
    case 'image_question':
      return {
        imageAssetId: '',
        alt: { ur: 'تصویر', en: 'Image' },
        caption: { ur: '', en: '' },
        options: [
          { id: shortId('opt'), label: { ur: 'پہلا آپشن', en: 'First option' } },
          { id: shortId('opt'), label: { ur: 'دوسرا آپشن', en: 'Second option' } },
        ],
        correctOptionId: '',
      };
    case 'word_selection':
      return {
        instruction: { ur: 'درست الفاظ منتخب کریں۔', en: 'Select the correct words.' },
        tokens: [
          { id: shortId('tok'), text: 'ا', correct: true },
          { id: shortId('tok'), text: 'ب', correct: false },
        ],
      };
    case 'comparison':
      return {
        columns: [
          { id: shortId('col'), label: { ur: 'پہلا', en: 'First' } },
          { id: shortId('col'), label: { ur: 'دوسرا', en: 'Second' } },
        ],
        rows: [
          {
            id: shortId('row'),
            label: { ur: 'خصوصیت', en: 'Feature' },
            cells: {},
          },
        ],
      };
    case 'scenario':
      return {
        scenario: { ur: 'منظرنامہ یہاں لکھیں۔', en: 'Describe the scenario here.' },
        passageArabic: '',
        options: [
          { id: shortId('opt'), label: { ur: 'پہلا آپشن', en: 'First option' } },
          { id: shortId('opt'), label: { ur: 'دوسرا آپشن', en: 'Second option' } },
        ],
        correctOptionId: '',
      };
    default:
      return {};
  }
}

export function createActivity(nodeId: string, type: ActivityType, position = 0): ActivityInput {
  return {
    id: uid(),
    key: `${type}-${Math.random().toString(36).slice(2, 7)}`,
    nodeId,
    position,
    activityType: type,
    schemaVersion: 1,
    prompt: { ur: 'سوال یہاں لکھیں۔', en: `New ${type.replace(/_/g, ' ')} activity` },
    payload: defaultPayload(type),
    hints: [],
    feedback: {},
    cognitiveStage: type === 'explanation' ? 'comprehension' : 'retrieval',
    communicationModes: ['text'],
    difficulty: 2,
    estimatedSeconds: 20,
    scoring: { weight: 1, masteryWeight: 1 },
    conceptIds: [],
    objectiveIds: [],
    origin: 'human',
  };
}

export { ACTIVITY_TYPES };
