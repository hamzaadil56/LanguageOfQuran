import React from 'react';
import type { AudioKey } from '../../models/mission';
import { AudioButton } from '../../shared/components/AudioButton';
import { useAudioButtonViewModel } from '../../viewmodels/audio/useAudioViewModel';

interface MissionAudioButtonProps {
  audioKey: AudioKey;
  compact?: boolean;
}

export function MissionAudioButton({
  audioKey,
  compact = false,
}: MissionAudioButtonProps) {
  const { play } = useAudioButtonViewModel(audioKey);
  return (
    <AudioButton
      onPress={play}
      compact={compact}
      accessibilityLabel="تلفظ سنیں"
    />
  );
}
