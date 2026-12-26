import React from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type {
  JourneyLesson,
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
import {
  LEVEL_NODE_DEFAULT_SIZE,
  LevelNode,
  levelNodeDepthForSize,
  type LevelNodeStatus,
} from './LevelNode';
import { TopicBanner } from './TopicBanner';

const NODE_SIZE = LEVEL_NODE_DEFAULT_SIZE;
const NODE_SHELL_SIZE = NODE_SIZE;
const NODE_FACE_SIZE = NODE_SIZE;
const NODE_DEPTH = levelNodeDepthForSize(NODE_SIZE);
const NODE_TOP = 36;
const ROW_HEIGHT = 116;
const CONNECTOR_HEIGHT = 44;
const CURVE_SEGMENTS = 22;
const POSITION_FRACTIONS = [0.68, 0.34, 0.59, 0.36, 0.64, 0.38];

interface LearningPathProps {
  topics: JourneyTopic[];
  onOpenLesson: (lessonId: string, title: string) => void;
}

function cubicPoint(
  t: number,
  fromX: number,
  toX: number,
): { x: number; y: number } {
  const direction = toX >= fromX ? 1 : -1;
  const swing = Math.min(58, Math.abs(toX - fromX) * 0.52 + 18);
  const p0 = { x: fromX, y: 0 };
  const p1 = { x: fromX + direction * swing, y: 13 };
  const p2 = { x: toX - direction * swing, y: CONNECTOR_HEIGHT - 13 };
  const p3 = { x: toX, y: CONNECTOR_HEIGHT };
  const inverse = 1 - t;

  return {
    x:
      inverse ** 3 * p0.x +
      3 * inverse ** 2 * t * p1.x +
      3 * inverse * t ** 2 * p2.x +
      t ** 3 * p3.x,
    y:
      inverse ** 3 * p0.y +
      3 * inverse ** 2 * t * p1.y +
      3 * inverse * t ** 2 * p2.y +
      t ** 3 * p3.y,
  };
}

function PathConnector({
  fromX,
  toX,
  completed,
}: {
  fromX: number;
  toX: number;
  completed: boolean;
}) {
  const { colors, styles } = useThemeStyles(createStyles);
  const lineColor = completed
    ? colors.connectorCompleted
    : colors.connectorLocked;
  const points = Array.from({ length: CURVE_SEGMENTS + 1 }, (_, index) =>
    cubicPoint(index / CURVE_SEGMENTS, fromX, toX),
  );

  return (
    <View style={styles.connector}>
      {points.slice(0, -1).map((point, index) => {
        const next = points[index + 1];
        const deltaX = next.x - point.x;
        const deltaY = next.y - point.y;
        const segmentWidth = Math.hypot(deltaX, deltaY) + 2.4;
        const angle = Math.atan2(deltaY, deltaX);

        return (
          <View
            key={index}
            style={[
              styles.connectorSegment,
              {
                left: (point.x + next.x) / 2 - segmentWidth / 2,
                top: (point.y + next.y) / 2 - 3,
                width: segmentWidth,
                backgroundColor: lineColor,
                transform: [{ rotate: `${angle}rad` }],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

function PathStep({
  lesson,
  centerX,
  pathWidth,
  onOpen,
}: {
  lesson: JourneyLesson;
  centerX: number;
  pathWidth: number;
  onOpen: () => void;
}) {
  const { styles } = useThemeStyles(createStyles);
  const nodeLeft = centerX - NODE_SHELL_SIZE / 2;
  const labelOnLeft = centerX > pathWidth / 2;
  const labelWidth = labelOnLeft
    ? Math.max(92, Math.min(132, nodeLeft - 16))
    : Math.max(
        92,
        Math.min(132, pathWidth - (nodeLeft + NODE_SHELL_SIZE) - 20),
      );
  const labelStyle = labelOnLeft
    ? {
        right: pathWidth - nodeLeft + 12,
        width: labelWidth,
        alignItems: 'flex-end' as const,
      }
    : {
        left: nodeLeft + NODE_SHELL_SIZE + 12,
        width: labelWidth,
        alignItems: 'flex-start' as const,
      };

  const completed = lesson.status === 'completed';
  const locked = lesson.status === 'locked';
  const active = lesson.isCurrent;
  const nodeStatus: LevelNodeStatus = completed
    ? 'completed'
    : locked
    ? 'locked'
    : 'active';
  const bubbleLeft = Math.max(8, Math.min(pathWidth - 152, centerX - 72));

  return (
    <View style={styles.stepRow}>
      {lesson.isCurrent && (
        <View style={[styles.activeBubble, { left: bubbleLeft }]}>
          <Text style={styles.activeBubbleText}>یہاں سے شروع کریں</Text>
          <View style={styles.activeBubbleTip} />
        </View>
      )}

      <View
        style={[styles.nodeAnchor, { left: nodeLeft, top: NODE_TOP }]}
        pointerEvents="box-none"
      >
        <LevelNode
          status={nodeStatus}
          icon={lesson.icon}
          size={NODE_SIZE}
          onPress={onOpen}
          disabled={!lesson.canOpen}
          testID={`journey-step-${lesson.id}`}
          accessibilityLabel={`مرحلہ ${lesson.numberLabel} ${lesson.title}`}
          accessibilityValue={{ text: lesson.status }}
          selected={active}
        />
      </View>

      <View style={[styles.label, labelStyle]}>
        <Text style={[styles.stepNumber, locked && styles.stepNumberLocked]}>
          مرحلہ {lesson.numberLabel}
        </Text>
        <Text
          numberOfLines={2}
          style={[
            styles.stepTitle,
            completed && styles.stepTitleCompleted,
            locked && styles.stepTitleLocked,
          ]}
        >
          {lesson.title}
        </Text>
      </View>
    </View>
  );
}

export function LearningPath({ topics, onOpenLesson }: LearningPathProps) {
  const { styles } = useThemeStyles(createStyles);
  const { width } = useWindowDimensions();
  const pathWidth = Math.min(440, Math.max(300, width));

  return (
    <View style={[styles.path, { width: pathWidth }]}>
      {topics.map(topic => {
        const positions = topic.lessons.map(
          (_, index) =>
            pathWidth * POSITION_FRACTIONS[index % POSITION_FRACTIONS.length],
        );
        return (
          <View key={topic.id} style={styles.topic}>
            <TopicBanner
              topic={topic}
              width={pathWidth - spacing[4] * 2}
              onStart={onOpenLesson}
            />
            {topic.lessons.map((lesson, index) => {
              const centerX = positions[index];
              return (
                <React.Fragment key={lesson.id}>
                  <PathStep
                    lesson={lesson}
                    centerX={centerX}
                    pathWidth={pathWidth}
                    onOpen={() => {
                      if (lesson.canOpen) {
                        onOpenLesson(lesson.id, lesson.title);
                      }
                    }}
                  />
                  {index < topic.lessons.length - 1 && (
                    <PathConnector
                      fromX={centerX}
                      toX={positions[index + 1]}
                      completed={lesson.status === 'completed'}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

const createStyles = ({ colors, shadows }: AppTheme) =>
  StyleSheet.create({
    path: {
      alignSelf: 'center',
      paddingTop: spacing[2],
    },
    topic: {
      width: '100%',
    },
    stepRow: {
      height: ROW_HEIGHT,
    },
    activeBubble: {
      position: 'absolute',
      top: 0,
      width: 144,
      alignItems: 'center',
      borderRadius: radii.md,
      backgroundColor: colors.canvasSurface,
      borderWidth: 1,
      borderColor: colors.accent,
      paddingHorizontal: spacing[3],
      paddingVertical: spacing[1],
      zIndex: 4,
      ...shadows.sm,
    },
    activeBubbleText: {
      ...fontStyles.arabicLabel.bold,
      color: colors.onCanvas,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    activeBubbleTip: {
      position: 'absolute',
      bottom: -6,
      width: 10,
      height: 10,
      backgroundColor: colors.canvasSurface,
      borderRightWidth: 1,
      borderBottomWidth: 1,
      borderColor: colors.accent,
      transform: [{ rotate: '45deg' }],
    },
    nodeAnchor: {
      position: 'absolute',
      width: NODE_SHELL_SIZE,
      height: NODE_FACE_SIZE + NODE_DEPTH,
      zIndex: 3,
    },
    label: {
      position: 'absolute',
      top: 40,
    },
    stepNumber: {
      ...fontStyles.arabicLabel.bold,
      color: colors.accent,
      fontSize: fontSize[12],
      lineHeight: bodyLineHeight(fontSize[12]),
      writingDirection: 'rtl',
    },
    stepNumberLocked: {
      color: colors.onCanvasMuted,
      opacity: 0.7,
    },
    stepTitle: {
      ...fontStyles.arabic.bold,
      color: colors.onCanvas,
      fontSize: fontSize[16],
      lineHeight: arabicLineHeight(fontSize[16]),
      writingDirection: 'rtl',
      marginTop: 1,
    },
    stepTitleCompleted: {
      color: colors.onCanvasMuted,
    },
    stepTitleLocked: {
      color: colors.onCanvasMuted,
      opacity: 0.72,
    },
    connector: {
      position: 'relative',
      height: CONNECTOR_HEIGHT,
      marginTop: -(ROW_HEIGHT - NODE_TOP - NODE_FACE_SIZE - NODE_DEPTH),
      marginBottom: -NODE_TOP,
      zIndex: 1,
    },
    connectorSegment: {
      position: 'absolute',
      height: 6,
      borderRadius: radii.full,
    },
  });
