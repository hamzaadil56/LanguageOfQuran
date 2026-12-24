import type { EffortTier, JourneyStage, OnboardingQuestion } from './types';

export const DAILY_MINUTE_OPTIONS = [5, 10, 15, 20, 30];

export const JOURNEY_STAGES: JourneyStage[] = [
  {
    id: 'huruf',
    title: 'حروفِ ہجاء',
    body: '۲۸ حروف کی پہچان اور درست تلفظ',
    tag: 'پہلا قدم',
  },
  {
    id: 'harakat',
    title: 'حرکات',
    body: 'زبر، زیر اور پیش کے ساتھ پڑھنا',
    tag: 'دوسرا قدم',
  },
  {
    id: 'words',
    title: 'الفاظ و معانی',
    body: 'عام قرآنی الفاظ اور ان کے معانی',
    tag: 'تیسرا قدم',
  },
  {
    id: 'sentences',
    title: 'جملے اور قواعد',
    body: 'بنیادی گرامر کے ساتھ جملے بنانا',
    tag: 'چوتھا قدم',
  },
  {
    id: 'quran',
    title: 'قرآن کو سمجھنا',
    body: 'قرآن پڑھ کر اس کا مفہوم سمجھنا',
    tag: 'منزل',
  },
];

export const EFFORT_TIERS: EffortTier[] = [
  {
    id: 'gentle',
    label: '۵ منٹ',
    title: 'آہستہ اور پائیدار',
    body: 'روزانہ تھوڑا وقت — چند ہفتوں میں حروف اور حرکات کی بنیاد',
    minMinutes: 1,
    maxMinutes: 9,
  },
  {
    id: 'steady',
    label: '۱۰–۱۵ منٹ',
    title: 'متوازن رفتار',
    body: 'چند ماہ میں عام قرآنی الفاظ اور جملے سمجھنا',
    minMinutes: 10,
    maxMinutes: 19,
  },
  {
    id: 'fast',
    label: '۲۰+ منٹ',
    title: 'تیز رفتار',
    body: 'چند ماہ میں قرآن کو سمجھ کر پڑھنے کی صلاحیت',
    minMinutes: 20,
    maxMinutes: 120,
  },
];

export const ONBOARDING_QUESTIONS: OnboardingQuestion[] = [
  {
    id: 'name',
    title: 'آپ کا نام کیا ہے؟',
    hint: 'جس نام سے آپ کو پکارا جائے',
    kind: 'text',
    placeholder: 'اپنا نام لکھیں',
  },
  {
    id: 'age',
    title: 'آپ کی عمر کتنی ہے؟',
    hint: 'برسوں میں لکھیں',
    kind: 'number',
    placeholder: 'مثلاً ۲۵',
  },
  {
    id: 'education',
    title: 'آپ کی تعلیم کیا ہے؟',
    hint: 'قریب ترین آپشن منتخب کریں',
    kind: 'choice',
    choices: [
      { value: 'school', label: 'میٹرک تک' },
      { value: 'intermediate', label: 'انٹرمیڈیٹ' },
      { value: 'graduate', label: 'گریجویشن' },
      { value: 'postgraduate', label: 'ماسٹرز یا اس سے زائد' },
      { value: 'madrasa', label: 'دینی تعلیم (مدرسہ)' },
    ],
  },
  {
    id: 'profession',
    title: 'آپ کا پیشہ کیا ہے؟',
    hint: 'قریب ترین آپشن منتخب کریں',
    kind: 'choice',
    choices: [
      { value: 'student', label: 'طالب علم' },
      { value: 'employed', label: 'ملازمت پیشہ' },
      { value: 'business', label: 'کاروباری' },
      { value: 'homemaker', label: 'گھریلو ذمہ داریاں' },
      { value: 'other', label: 'دیگر' },
    ],
  },
  {
    id: 'reason',
    title: 'آپ عربی کیوں سیکھنا چاہتے ہیں؟',
    hint: 'جو وجہ سب سے اہم ہو',
    kind: 'choice',
    choices: [
      { value: 'understand_quran', label: 'قرآن کو سمجھنا' },
      { value: 'speak_arabic', label: 'عربی بولنا سیکھنا' },
      { value: 'religious_studies', label: 'دینی تعلیم میں آگے بڑھنا' },
      { value: 'personal_interest', label: 'ذاتی دلچسپی' },
    ],
  },
];
