import React from 'react';
import { StyleSheet } from 'react-native';
import type { JourneyTopic } from '../../models/journey/journeyMap';
import { spacing } from '../../shared/theme/tokens';
import { LessonSignboard } from './signboard/LessonSignboard';

interface TopicBannerProps {
  topic: JourneyTopic;
  width?: number;
}

function TopicBannerComponent({ topic, width }: TopicBannerProps) {
  return (
    <LessonSignboard
      title={topic.title}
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
