const canvas = document.getElementById('gameCanvas');
const context = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const finalScoreElement = document.getElementById('finalScore');
const gameOverScreen = document.getElementById('gameOverScreen');
const restartButton = document.getElementById('restartButton');
const controlButtons = document.querySelectorAll('.control-btn');

// Game settings
const gridSize = 20; // Number of cells in one row/column
const cellCount = 20; // Grid is 20x20
const snakeColor = '#34d399';
const foodColor = '#f59e0b';
const trailColor = '#0f172a';

let snake = [{ x: 10, y: 10 }];
let direction = { x: 0, y: 0 };
let nextDirection = { x: 0, y: 0 };
let food = { x: 5, y: 5 };
let score = 0;
let speed = 8;
let gameInterval = null;
let isGameOver = false;
let animationTime = 0; // For watermark animation

const audioContext = new (window.AudioContext || window.webkitAudioContext)();
let backgroundOscillator = null;
let backgroundGain = null;

function playSound(type) {
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);

  if (type === 'eat') {
    oscillator.frequency.value = 440;
    gainNode.gain.value = 0.18;
  } else if (type === 'gameover') {
    oscillator.frequency.value = 120;
    gainNode.gain.value = 0.22;
  }

  oscillator.type = 'sine';
  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.12);
}

function startBackgroundSound() {
  if (backgroundOscillator) return;
  backgroundOscillator = audioContext.createOscillator();
  backgroundGain = audioContext.createGain();
  backgroundOscillator.connect(backgroundGain);
  backgroundGain.connect(audioContext.destination);

  backgroundOscillator.frequency.value = 220; // Low frequency for background
  backgroundGain.gain.value = 0.05; // Very quiet
  backgroundOscillator.type = 'sine';
  backgroundOscillator.start();
}

function stopBackgroundSound() {
  if (backgroundOscillator) {
    backgroundOscillator.stop();
    backgroundOscillator = null;
    backgroundGain = null;
  }
}

function resizeCanvas() {
  const size = Math.min(window.innerWidth - 40, 640);
  canvas.width = size;
  canvas.height = size;
}

function resetGame() {
  snake = [{ x: 10, y: 10 }];
  direction = { x: 0, y: 0 };
  nextDirection = { x: 0, y: 0 };
  score = 0;
  isGameOver = false;
  scoreElement.textContent = '0';
  gameOverScreen.classList.add('hidden');
  clearInterval(gameInterval);
  placeFood();
  startBackgroundSound();
  gameInterval = setInterval(updateGame, 1000 / speed);
  drawGame();
}

function placeFood() {
  let newFood = null;
  while (!newFood) {
    const potential = {
      x: Math.floor(Math.random() * cellCount),
      y: Math.floor(Math.random() * cellCount),
    };
    const collision = snake.some(segment => segment.x === potential.x && segment.y === potential.y);
    if (!collision) newFood = potential;
  }
  food = newFood;
}

function updateGame() {
  if (isGameOver) return;

  direction = nextDirection.x === 0 && nextDirection.y === 0 ? direction : nextDirection;
  if (direction.x === 0 && direction.y === 0) {
    drawGame();
    return;
  }

  const newHead = {
    x: snake[0].x + direction.x,
    y: snake[0].y + direction.y,
  };

  // Wall collision
  if (
    newHead.x < 0 ||
    newHead.x >= cellCount ||
    newHead.y < 0 ||
    newHead.y >= cellCount
  ) {
    finishGame();
    return;
  }

  // Self-collision
  if (snake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
    finishGame();
    return;
  }

  snake.unshift(newHead);

  if (newHead.x === food.x && newHead.y === food.y) {
    score += 1;
    scoreElement.textContent = score;
    playSound('eat');
    placeFood();
    drawGame();
    return;
  }

  snake.pop();
  drawGame();
}

function drawGame() {
  animationTime++;
  context.fillStyle = trailColor;
  context.fillRect(0, 0, canvas.width, canvas.height);

  const cellWidth = canvas.width / cellCount;
  const cellHeight = canvas.height / cellCount;

  // Draw food
  context.fillStyle = foodColor;
  context.fillRect(food.x * cellWidth, food.y * cellHeight, cellWidth, cellHeight);

  // Draw snake
  context.fillStyle = snakeColor;
  snake.forEach((segment, index) => {
    const x = segment.x * cellWidth;
    const y = segment.y * cellHeight;
    context.fillRect(x, y, cellWidth - 1, cellHeight - 1);
    if (index === 0) {
      // Draw snake head
      context.fillStyle = '#2d5a27'; // Dark green for head
      context.beginPath();
      context.arc(x + cellWidth / 2, y + cellHeight / 2, cellWidth * 0.4, 0, Math.PI * 2);
      context.fill();
      // Eyes
      context.fillStyle = '#ffffff';
      context.beginPath();
      context.arc(x + cellWidth * 0.35, y + cellHeight * 0.35, cellWidth * 0.08, 0, Math.PI * 2);
      context.arc(x + cellWidth * 0.65, y + cellHeight * 0.35, cellWidth * 0.08, 0, Math.PI * 2);
      context.fill();
      // Pupils
      context.fillStyle = '#000000';
      context.beginPath();
      context.arc(x + cellWidth * 0.35, y + cellHeight * 0.35, cellWidth * 0.04, 0, Math.PI * 2);
      context.arc(x + cellWidth * 0.65, y + cellHeight * 0.35, cellWidth * 0.04, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = snakeColor;
    }
  });

  // Draw watermark
  context.save();
  context.globalAlpha = 0.3;
  context.font = 'bold 16px Arial';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  const text = 'LIONS AND EAGLES .WHIXZ';
  const textX = canvas.width / 2;
  const textY = canvas.height / 2;
  const gradient = context.createLinearGradient(0, textY - 10, canvas.width, textY + 10);
  const colors = ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff'];
  const offset = (animationTime * 0.01) % colors.length;
  for (let i = 0; i < colors.length; i++) {
    gradient.addColorStop((i + offset) / colors.length, colors[i]);
  }
  context.fillStyle = gradient;
  context.fillText(text, textX, textY);
  context.restore();
}

function finishGame() {
  isGameOver = true;
  gameOverScreen.classList.remove('hidden');
  finalScoreElement.textContent = score;
  playSound('gameover');
  stopBackgroundSound();
  clearInterval(gameInterval);
}

function changeDirection(newDir) {
  if (
    (newDir.x === -direction.x && newDir.y === 0) ||
    (newDir.y === -direction.y && newDir.x === 0)
  ) {
    return;
  }
  nextDirection = newDir;
}

function handleKeyPress(event) {
  const key = event.key.toLowerCase();
  if (key === 'arrowup' || key === 'w') changeDirection({ x: 0, y: -1 });
  if (key === 'arrowdown' || key === 's') changeDirection({ x: 0, y: 1 });
  if (key === 'arrowleft' || key === 'a') changeDirection({ x: -1, y: 0 });
  if (key === 'arrowright' || key === 'd') changeDirection({ x: 1, y: 0 });
}

function initControls() {
  window.addEventListener('keydown', handleKeyPress);

  controlButtons.forEach(button => {
    button.addEventListener('click', () => {
      const directionName = button.dataset.direction;
      if (directionName === 'up') changeDirection({ x: 0, y: -1 });
      if (directionName === 'down') changeDirection({ x: 0, y: 1 });
      if (directionName === 'left') changeDirection({ x: -1, y: 0 });
      if (directionName === 'right') changeDirection({ x: 1, y: 0 });
    });
  });

  // Resume audio on first user interaction so sound works on mobile browsers.
  window.addEventListener(
    'pointerdown',
    () => {
      if (audioContext.state === 'suspended') audioContext.resume();
    },
    { once: true }
  );

  restartButton.addEventListener('click', resetGame);
  window.addEventListener('resize', resizeCanvas);
}

function start() {
  resizeCanvas();
  initControls();
  resetGame();
}

start();
