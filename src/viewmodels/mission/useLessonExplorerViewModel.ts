import { useState } from 'react';
import type { AudioKey } from '../../models/mission';
import { usePronunciationPlayer } from '../audio/useAudioViewModel';

interface PronunciationItem {
  audioKey: AudioKey;
}

export function useLessonExplorerViewModel<T extends PronunciationItem>(
  items: T[],
) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const playPronunciation = usePronunciationPlayer();

  const selectItem = (index: number) => {
    const item = items[index];
    if (!item) {
      return;
    }
    setSelectedIndex(index);
    playPronunciation(item.audioKey);
  };

  return {
    selectedIndex,
    selectedItem: items[selectedIndex],
    selectItem,
  };
}
