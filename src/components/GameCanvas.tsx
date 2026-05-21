/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from "react";
import { MAZE, TILE_SIZE, COLORS, Direction, GRID_WIDTH, GRID_HEIGHT } from "../constants";

interface Point {
  x: number;
  y: number;
}

interface Entity {
  pos: Point;
  dir: Direction;
  nextDir: Direction;
  speed: number;
}

interface Ghost extends Entity {
  color: string;
  isScared: boolean;
  spawnPos: Point;
  mode: "chase" | "scatter" | "respawn";
}

interface GameState {
  player: Entity;
  ghosts: Ghost[];
  maze: number[][];
  score: number;
  gameOver: boolean;
  gameWon: boolean;
  powerUpTime: number;
}

export default function GameCanvas({ onGameOver, onScoreChange, isActive }: { 
  onGameOver: (won: boolean) => void,
  onScoreChange: (score: number) => void,
  isActive: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameStateRef = useRef<GameState | null>(null);
  const requestRef = useRef<number>(null);
  const isActiveRef = useRef(isActive);

  // Sync ref with prop and re-initialize if restarting
  useEffect(() => {
    isActiveRef.current = isActive;
    if (isActive && gameStateRef.current?.gameOver) {
      initGame();
    }
  }, [isActive]);

  const initGame = () => {
    const mazeData = MAZE.map(row => [...row]);
    
    const player: Entity = {
      pos: { x: 9 * TILE_SIZE, y: 15 * TILE_SIZE },
      dir: Direction.NONE,
      nextDir: Direction.NONE,
      speed: 2,
    };

    const ghosts: Ghost[] = [
      { pos: { x: 9 * TILE_SIZE, y: 8 * TILE_SIZE }, spawnPos: { x: 9 * TILE_SIZE, y: 8 * TILE_SIZE }, dir: Direction.LEFT, nextDir: Direction.LEFT, speed: 1.5, color: COLORS.CAT1, isScared: false, mode: "chase" },
      { pos: { x: 8 * TILE_SIZE, y: 9 * TILE_SIZE }, spawnPos: { x: 9 * TILE_SIZE, y: 8 * TILE_SIZE }, dir: Direction.UP, nextDir: Direction.UP, speed: 1.5, color: COLORS.CAT2, isScared: false, mode: "chase" },
      { pos: { x: 10 * TILE_SIZE, y: 9 * TILE_SIZE }, spawnPos: { x: 9 * TILE_SIZE, y: 8 * TILE_SIZE }, dir: Direction.UP, nextDir: Direction.UP, speed: 1.5, color: COLORS.CAT3, isScared: false, mode: "chase" },
      { pos: { x: 9 * TILE_SIZE, y: 9 * TILE_SIZE }, spawnPos: { x: 9 * TILE_SIZE, y: 8 * TILE_SIZE }, dir: Direction.RIGHT, nextDir: Direction.RIGHT, speed: 1.5, color: COLORS.CAT4, isScared: false, mode: "chase" },
    ];

    gameStateRef.current = {
      player,
      ghosts,
      maze: mazeData,
      score: 0,
      gameOver: false,
      gameWon: false,
      powerUpTime: 0,
    };
  };

  const drawMouse = (ctx: CanvasRenderingContext2D, pos: Point) => {
    ctx.fillStyle = COLORS.MOUSE;
    const centerX = pos.x + TILE_SIZE / 2;
    const centerY = pos.y + TILE_SIZE / 2;
    const size = TILE_SIZE * 0.8;

    // Body
    ctx.beginPath();
    ctx.ellipse(centerX, centerY, size / 2, size / 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    ctx.beginPath();
    ctx.arc(centerX - size / 4, centerY - size / 4, size / 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + size / 4, centerY - size / 4, size / 5, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.arc(centerX - size / 6, centerY - size / 8, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + size / 6, centerY - size / 8, 1.5, 0, Math.PI * 2);
    ctx.fill();
  };

  const drawCat = (ctx: CanvasRenderingContext2D, ghost: Ghost) => {
    ctx.fillStyle = ghost.isScared ? COLORS.SCARED : ghost.color;
    const centerX = ghost.pos.x + TILE_SIZE / 2;
    const centerY = ghost.pos.y + TILE_SIZE / 2;
    const size = TILE_SIZE * 0.9;

    // Body
    ctx.beginPath();
    ctx.arc(centerX, centerY, size / 2, Math.PI, 0);
    ctx.lineTo(centerX + size / 2, centerY + size / 2);
    ctx.lineTo(centerX - size / 2, centerY + size / 2);
    ctx.closePath();
    ctx.fill();

    // Ears
    ctx.beginPath();
    ctx.moveTo(centerX - size / 2.5, centerY - size / 3);
    ctx.lineTo(centerX - size / 2, centerY - size / 1.5);
    ctx.lineTo(centerX - size / 6, centerY - size / 2.5);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(centerX + size / 2.5, centerY - size / 3);
    ctx.lineTo(centerX + size / 2, centerY - size / 1.5);
    ctx.lineTo(centerX + size / 6, centerY - size / 2.5);
    ctx.fill();

    // Eyes
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(centerX - size / 5, centerY - size / 20, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centerX + size / 5, centerY - size / 20, 3, 0, Math.PI * 2);
    ctx.fill();
  };

  const update = () => {
    if (!gameStateRef.current) return;

    if (gameStateRef.current.gameOver || !isActiveRef.current) {
      render();
      requestRef.current = requestAnimationFrame(update);
      return;
    }

    const game = gameStateRef.current;
    
    // Power up timer
    if (game.powerUpTime > 0) {
      game.powerUpTime--;
      if (game.powerUpTime === 0) {
        game.ghosts.forEach(g => {
          g.isScared = false;
          g.speed = 1.5;
        });
      }
    }

    // Player Movement
    const p = game.player;
    const currentGridX = Math.floor((p.pos.x + TILE_SIZE / 2) / TILE_SIZE);
    const currentGridY = Math.floor((p.pos.y + TILE_SIZE / 2) / TILE_SIZE);

    // Try to change direction at grid centers
    if (p.pos.x % TILE_SIZE === 0 && p.pos.y % TILE_SIZE === 0) {
      if (canMove(p.pos, p.nextDir, game.maze)) {
        p.dir = p.nextDir;
      }
      
      // Stop if hitting wall
      if (!canMove(p.pos, p.dir, game.maze)) {
        p.dir = Direction.NONE;
      }

      // Eat pellets
      const tile = game.maze[currentGridY][currentGridX];
      if (tile === 0 || tile === 2) {
        game.maze[currentGridY][currentGridX] = 4; // Set to empty path
        game.score += tile === 0 ? 10 : 50;
        onScoreChange(game.score);

        if (tile === 2) {
          game.powerUpTime = 600; // ~10 seconds at 60fps
          game.ghosts.forEach(g => {
            g.isScared = true;
            g.speed = 0.8;
          });
        }

        // Check Win
        let pelletsLeft = false;
        for (let y = 0; y < GRID_HEIGHT; y++) {
          for (let x = 0; x < GRID_WIDTH; x++) {
            if (game.maze[y][x] === 0 || game.maze[y][x] === 2) {
              pelletsLeft = true;
              break;
            }
          }
          if (pelletsLeft) break;
        }
        if (!pelletsLeft) {
          game.gameWon = true;
          game.gameOver = true;
          onGameOver(true);
        }
      }
    }

    // Apply movement
    moveEntity(p);

    // Tunnel/Wrap around
    if (p.pos.x < -TILE_SIZE / 2) p.pos.x = GRID_WIDTH * TILE_SIZE - TILE_SIZE / 2;
    if (p.pos.x > GRID_WIDTH * TILE_SIZE - TILE_SIZE / 2) p.pos.x = -TILE_SIZE / 2;

    // Ghost Movement
    game.ghosts.forEach(g => {
      if (g.pos.x % TILE_SIZE === 0 && g.pos.y % TILE_SIZE === 0) {
        const possibleDirs = [Direction.UP, Direction.DOWN, Direction.LEFT, Direction.RIGHT].filter(d => {
          if (d === reverseDirection(g.dir)) return false;
          return canMove(g.pos, d, game.maze, true);
        });

        if (possibleDirs.length > 0) {
          let target: Point;
          if (g.isScared) {
            target = { x: Math.random() * GRID_WIDTH * TILE_SIZE, y: Math.random() * GRID_HEIGHT * TILE_SIZE };
          } else {
            target = p.pos;
          }

          g.dir = possibleDirs.reduce((prev, curr) => {
            const d1 = dist(movePos(g.pos, prev, TILE_SIZE), target);
            const d2 = dist(movePos(g.pos, curr, TILE_SIZE), target);
            return d1 < d2 ? prev : curr;
          });
        }
      }
      moveEntity(g);
      
      if (g.pos.x < -TILE_SIZE / 2) g.pos.x = GRID_WIDTH * TILE_SIZE - TILE_SIZE / 2;
      if (g.pos.x > GRID_WIDTH * TILE_SIZE - TILE_SIZE / 2) g.pos.x = -TILE_SIZE / 2;

      if (dist(p.pos, g.pos) < TILE_SIZE * 0.8) {
        if (g.isScared) {
          game.score += 200;
          onScoreChange(game.score);
          g.pos = { ...g.spawnPos };
          g.isScared = false;
          g.speed = 1.5;
        } else {
          game.gameOver = true;
          onGameOver(false);
        }
      }
    });

    render();
    requestRef.current = requestAnimationFrame(update);
  };

  const render = () => {
    const canvas = canvasRef.current;
    if (!canvas || !gameStateRef.current) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const game = gameStateRef.current;

    ctx.fillStyle = COLORS.PATH;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Maze
    for (let y = 0; y < GRID_HEIGHT; y++) {
      for (let x = 0; x < GRID_WIDTH; x++) {
        const tile = game.maze[y][x];
        const tx = x * TILE_SIZE;
        const ty = y * TILE_SIZE;

        if (tile === 1) {
          ctx.fillStyle = COLORS.WALL;
          ctx.fillRect(tx + 2, ty + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        } else if (tile === 0) {
          ctx.fillStyle = COLORS.PELLET;
          ctx.beginPath();
          ctx.arc(tx + TILE_SIZE / 2, ty + TILE_SIZE / 2, 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (tile === 2) {
          ctx.fillStyle = COLORS.PELLET;
          ctx.beginPath();
          ctx.arc(tx + TILE_SIZE / 2, ty + TILE_SIZE / 2, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Entities
    game.ghosts.forEach(g => drawCat(ctx, g));
    drawMouse(ctx, game.player.pos);
  };

  useEffect(() => {
    initGame();
    requestRef.current = requestAnimationFrame(update);
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!gameStateRef.current) return;
      const p = gameStateRef.current.player;
      switch (e.key) {
        case "ArrowUp": p.nextDir = Direction.UP; break;
        case "ArrowDown": p.nextDir = Direction.DOWN; break;
        case "ArrowLeft": p.nextDir = Direction.LEFT; break;
        case "ArrowRight": p.nextDir = Direction.RIGHT; break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  return (
    <div className="relative inline-block border-4 border-[#3a2166] rounded-lg overflow-hidden shadow-2xl">
      <canvas
        ref={canvasRef}
        width={GRID_WIDTH * TILE_SIZE}
        height={GRID_HEIGHT * TILE_SIZE}
        className="block"
      />
    </div>
  );
}

// Helpers
function canMove(pos: Point, dir: Direction, maze: number[][], isGhost = false): boolean {
  if (dir === Direction.NONE) return true;
  const nextPos = movePos(pos, dir, TILE_SIZE);
  const gridX = Math.floor((nextPos.x + TILE_SIZE / 2) / TILE_SIZE);
  const gridY = Math.floor((nextPos.y + TILE_SIZE / 2) / TILE_SIZE);

  if (gridY < 0 || gridY >= GRID_HEIGHT) return true; // Tunneling
  if (gridX < 0 || gridX >= GRID_WIDTH) return true;

  const tile = maze[gridY][gridX];
  if (tile === 1) return false;
  if (tile === 3 && !isGhost) return false; // Gate
  return true;
}

function movePos(pos: Point, dir: Direction, speed: number): Point {
  switch (dir) {
    case Direction.UP: return { x: pos.x, y: pos.y - speed };
    case Direction.DOWN: return { x: pos.x, y: pos.y + speed };
    case Direction.LEFT: return { x: pos.x - speed, y: pos.y };
    case Direction.RIGHT: return { x: pos.x + speed, y: pos.y };
    default: return { ...pos };
  }
}

function moveEntity(e: Entity) {
  e.pos = movePos(e.pos, e.dir, e.speed);
}

function reverseDirection(dir: Direction): Direction {
  switch (dir) {
    case Direction.UP: return Direction.DOWN;
    case Direction.DOWN: return Direction.UP;
    case Direction.LEFT: return Direction.RIGHT;
    case Direction.RIGHT: return Direction.LEFT;
    default: return Direction.NONE;
  }
}

function dist(p1: Point, p2: Point) {
  return Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
}
