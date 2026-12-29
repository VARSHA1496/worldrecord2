import { GameEngine } from './engine.js';
import { InputManager } from './input.js';
import { PuzzleGame } from './game.js';

const canvas = document.getElementById('gameCanvas');

const input = new InputManager(canvas);
const game = new PuzzleGame(input);
const engine = new GameEngine(canvas, game);

engine.start();
