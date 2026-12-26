import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { eq, sql } from 'drizzle-orm';
import {
  DEFAULT_COURSE_SETTINGS,
  lessonVersionDefinitionSchema,
  localizedTextSchema,
  type LocalizedText,
  type LessonVersionDefinition,
  type RichTextBlock,
} from '@loq/contracts';
import { getDb } from './client';
import {
  achievementDefinitions,
  adminUsers,
  assets,
  courses,
} from './schema';
import { config } from '../config';
import { hashPassword } from '../lib/password';
import * as authoring from '../modules/authoring/service';
import type { Actor } from '../modules/authoring/service';

function loc(ur: string, en?: string): LocalizedText {
  return localizedTextSchema.parse(en ? { ur, en } : { ur });
}

const LETTERS: Array<[string, string]> = [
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

const AUDIO_FILES = [
  'letter-01.wav',
  'letter-02.wav',
  'letter-03.wav',
  'letter-04.wav',
  'letter-05.wav',
  'haraka-01.wav',
  'haraka-02.wav',
  'haraka-03.wav',
];

async function ensureUser(
  email: string,
  password: string,
  role: 'admin' | 'author' | 'reviewer',
  displayName: string,
) {
  const db = getDb();
  const [existing] = await db
    .select()
    .from(adminUsers)
    .where(eq(adminUsers.email, email.toLowerCase()))
    .limit(1);
  if (existing) {
    return existing;
  }
  const [created] = await db
    .insert(adminUsers)
    .values({
      email: email.toLowerCase(),
      passwordHash: hashPassword(password),
      role,
      displayName,
    })
    .returning();
  return created;
}

async function seedAudioAssets(): Promise<Record<string, string>> {
  const db = getDb();
  const sourceDir = path.resolve(process.cwd(), '../mobile/src/assets/audio');
  const uploadsDir = path.resolve(process.cwd(), config.uploadsDir);
  await mkdir(uploadsDir, { recursive: true });
  const ids: Record<string, string> = {};
  for (const filename of AUDIO_FILES) {
    let buffer: Buffer;
    try {
      buffer = await readFile(path.join(sourceDir, filename));
    } catch {
      // eslint-disable-next-line no-console
      console.warn(`Seed audio missing: ${filename}; skipping asset`);
      continue;
    }
    const storageKey = `${randomUUID()}.wav`;
    await writeFile(path.join(uploadsDir, storageKey), buffer);
    const [asset] = await db
      .insert(assets)
      .values({
        filename,
        mimeType: 'audio/wav',
        kind: 'audio',
        sizeBytes: buffer.length,
        storageKey,
        metadata: { seededFrom: filename },
      })
      .returning();
    ids[filename.replace('.wav', '')] = asset.id;
  }
  return ids;
}

function buildLettersLesson(
  ids: {
    huruf: string;
    harakat: string;
    fatha: string;
    kasra: string;
    damma: string;
    audio: Record<string, string>;
    contentItemId: string;
  },
): {
  definition: LessonVersionDefinition;
  sourceActivityId: string;
  targetActivityId: string;
} {
  const {
    huruf,
    harakat,
    fatha,
    kasra,
    damma,
    audio,
    contentItemId,
  } = ids;

  const sections = [
    { key: 'attention', title: loc('توجہ', 'Attention'), icon: '◈', kind: 'lesson' as const, position: 0 },
    { key: 'learn', title: loc('سمجھ', 'Understanding'), icon: '◉', kind: 'lesson' as const, position: 1 },
    { key: 'practice', title: loc('مشق', 'Practice'), icon: '✦', kind: 'practice' as const, position: 2 },
    { key: 'assessment', title: loc('امتحان', 'Assessment'), icon: '⚑', kind: 'assessment' as const, position: 3 },
  ].map(section => ({ ...section, id: randomUUID() }));

  const [secAttention, secLearn, secPractice, secExam] = sections;

  const nodes = [
    {
      key: 'warmup',
      sectionId: secAttention.id,
      kind: 'activity' as const,
      title: loc('حروفِ ہجاء کیا ہیں؟', 'What are the Arabic letters?'),
      position: 0,
      config: { maxAttemptsPerItem: 2 },
    },
    {
      key: 'explain-letters',
      sectionId: secLearn.id,
      kind: 'activity' as const,
      title: loc('حروفِ ہجاء کی وضاحت', 'Explaining the Arabic letters'),
      position: 1,
      config: { maxAttemptsPerItem: 1 },
    },
    {
      key: 'explore-letters',
      sectionId: secLearn.id,
      kind: 'activity' as const,
      title: loc('حروفِ ہجاء کو دیکھیں', 'Explore the Arabic letters'),
      position: 2,
      config: { maxAttemptsPerItem: 1 },
    },
    {
      key: 'explain-harakat',
      sectionId: secLearn.id,
      kind: 'activity' as const,
      title: loc('حرکات کو پہچانیں', 'Recognise the harakat'),
      position: 3,
      config: { maxAttemptsPerItem: 1 },
    },
    {
      key: 'classify',
      sectionId: secPractice.id,
      kind: 'activity' as const,
      title: loc('حروف اور حرکات میں فرق', 'Letters vs harakat'),
      position: 4,
      config: { maxAttemptsPerItem: 2 },
    },
    {
      key: 'extra-example',
      sectionId: secPractice.id,
      kind: 'activity' as const,
      title: loc('اضافی مثال', 'Extra example'),
      position: 5,
      config: { maxAttemptsPerItem: 1 },
    },
    {
      key: 'matching',
      sectionId: secPractice.id,
      kind: 'activity' as const,
      title: loc('حرکات اور نام جوڑیں', 'Match harakat with their names'),
      position: 6,
      config: { maxAttemptsPerItem: 2 },
    },
    {
      key: 'practice-quiz',
      sectionId: secPractice.id,
      kind: 'activity' as const,
      title: loc('مشق کے سوالات', 'Practice questions'),
      position: 7,
      config: { maxAttemptsPerItem: 2 },
    },
    {
      key: 'listening',
      sectionId: secPractice.id,
      kind: 'activity' as const,
      title: loc('تلفظ کی پہچان', 'Recognise the pronunciation'),
      position: 8,
      config: { maxAttemptsPerItem: 2 },
    },
    {
      key: 'gate',
      sectionId: secExam.id,
      kind: 'assessment' as const,
      title: loc('عملی امتحان', 'Final assessment'),
      position: 9,
      config: {
        passThreshold: 0.8,
        scoringMode: 'accuracy',
        feedbackPolicy: 'immediate',
        maxAttemptsPerItem: 1,
      },
    },
    {
      key: 'remediation',
      sectionId: secExam.id,
      kind: 'activity' as const,
      title: loc('دوبارہ جائزہ: حرکات', 'Review: Harakat'),
      position: 10,
      config: { maxAttemptsPerItem: 1 },
    },
    {
      key: 'result',
      sectionId: null,
      kind: 'result' as const,
      title: loc('سبق مکمل', 'Lesson complete'),
      position: 11,
      config: {
        title: loc('شاباش! حروف اور حرکات کا سبق مکمل ہو گیا', 'Well done! You completed the letters and harakat lesson'),
        subtitle: loc('اب آپ حروفِ ہجاء اور بنیادی حرکات پہچان سکتے ہیں۔', 'You can now recognise the Arabic letters and basic harakat.'),
      },
    },
  ].map(node => ({ ...node, id: randomUUID() }));

  const nodeByKey = new Map(nodes.map(node => [node.key, node]));
  const n = (key: string) => nodeByKey.get(key)!;

  const explainBlocks: RichTextBlock[] = [
    { type: 'heading', level: 2, text: loc('حروفِ ہجاء کیا ہیں؟', 'What are Huruf al-Hijja?') },
    {
      type: 'paragraph',
      text: loc(
        'عربی زبان میں بنیادی حیثیت حروفِ ہجاء کو حاصل ہے۔ جنہیں ہم اردو میں حروفِ تہجی اور انگریزی میں Alphabet کہتے ہیں۔',
        'Arabic letters (huruf al-hijja) are the foundation of the Arabic language. They are called huruf-e-tahajji in Urdu and Alphabet in English.',
      ),
    },
    {
      type: 'callout',
      tone: 'info',
      text: loc(
        'اگلے مرحلے میں ہر حرف پر ٹیپ کر کے اس کا نام دیکھیں اور تلفظ سنیں۔',
        'In the next step, tap each letter to see its name and hear its pronunciation.',
      ),
    },
  ];

  const harakatTable: RichTextBlock = {
    type: 'table',
    headers: [loc('حرکت'), loc('عربی نام'), loc('اردو نام'), loc('اصطلاح')],
    rows: [
      [loc('بَ'), loc('فَتْحَة'), loc('زبر'), loc('مَفْتُوح')],
      [loc('بِ'), loc('كَسْرَة'), loc('زیر'), loc('مَكْسُور')],
      [loc('بُ'), loc('ضَمَّة'), loc('پیش'), loc('مَضْمُوم')],
    ],
  };

  const harakatBlocks: RichTextBlock[] = [
    { type: 'heading', level: 2, text: loc('حرکات کو پہچانیں', 'Recognise the Harakat') },
    {
      type: 'paragraph',
      text: loc(
        'عربی زبان کی دوسری اہم چیز حرکات ہیں۔ بنیادی حرکات زبر، زیر اور پیش ہیں۔',
        'The second essential part of the Arabic language is harakat. The basic harakat are zabar (fatha), zer (kasra) and pesh (damma).',
      ),
    },
    harakatTable,
    {
      type: 'bullet_list',
      items: [
        loc('جس حرف پر زبر ہو اس حرف کو مفتوح کہا جاتا ہے۔', 'A letter with fatha is called maf’tuh.'),
        loc('جس حرف پر زیر ہو اس حرف کو مکسور کہا جاتا ہے۔', 'A letter with kasra is called maksur.'),
        loc('جس حرف پر پیش ہو اس حرف کو مضموم کہا جاتا ہے۔', 'A letter with damma is called madmum.'),
      ],
    },
  ];

  const activities = [
    // 1. Attention warm-up
    {
      key: 'act-warmup',
      nodeId: n('warmup').id,
      position: 0,
      activityType: 'mcq' as const,
      prompt: loc('عربی زبان میں بنیادی حیثیت کن کی ہے؟', 'What holds the foundational place in the Arabic language?'),
      payload: {
        options: [
          { id: 'letters', label: loc('حروفِ ہجاء', 'Arabic letters') },
          { id: 'harakat', label: loc('حرکات', 'Harakat') },
          { id: 'words', label: loc('الفاظ', 'Words') },
        ],
        selectionMode: 'single',
        correctOptionIds: ['letters'],
      },
      hints: [{ id: 'h1', text: loc('سبق کے پہلے جملے کو یاد کریں۔', 'Recall the first sentence of the lesson.') }],
      feedback: {
        correct: loc('درست! عربی زبان کی بنیاد حروفِ ہجاء ہیں۔', 'Correct! Arabic letters are the foundation.'),
        incorrect: loc('ذرا غور کریں: بنیادی حیثیت حروفِ ہجاء کو حاصل ہے۔', 'Think again: the Arabic letters hold the foundational place.'),
        explanation: loc('عربی زبان میں بنیادی حیثیت حروفِ ہجاء کو حاصل ہے۔', 'Arabic letters are the foundation of the Arabic language.'),
      },
      cognitiveStage: 'attention' as const,
      communicationModes: ['text' as const, 'visual' as const],
      difficulty: 1,
      estimatedSeconds: 20,
      conceptIds: [huruf],
      origin: 'human' as const,
    },
    // 2. Explanation: letters
    {
      key: 'act-explain-letters',
      nodeId: n('explain-letters').id,
      position: 0,
      activityType: 'explanation' as const,
      prompt: loc('حروفِ ہجاء کیا ہیں؟', 'What are Huruf al-Hijja?'),
      payload: { contentItemId, blocks: { version: 1, blocks: explainBlocks } },
      feedback: { correct: loc('بہت خوب!', 'Great!') },
      cognitiveStage: 'comprehension' as const,
      communicationModes: ['text' as const, 'visual' as const],
      difficulty: 1,
      estimatedSeconds: 40,
      conceptIds: [huruf],
      origin: 'human' as const,
    },
    // 3. Explore collection: 28 letters
    {
      key: 'act-explore-letters',
      nodeId: n('explore-letters').id,
      position: 0,
      activityType: 'explore_collection' as const,
      prompt: loc('کسی بھی حرف پر ٹیپ کریں، اس کا نام دیکھیں اور تلفظ سنیں۔', 'Tap any letter to see its name and hear its pronunciation.'),
      payload: {
        layout: 'grid',
        caption: loc('کسی بھی حرف پر ٹیپ کریں، اس کا نام دیکھیں اور تلفظ سنیں۔', 'Tap any letter to see its name and hear its pronunciation.'),
        items: LETTERS.map(([glyph, name], index) => ({
          id: `letter-${String(index + 1).padStart(2, '0')}`,
          primary: glyph,
          secondary: loc(name),
          ...(audio[`letter-${String(index + 1).padStart(2, '0')}`]
            ? { audioAssetId: audio[`letter-${String(index + 1).padStart(2, '0')}`] }
            : {}),
        })),
      },
      cognitiveStage: 'encoding' as const,
      communicationModes: ['visual' as const, 'interactive' as const, 'text' as const],
      difficulty: 1,
      estimatedSeconds: 120,
      conceptIds: [huruf],
      origin: 'human' as const,
    },
    // 4. Explanation: harakat
    {
      key: 'act-explain-harakat',
      nodeId: n('explain-harakat').id,
      position: 0,
      activityType: 'explanation' as const,
      prompt: loc('حرکات کو پہچانیں', 'Recognise the Harakat'),
      payload: { blocks: { version: 1, blocks: harakatBlocks } },
      feedback: { correct: loc('زبردست!', 'Excellent!') },
      cognitiveStage: 'comprehension' as const,
      communicationModes: ['text' as const, 'visual' as const],
      difficulty: 2,
      estimatedSeconds: 60,
      conceptIds: [harakat, fatha, kasra, damma],
      origin: 'human' as const,
    },
    // 5. Classification
    {
      key: 'act-classify',
      nodeId: n('classify').id,
      position: 0,
      activityType: 'classification' as const,
      prompt: loc('درج ذیل میں سے ہر ایک کی درست قسم منتخب کریں۔', 'Choose the correct category for each item.'),
      payload: {
        categories: [
          { id: 'huruf', label: loc('حروفِ ہجاء', 'Arabic letter') },
          { id: 'harakat', label: loc('حرکات', 'Harakat') },
        ],
        items: [
          { id: 'c1', text: 'ا', correctCategoryId: 'huruf' },
          { id: 'c2', text: 'بَ', correctCategoryId: 'harakat' },
          { id: 'c3', text: 'ت', correctCategoryId: 'huruf' },
          { id: 'c4', text: 'بِ', correctCategoryId: 'harakat' },
          { id: 'c5', text: 'ج', correctCategoryId: 'huruf' },
          { id: 'c6', text: 'بُ', correctCategoryId: 'harakat' },
        ],
      },
      hints: [
        { id: 'h1', text: loc('بغیر کسی علامت کے حرف، حرفِ ہجاء ہے۔', 'A letter with no mark is a bare Arabic letter.') },
        { id: 'h2', text: loc('حرف کے اوپر یا نیچے لگنے والی علامت حرکت ہے۔', 'A mark above or below a letter is a haraka.') },
      ],
      feedback: {
        correct: loc('درست! آپ حروف اور حرکات میں فرق کر سکتے ہیں۔', 'Correct! You can tell letters and harakat apart.'),
        incorrect: loc('دوبارہ دیکھیں: حرکت حرف کے ساتھ لگتی ہے، حرف اپنی جگہ بنیادی علامت ہے۔', 'Look again: a haraka attaches to a letter, while the letter itself is the base symbol.'),
      },
      cognitiveStage: 'encoding' as const,
      communicationModes: ['interactive' as const, 'text' as const],
      difficulty: 2,
      estimatedSeconds: 60,
      conceptIds: [huruf, harakat],
      origin: 'human' as const,
    },
    // 6. Extra example (remediation / adaptive alternative)
    {
      key: 'act-extra-example',
      nodeId: n('extra-example').id,
      position: 0,
      activityType: 'explanation' as const,
      prompt: loc('اضافی مثال: حروف اور حرکات میں فرق', 'Extra example: letters vs harakat'),
      payload: {
        blocks: {
          version: 1,
          blocks: [
            { type: 'heading', level: 2, text: loc('ایک ہی حرف، تین شکلیں', 'One letter, three forms') },
            {
              type: 'paragraph',
              text: loc(
                'ایک ہی حرف ”ب“ پر زبر، زیر یا پیش لگنے سے اس کی صورت بدل جاتی ہے: بَ، بِ، بُ۔',
                'The same letter “ب” appears differently with fatha, kasra or damma: بَ, بِ, بُ.',
              ),
            },
            {
              type: 'example',
              arabic: 'بَ بِ بُ',
              translation: loc('بَ میں زبر ہے، بِ میں زیر ہے اور بُ میں پیش ہے۔', 'بَ has fatha, بِ has kasra and بُ has damma.'),
            },
          ],
        },
      },
      feedback: { correct: loc('اب مزید مشق کیجیے!', 'Now practise more!') },
      cognitiveStage: 'comprehension' as const,
      communicationModes: ['text' as const, 'visual' as const],
      difficulty: 1,
      estimatedSeconds: 30,
      conceptIds: [huruf, harakat, fatha, kasra, damma],
      origin: 'human' as const,
    },
    // 7. Matching
    {
      key: 'act-matching',
      nodeId: n('matching').id,
      position: 0,
      activityType: 'matching' as const,
      prompt: loc('حرکت کو اس کے نام سے جوڑیں۔', 'Match each haraka form with its name.'),
      payload: {
        left: [
          { id: 'l1', text: loc('بَ'), arabic: 'بَ' },
          { id: 'l2', text: loc('بِ'), arabic: 'بِ' },
          { id: 'l3', text: loc('بُ'), arabic: 'بُ' },
        ],
        right: [
          { id: 'r1', text: loc('زبر', 'Fatha') },
          { id: 'r2', text: loc('زیر', 'Kasra') },
          { id: 'r3', text: loc('پیش', 'Damma') },
        ],
        correctMatches: { l1: 'r1', l2: 'r2', l3: 'r3' },
      },
      hints: [{ id: 'h1', text: loc('زبر حرف کے اوپر، زیر نیچے اور پیش اوپر ہوتی ہے۔', 'Zabar is above, zer below, and pesh above the letter.') }],
      feedback: {
        correct: loc('بہت خوب! تینوں حرکتیں درست جوڑی ہیں۔', 'Well done! All three harakat are matched correctly.'),
        incorrect: loc('ہر شکل کو اس کے نام سے دوبارہ جوڑیں۔', 'Match each form with its name again.'),
      },
      cognitiveStage: 'encoding' as const,
      communicationModes: ['interactive' as const, 'text' as const],
      difficulty: 2,
      estimatedSeconds: 45,
      conceptIds: [harakat, fatha, kasra, damma],
      origin: 'human' as const,
    },
    // 8a. Practice MCQ: letter recognition
    {
      key: 'act-quiz-letter',
      nodeId: n('practice-quiz').id,
      position: 0,
      activityType: 'mcq' as const,
      prompt: loc('اس حرف کو پہچانیں: ب', 'Identify this letter: ب'),
      payload: {
        options: [
          { id: 'a', label: loc('ا'), arabic: 'ا' },
          { id: 'b', label: loc('ب'), arabic: 'ب' },
          { id: 'c', label: loc('ت'), arabic: 'ت' },
        ],
        selectionMode: 'single',
        correctOptionIds: ['b'],
      },
      hints: [{ id: 'h1', text: loc('نیچے ایک نقطہ والا حرف تلاش کریں۔', 'Look for the letter with one dot below.') }],
      feedback: {
        correct: loc('درست! یہ بَاء ہے۔', 'Correct! This is bā’.'),
        incorrect: loc('پھر سے دیکھیں: نیچے ایک نقطہ والا حرف ب ہے۔', 'Look again: the letter with one dot below is ب.'),
        explanation: loc('ب، بَاء ہے۔ اس کی شکل ایک برتن اور نیچے ایک نقطہ ہے۔', 'ب is bā’. It has the shape of a boat with one dot below.'),
      },
      cognitiveStage: 'retrieval' as const,
      communicationModes: ['text' as const, 'visual' as const],
      difficulty: 1,
      estimatedSeconds: 20,
      conceptIds: [huruf],
      origin: 'human' as const,
    },
    // 8b. Practice MCQ: harakat
    {
      key: 'act-quiz-harakat',
      nodeId: n('practice-quiz').id,
      position: 1,
      activityType: 'mcq' as const,
      prompt: loc('زیر والا حرف منتخب کریں۔', 'Select the letter with a kasra.'),
      payload: {
        options: [
          { id: 'a', label: loc('تَ'), arabic: 'تَ' },
          { id: 'b', label: loc('تِ'), arabic: 'تِ' },
          { id: 'c', label: loc('تُ'), arabic: 'تُ' },
        ],
        selectionMode: 'single',
        correctOptionIds: ['b'],
      },
      hints: [{ id: 'h1', text: loc('زیر حرف کے نیچے ہوتی ہے۔', 'Kasra is placed below the letter.') }],
      feedback: {
        correct: loc('درست! تِ پر زیر ہے۔', 'Correct! تِ has a kasra.'),
        incorrect: loc('زیر حرف کے نیچے دیکھیں۔', 'Look below the letter for the kasra.'),
        explanation: loc('تِ کے نیچے زیر ہے، اسی لیے یہ حرف مکسور ہے۔', 'تِ has a kasra below it, so it is maksur.'),
      },
      cognitiveStage: 'retrieval' as const,
      communicationModes: ['text' as const, 'visual' as const],
      difficulty: 2,
      estimatedSeconds: 20,
      conceptIds: [kasra, harakat],
      origin: 'human' as const,
    },
    // 8c. Ordering
    {
      key: 'act-quiz-order',
      nodeId: n('practice-quiz').id,
      position: 2,
      activityType: 'ordering' as const,
      prompt: loc('حروفِ ہجاء کی ابتدائی ترتیب درست کریں۔', 'Put the first four Arabic letters in the correct order.'),
      payload: {
        items: [
          { id: 'alif', text: loc('ا'), arabic: 'ا' },
          { id: 'ba', text: loc('ب'), arabic: 'ب' },
          { id: 'ta', text: loc('ت'), arabic: 'ت' },
          { id: 'tha', text: loc('ث'), arabic: 'ث' },
        ],
        correctOrderIds: ['alif', 'ba', 'ta', 'tha'],
      },
      hints: [{ id: 'h1', text: loc('حروفِ ہجاء کی ابتدا ا، ب، ت، ث سے ہوتی ہے۔', 'The Arabic letters begin with ا، ب، ت، ث.') }],
      feedback: {
        correct: loc('درست ترتیب!', 'Correct order!'),
        incorrect: loc('ترتیب ا، ب، ت، ث ہے۔', 'The order is ا، ب، ت، ث.'),
      },
      cognitiveStage: 'encoding' as const,
      communicationModes: ['interactive' as const],
      difficulty: 1,
      estimatedSeconds: 30,
      conceptIds: [huruf],
      origin: 'human' as const,
    },
    // 8d. Word selection
    {
      key: 'act-quiz-select',
      nodeId: n('practice-quiz').id,
      position: 3,
      activityType: 'word_selection' as const,
      prompt: loc('صرف حروفِ ہجاء (بغیر حرکت) منتخب کریں۔', 'Select only the bare Arabic letters (without harakat).'),
      instructions: loc('ہر درست حرف پر ٹیپ کریں۔', 'Tap every correct letter.'),
      payload: {
        tokens: [
          { id: 't1', text: 'ا', correct: true },
          { id: 't2', text: 'بَ', correct: false },
          { id: 't3', text: 'ت', correct: true },
          { id: 't4', text: 'جِ', correct: false },
        ],
      },
      hints: [{ id: 'h1', text: loc('جن حروف پر کوئی زبر، زیر یا پیش نہ ہو وہ خالص حروفِ ہجاء ہیں۔', 'Letters with no fatha, kasra or damma are bare letters.') }],
      feedback: {
        correct: loc('درست! ا اور ت خالص حروفِ ہجاء ہیں۔', 'Correct! ا and ت are bare Arabic letters.'),
        incorrect: loc('صرف بغیر حرکت والے حروف منتخب کریں۔', 'Select only letters without any haraka.'),
      },
      cognitiveStage: 'retrieval' as const,
      communicationModes: ['interactive' as const, 'text' as const],
      difficulty: 2,
      estimatedSeconds: 30,
      conceptIds: [huruf, harakat],
      origin: 'human' as const,
    },
    // 9. Listening
    {
      key: 'act-listening',
      nodeId: n('listening').id,
      position: 0,
      activityType: 'listening' as const,
      prompt: loc('تلفظ سنیں اور درست حرف منتخب کریں۔', 'Listen and select the correct letter.'),
      ...(audio['letter-05'] ? {} : {}),
      payload: {
        ...(audio['letter-05'] ? { audioAssetId: audio['letter-05'] } : {}),
        replayLimit: 3,
        transcript: loc('جِيم', 'Jeem'),
        showTranscriptAfterSubmit: true,
        options: [
          { id: 'a', label: loc('ج'), arabic: 'ج' },
          { id: 'b', label: loc('ح'), arabic: 'ح' },
          { id: 'c', label: loc('خ'), arabic: 'خ' },
        ],
        correctOptionId: 'a',
      },
      hints: [{ id: 'h1', text: loc('آواز ’ج‘ سے شروع ہوتی ہے۔', 'The sound begins with “j”.') }],
      feedback: {
        correct: loc('درست! یہ جِیم ہے۔', 'Correct! This is jeem.'),
        incorrect: loc('یہ جِیم ہے، دوبارہ سنیں۔', 'This is jeem; listen again.'),
        explanation: loc('یہ جِیم ہے۔ اس کی آواز ’ج‘ ہے اور اس کے نیچے ایک نقطہ ہے۔', 'This is jeem. It sounds like “j” and has one dot below.'),
      },
      cognitiveStage: 'encoding' as const,
      communicationModes: ['audio' as const, 'text' as const],
      difficulty: 1,
      estimatedSeconds: 25,
      conceptIds: [huruf],
      origin: 'human' as const,
    },
    // 10. Assessment gate (5 MCQs)
    {
      key: 'gate-fatha',
      nodeId: n('gate').id,
      position: 0,
      activityType: 'mcq' as const,
      prompt: loc('کس حرف پر زبر ہے؟', 'Which letter has a fatha?'),
      payload: {
        options: [
          { id: 'a', label: loc('بَ'), arabic: 'بَ' },
          { id: 'b', label: loc('بِ'), arabic: 'بِ' },
          { id: 'c', label: loc('بُ'), arabic: 'بُ' },
        ],
        selectionMode: 'single',
        correctOptionIds: ['a'],
      },
      feedback: {
        correct: loc('درست! بَ پر زبر ہے۔', 'Correct! بَ has a fatha.'),
        incorrect: loc('زبر حرف کے اوپر ہوتی ہے۔', 'Fatha is above the letter.'),
        explanation: loc('بَ پر زبر ہے، اسی لیے اس حرف کو مفتوح کہا جاتا ہے۔', 'بَ has a fatha, so it is called maf’tuh.'),
      },
      cognitiveStage: 'retrieval' as const,
      communicationModes: ['text' as const, 'visual' as const],
      difficulty: 1,
      estimatedSeconds: 20,
      conceptIds: [fatha, harakat],
      origin: 'human' as const,
    },
    {
      key: 'gate-kasra',
      nodeId: n('gate').id,
      position: 1,
      activityType: 'mcq' as const,
      prompt: loc('زیر والا حرف منتخب کریں۔', 'Select the letter with a kasra.'),
      payload: {
        options: [
          { id: 'a', label: loc('تَ'), arabic: 'تَ' },
          { id: 'b', label: loc('تِ'), arabic: 'تِ' },
          { id: 'c', label: loc('تُ'), arabic: 'تُ' },
        ],
        selectionMode: 'single',
        correctOptionIds: ['b'],
      },
      feedback: {
        correct: loc('درست! تِ پر زیر ہے۔', 'Correct! تِ has a kasra.'),
        incorrect: loc('زیر حرف کے نیچے ہوتی ہے۔', 'Kasra is below the letter.'),
        explanation: loc('تِ کے نیچے زیر ہے، اس لیے یہ حرف مکسور ہے۔', 'تِ has a kasra below it, so it is maksur.'),
      },
      cognitiveStage: 'retrieval' as const,
      communicationModes: ['text' as const, 'visual' as const],
      difficulty: 2,
      estimatedSeconds: 20,
      conceptIds: [kasra, harakat],
      origin: 'human' as const,
    },
    {
      key: 'gate-damma-name',
      nodeId: n('gate').id,
      position: 2,
      activityType: 'mcq' as const,
      prompt: loc('جس حرف پر پیش ہو اسے کیا کہتے ہیں؟', 'What is a letter with a damma called?'),
      payload: {
        options: [
          { id: 'a', label: loc('مفتوح', 'Maf’tuh') },
          { id: 'b', label: loc('مکسور', 'Maksur') },
          { id: 'c', label: loc('مضموم', 'Madmum') },
        ],
        selectionMode: 'single',
        correctOptionIds: ['c'],
      },
      feedback: {
        correct: loc('درست! پیش والا حرف مضموم کہلاتا ہے۔', 'Correct! A letter with damma is madmum.'),
        incorrect: loc('پیش کو ضمہ کہتے ہیں اور اس والے حرف کو مضموم۔', 'Pesh is called damma and the letter with it is madmum.'),
        explanation: loc('پیش کو ضمہ کہتے ہیں اور اس والے حرف کو مضموم کہا جاتا ہے۔', 'Pesh is called damma and the letter carrying it is madmum.'),
      },
      cognitiveStage: 'retrieval' as const,
      communicationModes: ['text' as const],
      difficulty: 1,
      estimatedSeconds: 20,
      conceptIds: [damma, harakat],
      origin: 'human' as const,
    },
    {
      key: 'gate-count',
      nodeId: n('gate').id,
      position: 3,
      activityType: 'mcq' as const,
      prompt: loc('حروفِ ہجاء میں کتنے حروف ہیں؟', 'How many letters are there in Huruf al-Hijja?'),
      payload: {
        options: [
          { id: 'a', label: loc('۲۶', '26') },
          { id: 'b', label: loc('۲۸', '28') },
          { id: 'c', label: loc('۳۰', '30') },
        ],
        selectionMode: 'single',
        correctOptionIds: ['b'],
      },
      feedback: {
        correct: loc('درست! حروفِ ہجاء میں اٹھائیس حروف ہیں۔', 'Correct! There are 28 Arabic letters.'),
        incorrect: loc('یاد رکھیں: حروفِ ہجاء ۲۸ ہیں۔', 'Remember: there are 28 Arabic letters.'),
        explanation: loc('حروفِ ہجاء میں اٹھائیس حروف ہیں۔', 'There are 28 letters in Huruf al-Hijja.'),
      },
      cognitiveStage: 'retrieval' as const,
      communicationModes: ['text' as const],
      difficulty: 1,
      estimatedSeconds: 20,
      conceptIds: [huruf],
      origin: 'human' as const,
    },
    {
      key: 'gate-order',
      nodeId: n('gate').id,
      position: 4,
      activityType: 'mcq' as const,
      prompt: loc('کون سی ترتیب درست ہے؟', 'Which sequence is correct?'),
      payload: {
        options: [
          { id: 'a', label: loc('ا، ب، ت، ث', 'ا، ب، ت، ث') },
          { id: 'b', label: loc('ا، ج، ح، خ', 'ا، ج، ح، خ') },
          { id: 'c', label: loc('ب، ا، ت، ث', 'ب، ا، ت، ث') },
        ],
        selectionMode: 'single',
        correctOptionIds: ['a'],
      },
      feedback: {
        correct: loc('درست! ابتدا ا، ب، ت، ث سے ہوتی ہے۔', 'Correct! The sequence begins with ا، ب، ت، ث.'),
        incorrect: loc('ابتدائی ترتیب ا، ب، ت، ث ہے۔', 'The opening sequence is ا، ب، ت، ث.'),
        explanation: loc('حروفِ ہجاء کی ابتدا ا، ب، ت، ث سے ہوتی ہے۔', 'Huruf al-Hijja begins with ا، ب، ت، ث.'),
      },
      cognitiveStage: 'retrieval' as const,
      communicationModes: ['text' as const],
      difficulty: 2,
      estimatedSeconds: 20,
      conceptIds: [huruf],
      origin: 'human' as const,
    },
    // 11. Remediation review
    {
      key: 'act-remediation',
      nodeId: n('remediation').id,
      position: 0,
      activityType: 'explanation' as const,
      prompt: loc('دوبارہ جائزہ: حرکات', 'Review: Harakat'),
      payload: {
        blocks: {
          version: 1,
          blocks: [
            { type: 'heading', level: 2, text: loc('بنیادی حرکات ایک نظر میں', 'Basic harakat at a glance') },
            {
              type: 'paragraph',
              text: loc('حرکات حرف کے ساتھ لگ کر اس کی آواز اور اصطلاح بدل دیتی ہیں۔', 'Harakat attach to a letter and change its sound and term.'),
            },
            harakatTable,
          ],
        },
      },
      feedback: { correct: loc('اب دوبارہ امتحان دیں۔', 'Now try the assessment again.') },
      cognitiveStage: 'comprehension' as const,
      communicationModes: ['text' as const, 'visual' as const],
      difficulty: 1,
      estimatedSeconds: 30,
      conceptIds: [harakat, fatha, kasra, damma],
      origin: 'human' as const,
    },
  ].map((activity, index) => ({ ...activity, position: activity.position ?? 0, id: randomUUID(), key: activity.key, _index: index }));

  const activityByKey = new Map(activities.map(activity => [activity.key, activity]));
  const act = (key: string) => activityByKey.get(key)!;

  const transitions = [
    { from: 'warmup', to: 'explain-letters', condition: null, priority: 0 },
    { from: 'explain-letters', to: 'explore-letters', condition: null, priority: 0 },
    { from: 'explore-letters', to: 'explain-harakat', condition: null, priority: 0 },
    { from: 'explain-harakat', to: 'classify', condition: null, priority: 0 },
    {
      from: 'classify',
      to: 'extra-example',
      condition: { fact: 'attempt.correct', op: 'eq' as const, value: false },
      priority: 0,
    },
    { from: 'classify', to: 'matching', condition: null, priority: 1 },
    { from: 'extra-example', to: 'matching', condition: null, priority: 0 },
    { from: 'matching', to: 'practice-quiz', condition: null, priority: 0 },
    { from: 'practice-quiz', to: 'listening', condition: null, priority: 0 },
    { from: 'listening', to: 'gate', condition: null, priority: 0 },
    {
      from: 'gate',
      to: 'result',
      condition: { fact: 'gate.passed', op: 'eq' as const, value: true },
      priority: 0,
    },
    {
      from: 'gate',
      to: 'remediation',
      condition: { fact: 'gate.passed', op: 'eq' as const, value: false },
      priority: 1,
    },
    { from: 'gate', to: 'remediation', condition: null, priority: 2 },
    { from: 'remediation', to: 'gate', condition: null, priority: 0 },
  ].map(transition => ({
    id: randomUUID(),
    fromNodeId: n(transition.from).id,
    toNodeId: n(transition.to).id,
    priority: transition.priority,
    condition: transition.condition,
  }));

  const definition = lessonVersionDefinitionSchema.parse({
    entryNodeId: n('warmup').id,
    sections,
    nodes,
    activities,
    transitions,
    settings: {
      feedbackPolicy: 'immediate',
      adaptivePolicy: { mode: 'suggest' },
      gatePassThreshold: 0.8,
    },
  });

  return {
    definition,
    sourceActivityId: act('act-classify').id,
    targetActivityId: act('act-extra-example').id,
  };
}

function buildOrderPracticeLesson(ids: { huruf: string }): LessonVersionDefinition {
  const sections = [
    { key: 'practice', title: loc('مشق', 'Practice'), icon: '✦', kind: 'practice' as const, position: 0 },
    { key: 'assessment', title: loc('تکمیل', 'Completion'), icon: '⚑', kind: 'assessment' as const, position: 1 },
  ].map(section => ({ ...section, id: randomUUID() }));

  const nodes = [
    {
      key: 'match-names',
      sectionId: sections[0].id,
      kind: 'activity' as const,
      title: loc('حروف اور ان کے نام', 'Letters and their names'),
      position: 0,
      config: { maxAttemptsPerItem: 2 },
    },
    {
      key: 'order-letters',
      sectionId: sections[0].id,
      kind: 'activity' as const,
      title: loc('حروف کی ترتیب', 'Order of the letters'),
      position: 1,
      config: { maxAttemptsPerItem: 2 },
    },
    {
      key: 'result',
      sectionId: null,
      kind: 'result' as const,
      title: loc('سبق مکمل', 'Lesson complete'),
      position: 2,
      config: {
        title: loc('مبارک ہو! ترتیب کی مشق مکمل', 'Congratulations! Letter order practice complete'),
        subtitle: loc('آپ حروفِ ہجاء کے نام اور ترتیب پہچان سکتے ہیں۔', 'You can recognise the names and order of the Arabic letters.'),
      },
    },
  ].map(node => ({ ...node, id: randomUUID() }));
  const n = (key: string) => nodes.find(node => node.key === key)!;

  const activities = [
    {
      key: 'act-match-names',
      nodeId: n('match-names').id,
      position: 0,
      activityType: 'matching' as const,
      prompt: loc('ہر حرف کو اس کے نام سے جوڑیں۔', 'Match each letter with its name.'),
      payload: {
        left: [
          { id: 'l1', text: loc('ا'), arabic: 'ا' },
          { id: 'l2', text: loc('ب'), arabic: 'ب' },
          { id: 'l3', text: loc('ت'), arabic: 'ت' },
          { id: 'l4', text: loc('ث'), arabic: 'ث' },
        ],
        right: [
          { id: 'r1', text: loc('اَلِف') },
          { id: 'r2', text: loc('بَاء') },
          { id: 'r3', text: loc('تَاء') },
          { id: 'r4', text: loc('ثَاء') },
        ],
        correctMatches: { l1: 'r1', l2: 'r2', l3: 'r3', l4: 'r4' },
      },
      hints: [{ id: 'h1', text: loc('ہر نام حرف کی آواز سے شروع ہوتا ہے۔', 'Each name begins with the sound of its letter.') }],
      feedback: {
        correct: loc('درست! تمام حروف اپنے ناموں سے جڑ گئے۔', 'Correct! All letters are matched with their names.'),
        incorrect: loc('دوبارہ کوشش کریں: ا = اَلِف، ب = بَاء، ت = تَاء، ث = ثَاء۔', 'Try again: ا = اَلِف, ب = بَاء, ت = تَاء, ث = ثَاء.'),
      },
      cognitiveStage: 'retrieval' as const,
      communicationModes: ['interactive' as const, 'text' as const],
      difficulty: 2,
      estimatedSeconds: 45,
      conceptIds: [ids.huruf],
      origin: 'human' as const,
    },
    {
      key: 'act-order-letters',
      nodeId: n('order-letters').id,
      position: 0,
      activityType: 'ordering' as const,
      prompt: loc('حروفِ ہجاء کو درست ترتیب میں لگائیں۔', 'Arrange the Arabic letters in the correct order.'),
      payload: {
        items: [
          { id: 'alif', text: loc('ا'), arabic: 'ا' },
          { id: 'ba', text: loc('ب'), arabic: 'ب' },
          { id: 'ta', text: loc('ت'), arabic: 'ت' },
          { id: 'tha', text: loc('ث'), arabic: 'ث' },
          { id: 'jeem', text: loc('ج'), arabic: 'ج' },
          { id: 'ha', text: loc('ح'), arabic: 'ح' },
          { id: 'kha', text: loc('خ'), arabic: 'خ' },
          { id: 'dal', text: loc('د'), arabic: 'د' },
        ],
        correctOrderIds: ['alif', 'ba', 'ta', 'tha', 'jeem', 'ha', 'kha', 'dal'],
      },
      hints: [{ id: 'h1', text: loc('ترتیب کی ابتدا ا، ب، ت، ث سے ہوتی ہے۔', 'The sequence begins with ا، ب، ت، ث.') }],
      feedback: {
        correct: loc('بہت خوب! ترتیب درست ہے۔', 'Well done! The order is correct.'),
        incorrect: loc('دوبارہ ترتیب دیں: ا، ب، ت، ث، ج، ح، خ، د۔', 'Arrange again: ا، ب، ت، ث، ج، ح، خ، د.'),
      },
      cognitiveStage: 'encoding' as const,
      communicationModes: ['interactive' as const, 'text' as const],
      difficulty: 2,
      estimatedSeconds: 60,
      conceptIds: [ids.huruf],
      origin: 'human' as const,
    },
  ].map(activity => ({
    ...activity,
    id: randomUUID(),
    hints: 'hints' in activity ? activity.hints : [],
    feedback: 'feedback' in activity ? activity.feedback : {},
  }));

  const transitions = [
    { from: 'match-names', to: 'order-letters', priority: 0, condition: null },
    { from: 'order-letters', to: 'result', priority: 0, condition: null },
  ].map(transition => ({
    id: randomUUID(),
    fromNodeId: n(transition.from).id,
    toNodeId: n(transition.to).id,
    priority: transition.priority,
    condition: transition.condition,
  }));

  return lessonVersionDefinitionSchema.parse({
    entryNodeId: n('match-names').id,
    sections,
    nodes,
    activities,
    transitions,
    settings: {
      feedbackPolicy: 'immediate',
      adaptivePolicy: { mode: 'suggest' },
    },
  });
}

async function main() {
  const db = getDb();
  const reset = process.env.SEED_RESET === 'true';

  const admin = await ensureUser(
    config.seedAdminEmail,
    config.seedAdminPassword,
    'admin',
    'Admin',
  );
  const author = await ensureUser(
    process.env.SEED_AUTHOR_EMAIL ?? 'author@loq.local',
    process.env.SEED_AUTHOR_PASSWORD ?? 'author123',
    'author',
    'Content Author',
  );
  const reviewer = await ensureUser(
    process.env.SEED_REVIEWER_EMAIL ?? 'reviewer@loq.local',
    process.env.SEED_REVIEWER_PASSWORD ?? 'reviewer123',
    'reviewer',
    'Content Reviewer',
  );

  const achievementDefs = [
    {
      key: 'first_lesson',
      title: loc('پہلا سبق مکمل', 'First lesson complete'),
      description: loc('اپنا پہلا سبق مکمل کریں۔', 'Complete your first lesson.'),
      rule: { type: 'lessons_completed', count: 1 },
    },
    {
      key: 'concept_mastered',
      title: loc('پہلی مہارت', 'First mastery'),
      description: loc('کسی تصور میں مہارت حاصل کریں۔', 'Reach mastery in a concept.'),
      rule: { type: 'concepts_mastered', count: 1 },
    },
    {
      key: 'xp_100',
      title: loc('۱۰۰ XP', '100 XP'),
      description: loc('۱۰۰ ایکس پی حاصل کریں۔', 'Earn 100 XP.'),
      rule: { type: 'xp', count: 100 },
    },
  ];
  for (const def of achievementDefs) {
    await db.insert(achievementDefinitions).values(def).onConflictDoNothing();
  }

  const [existingCourse] = await db
    .select()
    .from(courses)
    .where(eq(courses.slug, 'arabic-foundations'))
    .limit(1);
  if (existingCourse && !reset) {
    // eslint-disable-next-line no-console
    console.log('Seed data already present. Set SEED_RESET=true to rebuild the demo course.');
    return;
  }

  if (reset) {
    await db.execute(
      sql.raw(`TRUNCATE TABLE
        learning_events, xp_ledger, learner_achievements, adaptive_decisions,
        review_items, concept_mastery, mastery_evidence, hint_events,
        activity_attempts, session_items, learning_sessions, lesson_progress,
        learners, activity_alternatives, lesson_transitions,
        activity_objectives, activity_concepts, activities, lesson_nodes,
        lesson_sections, lesson_versions, lessons, learning_objectives,
        topics, modules, courses, concept_prerequisites, concepts,
        content_items, assets, audit_logs, achievement_definitions
        RESTART IDENTITY CASCADE`),
    );
    // Re-insert achievement definitions after truncation.
    for (const def of achievementDefs) {
      await db.insert(achievementDefinitions).values(def).onConflictDoNothing();
    }
  }

  const authorActor: Actor = { id: author.id, role: 'author' };
  const reviewerActor: Actor = { id: reviewer.id, role: 'reviewer' };
  void admin;

  // ---- Upload audio assets from the existing mobile app bundle -------------
  const audioIds = await seedAudioAssets();

  // ---- Concepts ------------------------------------------------------------
  const conceptDefinitions = [
    { slug: 'huruf-al-hijja', title: loc('حروفِ ہجاء', 'Arabic letters (Huruf al-Hijja)'), description: loc('عربی زبان کے بنیادی حروف۔', 'The foundational letters of the Arabic language.'), tags: ['letters', 'foundations'] },
    { slug: 'harakat', title: loc('حرکات', 'Harakat (vowel marks)'), description: loc('حروف کے ساتھ لگنے والی بنیادی علامات۔', 'Basic marks that attach to letters.'), tags: ['harakat', 'foundations'] },
    { slug: 'harakat-fatha', title: loc('زبر / فتحہ', 'Fatha (zabar)'), description: loc('حرف کے اوپر لگنے والی حرکت۔', 'The mark placed above a letter.'), tags: ['harakat'] },
    { slug: 'harakat-kasra', title: loc('زیر / کسرہ', 'Kasra (zer)'), description: loc('حرف کے نیچے لگنے والی حرکت۔', 'The mark placed below a letter.'), tags: ['harakat'] },
    { slug: 'harakat-damma', title: loc('پیش / ضمہ', 'Damma (pesh)'), description: loc('حرف کے اوپر لگنے والی پیش کی علامت۔', 'The pesh mark placed above a letter.'), tags: ['harakat'] },
  ];
  const conceptIdsBySlug: Record<string, string> = {};
  for (const def of conceptDefinitions) {
    const concept = await authoring.createConcept(db, def, authorActor);
    conceptIdsBySlug[def.slug] = concept.id;
  }
  const huruf = conceptIdsBySlug['huruf-al-hijja'];
  const harakat = conceptIdsBySlug['harakat'];
  await authoring.addPrerequisite(
    db,
    harakat,
    { prerequisiteConceptId: huruf, minMastery: 0.5, isHard: false },
    authorActor,
  );
  for (const slug of ['harakat-fatha', 'harakat-kasra', 'harakat-damma']) {
    await authoring.addPrerequisite(
      db,
      conceptIdsBySlug[slug],
      { prerequisiteConceptId: harakat, minMastery: 0.5, isHard: false },
      authorActor,
    );
  }

  // ---- Content library items ----------------------------------------------
  const definitionItem = await authoring.createContentItem(
    db,
    {
      slug: 'huruf-al-hijja-definition',
      kind: 'definition',
      data: {
        term: loc('حروفِ ہجاء', 'Huruf al-Hijja'),
        text: loc(
          'عربی زبان میں بنیادی حیثیت حروفِ ہجاء کو حاصل ہے۔ جنہیں ہم اردو میں حروفِ تہجی اور انگریزی میں Alphabet کہتے ہیں۔',
          'Arabic letters are the foundation of the Arabic language; they are called huruf-e-tahajji in Urdu and Alphabet in English.',
        ),
      },
    },
    authorActor,
  );
  await authoring.createContentItem(
    db,
    {
      slug: 'harakat-definition',
      kind: 'definition',
      data: {
        term: loc('حرکات', 'Harakat'),
        text: loc(
          'بنیادی حرکات زبر، زیر اور پیش ہیں۔',
          'The basic harakat are zabar (fatha), zer (kasra) and pesh (damma).',
        ),
      },
    },
    authorActor,
  );
  await authoring.createContentItem(
    db,
    {
      slug: 'example-baa-harakat',
      kind: 'example',
      data: {
        arabic: 'بَ بِ بُ',
        text: loc('بَ میں زبر، بِ میں زیر اور بُ میں پیش ہے۔', 'بَ has fatha, بِ has kasra and بُ has damma.'),
      },
    },
    authorActor,
  );

  // ---- Course structure ----------------------------------------------------
  const course = await authoring.createCourse(
    db,
    {
      slug: 'arabic-foundations',
      title: loc('عربی زبان کی بنیادیں', 'Foundations of Arabic'),
      subtitle: loc('حروف اور حرکات سے آغاز', 'Starting with letters and harakat'),
      objective: loc('حروفِ ہجاء اور بنیادی حرکات کو پہچاننا اور درست استعمال کرنا', 'Recognise and correctly use the Arabic letters and basic harakat'),
      settings: {
        ...DEFAULT_COURSE_SETTINGS,
        defaultLocale: 'ur',
        locales: ['ur', 'en', 'ar'],
      },
    },
    authorActor,
  );

  const moduleRow = await authoring.createModule(
    db,
    course.id,
    {
      slug: 'first-step',
      title: loc('پہلا قدم', 'The First Step'),
      region: loc('بنیاد', 'Foundation'),
      tagline: loc('حروف اور حرکات', 'Letters and harakat'),
      description: loc('عربی پڑھنے کی بنیاد: حروفِ ہجاء اور بنیادی حرکات۔', 'The foundation of reading Arabic: letters and basic harakat.'),
      symbol: '◉',
      position: 0,
    },
    authorActor,
  );

  const topic = await authoring.createTopic(
    db,
    moduleRow.id,
    {
      slug: 'huruf-wa-harakat',
      title: loc('حروف و حرکات', 'Letters & Harakat'),
      description: loc('حروفِ ہجاء اور بنیادی حرکات کو پہچاننا اور ان میں فرق کرنا۔', 'Recognising the Arabic letters and basic harakat and telling them apart.'),
      difficulty: 'beginner',
      estimatedMinutes: 12,
      keywords: ['huruf', 'harakat', 'letters', 'foundations'],
      position: 0,
    },
    authorActor,
  );

  await authoring.createObjective(
    db,
    topic.id,
    {
      conceptId: huruf,
      statement: loc('حروفِ ہجاء کو پہچانیں اور ان کی ابتدائی ترتیب جانیں۔', 'Recognise the Arabic letters and know their opening sequence.'),
      cognitiveLevel: 'remember',
      position: 0,
    },
    authorActor,
  );
  await authoring.createObjective(
    db,
    topic.id,
    {
      conceptId: harakat,
      statement: loc('بنیادی حرکات (زبر، زیر، پیش) کی پہچان اور ان کے نام بتائیں۔', 'Identify the basic harakat (fatha, kasra, damma) and name them.'),
      cognitiveLevel: 'understand',
      position: 1,
    },
    authorActor,
  );
  await authoring.createObjective(
    db,
    topic.id,
    {
      conceptId: harakat,
      statement: loc('حروف اور حرکات میں فرق کرتے ہوئے نئے نمونوں پر لاگو کریں۔', 'Apply the distinction between letters and harakat to new examples.'),
      cognitiveLevel: 'apply',
      position: 2,
    },
    authorActor,
  );

  // ---- Lesson 1: Huruf & Harakat ------------------------------------------
  const lesson1 = await authoring.createLesson(
    db,
    topic.id,
    {
      slug: 'huruf-al-hijja',
      title: loc('حروفِ ہجاء اور بنیادی حرکات', 'Arabic Letters and Basic Harakat'),
      summary: loc('حروفِ ہجاء اور بنیادی حرکات کو پہچانیں اور امتحان میں کامیاب ہوں۔', 'Recognise the Arabic letters and basic harakat and pass the assessment.'),
      position: 0,
    },
    authorActor,
  );

  const lesson1Bundle = buildLettersLesson({
    huruf,
    harakat,
    fatha: conceptIdsBySlug['harakat-fatha'],
    kasra: conceptIdsBySlug['harakat-kasra'],
    damma: conceptIdsBySlug['harakat-damma'],
    audio: audioIds,
    contentItemId: definitionItem.id,
  });

  await authoring.saveVersionDefinition(
    db,
    lesson1.version.id,
    lesson1Bundle.definition,
    authorActor,
  );
  await authoring.addActivityAlternative(
    db,
    lesson1Bundle.sourceActivityId,
    { alternativeActivityId: lesson1Bundle.targetActivityId, kind: 'extra_example' },
    harakat,
    authorActor,
  );
  await authoring.submitForReview(
    db,
    lesson1.version.id,
    'Ready for review: letters and harakat lesson with practice and assessment.',
    authorActor,
  );
  await authoring.reviewVersion(
    db,
    lesson1.version.id,
    { decision: 'approve', note: 'Content and flow verified against the existing mobile lesson.' },
    reviewerActor,
  );
  await authoring.publishVersion(db, lesson1.version.id, undefined, reviewerActor);

  // ---- Lesson 2: Letter order practice ------------------------------------
  const lesson2 = await authoring.createLesson(
    db,
    topic.id,
    {
      slug: 'huruf-order-practice',
      title: loc('مشق: حروف کے نام اور ترتیب', 'Practice: Letter Names and Order'),
      summary: loc('حروفِ ہجاء کے نام جوڑیں اور ابتدائی ترتیب یاد کریں۔', 'Match the Arabic letters with their names and recall their order.'),
      position: 1,
    },
    authorActor,
  );
  await authoring.saveVersionDefinition(
    db,
    lesson2.version.id,
    buildOrderPracticeLesson({ huruf }),
    authorActor,
  );
  await authoring.submitForReview(db, lesson2.version.id, 'Practice lesson for letter names and order.', authorActor);
  await authoring.reviewVersion(
    db,
    lesson2.version.id,
    { decision: 'approve', note: 'Approved for publication.' },
    reviewerActor,
  );
  await authoring.publishVersion(db, lesson2.version.id, undefined, reviewerActor);

  // ---- Lesson 3: example draft for the authoring workflow -----------------
  const lesson3 = await authoring.createLesson(
    db,
    topic.id,
    {
      slug: 'harakat-draft-practice',
      title: loc('مشق: حرکات (مسودہ)', 'Practice: Harakat (Draft)'),
      summary: loc('مسودہ: مزید مشق کے لیے تیار کیا جا رہا سبق۔', 'Draft: an additional practice lesson being prepared.'),
      position: 2,
    },
    authorActor,
  );
  const draftSections = [
    { id: randomUUID(), key: 'practice', title: loc('مشق', 'Practice'), icon: '✦', kind: 'practice' as const, position: 0 },
  ];
  const draftNodes = [
    {
      id: randomUUID(),
      sectionId: draftSections[0].id,
      key: 'practice-harakat',
      kind: 'activity' as const,
      title: loc('حرکات کی مشق', 'Harakat practice'),
      position: 0,
      config: { maxAttemptsPerItem: 2 },
    },
    {
      id: randomUUID(),
      sectionId: null,
      key: 'result',
      kind: 'result' as const,
      title: loc('سبق مکمل', 'Lesson complete'),
      position: 1,
      config: {
        title: loc('مبارک ہو! مشق مکمل', 'Congratulations! Practice complete'),
      },
    },
  ];
  const draftDefinition = lessonVersionDefinitionSchema.parse({
    entryNodeId: draftNodes[0].id,
    sections: draftSections,
    nodes: draftNodes,
    activities: [
      {
        id: randomUUID(),
        key: 'draft-mcq-harakat',
        nodeId: draftNodes[0].id,
        position: 0,
        activityType: 'mcq',
        prompt: loc('پیش والا حرف منتخب کریں۔', 'Select the letter with a damma.'),
        payload: {
          options: [
            { id: 'a', label: loc('بَ'), arabic: 'بَ' },
            { id: 'b', label: loc('بِ'), arabic: 'بِ' },
            { id: 'c', label: loc('بُ'), arabic: 'بُ' },
          ],
          selectionMode: 'single',
          correctOptionIds: ['c'],
        },
        hints: [{ id: 'h1', text: loc('پیش حرف کے اوپر ہوتی ہے۔', 'Pesh is placed above the letter.') }],
        feedback: {
          correct: loc('درست! بُ پر پیش ہے۔', 'Correct! بُ has a pesh.'),
          incorrect: loc('پیش والا حرف تلاش کریں۔', 'Look for the letter with a pesh.'),
          explanation: loc('بُ پر پیش ہے، اسی لیے اس حرف کو مضموم کہا جاتا ہے۔', 'بُ has a damma, so it is called madmum.'),
        },
        cognitiveStage: 'retrieval',
        communicationModes: ['text', 'visual'],
        difficulty: 1,
        estimatedSeconds: 20,
        scoring: { weight: 1, masteryWeight: 1 },
        conceptIds: [conceptIdsBySlug['harakat-damma'], harakat],
        objectiveIds: [],
        origin: 'human',
      },
    ],
    transitions: [
      {
        id: randomUUID(),
        fromNodeId: draftNodes[0].id,
        toNodeId: draftNodes[1].id,
        priority: 0,
        condition: null,
      },
    ],
    settings: {
      feedbackPolicy: 'immediate',
      adaptivePolicy: { mode: 'suggest' },
    },
  });
  await authoring.saveVersionDefinition(db, lesson3.version.id, draftDefinition, authorActor);

  // eslint-disable-next-line no-console
  console.log('Seed complete.');
  // eslint-disable-next-line no-console
  console.log(`  Admin:    ${config.seedAdminEmail} / ${config.seedAdminPassword}`);
  // eslint-disable-next-line no-console
  console.log(`  Author:   ${author.email} / ${process.env.SEED_AUTHOR_PASSWORD ?? 'author123'}`);
  // eslint-disable-next-line no-console
  console.log(`  Reviewer: ${reviewer.email} / ${process.env.SEED_REVIEWER_PASSWORD ?? 'reviewer123'}`);
  // eslint-disable-next-line no-console
  console.log(`  Course:   ${course.slug} (${course.id})`);
}

main()
  .then(() => process.exit(0))
  .catch(error => {
    // eslint-disable-next-line no-console
    console.error('Seed failed', error);
    if (error?.details) {
      // eslint-disable-next-line no-console
      console.error(JSON.stringify(error.details, null, 2));
    }
    process.exit(1);
  });
