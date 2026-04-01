/**
 * Snake Game - Core Game Logic
 * A classic Snake game implementation using vanilla JavaScript
 */

// ========================================
// CONFIGURATION & CONSTANTS
// ========================================
const CONFIG = {
  GRID_SIZE: 30,
  INITIAL_SPEED: 200,
  MIN_SPEED: 10,
  SPEED_INCREMENT: 2,
  STORAGE_KEY: 'snakeGameHighScore',
};

// ========================================
// GLOBAL VARIABLES
// ========================================
const board = document.getElementById('gameBoard');
let snake, direction, nextDirection, food, score, speed, gameInterval, isRunning, highScore;
let cellCache = {};  // Cache for DOM node lookups

// ========================================
// UTILITY FUNCTIONS
// ========================================

/**
 * Generate random food position (not inside snake)
 * @returns {Object} {x, y} coordinate
 */
function randomFood() {
  let pos;
  do {
    pos = {
      x: Math.floor(Math.random() * CONFIG.GRID_SIZE),
      y: Math.floor(Math.random() * CONFIG.GRID_SIZE),
    };
  } while (snake && isCollision(pos));  // Ensure food doesn't spawn inside snake
  return pos;
}

/**
 * Handle boundary wrapping - snake appears on opposite side
 * @param {Object} pos - {x, y} coordinate
 * @returns {Object} Wrapped coordinate
 */
function wrapPosition({ x, y }) {
  if (x < 0) x = CONFIG.GRID_SIZE - 1;
  if (x >= CONFIG.GRID_SIZE) x = 0;
  if (y < 0) y = CONFIG.GRID_SIZE - 1;
  if (y >= CONFIG.GRID_SIZE) y = 0;
  return { x, y };
}

/**
 * Check if snake collides with itself
 * @param {Object} pos - {x, y} coordinate to check
 * @returns {Boolean} true if collision detected
 */
function isCollision({ x, y }) {
  return snake.some(seg => seg.x === x && seg.y === y);
}

/**
 * Calculate new snake head position
 * @returns {Object} New head coordinate
 */
function moveSnake() {
  direction = { ...nextDirection };
  const head = snake[0];
  return wrapPosition({
    x: head.x + direction.x,
    y: head.y + direction.y,
  });
}

/**
 * Get cached DOM cell or query it
 * @param {Number} x - X coordinate
 * @param {Number} y - Y coordinate
 * @returns {Element} DOM element
 */
function getCell(x, y) {
  const key = `${x},${y}`;
  if (!cellCache[key]) {
    cellCache[key] = document.querySelector(`.cell[data-x="${x}"][data-y="${y}"]`);
  }
  return cellCache[key];
}

/**
 * Load high score from localStorage
 * @returns {Number} High score value
 */
function loadHighScore() {
  const saved = localStorage.getItem(CONFIG.STORAGE_KEY);
  return saved ? parseInt(saved) : 0;
}

/**
 * Update high score if current score is higher
 */
function updateHighScore() {
  if (score > highScore) {
    highScore = score;
    localStorage.setItem(CONFIG.STORAGE_KEY, highScore);
    document.getElementById('highScore').textContent = `Best: ${highScore}`;
  }
}

// ========================================
// GAME MECHANICS
// ========================================

/**
 * Initialize game board with 30x30 grid of cells
 */
function initBoard() {
  board.innerHTML = '';
  cellCache = {};  // Clear cache
  
  for (let y = 0; y < CONFIG.GRID_SIZE; y++) {
    for (let x = 0; x < CONFIG.GRID_SIZE; x++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.x = x;
      cell.dataset.y = y;
      board.appendChild(cell);
      cellCache[`${x},${y}`] = cell;
    }
  }
}

/**
 * Handle food consumption logic
 * @param {Object} head - Snake head coordinate
 * @returns {Boolean} true if food was eaten
 */
function handleFood(head) {
  if (head.x === food.x && head.y === food.y) {
    score++;
    document.getElementById('score').textContent = `Score: ${score}`;
    updateHighScore();
    food = randomFood();
    
    // Increase game speed
    speed = Math.max(CONFIG.MIN_SPEED, speed - CONFIG.SPEED_INCREMENT);
    clearInterval(gameInterval);
    gameInterval = setInterval(gameLoop, speed);
    
    return true;
  }
  return false;
}

// ========================================
// UPDATE & DRAW
// ========================================

/**
 * Update game state - move snake, check collisions, handle food
 */
function update() {
  const newHead = moveSnake();
  
  // Check collision with self
  if (isCollision(newHead)) {
    endGame();
    return;
  }
  
  // Add new head to snake
  snake.unshift(newHead);
  
  // Check if food was eaten
  const ateFoo = handleFood(newHead);
  
  // Remove tail if didn't eat food (keep length at 3+ or growth if ate)
  if (!ateFoo) {
    snake.pop();
  }
}

/**
 * Clear previous snake and food from board
 */
function clearBoard() {
  document.querySelectorAll('.cell').forEach(cell => {
    cell.classList.remove('snake', 'snake-head', 'food');
  });
}

/**
 * Draw food on board
 */
function drawFood() {
  const cell = getCell(food.x, food.y);
  if (cell) {
    cell.classList.add('food');
  }
}

/**
 * Draw snake on board
 */
function drawSnake() {
  for (let i = 0; i < snake.length; i++) {
    const segment = snake[i];
    const cell = getCell(segment.x, segment.y);
    if (cell) {
      cell.classList.add('snake');
      // Add head class to first segment for styling if needed
      if (i === 0) {
        cell.classList.add('snake-head');
      }
    }
  }
}

/**
 * Complete render cycle
 */
function draw() {
  clearBoard();
  drawFood();
  drawSnake();
}

// ========================================
// GAME LOOP & CONTROL
// ========================================

/**
 * Main game loop - executes at fixed intervals
 */
function gameLoop() {
  if (!isRunning) return;
  update();
  draw();
}

/**
 * Initialize and start new game
 */
function startGame() {
  // Clean up any existing game
  if (gameInterval) {
    clearInterval(gameInterval);
    gameInterval = null;
  }
  
  // Reset board and cache
  initBoard();
  
  // Initialize snake with length 3
  snake = [
    { x: 2, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 0 },
  ];
  
  // Set initial direction (moving right)
  direction = { x: 1, y: 0 };
  nextDirection = { ...direction };
  
  // Generate first food at random position
  food = randomFood();
  
  // Reset score and speed
  score = 0;
  speed = CONFIG.INITIAL_SPEED;
  isRunning = true;
  
  // Update UI
  document.getElementById('score').textContent = `Score: ${score}`;
  document.getElementById('pauseBtn').textContent = 'Pause';
  
  // Draw initial state
  draw();
  
  // Start game loop
  gameInterval = setInterval(gameLoop, speed);
}

/**
 * Toggle pause/resume
 */
function togglePause() {
  if (!isRunning) return;
  
  if (gameInterval) {
    clearInterval(gameInterval);
    gameInterval = null;
    document.getElementById('pauseBtn').textContent = 'Resume';
  } else {
    gameInterval = setInterval(gameLoop, speed);
    document.getElementById('pauseBtn').textContent = 'Pause';
  }
}

/**
 * End game and show result
 */
function endGame() {
  clearInterval(gameInterval);
  isRunning = false;
  document.getElementById('pauseBtn').textContent = 'Pause';
  
  setTimeout(() => {
    alert(`Game Over!\nFinal Score: ${score}\nBest Score: ${highScore}`);
  }, 100);
}

/**
 * Handle keyboard input for direction control
 */
function handleKey(e) {
  // Direction mappings: x, y deltas for each arrow key
  const directionMap = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
  };
  
  const newDir = directionMap[e.code];
  
  // Prevent 180-degree turns (reversing direction)
  if (newDir && 
      (newDir.x + direction.x !== 0 || newDir.y + direction.y !== 0)) {
    nextDirection = newDir;
  }
}

// ========================================
// EVENT LISTENERS & INITIALIZATION
// ========================================

document.addEventListener('DOMContentLoaded', () => {
  // Initialize high score
  highScore = loadHighScore();
  document.getElementById('highScore').textContent = `Best: ${highScore}`;
  
  // Setup event listeners
  document.getElementById('startBtn').addEventListener('click', startGame);
  document.getElementById('pauseBtn').addEventListener('click', togglePause);
  window.addEventListener('keydown', handleKey);
  
  // Initialize empty board
  initBoard();
});
