import type { CourseDefinition } from '../models/course';

export const QURANIC_ARABIC_COURSE: CourseDefinition = {
  id: 'quranic-arabic-foundations',
  title: 'قرآن کی دنیا',
  subtitle: 'زبانِ قرآن کا سفر',
  objective: 'ہر مرحلہ کھیلتے ہوئے قرآن کی زبان کو سمجھنے کے قریب بڑھیں',
  modules: [
    {
      id: 'huruf',
      region: 'پہلا جزیرہ',
      title: 'حروفِ ہجاء کی وادی',
      tagline: 'پہچان کا آغاز',
      description:
        'عربی حروف کی شکلیں، آوازیں اور پہچان کا پہلا کھیل یہیں سے شروع ہوتا ہے۔',
      symbol: 'ا',
      topics: [
        {
          id: 'huruf-discovery',
          title: 'حروف کو پہچانیں',
          description:
            'حروفِ ہجاء کو دیکھیں، سنیں اور مختلف شکلوں میں پہچانیں۔',
          missions: [
            {
              id: 'huruf-al-hijja-mission',
              missionId: 'huruf-al-hijja-v1',
              title: 'پہلا مشن: حروفِ ہجاء',
              summary: '۲۸ حروف، بنیادی حرکات اور پہلے امتحان تک ایک مکمل سفر۔',
              xp: 45,
              estimatedMinutes: 7,
              subLevels: [
                {
                  id: 'huruf',
                  title: 'حروفِ ہجاء',
                  icon: 'ا',
                  kind: 'lesson',
                },
                {
                  id: 'harakat',
                  title: 'حرکات',
                  icon: 'بَ',
                  kind: 'lesson',
                },
                {
                  id: 'gate',
                  title: 'دروازۂ امتحان',
                  icon: '✦',
                  kind: 'assessment',
                },
              ],
            },
          ],
        },
        {
          id: 'huruf-sounds',
          title: 'تلفظ اور شکلیں',
          description: 'ملتے جلتے حروف میں فرق کریں اور درست آواز کو پہچانیں۔',
          missions: [
            {
              id: 'huruf-shapes-mission',
              title: 'شکلوں کا کھیل',
              summary: 'قریب دکھنے والے حروف کو کھیل کر الگ پہچانیں۔',
              xp: 30,
              estimatedMinutes: 5,
              subLevels: [
                {
                  id: 'shape-match',
                  title: 'شکل ملائیں',
                  icon: 'ب',
                  kind: 'practice',
                },
                {
                  id: 'sound-match',
                  title: 'آواز پہچانیں',
                  icon: '♪',
                  kind: 'practice',
                },
                {
                  id: 'huruf-gate',
                  title: 'چھوٹا امتحان',
                  icon: '✦',
                  kind: 'assessment',
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'harakat',
      region: 'سبز میدان',
      title: 'حرکات کا میدان',
      tagline: 'آواز کو زندگی دیں',
      description:
        'زبر، زیر اور پیش کو پہچانیں اور حروف کو ان کی درست آواز میں پڑھیں۔',
      symbol: 'بَ',
      topics: [
        {
          id: 'harakat-basics',
          title: 'زبر، زیر اور پیش',
          description: 'تین بنیادی حرکات کو دیکھ کر، سن کر اور کھیل کر سیکھیں۔',
          missions: [
            {
              id: 'harakat-basics-mission',
              title: 'حرکتوں کا پہلا مشن',
              summary: 'تینوں بنیادی حرکات کو تیز نظر اور درست کان سے پہچانیں۔',
              xp: 35,
              estimatedMinutes: 6,
              subLevels: [
                {
                  id: 'fathah',
                  title: 'زبر سیکھیں',
                  icon: 'بَ',
                  kind: 'lesson',
                },
                {
                  id: 'kasrah',
                  title: 'زیر سیکھیں',
                  icon: 'بِ',
                  kind: 'lesson',
                },
                {
                  id: 'dammah',
                  title: 'پیش سیکھیں',
                  icon: 'بُ',
                  kind: 'lesson',
                },
              ],
            },
          ],
        },
        {
          id: 'harakat-practice',
          title: 'حرکتوں کی مشق',
          description: 'مختصر مشقوں سے رفتار بڑھائیں اور غلطیوں کو درست کریں۔',
          missions: [
            {
              id: 'harakat-practice-mission',
              title: 'آوازوں کی دوڑ',
              summary: 'حرکات کو سنیں، ملائیں اور اپنی پہچان مضبوط کریں۔',
              xp: 35,
              estimatedMinutes: 6,
              subLevels: [
                {
                  id: 'harakat-listen',
                  title: 'سنیں اور چنیں',
                  icon: '♪',
                  kind: 'practice',
                },
                {
                  id: 'harakat-match',
                  title: 'درست حرکت ملائیں',
                  icon: '◇',
                  kind: 'practice',
                },
                {
                  id: 'harakat-gate',
                  title: 'میدان کا امتحان',
                  icon: '✦',
                  kind: 'assessment',
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'words',
      region: 'خزانے کا دروازہ',
      title: 'الفاظ کا خزانہ',
      tagline: 'معنی کی پہلی چمک',
      description:
        'عام قرآنی الفاظ کو پہچانیں، ان کے معنی سیکھیں اور جملوں میں انہیں پہچانیں۔',
      symbol: 'م',
      topics: [
        {
          id: 'first-words',
          title: 'پہلے قرآنی الفاظ',
          description: 'بار بار آنے والے آسان قرآنی الفاظ کا پہلا مجموعہ۔',
          missions: [
            {
              id: 'first-words-mission',
              title: 'لفظوں کا خزانہ',
              summary: 'روزمرہ قرآنی الفاظ کے معنی کھیل کر یاد کریں۔',
              xp: 40,
              estimatedMinutes: 7,
              subLevels: [
                {
                  id: 'word-listen',
                  title: 'لفظ سنیں',
                  icon: 'س',
                  kind: 'lesson',
                },
                {
                  id: 'word-meaning',
                  title: 'معنی ملائیں',
                  icon: '◇',
                  kind: 'practice',
                },
                {
                  id: 'words-gate',
                  title: 'خزانے کا امتحان',
                  icon: '✦',
                  kind: 'assessment',
                },
              ],
            },
          ],
        },
        {
          id: 'meaning-match',
          title: 'معنی کی پہچان',
          description: 'ایک ہی معنی کے مختلف قرآنی الفاظ کو جوڑیں۔',
          missions: [
            {
              id: 'meaning-match-mission',
              title: 'معنی کے جوڑے',
              summary: 'لفظ اور معنی کے درست جوڑے بنائیں۔',
              xp: 40,
              estimatedMinutes: 6,
              subLevels: [
                {
                  id: 'meaning-pairs',
                  title: 'جوڑے ملائیں',
                  icon: '◇',
                  kind: 'practice',
                },
                {
                  id: 'meaning-context',
                  title: 'جملے میں پہچانیں',
                  icon: 'ل',
                  kind: 'practice',
                },
                {
                  id: 'meaning-gate',
                  title: 'معنی کا امتحان',
                  icon: '✦',
                  kind: 'assessment',
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'sentences',
      region: 'دانائی کا قلعہ',
      title: 'جملوں کا قلعہ',
      tagline: 'الفاظ سے جملے بنائیں',
      description:
        'لفظوں کو درست ترتیب دیں اور قرآنی جملوں کی سادہ ساخت کو سمجھیں۔',
      symbol: 'ل',
      topics: [
        {
          id: 'sentence-building',
          title: 'جملے بنانا',
          description:
            'کون؟ کیا؟ کہاں؟ کے جواب دے کر اپنا پہلا عربی جملہ بنائیں۔',
          missions: [
            {
              id: 'sentence-building-mission',
              title: 'پہلا جملہ',
              summary: 'لفظوں کو جوڑ کر بامعنی عربی جملہ بنائیں۔',
              xp: 45,
              estimatedMinutes: 8,
              subLevels: [
                {
                  id: 'sentence-order',
                  title: 'ترتیب دیں',
                  icon: 'ل',
                  kind: 'practice',
                },
                {
                  id: 'sentence-build',
                  title: 'جملہ بنائیں',
                  icon: '◇',
                  kind: 'practice',
                },
                {
                  id: 'sentence-gate',
                  title: 'قلعے کا امتحان',
                  icon: '✦',
                  kind: 'assessment',
                },
              ],
            },
          ],
        },
        {
          id: 'quranic-patterns',
          title: 'قرآنی قواعد',
          description: 'قرآن میں بار بار آنے والے آسان گرامر کے نمونے پہچانیں۔',
          missions: [
            {
              id: 'quranic-patterns-mission',
              title: 'نمونوں کی پہچان',
              summary: 'تکرار ہونے والے قرآنی اسلوب کو کھیل کر پہچانیں۔',
              xp: 45,
              estimatedMinutes: 8,
              subLevels: [
                {
                  id: 'pattern-spot',
                  title: 'نمونہ پہچانیں',
                  icon: '◇',
                  kind: 'practice',
                },
                {
                  id: 'pattern-apply',
                  title: 'مثال پر لگائیں',
                  icon: 'ل',
                  kind: 'practice',
                },
                {
                  id: 'pattern-gate',
                  title: 'قواعد کا امتحان',
                  icon: '✦',
                  kind: 'assessment',
                },
              ],
            },
          ],
        },
      ],
    },
    {
      id: 'quran',
      region: 'نور کی چوٹی',
      title: 'فہمِ قرآن کی چوٹی',
      tagline: 'معنی تک آخری سفر',
      description:
        'پہلے سیکھے ہوئے الفاظ، جملوں اور قواعد کو ملا کر قرآن کا مفہوم سمجھیں۔',
      symbol: 'ق',
      topics: [
        {
          id: 'ayah-meaning',
          title: 'آیت کا مفہوم',
          description: 'چھوٹی آیات میں الفاظ کے معنی اور پیغام کو سمجھیں۔',
          missions: [
            {
              id: 'ayah-meaning-mission',
              title: 'مفہوم کے دروازے',
              summary: 'آیت کے الفاظ اور مجموعی معنی کے درمیان تعلق پہچانیں۔',
              xp: 50,
              estimatedMinutes: 9,
              subLevels: [
                {
                  id: 'ayah-words',
                  title: 'الفاظ پہچانیں',
                  icon: 'ق',
                  kind: 'lesson',
                },
                {
                  id: 'ayah-meaning-match',
                  title: 'مفہوم ملائیں',
                  icon: '◇',
                  kind: 'practice',
                },
                {
                  id: 'ayah-gate',
                  title: 'مفہوم کا امتحان',
                  icon: '✦',
                  kind: 'assessment',
                },
              ],
            },
          ],
        },
        {
          id: 'quran-understanding',
          title: 'قرآن کو سمجھنا',
          description:
            'دیکھیں کہ سیکھی ہوئی زبان روزانہ تلاوت کے فہم میں کیسے مدد دیتی ہے۔',
          missions: [
            {
              id: 'quran-understanding-mission',
              title: 'آخری منزل',
              summary: 'حروف سے مفہوم تک اپنے پورے سفر کا آخری امتحان دیں۔',
              xp: 60,
              estimatedMinutes: 10,
              subLevels: [
                {
                  id: 'final-review',
                  title: 'سفر کا دہراؤ',
                  icon: '◇',
                  kind: 'practice',
                },
                {
                  id: 'final-apply',
                  title: 'مفہوم سمجھیں',
                  icon: 'ق',
                  kind: 'practice',
                },
                {
                  id: 'final-gate',
                  title: 'آخری امتحان',
                  icon: '✦',
                  kind: 'assessment',
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
