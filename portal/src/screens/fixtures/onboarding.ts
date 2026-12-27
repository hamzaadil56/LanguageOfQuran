export interface OnboardingChoice {
  value: string;
  label: string;
}

export interface OnboardingQuestion {
  id: 'name' | 'age' | 'education' | 'profession' | 'reason';
  title: string;
  hint: string;
  kind: 'text' | 'number' | 'choice';
  placeholder?: string;
  choices?: OnboardingChoice[];
}

const questions: OnboardingQuestion[] = [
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

export function questionById(id: OnboardingQuestion['id']): OnboardingQuestion {
  const question = questions.find((item) => item.id === id);
  if (!question) throw new Error(`Unknown onboarding question "${id}".`);
  return question;
}

export const onboardingContent = {
  questions,
  dailyMinuteOptions: [
    { value: '5', label: '۵ منٹ', minutes: 5 },
    { value: '10', label: '۱۰ منٹ', minutes: 10 },
    { value: '15', label: '۱۵ منٹ', minutes: 15 },
    { value: '20', label: '۲۰ منٹ', minutes: 20 },
    { value: '30', label: '۳۰ منٹ', minutes: 30 },
  ],
  demo: {
    name: 'احمد',
    age: '۲۵',
    education: 'graduate',
    profession: 'student',
    reason: 'understand_quran',
    dailyMinutes: 15,
  },
  encouragement: {
    title: 'بہت خوب، احمد!',
    body: 'دن میں ۱۵ منٹ نکال کر آپ قرآن کی زبان کی مضبوط بنیاد رکھیں گے۔',
  },
};
