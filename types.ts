export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED', // Used for educational modals
  GAME_OVER = 'GAME_OVER',
  VICTORY = 'VICTORY'
}

export interface Vector2 {
  x: number;
  y: number;
}

export interface Entity {
  id: string;
  pos: Vector2;
  size: Vector2;
  type: EntityType;
  color?: string;
  collected?: boolean;
  properties?: any;
}

export enum EntityType {
  PLAYER = 'PLAYER',
  PLATFORM = 'PLATFORM',
  COLLECTIBLE_SEED = 'COLLECTIBLE_SEED', // Semillas nativas
  COLLECTIBLE_TRASH = 'COLLECTIBLE_TRASH', // Basura (to clean)
  ANIMAL_TORTOISE = 'ANIMAL_TORTOISE', // Tortuga Gigante
  ANIMAL_BOOBY = 'ANIMAL_BOOBY', // Piquero
  ANIMAL_IGUANA = 'ANIMAL_IGUANA', // Iguana Marina
  ENEMY_DRONE = 'ENEMY_DRONE', // Non-violent drone obstacle
  GOAL = 'GOAL'
}

export interface Player extends Entity {
  vel: Vector2;
  isGrounded: boolean;
  facingRight: boolean;
}

export interface EducationalFact {
  title: string;
  content: string;
  animal: string;
}
