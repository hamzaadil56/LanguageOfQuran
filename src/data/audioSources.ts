import type { AudioKey } from '../models/mission';

/**
 * Prototype pronunciation clips generated with an Arabic system voice.
 * These are intentionally small local assets used to validate the station and
 * audio flow. Reviewed human recordings must replace them before production.
 */
export const AUDIO_SOURCES: Record<AudioKey, number> = {
  'letter-01': require('../assets/audio/letter-01.wav'),
  'letter-02': require('../assets/audio/letter-02.wav'),
  'letter-03': require('../assets/audio/letter-03.wav'),
  'letter-04': require('../assets/audio/letter-04.wav'),
  'letter-05': require('../assets/audio/letter-05.wav'),
  'letter-06': require('../assets/audio/letter-06.wav'),
  'letter-07': require('../assets/audio/letter-07.wav'),
  'letter-08': require('../assets/audio/letter-08.wav'),
  'letter-09': require('../assets/audio/letter-09.wav'),
  'letter-10': require('../assets/audio/letter-10.wav'),
  'letter-11': require('../assets/audio/letter-11.wav'),
  'letter-12': require('../assets/audio/letter-12.wav'),
  'letter-13': require('../assets/audio/letter-13.wav'),
  'letter-14': require('../assets/audio/letter-14.wav'),
  'letter-15': require('../assets/audio/letter-15.wav'),
  'letter-16': require('../assets/audio/letter-16.wav'),
  'letter-17': require('../assets/audio/letter-17.wav'),
  'letter-18': require('../assets/audio/letter-18.wav'),
  'letter-19': require('../assets/audio/letter-19.wav'),
  'letter-20': require('../assets/audio/letter-20.wav'),
  'letter-21': require('../assets/audio/letter-21.wav'),
  'letter-22': require('../assets/audio/letter-22.wav'),
  'letter-23': require('../assets/audio/letter-23.wav'),
  'letter-24': require('../assets/audio/letter-24.wav'),
  'letter-25': require('../assets/audio/letter-25.wav'),
  'letter-26': require('../assets/audio/letter-26.wav'),
  'letter-27': require('../assets/audio/letter-27.wav'),
  'letter-28': require('../assets/audio/letter-28.wav'),
  'haraka-01': require('../assets/audio/haraka-01.wav'),
  'haraka-02': require('../assets/audio/haraka-02.wav'),
  'haraka-03': require('../assets/audio/haraka-03.wav'),
};
