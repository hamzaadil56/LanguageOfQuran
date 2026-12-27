import type { LessonActivityType } from '../../../screens/fixtures/lesson';

export const ACTIVITY_LABELS: Record<LessonActivityType, string> = {
  explanation: 'وضاحت',
  explore_collection: 'مطالعہ',
  mcq: 'کثیر الانتخاب',
  classification: 'درجہ بندی',
  matching: 'جوڑ ملائیں',
  listening: 'سماعت',
  speaking: 'تلاوت',
  fill_blank: 'خالی جگہ',
  ordering: 'ترتیب',
  diagram: 'نقشہ',
  image_question: 'تصویری سوال',
  word_selection: 'لفظ منتخب کریں',
  comparison: 'موازنہ',
  scenario: 'منظرنامہ',
};

const URDU_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toUrduDigits(value: number | string): string {
  return String(value).replace(/\d/g, digit => URDU_DIGITS[Number(digit)]);
}
