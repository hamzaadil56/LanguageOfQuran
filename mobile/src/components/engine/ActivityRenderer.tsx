import React, { useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  arabicLineHeight,
  fontStyles,
  fontSize,
  radii,
  spacing,
} from '../../shared/theme/tokens';
import {
  useThemeStyles,
  type AppTheme,
} from '../../shared/theme/ThemeProvider';
import {
  pickLocalized,
  type ActivityOptionDTO,
  type ClassificationPayload,
  type ComparisonPayload,
  type DiagramPayload,
  type EngineAsset,
  type ExplanationPayload,
  type ExploreCollectionPayload,
  type FillBlankPayload,
  type ImageQuestionPayload,
  type ListeningPayload,
  type MatchingPayload,
  type McqPayload,
  type OrderingPayload,
  type PublicActivityItem,
  type RichTextBlockDTO,
  type ScenarioPayload,
  type SpeakingPayload,
  type WordSelectionPayload,
} from '../../models/engine/types';

export interface ActivityRendererProps {
  item: PublicActivityItem;
  disabled: boolean;
  onSubmit: (response: unknown) => void;
}

function assetFor(
  assets: PublicActivityItem['assets'],
  assetId: string | null | undefined,
): EngineAsset | null {
  if (!assetId) {
    return null;
  }
  const found = assets.find(asset => asset.id === assetId);
  return found ?? null;
}

/* -------------------------------------------------------------------------- */
/* Shared pieces                                                              */
/* -------------------------------------------------------------------------- */

function SubmitButton({
  label,
  onPress,
  disabled,
  testID,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}) {
  const { styles } = useThemeStyles(createStyles);
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.submitButton,
        disabled && styles.submitButtonDisabled,
        pressed && !disabled && styles.submitButtonPressed,
      ]}
    >
      <Text style={styles.submitButtonText}>{label}</Text>
    </Pressable>
  );
}

function OptionButton({
  option,
  selected,
  onPress,
  disabled,
  testID,
}: {
  option: ActivityOptionDTO;
  selected: boolean;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
}) {
  const { styles } = useThemeStyles(createStyles);
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.optionButton,
        selected && styles.optionButtonSelected,
        disabled && styles.optionButtonDisabled,
        pressed && !disabled && styles.optionButtonPressed,
      ]}
    >
      <View style={[styles.optionBadge, selected && styles.optionBadgeSelected]}>
        <Text
          style={[
            styles.optionBadgeText,
            selected && styles.optionBadgeTextSelected,
          ]}
        >
          {selected ? '✓' : option.arabic ? option.arabic.slice(0, 1) : '•'}
        </Text>
      </View>
      <View style={styles.optionBody}>
        {option.arabic ? (
          <Text style={styles.optionArabic}>{option.arabic}</Text>
        ) : null}
        <Text style={styles.optionLabel}>
          {pickLocalized(option.label)}
        </Text>
      </View>
    </Pressable>
  );
}

function OptionList({
  options,
  selectionMode,
  selectedIds,
  onChange,
  disabled,
  testIDPrefix,
}: {
  options: ActivityOptionDTO[];
  selectionMode: 'single' | 'multiple';
  selectedIds: string[];
  onChange: (next: string[]) => void;
  disabled?: boolean;
  testIDPrefix?: string;
}) {
  const { styles } = useThemeStyles(createStyles);
  const toggle = (id: string) => {
    if (selectionMode === 'single') {
      onChange([id]);
      return;
    }
    onChange(
      selectedIds.includes(id)
        ? selectedIds.filter(item => item !== id)
        : [...selectedIds, id],
    );
  };
  return (
    <View style={styles.optionList}>
      {options.map(option => (
        <OptionButton
          key={option.id}
          option={option}
          selected={selectedIds.includes(option.id)}
          onPress={() => toggle(option.id)}
          disabled={disabled}
          testID={testIDPrefix ? `${testIDPrefix}-${option.id}` : undefined}
        />
      ))}
    </View>
  );
}

function AudioCard({
  title,
  hint,
  disabled,
}: {
  title: string;
  hint?: string;
  disabled?: boolean;
}) {
  const { styles } = useThemeStyles(createStyles);
  return (
    <View style={styles.audioCard}>
      <View style={styles.audioIconWrap}>
        <Text style={styles.audioIcon}>♪</Text>
      </View>
      <View style={styles.audioBody}>
        <Text style={styles.audioTitle}>{title}</Text>
        {hint ? <Text style={styles.audioHint}>{hint}</Text> : null}
      </View>
      {disabled ? (
        <Text style={styles.audioHint}>🔒</Text>
      ) : (
        <Text style={styles.audioHint}>🔊</Text>
      )}
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 1. Explanation                                                             */
/* -------------------------------------------------------------------------- */

function RichTextBlockView({ block }: { block: RichTextBlockDTO }) {
  const { styles } = useThemeStyles(createStyles);
  switch (block.type) {
    case 'paragraph':
      return <Text style={styles.richParagraph}>{pickLocalized(block.text)}</Text>;
    case 'heading':
      return (
        <Text
          style={[
            styles.richHeading,
            block.level === 1 ? styles.richHeading1 : styles.richHeading2,
          ]}
        >
          {pickLocalized(block.text)}
        </Text>
      );
    case 'bullet_list':
      return (
        <View style={styles.richList}>
          {(block.items ?? []).map((item, index) => (
            <View key={index} style={styles.richListItem}>
              <Text style={styles.richBullet}>•</Text>
              <Text style={styles.richParagraph}>{pickLocalized(item)}</Text>
            </View>
          ))}
        </View>
      );
    case 'callout':
      return (
        <View
          style={[
            styles.richCallout,
            block.tone === 'warning' && styles.richCalloutWarning,
            block.tone === 'success' && styles.richCalloutSuccess,
          ]}
        >
          <Text style={styles.richCalloutText}>
            {pickLocalized(block.text)}
          </Text>
        </View>
      );
    case 'example':
      return (
        <View style={styles.richExample}>
          <Text style={styles.richExampleArabic}>{block.arabic}</Text>
          {block.translation ? (
            <Text style={styles.richExampleTranslation}>
              {pickLocalized(block.translation)}
            </Text>
          ) : null}
          {block.note ? (
            <Text style={styles.richExampleNote}>{pickLocalized(block.note)}</Text>
          ) : null}
        </View>
      );
    case 'audio':
      return (
        <AudioCard
          title={block.label ? pickLocalized(block.label) : 'آڈیو'}
          hint="آڈیو سبق کا حصہ"
        />
      );
    case 'image':
      return (
        <View style={styles.richImagePlaceholder}>
          <Text style={styles.richImageIcon}>🖼️</Text>
          <Text style={styles.richImageAlt}>
            {pickLocalized(block.alt) || 'تصویر'}
          </Text>
          {block.caption ? (
            <Text style={styles.richImageCaption}>
              {pickLocalized(block.caption)}
            </Text>
          ) : null}
        </View>
      );
    case 'table':
      return (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.table}>
            <View style={[styles.tableRow, styles.tableHeaderRow]}>
              {(block.headers ?? []).map((header, index) => (
                <Text key={index} style={[styles.tableCell, styles.tableHeaderCell]}>
                  {pickLocalized(header)}
                </Text>
              ))}
            </View>
            {(block.rows ?? []).map((row, rowIndex) => (
              <View key={rowIndex} style={styles.tableRow}>
                {row.map((cell, cellIndex) => (
                  <Text key={cellIndex} style={styles.tableCell}>
                    {pickLocalized(cell)}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      );
    default:
      return null;
  }
}

function ExplanationActivity({
  payload,
  disabled,
  onSubmit,
}: {
  payload: ExplanationPayload;
  disabled: boolean;
  onSubmit: (response: unknown) => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  const blocks = payload?.blocks?.blocks ?? [];
  return (
    <View style={styles.stack}>
      <View style={styles.stackTight}>
        {blocks.map((block, index) => (
          <RichTextBlockView key={index} block={block} />
        ))}
      </View>
      <SubmitButton
        testID="activity-submit-button"
        label="سمجھ گیا، آگے بڑھیں"
        onPress={() => onSubmit({ acknowledged: true })}
        disabled={disabled}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Explore collection                                                      */
/* -------------------------------------------------------------------------- */

function ExploreCollectionActivity({
  payload,
  disabled,
  onSubmit,
}: {
  payload: ExploreCollectionPayload;
  disabled: boolean;
  onSubmit: (response: unknown) => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  return (
    <View style={styles.stack}>
      {payload.caption ? (
        <Text style={styles.smallMuted}>{pickLocalized(payload.caption)}</Text>
      ) : null}
      <View style={styles.collectionGrid}>
        {(payload.items ?? []).map(entry => (
          <View key={entry.id} style={styles.collectionCard}>
            <Text style={styles.arabicLarge}>{entry.primary}</Text>
            {entry.secondary ? (
              <Text style={styles.collectionTitle}>
                {pickLocalized(entry.secondary)}
              </Text>
            ) : null}
            {entry.detail ? (
              <Text style={styles.smallMuted}>{pickLocalized(entry.detail)}</Text>
            ) : null}
          </View>
        ))}
      </View>
      <SubmitButton
        testID="activity-submit-button"
        label="دیکھ لیا، آگے بڑھیں"
        onPress={() => onSubmit({ acknowledged: true })}
        disabled={disabled}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. MCQ                                                                     */
/* -------------------------------------------------------------------------- */

function McqActivity({
  payload,
  disabled,
  onSubmit,
}: {
  payload: McqPayload;
  disabled: boolean;
  onSubmit: (response: unknown) => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  const [selected, setSelected] = useState<string[]>([]);
  const multiple = payload.selectionMode === 'multiple';
  return (
    <View style={styles.stack}>
      <OptionList
        options={payload.options ?? []}
        selectionMode={multiple ? 'multiple' : 'single'}
        selectedIds={selected}
        onChange={setSelected}
        disabled={disabled}
        testIDPrefix="activity-option"
      />
      {multiple ? (
        <Text style={styles.smallMuted}>ایک سے زیادہ جواب درست ہو سکتے ہیں۔</Text>
      ) : null}
      <SubmitButton
        testID="activity-submit-button"
        label="جواب دیں"
        onPress={() => onSubmit({ selectedOptionIds: selected })}
        disabled={disabled || selected.length === 0}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Classification                                                          */
/* -------------------------------------------------------------------------- */

function ClassificationActivity({
  payload,
  disabled,
  onSubmit,
}: {
  payload: ClassificationPayload;
  disabled: boolean;
  onSubmit: (response: unknown) => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const items = payload.items ?? [];
  const categories = payload.categories ?? [];
  const complete = items.every(item => Boolean(answers[item.id]));

  return (
    <View style={styles.stack}>
      <Text style={styles.smallMuted}>
        ہر چیز کو درست خانے میں رکھیں۔
      </Text>
      <View style={styles.stackTight}>
        {items.map(item => (
          <View key={item.id} style={styles.classificationRow}>
            <Text style={styles.classificationItem}>{item.text}</Text>
            <View style={styles.chipRow}>
              {categories.map(category => {
                const active = answers[item.id] === category.id;
                return (
                  <Pressable
                    key={category.id}
                    testID={`classification-${item.id}-${category.id}`}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active, disabled }}
                    disabled={disabled}
                    onPress={() =>
                      setAnswers(prev => ({ ...prev, [item.id]: category.id }))
                    }
                    style={[
                      styles.chip,
                      active && styles.chipSelected,
                      disabled && styles.chipDisabled,
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        active && styles.chipTextSelected,
                      ]}
                    >
                      {pickLocalized(category.label)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </View>
      <SubmitButton
        testID="activity-submit-button"
        label="جواب دیں"
        onPress={() => onSubmit({ answers })}
        disabled={disabled || !complete}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Matching                                                                */
/* -------------------------------------------------------------------------- */

function MatchingActivity({
  payload,
  disabled,
  onSubmit,
}: {
  payload: MatchingPayload;
  disabled: boolean;
  onSubmit: (response: unknown) => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matches, setMatches] = useState<Record<string, string>>({});
  const left = payload.left ?? [];
  const right = payload.right ?? [];

  const pickRight = (rightId: string) => {
    if (!selectedLeft || disabled) {
      return;
    }
    setMatches(prev => {
      const next: Record<string, string> = {};
      Object.entries(prev).forEach(([leftId, rightValue]) => {
        if (rightValue !== rightId && leftId !== selectedLeft) {
          next[leftId] = rightValue;
        }
      });
      next[selectedLeft] = rightId;
      return next;
    });
    setSelectedLeft(null);
  };

  const complete = left.every(entry => Boolean(matches[entry.id]));
  const rightMatchedIds = new Set(Object.values(matches));

  return (
    <View style={styles.stack}>
      <Text style={styles.smallMuted}>
        بائیں طرف کی چیز چنیں، پھر دائیں طرف اس کا جوڑے پر ٹیپ کریں۔
      </Text>
      <View style={styles.matchingGrid}>
        <View style={styles.matchingColumn}>
          {left.map(entry => {
            const matched = Boolean(matches[entry.id]);
            const active = selectedLeft === entry.id;
            return (
              <Pressable
                key={entry.id}
                testID={`matching-left-${entry.id}`}
                accessibilityRole="button"
                accessibilityState={{ selected: active, disabled }}
                disabled={disabled}
                onPress={() => {
                  if (matches[entry.id]) {
                    setMatches(prev => {
                      const next = { ...prev };
                      delete next[entry.id];
                      return next;
                    });
                    setSelectedLeft(entry.id);
                  } else {
                    setSelectedLeft(active ? null : entry.id);
                  }
                }}
                style={[
                  styles.matchingItem,
                  active && styles.matchingItemActive,
                  matched && styles.matchingItemMatched,
                ]}
              >
                {entry.arabic ? (
                  <Text style={styles.matchingArabic}>{entry.arabic}</Text>
                ) : null}
                <Text style={styles.matchingText}>
                  {pickLocalized(entry.text)}
                </Text>
                {matched ? <Text style={styles.matchingCheck}>✓</Text> : null}
              </Pressable>
            );
          })}
        </View>
        <View style={styles.matchingColumn}>
          {right.map(entry => {
            const matched = rightMatchedIds.has(entry.id);
            return (
              <Pressable
                key={entry.id}
                testID={`matching-right-${entry.id}`}
                accessibilityRole="button"
                accessibilityState={{ selected: matched, disabled }}
                disabled={disabled}
                onPress={() => pickRight(entry.id)}
                style={[
                  styles.matchingItem,
                  matched && styles.matchingItemMatched,
                ]}
              >
                {entry.arabic ? (
                  <Text style={styles.matchingArabic}>{entry.arabic}</Text>
                ) : null}
                <Text style={styles.matchingText}>
                  {pickLocalized(entry.text)}
                </Text>
                {matched ? <Text style={styles.matchingCheck}>✓</Text> : null}
              </Pressable>
            );
          })}
        </View>
      </View>
      <SubmitButton
        testID="activity-submit-button"
        label="جواب دیں"
        onPress={() => onSubmit({ matches })}
        disabled={disabled || !complete}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Listening                                                               */
/* -------------------------------------------------------------------------- */

function ListeningActivity({
  item,
  payload,
  disabled,
  onSubmit,
}: {
  item: PublicActivityItem;
  payload: ListeningPayload;
  disabled: boolean;
  onSubmit: (response: unknown) => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  const [selected, setSelected] = useState<string[]>([]);
  const audioAsset =
    assetFor(item.assets, payload.audioAssetId) ??
    item.assets.find(asset => asset.kind === 'audio') ??
    null;
  const transcript =
    payload.transcript ??
    (audioAsset?.caption as PublicActivityItem['prompt'] | undefined) ??
    null;

  return (
    <View style={styles.stack}>
      <AudioCard
        title="آڈیو سنیں"
        hint={`${payload.replayLimit ?? 2} بار دوبارہ سن سکتے ہیں${
          payload.hasTranscript && transcript ? ' · نقل دستیاب ہے' : ''
        }`}
      />
      {transcript ? (
        <View style={styles.transcriptBox}>
          <Text style={styles.transcriptLabel}>آڈیو کا متن</Text>
          <Text style={styles.arabicMedium}>{pickLocalized(transcript)}</Text>
        </View>
      ) : (
        <Text style={styles.smallMuted}>
          آڈیو سن کر درست جواب منتخب کریں۔
        </Text>
      )}
      <OptionList
        options={payload.options ?? []}
        selectionMode="single"
        selectedIds={selected}
        onChange={setSelected}
        disabled={disabled}
        testIDPrefix="activity-option"
      />
      <SubmitButton
        testID="activity-submit-button"
        label="جواب دیں"
        onPress={() => onSubmit({ selectedOptionId: selected[0] })}
        disabled={disabled || selected.length === 0}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Speaking                                                                */
/* -------------------------------------------------------------------------- */

function SpeakingActivity({
  payload,
  disabled,
  onSubmit,
}: {
  payload: SpeakingPayload;
  disabled: boolean;
  onSubmit: (response: unknown) => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  const [recorded, setRecorded] = useState(false);
  const [selfAssessment, setSelfAssessment] = useState<'again' | 'good'>('good');

  return (
    <View style={styles.stack}>
      <View style={styles.speakingCard}>
        <Text style={styles.speakingLabel}>یہ آواز دہرائیں</Text>
        <Text style={styles.arabicHero}>{payload.targetText}</Text>
        {payload.targetTransliteration ? (
          <Text style={styles.speakingTransliteration}>
            {pickLocalized(payload.targetTransliteration)}
          </Text>
        ) : null}
        {payload.note ? (
          <Text style={styles.smallMuted}>{pickLocalized(payload.note)}</Text>
        ) : null}
      </View>
      <Pressable
        testID="speaking-record-button"
        accessibilityRole="button"
        accessibilityState={{ selected: recorded, disabled }}
        disabled={disabled}
        onPress={() => setRecorded(true)}
        style={[styles.recordButton, recorded && styles.recordButtonDone]}
      >
        <Text style={styles.recordButtonText}>
          {recorded ? '✓ آپ نے تلاوت کر لی' : '🎙️ ریکارڈ کریں'}
        </Text>
      </Pressable>
      {recorded ? (
        <View style={styles.stackTight}>
          <Text style={styles.label}>آپ نے کتنا اچھا پڑھا؟</Text>
          <View style={styles.chipRow}>
            {(
              [
                ['good', 'اچھا'],
                ['again', 'دوبارہ کوشش'],
              ] as Array<['good' | 'again', string]>
            ).map(([value, label]) => {
              const active = selfAssessment === value;
              return (
                <Pressable
                  key={value}
                  testID={`speaking-self-${value}`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setSelfAssessment(value)}
                  style={[styles.chip, active && styles.chipSelected]}
                >
                  <Text
                    style={[styles.chipText, active && styles.chipTextSelected]}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
      <SubmitButton
        testID="activity-submit-button"
        label="جواب جمع کریں"
        onPress={() => onSubmit({ recorded, selfAssessment })}
        disabled={disabled || !recorded}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. Fill in the blank                                                       */
/* -------------------------------------------------------------------------- */

function FillBlankActivity({
  payload,
  disabled,
  onSubmit,
}: {
  payload: FillBlankPayload;
  disabled: boolean;
  onSubmit: (response: unknown) => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const parts = payload.parts ?? [];
  const blanks = parts.filter(
    (part): part is Extract<typeof part, { kind: 'blank' }> =>
      part.kind === 'blank',
  );
  const wordBank = useMemo(() => {
    const seen = new Set<string>();
    const words: string[] = [];
    blanks.forEach(blank => {
      (blank.wordBank ?? []).forEach(word => {
        if (!seen.has(word)) {
          seen.add(word);
          words.push(word);
        }
      });
    });
    return words;
  }, [blanks]);
  const [focusedBlank, setFocusedBlank] = useState<string | null>(null);
  const complete = blanks.every(blank => (answers[blank.id] ?? '').trim().length > 0);

  const fillNextBlank = (word: string) => {
    const target =
      focusedBlank ??
      blanks.find(blank => !(answers[blank.id] ?? '').trim())?.id ??
      blanks[0]?.id;
    if (target) {
      setAnswers(prev => ({ ...prev, [target]: word }));
      setFocusedBlank(null);
    }
  };

  return (
    <View style={styles.stack}>
      <View style={styles.fillBlankLine}>
        {parts.map((part, index) =>
          part.kind === 'text' ? (
            <Text key={index} style={styles.fillBlankText}>
              {pickLocalized(part.text)}
            </Text>
          ) : (
            <TextInput
              key={part.id}
              testID={`fill-blank-${part.id}`}
              value={answers[part.id] ?? ''}
              editable={!disabled}
              onChangeText={value =>
                setAnswers(prev => ({ ...prev, [part.id]: value }))
              }
              onFocus={() => setFocusedBlank(part.id)}
              placeholder="……"
              placeholderTextColor="#9A9384"
              style={[
                styles.fillBlankInput,
                part.inputMode === 'arabic' && styles.fillBlankInputArabic,
              ]}
            />
          ),
        )}
      </View>
      {wordBank.length > 0 ? (
        <View style={styles.stackTight}>
          <Text style={styles.label}>الفاظ کا ذخیرہ</Text>
          <View style={styles.chipRow}>
            {wordBank.map(word => (
              <Pressable
                key={word}
                testID={`word-bank-${word}`}
                accessibilityRole="button"
                disabled={disabled}
                onPress={() => fillNextBlank(word)}
                style={({ pressed }) => [
                  styles.chip,
                  styles.wordBankChip,
                  pressed && styles.chipSelected,
                ]}
              >
                <Text style={styles.chipText}>{word}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      <SubmitButton
        testID="activity-submit-button"
        label="جواب دیں"
        onPress={() => onSubmit({ answers })}
        disabled={disabled || !complete}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. Ordering                                                                */
/* -------------------------------------------------------------------------- */

function OrderingActivity({
  payload,
  disabled,
  onSubmit,
}: {
  payload: OrderingPayload;
  disabled: boolean;
  onSubmit: (response: unknown) => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  const [order, setOrder] = useState<string[]>(() =>
    (payload.items ?? []).map(entry => entry.id),
  );
  const itemsById = useMemo(() => {
    const map = new Map((payload.items ?? []).map(entry => [entry.id, entry]));
    return map;
  }, [payload.items]);

  const move = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= order.length || disabled) {
      return;
    }
    setOrder(prev => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  return (
    <View style={styles.stack}>
      <Text style={styles.smallMuted}>
        ترتیب درست کرنے کے لیے تیر کے نشان استعمال کریں۔
      </Text>
      <View style={styles.stackTight}>
        {order.map((id, index) => {
          const entry = itemsById.get(id);
          if (!entry) {
            return null;
          }
          return (
            <View key={id} style={styles.orderingRow}>
              <Text style={styles.orderingIndex}>{index + 1}</Text>
              <View style={styles.orderingBody}>
                {entry.arabic ? (
                  <Text style={styles.arabicMedium}>{entry.arabic}</Text>
                ) : null}
                <Text style={styles.orderingText}>{pickLocalized(entry.text)}</Text>
              </View>
              <Pressable
                testID={`ordering-up-${id}`}
                accessibilityRole="button"
                accessibilityLabel="اوپر"
                disabled={disabled || index === 0}
                onPress={() => move(index, -1)}
                style={[
                  styles.orderingButton,
                  (disabled || index === 0) && styles.orderingButtonDisabled,
                ]}
              >
                <Text style={styles.orderingButtonText}>↑</Text>
              </Pressable>
              <Pressable
                testID={`ordering-down-${id}`}
                accessibilityRole="button"
                accessibilityLabel="نیچے"
                disabled={disabled || index === order.length - 1}
                onPress={() => move(index, 1)}
                style={[
                  styles.orderingButton,
                  (disabled || index === order.length - 1) &&
                    styles.orderingButtonDisabled,
                ]}
              >
                <Text style={styles.orderingButtonText}>↓</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
      <SubmitButton
        testID="activity-submit-button"
        label="جواب دیں"
        onPress={() => onSubmit({ order })}
        disabled={disabled || order.length === 0}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 10. Diagram                                                                */
/* -------------------------------------------------------------------------- */

function DiagramActivity({
  payload,
  disabled,
  onSubmit,
}: {
  payload: DiagramPayload;
  disabled: boolean;
  onSubmit: (response: unknown) => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  const nodes = payload.nodes ?? [];

  const depthOf = (id: string, seen: Set<string> = new Set()): number => {
    const node = nodes.find(entry => entry.id === id);
    if (!node?.parentId || seen.has(node.parentId)) {
      return 0;
    }
    seen.add(id);
    return 1 + depthOf(node.parentId, seen);
  };

  return (
    <View style={styles.stack}>
      <View style={styles.diagramBox}>
        {nodes.map(node => {
          const depth = depthOf(node.id);
          return (
            <View
              key={node.id}
              style={[
                styles.diagramNode,
                depth > 0 && { marginLeft: depth * 20 },
              ]}
            >
              <View style={styles.diagramNodeHead}>
                <View style={styles.diagramDot} />
                <Text style={styles.diagramLabel}>
                  {pickLocalized(node.label)}
                </Text>
              </View>
              {node.detail ? (
                <Text style={styles.diagramDetail}>
                  {pickLocalized(node.detail)}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>
      {(payload.edges ?? []).length > 0 ? (
        <View style={styles.stackTight}>
          {(payload.edges ?? []).map((edge, index) => {
            const from = nodes.find(node => node.id === edge.from);
            const to = nodes.find(node => node.id === edge.to);
            return (
              <Text key={index} style={styles.smallMuted}>
                {from ? pickLocalized(from.label) : edge.from} →{' '}
                {to ? pickLocalized(to.label) : edge.to}
                {edge.label ? ` (${pickLocalized(edge.label)})` : ''}
              </Text>
            );
          })}
        </View>
      ) : null}
      <SubmitButton
        testID="activity-submit-button"
        label="دیکھ لیا، آگے بڑھیں"
        onPress={() => onSubmit({ acknowledged: true })}
        disabled={disabled}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 11. Image question                                                        */
/* -------------------------------------------------------------------------- */

function ImageQuestionActivity({
  item,
  payload,
  disabled,
  onSubmit,
}: {
  item: PublicActivityItem;
  payload: ImageQuestionPayload;
  disabled: boolean;
  onSubmit: (response: unknown) => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  const [selected, setSelected] = useState<string[]>([]);
  const asset =
    assetFor(item.assets, payload.imageAssetId) ??
    item.assets.find(entry => entry.kind === 'image') ??
    null;

  return (
    <View style={styles.stack}>
      {asset ? (
        <Image
          source={{ uri: asset.url }}
          accessibilityLabel={pickLocalized(payload.alt)}
          style={styles.questionImage}
          resizeMode="contain"
        />
      ) : (
        <View style={styles.imagePlaceholder}>
          <Text style={styles.richImageIcon}>🖼️</Text>
          <Text style={styles.richImageAlt}>
            {pickLocalized(payload.alt) || 'تصویر'}
          </Text>
        </View>
      )}
      {payload.caption ? (
        <Text style={styles.smallMuted}>{pickLocalized(payload.caption)}</Text>
      ) : null}
      <OptionList
        options={payload.options ?? []}
        selectionMode="single"
        selectedIds={selected}
        onChange={setSelected}
        disabled={disabled}
        testIDPrefix="activity-option"
      />
      <SubmitButton
        testID="activity-submit-button"
        label="جواب دیں"
        onPress={() => onSubmit({ selectedOptionId: selected[0] })}
        disabled={disabled || selected.length === 0}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 12. Word selection                                                         */
/* -------------------------------------------------------------------------- */

function WordSelectionActivity({
  payload,
  disabled,
  onSubmit,
}: {
  payload: WordSelectionPayload;
  disabled: boolean;
  onSubmit: (response: unknown) => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  const [selected, setSelected] = useState<string[]>([]);

  const toggle = (id: string) => {
    if (disabled) {
      return;
    }
    setSelected(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id],
    );
  };

  return (
    <View style={styles.stack}>
      {payload.instruction ? (
        <Text style={styles.smallMuted}>
          {pickLocalized(payload.instruction)}
        </Text>
      ) : null}
      <View style={styles.wordsRow}>
        {(payload.tokens ?? []).map(token => {
          const active = selected.includes(token.id);
          return (
            <Pressable
              key={token.id}
              testID={`word-token-${token.id}`}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled }}
              disabled={disabled}
              onPress={() => toggle(token.id)}
              style={[styles.wordToken, active && styles.wordTokenSelected]}
            >
              <Text
                style={[
                  styles.wordTokenText,
                  active && styles.wordTokenTextSelected,
                ]}
              >
                {token.text}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <SubmitButton
        testID="activity-submit-button"
        label="جواب دیں"
        onPress={() => onSubmit({ selectedTokenIds: selected })}
        disabled={disabled || selected.length === 0}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 13. Comparison                                                             */
/* -------------------------------------------------------------------------- */

function ComparisonActivity({
  payload,
  disabled,
  onSubmit,
}: {
  payload: ComparisonPayload;
  disabled: boolean;
  onSubmit: (response: unknown) => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  const columns = payload.columns ?? [];
  const rows = payload.rows ?? [];
  return (
    <View style={styles.stack}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.table}>
          <View style={[styles.tableRow, styles.tableHeaderRow]}>
            <Text style={[styles.tableCell, styles.tableHeaderCell, { minWidth: 96 }]}>
              موازنہ
            </Text>
            {columns.map(column => (
              <Text
                key={column.id}
                style={[styles.tableCell, styles.tableHeaderCell, { minWidth: 110 }]}
              >
                {pickLocalized(column.label)}
              </Text>
            ))}
          </View>
          {rows.map(row => (
            <View key={row.id} style={styles.tableRow}>
              <Text
                style={[styles.tableCell, styles.tableRowLabel, { minWidth: 96 }]}
              >
                {pickLocalized(row.label)}
              </Text>
              {columns.map(column => (
                <Text
                  key={column.id}
                  style={[styles.tableCell, { minWidth: 110 }]}
                >
                  {pickLocalized(row.cells?.[column.id])}
                </Text>
              ))}
            </View>
          ))}
        </View>
      </ScrollView>
      {payload.footnote ? (
        <Text style={styles.smallMuted}>{pickLocalized(payload.footnote)}</Text>
      ) : null}
      <SubmitButton
        testID="activity-submit-button"
        label="دیکھ لیا، آگے بڑھیں"
        onPress={() => onSubmit({ acknowledged: true })}
        disabled={disabled}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* 14. Scenario                                                               */
/* -------------------------------------------------------------------------- */

function ScenarioActivity({
  payload,
  disabled,
  onSubmit,
}: {
  payload: ScenarioPayload;
  disabled: boolean;
  onSubmit: (response: unknown) => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  const [selected, setSelected] = useState<string[]>([]);
  return (
    <View style={styles.stack}>
      {payload.passageArabic ? (
        <View style={styles.passageBox}>
          <Text style={styles.arabicMedium}>{payload.passageArabic}</Text>
        </View>
      ) : null}
      <View style={styles.scenarioBox}>
        <Text style={styles.scenarioText}>
          {pickLocalized(payload.scenario)}
        </Text>
      </View>
      <OptionList
        options={payload.options ?? []}
        selectionMode="single"
        selectedIds={selected}
        onChange={setSelected}
        disabled={disabled}
        testIDPrefix="activity-option"
      />
      <SubmitButton
        testID="activity-submit-button"
        label="جواب دیں"
        onPress={() => onSubmit({ selectedOptionId: selected[0] })}
        disabled={disabled || selected.length === 0}
      />
    </View>
  );
}

/* -------------------------------------------------------------------------- */
/* Dispatcher                                                                 */
/* -------------------------------------------------------------------------- */

export function ActivityRenderer({
  item,
  disabled,
  onSubmit,
}: ActivityRendererProps) {
  const payload = (item.publicPayload ?? {}) as Record<string, unknown>;
  switch (item.activityType) {
    case 'explanation':
      return (
        <ExplanationActivity
          payload={payload as unknown as ExplanationPayload}
          disabled={disabled}
          onSubmit={onSubmit}
        />
      );
    case 'explore_collection':
      return (
        <ExploreCollectionActivity
          payload={payload as unknown as ExploreCollectionPayload}
          disabled={disabled}
          onSubmit={onSubmit}
        />
      );
    case 'mcq':
      return (
        <McqActivity
          payload={payload as unknown as McqPayload}
          disabled={disabled}
          onSubmit={onSubmit}
        />
      );
    case 'classification':
      return (
        <ClassificationActivity
          payload={payload as unknown as ClassificationPayload}
          disabled={disabled}
          onSubmit={onSubmit}
        />
      );
    case 'matching':
      return (
        <MatchingActivity
          payload={payload as unknown as MatchingPayload}
          disabled={disabled}
          onSubmit={onSubmit}
        />
      );
    case 'listening':
      return (
        <ListeningActivity
          item={item}
          payload={payload as unknown as ListeningPayload}
          disabled={disabled}
          onSubmit={onSubmit}
        />
      );
    case 'speaking':
      return (
        <SpeakingActivity
          payload={payload as unknown as SpeakingPayload}
          disabled={disabled}
          onSubmit={onSubmit}
        />
      );
    case 'fill_blank':
      return (
        <FillBlankActivity
          payload={payload as unknown as FillBlankPayload}
          disabled={disabled}
          onSubmit={onSubmit}
        />
      );
    case 'ordering':
      return (
        <OrderingActivity
          payload={payload as unknown as OrderingPayload}
          disabled={disabled}
          onSubmit={onSubmit}
        />
      );
    case 'diagram':
      return (
        <DiagramActivity
          payload={payload as unknown as DiagramPayload}
          disabled={disabled}
          onSubmit={onSubmit}
        />
      );
    case 'image_question':
      return (
        <ImageQuestionActivity
          item={item}
          payload={payload as unknown as ImageQuestionPayload}
          disabled={disabled}
          onSubmit={onSubmit}
        />
      );
    case 'word_selection':
      return (
        <WordSelectionActivity
          payload={payload as unknown as WordSelectionPayload}
          disabled={disabled}
          onSubmit={onSubmit}
        />
      );
    case 'comparison':
      return (
        <ComparisonActivity
          payload={payload as unknown as ComparisonPayload}
          disabled={disabled}
          onSubmit={onSubmit}
        />
      );
    case 'scenario':
      return (
        <ScenarioActivity
          payload={payload as unknown as ScenarioPayload}
          disabled={disabled}
          onSubmit={onSubmit}
        />
      );
    default:
      return null;
  }
}

export default ActivityRenderer;

const createStyles = ({ colors }: AppTheme) =>
  StyleSheet.create({
    stack: {
      gap: spacing[4],
    },
    stackTight: {
      gap: spacing[3],
    },
    smallMuted: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvasMuted,
      fontSize: fontSize[13],
      lineHeight: arabicLineHeight(fontSize[13]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    label: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvas,
      fontSize: fontSize[13],
      lineHeight: arabicLineHeight(fontSize[13]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    arabicLarge: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[28],
      lineHeight: arabicLineHeight(fontSize[28]),
      writingDirection: 'rtl',
      textAlign: 'center',
    },
    arabicMedium: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvas,
      fontSize: fontSize[22],
      lineHeight: arabicLineHeight(fontSize[22]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    arabicHero: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[32],
      lineHeight: arabicLineHeight(fontSize[32]),
      writingDirection: 'rtl',
      textAlign: 'center',
    },
    submitButton: {
      minHeight: 52,
      borderRadius: radii.lg,
      backgroundColor: colors.accent,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing[4],
    },
    submitButtonPressed: {
      opacity: 0.88,
    },
    submitButtonDisabled: {
      backgroundColor: colors.muted,
      opacity: 0.7,
    },
    submitButtonText: {
      ...fontStyles.arabic.bold,
      color: colors.onAccent,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      writingDirection: 'rtl',
    },
    optionList: {
      gap: spacing[3],
    },
    optionButton: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[3],
      backgroundColor: colors.canvasSurface,
      borderWidth: 1.5,
      borderColor: colors.canvasBorder,
      borderRadius: radii.lg,
      paddingVertical: spacing[3],
      paddingHorizontal: spacing[3],
    },
    optionButtonSelected: {
      borderColor: colors.accentBorder,
      backgroundColor: colors.accentSoft,
    },
    optionButtonDisabled: {
      opacity: 0.72,
    },
    optionButtonPressed: {
      transform: [{ scale: 0.994 }],
    },
    optionBadge: {
      width: 34,
      height: 34,
      borderRadius: radii.full,
      backgroundColor: colors.canvasSurfaceStrong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    optionBadgeSelected: {
      backgroundColor: colors.accent,
    },
    optionBadgeText: {
      ...fontStyles.arabicLabel.semibold,
      color: colors.onCanvasMuted,
      fontSize: fontSize[14],
    },
    optionBadgeTextSelected: {
      color: colors.onAccent,
    },
    optionBody: {
      flex: 1,
      alignItems: 'flex-end',
      gap: 2,
    },
    optionArabic: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[24],
      lineHeight: arabicLineHeight(fontSize[24]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    optionLabel: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvas,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    audioCard: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[3],
      backgroundColor: colors.canvasSurface,
      borderWidth: 1.5,
      borderColor: colors.canvasBorder,
      borderRadius: radii.xl,
      padding: spacing[4],
    },
    audioIconWrap: {
      width: 48,
      height: 48,
      borderRadius: radii.full,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    audioIcon: {
      ...fontStyles.sans.bold,
      color: colors.onPrimary,
      fontSize: fontSize[24],
    },
    audioBody: {
      flex: 1,
      alignItems: 'flex-end',
    },
    audioTitle: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      writingDirection: 'rtl',
    },
    audioHint: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvasMuted,
      fontSize: fontSize[12],
      lineHeight: arabicLineHeight(fontSize[12]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    richParagraph: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvas,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]) + 6,
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    richHeading: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    richHeading1: {
      fontSize: fontSize[22],
      lineHeight: arabicLineHeight(fontSize[22]),
    },
    richHeading2: {
      fontSize: fontSize[18],
      lineHeight: arabicLineHeight(fontSize[18]),
    },
    richList: {
      gap: spacing[2],
    },
    richListItem: {
      flexDirection: 'row-reverse',
      alignItems: 'flex-start',
      gap: spacing[2],
    },
    richBullet: {
      ...fontStyles.sans.bold,
      color: colors.accentBorder,
      fontSize: fontSize[18],
      lineHeight: arabicLineHeight(fontSize[18]),
    },
    richCallout: {
      backgroundColor: colors.accentSoft,
      borderRadius: radii.lg,
      borderLeftWidth: 4,
      borderLeftColor: colors.accent,
      padding: spacing[3],
    },
    richCalloutWarning: {
      backgroundColor: colors.wrongSoft,
      borderLeftColor: colors.wrong,
    },
    richCalloutSuccess: {
      backgroundColor: colors.correctSoft,
      borderLeftColor: colors.correct,
    },
    richCalloutText: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvas,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    richExample: {
      backgroundColor: colors.canvasSurfaceStrong,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      padding: spacing[4],
      alignItems: 'center',
      gap: spacing[1],
    },
    richExampleArabic: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[28],
      lineHeight: arabicLineHeight(fontSize[28]),
      writingDirection: 'rtl',
      textAlign: 'center',
    },
    richExampleTranslation: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvasMuted,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
      writingDirection: 'rtl',
      textAlign: 'center',
    },
    richExampleNote: {
      ...fontStyles.arabic.regular,
      color: colors.canvasBorder,
      fontSize: fontSize[12],
      writingDirection: 'rtl',
      textAlign: 'center',
    },
    richImagePlaceholder: {
      backgroundColor: colors.canvasSurfaceStrong,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      borderStyle: 'dashed',
      padding: spacing[4],
      alignItems: 'center',
      gap: spacing[1],
    },
    richImageIcon: {
      fontSize: fontSize[26],
    },
    richImageAlt: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvasMuted,
      fontSize: fontSize[14],
      textAlign: 'center',
      writingDirection: 'rtl',
    },
    richImageCaption: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvasMuted,
      fontSize: fontSize[12],
      textAlign: 'center',
      writingDirection: 'rtl',
    },
    table: {
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      borderRadius: radii.md,
      overflow: 'hidden',
      backgroundColor: colors.canvasSurface,
    },
    tableRow: {
      flexDirection: 'row-reverse',
      borderBottomWidth: 1,
      borderBottomColor: colors.canvasBorder,
    },
    tableHeaderRow: {
      backgroundColor: colors.canvasSurfaceStrong,
    },
    tableCell: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvas,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
      paddingVertical: spacing[2],
      paddingHorizontal: spacing[3],
      writingDirection: 'rtl',
      textAlign: 'right',
      minWidth: 100,
    },
    tableHeaderCell: {
      ...fontStyles.arabic.bold,
    },
    tableRowLabel: {
      ...fontStyles.arabic.semibold,
    },
    collectionGrid: {
      gap: spacing[3],
    },
    collectionCard: {
      backgroundColor: colors.canvasSurface,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      padding: spacing[4],
      alignItems: 'center',
      gap: spacing[1],
    },
    collectionTitle: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvas,
      fontSize: fontSize[16],
      textAlign: 'center',
      writingDirection: 'rtl',
    },
    classificationRow: {
      backgroundColor: colors.canvasSurface,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      padding: spacing[3],
      gap: spacing[2],
    },
    classificationItem: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[22],
      lineHeight: arabicLineHeight(fontSize[22]),
      writingDirection: 'rtl',
      textAlign: 'center',
    },
    chipRow: {
      flexDirection: 'row-reverse',
      flexWrap: 'wrap',
      gap: spacing[2],
    },
    chip: {
      paddingVertical: spacing[2],
      paddingHorizontal: spacing[3],
      borderRadius: radii.full,
      borderWidth: 1.5,
      borderColor: colors.canvasBorder,
      backgroundColor: colors.canvasSurfaceStrong,
    },
    chipSelected: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    chipDisabled: {
      opacity: 0.6,
    },
    chipText: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvas,
      fontSize: fontSize[13],
      lineHeight: arabicLineHeight(fontSize[13]),
      writingDirection: 'rtl',
    },
    chipTextSelected: {
      color: colors.onAccent,
    },
    wordBankChip: {
      backgroundColor: colors.canvasSurface,
    },
    matchingGrid: {
      flexDirection: 'row-reverse',
      gap: spacing[3],
    },
    matchingColumn: {
      flex: 1,
      gap: spacing[2],
    },
    matchingItem: {
      backgroundColor: colors.canvasSurface,
      borderWidth: 1.5,
      borderColor: colors.canvasBorder,
      borderRadius: radii.lg,
      paddingVertical: spacing[3],
      paddingHorizontal: spacing[2],
      alignItems: 'center',
      gap: 2,
    },
    matchingItemActive: {
      borderColor: colors.accent,
      backgroundColor: colors.accentSoft,
    },
    matchingItemMatched: {
      borderColor: colors.correctBorder,
      backgroundColor: colors.correctSoft,
    },
    matchingArabic: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[22],
      lineHeight: arabicLineHeight(fontSize[22]),
      writingDirection: 'rtl',
      textAlign: 'center',
    },
    matchingText: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvas,
      fontSize: fontSize[13],
      lineHeight: arabicLineHeight(fontSize[13]),
      writingDirection: 'rtl',
      textAlign: 'center',
    },
    matchingCheck: {
      ...fontStyles.sans.bold,
      color: colors.correct,
      fontSize: fontSize[12],
    },
    transcriptBox: {
      backgroundColor: colors.canvasSurfaceStrong,
      borderRadius: radii.lg,
      padding: spacing[3],
      gap: spacing[1],
    },
    transcriptLabel: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvasMuted,
      fontSize: fontSize[12],
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    speakingCard: {
      backgroundColor: colors.canvasSurface,
      borderRadius: radii.xl,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      padding: spacing[5],
      alignItems: 'center',
      gap: spacing[2],
    },
    speakingLabel: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvasMuted,
      fontSize: fontSize[13],
      writingDirection: 'rtl',
    },
    speakingTransliteration: {
      ...fontStyles.sans.regular,
      color: colors.onCanvasMuted,
      fontSize: fontSize[13],
      textAlign: 'center',
    },
    recordButton: {
      minHeight: 52,
      borderRadius: radii.lg,
      backgroundColor: colors.primary,
      alignItems: 'center',
      justifyContent: 'center',
    },
    recordButtonDone: {
      backgroundColor: colors.correct,
    },
    recordButtonText: {
      ...fontStyles.arabic.bold,
      color: colors.onPrimary,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      writingDirection: 'rtl',
    },
    fillBlankLine: {
      flexDirection: 'row-reverse',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: spacing[2],
      backgroundColor: colors.canvasSurface,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      padding: spacing[4],
    },
    fillBlankText: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvas,
      fontSize: fontSize[18],
      lineHeight: arabicLineHeight(fontSize[18]) + 8,
      writingDirection: 'rtl',
    },
    fillBlankInput: {
      ...fontStyles.sans.semibold,
      minWidth: 92,
      borderBottomWidth: 2,
      borderBottomColor: colors.accent,
      color: colors.onCanvas,
      fontSize: fontSize[16],
      paddingVertical: spacing[1],
      paddingHorizontal: spacing[2],
      textAlign: 'center',
      backgroundColor: colors.accentSoft,
      borderRadius: radii.sm,
    },
    fillBlankInputArabic: {
      ...fontStyles.arabic.semibold,
      fontSize: fontSize[18],
      writingDirection: 'rtl',
    },
    orderingRow: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[2],
      backgroundColor: colors.canvasSurface,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      padding: spacing[2],
    },
    orderingIndex: {
      ...fontStyles.sans.bold,
      color: colors.onCanvasMuted,
      fontSize: fontSize[13],
      width: 22,
      textAlign: 'center',
    },
    orderingBody: {
      flex: 1,
      alignItems: 'flex-end',
      gap: 2,
    },
    orderingText: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvas,
      fontSize: fontSize[14],
      lineHeight: arabicLineHeight(fontSize[14]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    orderingButton: {
      width: 36,
      height: 36,
      borderRadius: radii.md,
      backgroundColor: colors.canvasSurfaceStrong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    orderingButtonDisabled: {
      opacity: 0.35,
    },
    orderingButtonText: {
      ...fontStyles.sans.bold,
      color: colors.onCanvas,
      fontSize: fontSize[16],
    },
    diagramBox: {
      backgroundColor: colors.canvasSurface,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      padding: spacing[4],
      gap: spacing[3],
    },
    diagramNode: {
      borderRightWidth: 3,
      borderRightColor: colors.accentBorder,
      paddingRight: spacing[2],
      gap: 2,
    },
    diagramNodeHead: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      gap: spacing[2],
    },
    diagramDot: {
      width: 8,
      height: 8,
      borderRadius: radii.full,
      backgroundColor: colors.accent,
    },
    diagramLabel: {
      ...fontStyles.arabic.semibold,
      color: colors.onCanvas,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]),
      writingDirection: 'rtl',
    },
    diagramDetail: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvasMuted,
      fontSize: fontSize[13],
      lineHeight: arabicLineHeight(fontSize[13]),
      writingDirection: 'rtl',
      textAlign: 'right',
    },
    questionImage: {
      width: '100%',
      height: 170,
      borderRadius: radii.lg,
      backgroundColor: colors.canvasSurfaceStrong,
    },
    imagePlaceholder: {
      backgroundColor: colors.canvasSurfaceStrong,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      borderStyle: 'dashed',
      padding: spacing[5],
      alignItems: 'center',
      gap: spacing[1],
    },
    wordsRow: {
      flexDirection: 'row-reverse',
      flexWrap: 'wrap',
      gap: spacing[2],
    },
    wordToken: {
      paddingVertical: spacing[2],
      paddingHorizontal: spacing[3],
      borderRadius: radii.md,
      borderWidth: 1.5,
      borderColor: colors.canvasBorder,
      backgroundColor: colors.canvasSurface,
    },
    wordTokenSelected: {
      borderColor: colors.accent,
      backgroundColor: colors.accentSoft,
    },
    wordTokenText: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[22],
      lineHeight: arabicLineHeight(fontSize[22]),
      writingDirection: 'rtl',
    },
    wordTokenTextSelected: {
      color: colors.onCanvas,
    },
    passageBox: {
      backgroundColor: colors.canvasSurfaceStrong,
      borderRadius: radii.lg,
      padding: spacing[4],
    },
    scenarioBox: {
      backgroundColor: colors.canvasSurface,
      borderRadius: radii.lg,
      borderWidth: 1,
      borderColor: colors.canvasBorder,
      padding: spacing[4],
    },
    scenarioText: {
      ...fontStyles.arabic.regular,
      color: colors.onCanvas,
      fontSize: fontSize[15],
      lineHeight: arabicLineHeight(fontSize[15]) + 4,
      writingDirection: 'rtl',
      textAlign: 'right',
    },
  });
