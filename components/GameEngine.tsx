import React, { useRef, useEffect, useCallback } from 'react';
import { 
  CANVAS_WIDTH, 
  CANVAS_HEIGHT, 
  GRAVITY, 
  JUMP_FORCE, 
  MOVE_SPEED, 
  COLORS, 
  TILE_SIZE, 
  LEVELS, 
  ENTITY_MAP,
  FRICTION,
  TERMINAL_VELOCITY
} from '../constants';
import { Entity, EntityType, Player, Vector2, GameState, EducationalFact } from '../types';
import { getAnimalFact } from '../services/geminiService';

interface GameEngineProps {
  gameState: GameState;
  setGameState: (state: GameState) => void;
  setScore: React.Dispatch<React.SetStateAction<number>>;
  setTrashCount: React.Dispatch<React.SetStateAction<number>>;
  onShowFact: (fact: EducationalFact) => void;
  setFactLoading: (loading: boolean) => void;
  currentLevel: number;
  onLevelComplete: () => void;
}

const GameEngine: React.FC<GameEngineProps> = ({ 
  gameState, 
  setGameState, 
  setScore, 
  setTrashCount,
  onShowFact,
  setFactLoading,
  currentLevel,
  onLevelComplete
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  const keysPressed = useRef<Record<string, boolean>>({});
  const frameCountRef = useRef<number>(0);
  
  // Game State Refs (Mutable for performance in loop)
  const playerRef = useRef<Player>({
    id: 'player',
    type: EntityType.PLAYER,
    pos: { x: 100, y: 100 },
    size: { x: 30, y: 36 },
    vel: { x: 0, y: 0 },
    isGrounded: false,
    facingRight: true
  });

  const entitiesRef = useRef<Entity[]>([]);
  const cameraRef = useRef<Vector2>({ x: 0, y: 0 });

  // Initialize Level
  useEffect(() => {
    const layout = LEVELS[currentLevel] || LEVELS[0];
    const newEntities: Entity[] = [];
    
    // Clear previous entities safely
    entitiesRef.current = [];

    layout.forEach((row, rowIndex) => {
      row.split('').forEach((char, colIndex) => {
        if (char === '.') return;
        
        const type = ENTITY_MAP[char];
        if (type) {
          // Drone specific size logic or others could go here
          let width = TILE_SIZE;
          let height = TILE_SIZE;
          if (type === EntityType.COLLECTIBLE_SEED || type === EntityType.COLLECTIBLE_TRASH) {
            width = 30; height = 30;
          }

          newEntities.push({
            id: `${type}-${rowIndex}-${colIndex}`,
            type: type,
            pos: { 
              x: colIndex * TILE_SIZE + (TILE_SIZE - width)/2, 
              y: rowIndex * TILE_SIZE + (TILE_SIZE - height) // Align bottom
            },
            size: { x: width, y: height },
            collected: false,
            // Add drone movement properties
            properties: type === EntityType.ENEMY_DRONE ? { startX: colIndex * TILE_SIZE, dir: 1, range: 100 } : undefined
          });
        }
      });
    });

    entitiesRef.current = newEntities;
    
    // Reset Player
    playerRef.current.pos = { x: 50, y: 300 };
    playerRef.current.vel = { x: 0, y: 0 };
    cameraRef.current = { x: 0, y: 0 };
    frameCountRef.current = 0;

  }, [currentLevel, gameState === GameState.MENU]); 

  // Input Handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { keysPressed.current[e.code] = true; };
    const handleKeyUp = (e: KeyboardEvent) => { keysPressed.current[e.code] = false; };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Physics & Logic Helper
  const checkCollision = (rect1: Entity | Player, rect2: Entity) => {
    return (
      rect1.pos.x < rect2.pos.x + rect2.size.x &&
      rect1.pos.x + rect1.size.x > rect2.pos.x &&
      rect1.pos.y < rect2.pos.y + rect2.size.y &&
      rect1.pos.y + rect1.size.y > rect2.pos.y
    );
  };

  const handleInteraction = async (entity: Entity) => {
    if (entity.collected) return;

    if (entity.type === EntityType.COLLECTIBLE_SEED) {
      entity.collected = true;
      setScore(prev => prev + 10);
    } else if (entity.type === EntityType.COLLECTIBLE_TRASH) {
      entity.collected = true;
      setScore(prev => prev + 50);
      setTrashCount(prev => prev + 1);
    } else if (entity.type === EntityType.GOAL) {
       onLevelComplete();
    } else if (entity.type === EntityType.ENEMY_DRONE) {
        // Simple hit detection
        setGameState(GameState.GAME_OVER);
    } else if (
      entity.type === EntityType.ANIMAL_TORTOISE || 
      entity.type === EntityType.ANIMAL_BOOBY || 
      entity.type === EntityType.ANIMAL_IGUANA
    ) {
      entity.collected = true; 
      
      setGameState(GameState.PAUSED);
      setFactLoading(true);
      
      let animalName = 'Tortuga Gigante';
      if (entity.type === EntityType.ANIMAL_BOOBY) animalName = 'Piquero Patas Azules';
      if (entity.type === EntityType.ANIMAL_IGUANA) animalName = 'Iguana Marina';

      const fact = await getAnimalFact(animalName);
      setFactLoading(false);
      onShowFact(fact);
    }
  };

  const update = useCallback(() => {
    if (gameState !== GameState.PLAYING) return;

    frameCountRef.current++;
    const player = playerRef.current;
    
    // Horizontal Movement
    if (keysPressed.current['ArrowRight'] || keysPressed.current['KeyD']) {
      player.vel.x = MOVE_SPEED;
      player.facingRight = true;
    } else if (keysPressed.current['ArrowLeft'] || keysPressed.current['KeyA']) {
      player.vel.x = -MOVE_SPEED;
      player.facingRight = false;
    } else {
      player.vel.x *= FRICTION;
    }

    // Jumping
    if ((keysPressed.current['Space'] || keysPressed.current['ArrowUp'] || keysPressed.current['KeyW']) && player.isGrounded) {
      player.vel.y = JUMP_FORCE;
      player.isGrounded = false;
    }

    // Apply Gravity
    player.vel.y += GRAVITY;
    if (player.vel.y > TERMINAL_VELOCITY) player.vel.y = TERMINAL_VELOCITY;

    // --- X Axis Collision ---
    player.pos.x += player.vel.x;
    if (player.pos.x < 0) player.pos.x = 0;
    
    for (const entity of entitiesRef.current) {
      if (entity.type === EntityType.PLATFORM && checkCollision(player, entity)) {
        if (player.vel.x > 0) {
          player.pos.x = entity.pos.x - player.size.x;
        } else if (player.vel.x < 0) {
          player.pos.x = entity.pos.x + entity.size.x;
        }
        player.vel.x = 0;
      }
    }

    // --- Y Axis Collision ---
    player.pos.y += player.vel.y;
    player.isGrounded = false;

    for (const entity of entitiesRef.current) {
      if (entity.type === EntityType.PLATFORM && checkCollision(player, entity)) {
        if (player.vel.y > 0) {
          player.pos.y = entity.pos.y - player.size.y;
          player.isGrounded = true;
          player.vel.y = 0;
        } else if (player.vel.y < 0) {
          player.pos.y = entity.pos.y + entity.size.y;
          player.vel.y = 0;
        }
      }
    }

    // Update Entities (Drones)
    entitiesRef.current.forEach(entity => {
      if (entity.type === EntityType.ENEMY_DRONE && entity.properties) {
        entity.pos.x += entity.properties.dir * 2;
        if (Math.abs(entity.pos.x - entity.properties.startX) > entity.properties.range) {
          entity.properties.dir *= -1;
        }
      }
    });

    // Check Interactions
    for (const entity of entitiesRef.current) {
      if (entity.type !== EntityType.PLATFORM && !entity.collected) {
        if (checkCollision(player, entity)) {
          handleInteraction(entity);
        }
      }
    }

    // Death
    if (player.pos.y > CANVAS_HEIGHT + 100) {
      setGameState(GameState.GAME_OVER);
    }

    // Camera Follow
    cameraRef.current.x = player.pos.x - CANVAS_WIDTH / 2;
    if (cameraRef.current.x < 0) cameraRef.current.x = 0;
    // Calc level width based on map string length
    const currentMapWidth = (LEVELS[currentLevel]?.[0].length || 20) * TILE_SIZE;
    const maxScroll = currentMapWidth - CANVAS_WIDTH;
    if (cameraRef.current.x > maxScroll) cameraRef.current.x = maxScroll;

  }, [gameState, setGameState, setScore, setTrashCount, onShowFact, setFactLoading, currentLevel, onLevelComplete]);

  // --- RENDERING ---

  const drawBackground = (ctx: CanvasRenderingContext2D, camX: number) => {
     // Sky gradient
     const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
     grad.addColorStop(0, COLORS.SKY_TOP);
     grad.addColorStop(1, COLORS.SKY_BOTTOM);
     ctx.fillStyle = grad;
     ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

     // Clouds (Parallax)
     ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
     const t = frameCountRef.current * 0.2;
     
     const drawCloud = (x: number, y: number, scale: number) => {
         const screenX = (x - camX * 0.5) % (CANVAS_WIDTH + 200);
         const finalX = screenX < -100 ? screenX + CANVAS_WIDTH + 200 : screenX;
         
         ctx.beginPath();
         ctx.arc(finalX, y, 30 * scale, 0, Math.PI * 2);
         ctx.arc(finalX + 25 * scale, y - 10 * scale, 35 * scale, 0, Math.PI * 2);
         ctx.arc(finalX + 50 * scale, y, 30 * scale, 0, Math.PI * 2);
         ctx.fill();
     };

     drawCloud(100 - t, 100, 1);
     drawCloud(400 - t * 0.8, 150, 0.8);
     drawCloud(700 - t * 1.2, 80, 1.2);

     // Distant mountains (Parallax)
     ctx.fillStyle = 'rgba(60, 100, 120, 0.3)';
     ctx.beginPath();
     ctx.moveTo(0, CANVAS_HEIGHT);
     for(let i=0; i <= CANVAS_WIDTH; i+=100) {
         const mx = (i - camX * 0.2) % (CANVAS_WIDTH + 200);
         ctx.lineTo(mx, CANVAS_HEIGHT - 100 - Math.sin(i)*50);
     }
     ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
     ctx.fill();

     // Water at bottom
     ctx.fillStyle = COLORS.WATER;
     ctx.fillRect(0, CANVAS_HEIGHT - 30, CANVAS_WIDTH, 30);
     // Waves
     ctx.strokeStyle = 'rgba(255,255,255,0.5)';
     ctx.beginPath();
     for(let i=0; i<CANVAS_WIDTH; i+=20) {
         ctx.moveTo(i - (t%20), CANVAS_HEIGHT - 30);
         ctx.lineTo(i + 10 - (t%20), CANVAS_HEIGHT - 25);
     }
     ctx.stroke();
  };

  const drawPlayer = (ctx: CanvasRenderingContext2D, p: Player, camX: number) => {
    const x = p.pos.x - camX;
    const y = p.pos.y;
    const w = p.size.x;
    const h = p.size.y;
    
    // Bounce animation
    const bounce = Math.abs(Math.sin(frameCountRef.current * 0.2)) * (Math.abs(p.vel.x) > 0.1 ? 3 : 0);

    ctx.save();
    if (!p.facingRight) {
        ctx.translate(x + w, y);
        ctx.scale(-1, 1);
        ctx.translate(-x - w + w, 0); // Correct flip offset
    }

    // Legs
    ctx.fillStyle = '#37474F';
    const legOffset = Math.sin(frameCountRef.current * 0.3) * 5 * (Math.abs(p.vel.x) > 0.1 ? 1 : 0);
    ctx.fillRect(x + 5 + legOffset, y + h - 10 - bounce, 6, 10);
    ctx.fillRect(x + w - 11 - legOffset, y + h - 10 - bounce, 6, 10);

    // Body (Shirt)
    ctx.fillStyle = COLORS.PLAYER_SHIRT;
    ctx.beginPath();
    ctx.roundRect(x, y + 10 - bounce, w, h - 15, 5);
    ctx.fill();

    // Backpack
    ctx.fillStyle = '#795548';
    ctx.fillRect(x - 5, y + 12 - bounce, 6, 15);

    // Head
    ctx.fillStyle = COLORS.PLAYER_SKIN;
    ctx.beginPath();
    ctx.arc(x + w/2, y + 8 - bounce, 10, 0, Math.PI*2);
    ctx.fill();

    // Hat
    ctx.fillStyle = COLORS.PLAYER_HAT;
    ctx.beginPath();
    ctx.arc(x + w/2, y + 5 - bounce, 11, Math.PI, 0); // Dome
    ctx.fillRect(x + w/2, y + 3 - bounce, 14, 4); // Visor
    ctx.fill();

    // Face
    ctx.fillStyle = 'black';
    ctx.beginPath();
    ctx.arc(x + w/2 + 4, y + 8 - bounce, 1.5, 0, Math.PI*2); // Eye
    ctx.fill();

    ctx.restore();
  };

  const drawPlatform = (ctx: CanvasRenderingContext2D, x: number, y: number) => {
      // Main rock body
      ctx.fillStyle = COLORS.ROCK_LIGHT;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      
      // Detail texture (Rock cracks)
      ctx.fillStyle = COLORS.ROCK_DARK;
      ctx.fillRect(x + 5, y + 10, 5, 5);
      ctx.fillRect(x + 25, y + 25, 8, 4);
      
      // Grass top
      ctx.fillStyle = COLORS.GRASS_TOP;
      ctx.fillRect(x, y, TILE_SIZE, 8);
      // Grass overhang
      ctx.fillStyle = COLORS.GRASS_SIDE;
      ctx.beginPath();
      ctx.moveTo(x, y+8);
      ctx.lineTo(x+5, y+12);
      ctx.lineTo(x+10, y+8);
      ctx.lineTo(x+15, y+13);
      ctx.lineTo(x+20, y+8);
      ctx.lineTo(x+25, y+11);
      ctx.lineTo(x+30, y+8);
      ctx.lineTo(x+TILE_SIZE, y+8);
      ctx.fill();
  };

  const drawEntity = (ctx: CanvasRenderingContext2D, e: Entity, camX: number) => {
    const x = e.pos.x - camX;
    const y = e.pos.y;
    
    // Off-screen culling
    if (x < -50 || x > CANVAS_WIDTH + 50) return;

    if (e.type === EntityType.PLATFORM) {
      drawPlatform(ctx, x, y);
    } else if (e.type === EntityType.COLLECTIBLE_SEED) {
        // Floating animation
        const floatY = Math.sin(frameCountRef.current * 0.1) * 3;
        ctx.fillStyle = COLORS.SEED;
        ctx.beginPath();
        ctx.arc(x + 15, y + 15 + floatY, 8, 0, Math.PI*2);
        ctx.fill();
        // Sprout
        ctx.strokeStyle = '#2ECC71';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 15, y + 15 + floatY);
        ctx.quadraticCurveTo(x + 20, y + 5 + floatY, x + 25, y + 10 + floatY);
        ctx.stroke();
    } else if (e.type === EntityType.COLLECTIBLE_TRASH) {
        ctx.fillStyle = COLORS.TRASH;
        // Crushed can shape
        ctx.beginPath();
        ctx.moveTo(x+5, y+10);
        ctx.lineTo(x+25, y+10);
        ctx.lineTo(x+23, y+25);
        ctx.lineTo(x+7, y+25);
        ctx.closePath();
        ctx.fill();
        // Label
        ctx.fillStyle = '#F44336';
        ctx.fillRect(x+8, y+14, 14, 6);
    } else if (e.type === EntityType.ANIMAL_TORTOISE) {
        // Shell
        ctx.fillStyle = COLORS.TORTOISE_SHELL;
        ctx.beginPath();
        ctx.arc(x + 20, y + 25, 15, Math.PI, 0); 
        ctx.fill();
        // Pattern
        ctx.strokeStyle = '#1B5E20';
        ctx.beginPath();
        ctx.arc(x + 20, y + 25, 10, Math.PI, 0);
        ctx.stroke();
        // Head
        ctx.fillStyle = COLORS.TORTOISE_SKIN;
        ctx.beginPath();
        ctx.arc(x + 35, y + 20, 6, 0, Math.PI*2);
        ctx.fill();
        // Legs
        ctx.fillRect(x+5, y+25, 6, 8);
        ctx.fillRect(x+25, y+25, 6, 8);
    } else if (e.type === EntityType.ANIMAL_BOOBY) {
        // Body
        ctx.fillStyle = COLORS.BOOBY_BODY;
        ctx.beginPath();
        ctx.ellipse(x+15, y+15, 10, 15, Math.PI/4, 0, Math.PI*2);
        ctx.fill();
        // Blue feet
        ctx.fillStyle = COLORS.BOOBY_FEET;
        ctx.beginPath();
        ctx.moveTo(x+15, y+25); ctx.lineTo(x+10, y+35); ctx.lineTo(x+20, y+35); ctx.fill();
        // Beak
        ctx.fillStyle = '#90A4AE';
        ctx.beginPath();
        ctx.moveTo(x+22, y+10); ctx.lineTo(x+35, y+15); ctx.lineTo(x+22, y+18); ctx.fill();
    } else if (e.type === EntityType.ANIMAL_IGUANA) {
        // Body
        ctx.fillStyle = COLORS.IGUANA_SKIN;
        ctx.beginPath();
        ctx.ellipse(x+20, y+25, 15, 6, 0, 0, Math.PI*2);
        ctx.fill();
        // Spikes
        ctx.fillStyle = COLORS.IGUANA_SPIKES;
        for(let i=0; i<3; i++) ctx.fillRect(x+10+(i*8), y+15, 4, 4);
        // Head
        ctx.fillStyle = '#424242';
        ctx.beginPath();
        ctx.arc(x+35, y+22, 5, 0, Math.PI*2);
        ctx.fill();
    } else if (e.type === EntityType.ENEMY_DRONE) {
        // Propeller spin
        const offset = Math.sin(frameCountRef.current * 0.8) * 5;
        ctx.fillStyle = '#CFD8DC';
        ctx.fillRect(x, y+offset, 30, 4);
        // Body
        ctx.fillStyle = COLORS.DRONE_BODY;
        ctx.beginPath();
        ctx.arc(x+15, y+10+offset, 8, 0, Math.PI*2);
        ctx.fill();
        // Red eye
        ctx.fillStyle = COLORS.DRONE_LIGHT;
        ctx.beginPath();
        ctx.arc(x+15, y+10+offset, 3, 0, Math.PI*2);
        ctx.fill();
    } else if (e.type === EntityType.GOAL) {
        // Flag Pole
        ctx.fillStyle = '#5D4037';
        ctx.fillRect(x + 10, y, 4, 40);
        // Flag Waving
        ctx.fillStyle = '#FFD54F';
        ctx.beginPath();
        const wave = Math.sin(frameCountRef.current * 0.1) * 5;
        ctx.moveTo(x+14, y+2);
        ctx.lineTo(x+34, y+8+wave);
        ctx.lineTo(x+14, y+18);
        ctx.fill();
        ctx.fillStyle = '#E65100';
        ctx.font = 'bold 10px Arial';
        ctx.fillText('FIN', x+16, y+12+(wave/2));
    }
  };

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Camera calculations handled in update, just used here
    const camX = cameraRef.current.x;

    // Draw layers
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    drawBackground(ctx, camX);

    entitiesRef.current.forEach(entity => {
      if (!entity.collected) {
        drawEntity(ctx, entity, camX);
      }
    });

    drawPlayer(ctx, playerRef.current, camX);

  }, []);

  const gameLoop = useCallback(() => {
    update();
    draw();
    if (gameState === GameState.PLAYING) {
      requestRef.current = requestAnimationFrame(gameLoop);
    }
  }, [update, draw, gameState]);

  useEffect(() => {
    if (gameState === GameState.PLAYING) {
      requestRef.current = requestAnimationFrame(gameLoop);
    } else {
      draw();
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [gameState, gameLoop, draw]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      className="border-4 border-teal-800 rounded-lg shadow-2xl bg-sky-200 mx-auto block"
    />
  );
};

export default GameEngine;