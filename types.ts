export enum GameState {
  START = 'START',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
}

export interface Obstacle {
  id: string;
  x: number;
  z: number; // Z position (moving towards positive Z usually, or player moves negative)
  type: 'box' | 'tall' | 'wide';
  passed: boolean;
}

export const GAME_SPEED_START = 10;
export const JUMP_FORCE = 13;
export const GRAVITY = 30;
export const LANE_WIDTH = 0; // Single lane for now, but keeping variable for future