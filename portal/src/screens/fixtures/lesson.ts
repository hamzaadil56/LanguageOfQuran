export type LessonActivityType =
  | 'explanation'
  | 'explore_collection'
  | 'mcq'
  | 'classification'
  | 'matching'
  | 'listening'
  | 'speaking'
  | 'fill_blank'
  | 'ordering'
  | 'diagram'
  | 'image_question'
  | 'word_selection'
  | 'comparison'
  | 'scenario';

export interface LessonFixture {
  lessonTitle: string;
  section: { icon: string; title: string };
  stepLabel: string;
  progress: number;
  difficulty: number;
  activity: {
    type: LessonActivityType;
    prompt: string;
    instructions?: string;
    attemptLabel?: string;
    demo: Record<string, unknown>;
  };
}

export type ExplanationBlock =
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'bullet_list'; items: string[] }
  | { type: 'callout'; tone: 'info' | 'warning' | 'success'; text: string }
  | { type: 'example'; arabic: string; translation?: string };

export interface ExplanationDemo {
  blocks: ExplanationBlock[];
}

export interface ExploreItem {
  id: string;
  glyph: string;
  name: string;
}

export interface ExploreCollectionDemo {
  caption: string;
  items: ExploreItem[];
  selectedId: string;
}

export interface OptionDemo {
  id: string;
  label: string;
  arabic?: string;
}

export interface McqDemo {
  options: OptionDemo[];
  selectedOptionId?: string;
}

export interface ClassificationDemo {
  categories: Array<{ id: string; label: string }>;
  items: Array<{ id: string; text: string }>;
  answers: Record<string, string>;
}

export interface MatchingDemo {
  left: Array<{ id: string; arabic: string }>;
  right: Array<{ id: string; text: string; detail?: string }>;
  matches: Record<string, string>;
}

export interface ListeningDemo {
  replayLimit: number;
  options: OptionDemo[];
  selectedOptionId?: string;
  transcript?: string;
  showTranscript: boolean;
}

export interface OrderingDemo {
  items: Array<{ id: string; arabic: string }>;
  order: string[];
}

export interface WordSelectionDemo {
  tokens: Array<{ id: string; text: string }>;
  selectedTokenIds: string[];
}

export interface SpeakingDemo {
  targetText: string;
  transliteration: string;
  note: string;
  options: OptionDemo[];
  selectedOptionId?: string;
}

export type FillBlankPart = { type: 'text'; text: string } | { type: 'blank'; accepted: string };

export interface FillBlankDemo {
  parts: FillBlankPart[];
  wordBank: string[];
}

export interface DiagramDemo {
  nodes: Array<{ id: string; label: string; parentId?: string }>;
}

export interface ImageQuestionDemo {
  caption: string;
  options: OptionDemo[];
  selectedOptionId?: string;
}

export interface ComparisonDemo {
  columns: Array<{ arabic: string; name: string; detail: string }>;
  footnote: string;
}

export interface ScenarioDemo {
  passage: string;
  scenario: string;
  options: OptionDemo[];
  selectedOptionId?: string;
}

const lessonTitle = 'حروفِ ہجاء اور بنیادی حرکات';

const LETTER_NAMES: Array<[string, string]> = [
  ['ا', 'اَلِف'],
  ['ب', 'بَاء'],
  ['ت', 'تَاء'],
  ['ث', 'ثَاء'],
  ['ج', 'جِيم'],
  ['ح', 'حَاء'],
  ['خ', 'خَاء'],
  ['د', 'دَال'],
  ['ذ', 'ذَال'],
  ['ر', 'رَاء'],
  ['ز', 'زَاي'],
  ['س', 'سِين'],
  ['ش', 'شِين'],
  ['ص', 'صَاد'],
  ['ض', 'ضَاد'],
  ['ط', 'طَاء'],
  ['ظ', 'ظَاء'],
  ['ع', 'عَين'],
  ['غ', 'غَين'],
  ['ف', 'فَاء'],
  ['ق', 'قَاف'],
  ['ك', 'كَاف'],
  ['ل', 'لَام'],
  ['م', 'مِيم'],
  ['ن', 'نُون'],
  ['ه', 'هَاء'],
  ['و', 'وَاو'],
  ['ي', 'يَاء'],
];

const learnSection = { icon: '◉', title: 'سمجھ' };
const attentionSection = { icon: '◈', title: 'توجہ' };
const practiceSection = { icon: '✦', title: 'مشق' };

export const activityFixtures: Record<LessonActivityType, LessonFixture> = {
  explanation: {
    lessonTitle,
    section: learnSection,
    stepLabel: '۲ / ۱۲',
    progress: 2 / 12,
    difficulty: 1,
    activity: {
      type: 'explanation',
      prompt: 'حروفِ ہجاء کیا ہیں؟',
      demo: {
        blocks: [
          { type: 'heading', text: 'حروفِ ہجاء کیا ہیں؟' },
          {
            type: 'paragraph',
            text: 'عربی زبان میں بنیادی حیثیت حروفِ ہجاء کو حاصل ہے۔ جنہیں ہم اردو میں حروفِ تہجی اور انگریزی میں Alphabet کہتے ہیں۔',
          },
          {
            type: 'callout',
            tone: 'info',
            text: 'اگلے مرحلے میں ہر حرف پر ٹیپ کر کے اس کا نام دیکھیں اور تلفظ سنیں۔',
          },
          {
            type: 'example',
            arabic: 'بَ بِ بُ',
            translation: 'بَ میں زبر ہے، بِ میں زیر ہے اور بُ میں پیش ہے۔',
          },
        ],
      } satisfies ExplanationDemo,
    },
  },
  explore_collection: {
    lessonTitle,
    section: learnSection,
    stepLabel: '۳ / ۱۲',
    progress: 3 / 12,
    difficulty: 1,
    activity: {
      type: 'explore_collection',
      prompt: 'کسی بھی حرف پر ٹیپ کریں، اس کا نام دیکھیں اور تلفظ سنیں۔',
      demo: {
        caption: 'کسی بھی حرف پر ٹیپ کریں، اس کا نام دیکھیں اور تلفظ سنیں۔',
        items: LETTER_NAMES.map(([glyph, name], index) => ({
          id: `letter-${String(index + 1).padStart(2, '0')}`,
          glyph,
          name,
        })),
        selectedId: 'letter-01',
      } satisfies ExploreCollectionDemo,
    },
  },
  mcq: {
    lessonTitle,
    section: attentionSection,
    stepLabel: '۱ / ۱۲',
    progress: 1 / 12,
    difficulty: 1,
    activity: {
      type: 'mcq',
      prompt: 'عربی زبان میں بنیادی حیثیت کن کی ہے؟',
      demo: {
        options: [
          { id: 'letters', label: 'حروفِ ہجاء' },
          { id: 'harakat', label: 'حرکات' },
          { id: 'words', label: 'الفاظ' },
        ],
        selectedOptionId: 'letters',
      } satisfies McqDemo,
    },
  },
  classification: {
    lessonTitle,
    section: practiceSection,
    stepLabel: '۵ / ۱۲',
    progress: 5 / 12,
    difficulty: 2,
    activity: {
      type: 'classification',
      prompt: 'درج ذیل میں سے ہر ایک کی درست قسم منتخب کریں۔',
      demo: {
        categories: [
          { id: 'huruf', label: 'حروفِ ہجاء' },
          { id: 'harakat', label: 'حرکات' },
        ],
        items: [
          { id: 'c1', text: 'ا' },
          { id: 'c2', text: 'بَ' },
          { id: 'c3', text: 'ت' },
          { id: 'c4', text: 'بِ' },
          { id: 'c5', text: 'ج' },
          { id: 'c6', text: 'بُ' },
        ],
        answers: {
          c1: 'huruf',
          c2: 'harakat',
          c3: 'huruf',
          c4: 'harakat',
          c5: 'huruf',
          c6: 'harakat',
        },
      } satisfies ClassificationDemo,
    },
  },
  matching: {
    lessonTitle,
    section: practiceSection,
    stepLabel: '۷ / ۱۲',
    progress: 7 / 12,
    difficulty: 2,
    activity: {
      type: 'matching',
      prompt: 'حرکت کو اس کے نام سے جوڑیں۔',
      demo: {
        left: [
          { id: 'l1', arabic: 'بَ' },
          { id: 'l2', arabic: 'بِ' },
          { id: 'l3', arabic: 'بُ' },
        ],
        right: [
          { id: 'r1', text: 'زبر', detail: 'فَتْحَة' },
          { id: 'r2', text: 'زیر', detail: 'كَسْرَة' },
          { id: 'r3', text: 'پیش', detail: 'ضَمَّة' },
        ],
        matches: { l1: 'r1' },
      } satisfies MatchingDemo,
    },
  },
  listening: {
    lessonTitle,
    section: practiceSection,
    stepLabel: '۹ / ۱۲',
    progress: 9 / 12,
    difficulty: 1,
    activity: {
      type: 'listening',
      prompt: 'تلفظ سنیں اور درست حرف منتخب کریں۔',
      demo: {
        replayLimit: 3,
        options: [
          { id: 'a', label: 'ج', arabic: 'ج' },
          { id: 'b', label: 'ح', arabic: 'ح' },
          { id: 'c', label: 'خ', arabic: 'خ' },
        ],
        selectedOptionId: 'a',
        transcript: 'جِيم',
        showTranscript: false,
      } satisfies ListeningDemo,
    },
  },
  ordering: {
    lessonTitle,
    section: practiceSection,
    stepLabel: '۸ / ۱۲',
    progress: 8 / 12,
    difficulty: 1,
    activity: {
      type: 'ordering',
      prompt: 'حروفِ ہجاء کی ابتدائی ترتیب درست کریں۔',
      demo: {
        items: [
          { id: 'alif', arabic: 'ا' },
          { id: 'ba', arabic: 'ب' },
          { id: 'ta', arabic: 'ت' },
          { id: 'tha', arabic: 'ث' },
        ],
        order: ['alif', 'ta', 'ba', 'tha'],
      } satisfies OrderingDemo,
    },
  },
  word_selection: {
    lessonTitle,
    section: practiceSection,
    stepLabel: '۸ / ۱۲',
    progress: 8 / 12,
    difficulty: 2,
    activity: {
      type: 'word_selection',
      prompt: 'صرف حروفِ ہجاء (بغیر حرکت) منتخب کریں۔',
      instructions: 'ہر درست حرف پر ٹیپ کریں۔',
      demo: {
        tokens: [
          { id: 't1', text: 'ا' },
          { id: 't2', text: 'بَ' },
          { id: 't3', text: 'ت' },
          { id: 't4', text: 'جِ' },
        ],
        selectedTokenIds: ['t1', 't3'],
      } satisfies WordSelectionDemo,
    },
  },
  speaking: {
    lessonTitle,
    section: practiceSection,
    stepLabel: '۱۱ / ۱۲',
    progress: 11 / 12,
    difficulty: 1,
    activity: {
      type: 'speaking',
      prompt: 'یہ آواز دہرائیں اور اپنی تلاوت کا جائزہ لیں۔',
      demo: {
        targetText: 'بَ',
        transliteration: 'ba',
        note: 'زبر کے ساتھ باء',
        options: [
          { id: 'good-plus', label: 'بہت اچھا' },
          { id: 'good', label: 'اچھا' },
          { id: 'again', label: 'دوبارہ کوشش' },
        ],
        selectedOptionId: 'good',
      } satisfies SpeakingDemo,
    },
  },
  fill_blank: {
    lessonTitle,
    section: practiceSection,
    stepLabel: '۱۲ / ۱۲',
    progress: 1,
    difficulty: 2,
    activity: {
      type: 'fill_blank',
      prompt: 'خالی جگہ پر درست حرف لگائیں۔',
      demo: {
        parts: [
          { type: 'text', text: 'حروفِ ہجاء کی ابتدا ' },
          { type: 'blank', accepted: 'ا' },
          { type: 'text', text: ' سے ہوتی ہے۔' },
        ],
        wordBank: ['ا', 'ب', 'ت'],
      } satisfies FillBlankDemo,
    },
  },
  diagram: {
    lessonTitle,
    section: learnSection,
    stepLabel: '۴ / ۱۲',
    progress: 4 / 12,
    difficulty: 1,
    activity: {
      type: 'diagram',
      prompt: 'نقشے میں حروفِ ہجاء اور حرکات کی تقسیم دیکھیں۔',
      demo: {
        nodes: [
          { id: 'huruf', label: 'حروفِ ہجاء' },
          { id: 'harakat', label: 'حرکات' },
          { id: 'alif', label: 'ا', parentId: 'huruf' },
          { id: 'fatha', label: 'بَ', parentId: 'harakat' },
          { id: 'kasra', label: 'بِ', parentId: 'harakat' },
        ],
      } satisfies DiagramDemo,
    },
  },
  image_question: {
    lessonTitle,
    section: attentionSection,
    stepLabel: '۱۰ / ۱۲',
    progress: 10 / 12,
    difficulty: 2,
    activity: {
      type: 'image_question',
      prompt: 'تصویر دیکھیں اور درست حرکت منتخب کریں۔',
      demo: {
        caption: 'تصویر دیکھیں',
        options: [
          { id: 'fatha', label: 'بَ', arabic: 'بَ' },
          { id: 'kasra', label: 'بِ', arabic: 'بِ' },
          { id: 'damma', label: 'بُ', arabic: 'بُ' },
        ],
        selectedOptionId: 'fatha',
      } satisfies ImageQuestionDemo,
    },
  },
  comparison: {
    lessonTitle,
    section: learnSection,
    stepLabel: '۶ / ۱۲',
    progress: 6 / 12,
    difficulty: 2,
    activity: {
      type: 'comparison',
      prompt: 'زبر اور زیر والی حرکات کا موازنہ دیکھیں۔',
      demo: {
        columns: [
          { arabic: 'بَ', name: 'زبر', detail: 'فتحہ' },
          { arabic: 'بِ', name: 'زیر', detail: 'کسرہ' },
        ],
        footnote: 'زبر اوپر، زیر نیچے',
      } satisfies ComparisonDemo,
    },
  },
  scenario: {
    lessonTitle,
    section: attentionSection,
    stepLabel: '۱۲ / ۱۲',
    progress: 1,
    difficulty: 3,
    activity: {
      type: 'scenario',
      prompt: 'منظر پڑھیں اور درست جواب منتخب کریں۔',
      demo: {
        passage: 'بَ بِ بُ',
        scenario: 'استاد نے پوچھا: حرف "بَ" پر کون سی حرکت لگی ہے؟',
        options: [
          { id: 'fatha', label: 'زبر' },
          { id: 'kasra', label: 'زیر' },
          { id: 'damma', label: 'پیش' },
        ],
        selectedOptionId: 'fatha',
      } satisfies ScenarioDemo,
    },
  },
};

export function getActivityFixture(type: LessonActivityType): LessonFixture {
  if (!Object.prototype.hasOwnProperty.call(activityFixtures, type)) {
    throw new Error(`Missing demo fixture for activity "${type}".`);
  }
  return activityFixtures[type] as LessonFixture;
}
