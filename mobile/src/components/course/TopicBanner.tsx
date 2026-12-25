import React, { useCallback } from 'react';
import { StyleSheet } from 'react-native';
import type {
  JourneyLesson,
  JourneyTopic,
} from '../../models/journey/journeyMap';
import { spacing } from '../../shared/theme/tokens';
import { LessonSignboard } from './signboard/LessonSignboard';

interface TopicBannerProps {
  topic: JourneyTopic;
  width?: number;
  onStart?: (lessonId: string, title: string) => void;
}

function nextLessonFor(topic: JourneyTopic): JourneyLesson | undefined {
  if (topic.bannerState === 'completed') {
    return undefined;
  }
  return (
    topic.lessons.find(lesson => lesson.isCurrent && lesson.canOpen) ??
    topic.lessons.find(
      lesson => lesson.status === 'in_progress' && lesson.canOpen,
    ) ??
    topic.lessons.find(
      lesson => lesson.status === 'available' && lesson.canOpen,
    )
  );
}

function TopicBannerComponent({ topic, width, onStart }: TopicBannerProps) {
  const nextLesson = nextLessonFor(topic);
  const handleStart = useCallback(() => {
    if (nextLesson && onStart) {
      onStart(nextLesson.id, nextLesson.title);
    }
  }, [nextLesson, onStart]);

  return (
    <LessonSignboard
      title={topic.title}
      progressLabel={topic.progressLabel}
      onStart={onStart ? handleStart : undefined}
      startDisabled={!nextLesson}
      width={width}
      testIDPrefix={`topic-banner-${topic.id}`}
      style={styles.container}
    />
  );
}

export const TopicBanner = React.memo(TopicBannerComponent);
TopicBanner.displayName = 'TopicBanner';

const styles = StyleSheet.create({
  container: {
    marginTop: spacing[1],
    marginBottom: spacing[4],
  },
});
