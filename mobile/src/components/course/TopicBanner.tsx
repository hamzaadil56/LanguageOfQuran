import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type {
  JourneyBannerState,
  JourneyTopic,
} from '../../models/journey/journeyMap';
import {
  arabicLineHeight,
  bodyLineHeight,
  fontStyles,
  fontSize,
  radii,
  spacing,
} from '../../shared/theme/tokens';
import {
  useThemeStyles,
  type AppTheme,
} from '../../shared/theme/ThemeProvider';

interface TopicBannerProps {
  topic: JourneyTopic;
}

const POLE_COLOR = '#8FA65A';
const POLE_JOINT_COLOR = '#6D7F45';
const ROPE_COLOR = '#B08D57';
const BOARD_COLOR = '#F4E3BD';
const BOARD_TITLE_COLOR = '#3D2E14';

const STAMP_LABELS: Record<JourneyBannerState, string> = {
  untouched: 'شروع نہیں ہوا',
  started: 'شروع',
  completed: 'مکمل ✓',
};

const STAMP_COLORS: Record<JourneyBannerState, string> = {
  untouched: '#7A6A52',
  started: '#B26A00',
  completed: '#2F7D32',
};

function Pole({ testID }: { testID: string }) {
  const { styles } = useThemeStyles(createStyles);
  return (
    <View testID={testID} style={styles.pole}>
      <View style={styles.joint} />
      <View style={styles.joint} />
      <View style={styles.joint} />
    </View>
  );
}

export function TopicBanner({ topic }: TopicBannerProps) {
  const { styles } = useThemeStyles(createStyles);
  const stampColor = STAMP_COLORS[topic.bannerState];

  return (
    <View testID={`topic-banner-${topic.id}`} style={styles.container}>
      <View style={styles.scene}>
        <Pole testID={`topic-banner-pole-left-${topic.id}`} />

        <View style={styles.boardColumn}>
          <View style={styles.ropes}>
            <View style={styles.rope} />
            <View style={styles.rope} />
          </View>

          <View
            testID={`topic-banner-board-${topic.id}`}
            style={styles.board}
          >
            <Text style={styles.title}>{topic.title}</Text>
            <View style={styles.metaRow}>
              <Text
                testID={`topic-banner-stamp-${topic.id}`}
                style={[styles.stamp, { color: stampColor }]}
              >
                {STAMP_LABELS[topic.bannerState]}
              </Text>
              <Text style={styles.progress}>{topic.progressLabel}</Text>
            </View>
          </View>
        </View>

        <Pole testID={`topic-banner-pole-right-${topic.id}`} />
      </View>
    </View>
  );
}

const createStyles = ({ shadows }: AppTheme) =>
  StyleSheet.create({
    container: {
      marginBottom: spacing[5],
    },
    scene: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing[1],
    },
    pole: {
      width: 12,
      height: 136,
      borderRadius: radii.full,
      backgroundColor: POLE_COLOR,
      alignItems: 'center',
      justifyContent: 'space-evenly',
      overflow: 'hidden',
    },
    joint: {
      width: '100%',
      height: 3,
      backgroundColor: POLE_JOINT_COLOR,
    },
    boardColumn: {
      flex: 1,
      alignItems: 'center',
    },
    ropes: {
      alignSelf: 'stretch',
      flexDirection: 'row',
      justifyContent: 'space-between',
      paddingHorizontal: '16%',
    },
    rope: {
      width: 3,
      height: 14,
      backgroundColor: ROPE_COLOR,
    },
    board: {
      alignSelf: 'stretch',
      backgroundColor: BOARD_COLOR,
      borderRadius: radii.lg,
      paddingHorizontal: spacing[4],
      paddingVertical: spacing[3],
      ...shadows.sm,
    },
    title: {
      ...fontStyles.arabic.bold,
      color: BOARD_TITLE_COLOR,
      fontSize: fontSize[20],
      lineHeight: arabicLineHeight(fontSize[20]),
      textAlign: 'center',
      writingDirection: 'rtl',
    },
    metaRow: {
      flexDirection: 'row-reverse',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: spacing[2],
      marginTop: spacing[2],
    },
    stamp: {
      ...fontStyles.arabicLabel.bold,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    progress: {
      ...fontStyles.arabicLabel.semibold,
      color: '#5C4A2E',
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
  });
