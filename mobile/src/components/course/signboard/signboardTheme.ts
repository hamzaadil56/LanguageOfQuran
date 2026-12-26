export const SIGNBOARD_GEOMETRY = {
  sceneHeight: 188,
  pillarWidth: 34,
  pillarHeight: 180,
  boardInset: 27,
  boardTop: 38,
  boardHeight: 104,
  frameThickness: 7,
  innerBorderWidth: 1.5,
  bracketWidth: 24,
  bracketHeight: 14,
  bracketInset: 11,
  bracketVerticalInset: 2,
} as const;

export const SIGNBOARD_COLORS = {
  navy: '#14213D',
  navySoft: '#1D3157',
  navyDeep: '#0A1428',
  brown: '#5A4024',
  brownDeep: '#3A2A1B',
  softGold: '#B88732',
  lightGold: '#FFE9AC',
  frameHighlight: '#FFF7D6',
  parchmentLight: '#FFF9ED',
  parchmentMid: '#F5E8D0',
  parchmentShade: '#E6D2AE',
  shadowWarm: '#281B0B',
} as const;

export interface SignboardMetrics {
  sceneWidth: number;
  boardLeft: number;
  boardTop: number;
  boardWidth: number;
  boardHeight: number;
  surfaceWidth: number;
  surfaceHeight: number;
  contentPaddingHorizontal: number;
  contentRowHeight: number;
  titleFontSize: number;
  titleLineHeight: number;
  progressFontSize: number;
  startButtonWidth: number;
  startButtonFaceHeight: number;
  startButtonRowHeight: number;
  ornamentSize: number;
  ornamentInset: number;
  compact: boolean;
}

/**
 * Resolves every physical dimension from the available content width. The
 * pillar shells stay at the extreme edges while the board spans the space
 * between them and tucks slightly behind the marine brackets.
 */
export function getSignboardMetrics(rawWidth: number): SignboardMetrics {
  const sceneWidth = Math.max(252, Math.round(rawWidth));
  const boardWidth = sceneWidth - SIGNBOARD_GEOMETRY.boardInset * 2;
  const compact = boardWidth < 270;
  const surfaceWidth =
    boardWidth -
    SIGNBOARD_GEOMETRY.frameThickness * 2 -
    SIGNBOARD_GEOMETRY.innerBorderWidth * 2;
  const surfaceHeight =
    SIGNBOARD_GEOMETRY.boardHeight -
    SIGNBOARD_GEOMETRY.frameThickness * 2 -
    SIGNBOARD_GEOMETRY.innerBorderWidth * 2;

  return {
    sceneWidth,
    boardLeft: SIGNBOARD_GEOMETRY.boardInset,
    boardTop: SIGNBOARD_GEOMETRY.boardTop,
    boardWidth,
    boardHeight: SIGNBOARD_GEOMETRY.boardHeight,
    surfaceWidth,
    surfaceHeight,
    contentPaddingHorizontal: compact ? 12 : 18,
    contentRowHeight: compact ? 40 : 42,
    titleFontSize: compact ? 23 : 26,
    titleLineHeight: compact ? 34 : 38,
    progressFontSize: compact ? 12 : 13,
    startButtonWidth: compact ? 74 : 88,
    startButtonFaceHeight: compact ? 32 : 35,
    startButtonRowHeight: compact ? 40 : 42,
    ornamentSize: compact ? 20 : 24,
    ornamentInset: compact ? 6 : 8,
    compact,
  };
}
