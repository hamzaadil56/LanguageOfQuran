import { useCallback } from 'react';
import { useAudioPlayer } from 'expo-audio';
import { AUDIO_SOURCES } from '../../data/audioSources';
import type { AudioKey } from '../../models/mission';

export function usePronunciationPlayer() {
  const player = useAudioPlayer(null, {
    updateInterval: 1000,
  });

  return useCallback(
    (audioKey: AudioKey) => {
      player.replace(AUDIO_SOURCES[audioKey]);
      player.play();
    },
    [player],
  );
}

export function useAudioButtonViewModel(audioKey: AudioKey) {
  const player = useAudioPlayer(AUDIO_SOURCES[audioKey], {
    updateInterval: 1000,
  });

  const play = useCallback(() => {
    if (player.currentTime > 0.02) {
      player
        .seekTo(0)
        .then(() => player.play())
        .catch(() => player.play());
      return;
    }
    player.play();
  }, [player]);

  return { play };
}
