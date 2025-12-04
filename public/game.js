const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const socket = io();

let myId = null;
let players = {};
let bullets = [];
let keys = {};
let mouseX = 0;
let mouseY = 0;

const PLAYER_SIZE = 20;
const PLAYER_SPEED = 3;
const BULLET_SPEED = 8;

// Socket events
socket.on('connect', () => {
  myId = socket.id;
  console.log('Connected:', myId);
});

socket.on('currentPlayers', (serverPlayers) => {
  players = serverPlayers;
  updatePlayerCount();
});

socket.on('newPlayer', (player) => {
  players[player.id] = player;
  updatePlayerCount();
});

socket.on('playerDisconnected', (playerId) => {
  delete players[playerId];
  updatePlayerCount();
});

socket.on('bulletFired', (bullet) => {
  bullets.push(bullet);
});

socket.on('updatePlayers', (serverPlayers) => {
  players = serverPlayers;
  updateUI();
});

// Input handling
document.addEventListener('keydown', (e) => {
  keys[e.key.toLowerCase()] = true;
});

document.addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = e.clientX - rect.left;
  mouseY = e.clientY - rect.top;
});

canvas.addEventListener('click', () => {
  if (players[myId]) {
    shoot();
  }
});

function shoot() {
  const player = players[myId];
  const angle = Math.atan2(mouseY - player.y, mouseX - player.x);
  
  const bulletData = {
    x: player.x,
    y: player.y,
    vx: Math.cos(angle) * BULLET_SPEED,
    vy: Math.sin(angle) * BULLET_SPEED
  };
  
  socket.emit('shoot', bulletData);
}

function updatePlayer() {
  if (!players[myId]) return;
  
  const player = players[myId];
  let moved = false;
  
  if (keys['w'] || keys['arrowup']) {
    player.y -= PLAYER_SPEED;
    moved = true;
  }
  if (keys['s'] || keys['arrowdown']) {
    player.y += PLAYER_SPEED;
    moved = true;
  }
  if (keys['a'] || keys['arrowleft']) {
    player.x -= PLAYER_SPEED;
    moved = true;
  }
  if (keys['d'] || keys['arrowright']) {
    player.x += PLAYER_SPEED;
    moved = true;
  }
  
  // Keep player in bounds
  player.x = Math.max(PLAYER_SIZE, Math.min(canvas.width - PLAYER_SIZE, player.x));
  player.y = Math.max(PLAYER_SIZE, Math.min(canvas.height - PLAYER_SIZE, player.y));
  
  // Update angle to mouse
  player.angle = Math.atan2(mouseY - player.y, mouseX - player.x);
  
  if (moved || player.angle) {
    socket.emit('playerMovement', {
      x: player.x,
      y: player.y,
      angle: player.angle
    });
  }
}

function updateBullets() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    const bullet = bullets[i];
    bullet.x += bullet.vx;
    bullet.y += bullet.vy;
    
    // Check collision with players
    for (let playerId in players) {
      if (playerId !== bullet.playerId) {
        const player = players[playerId];
        const dx = bullet.x - player.x;
        const dy = bullet.y - player.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < PLAYER_SIZE) {
          socket.emit('playerHit', {
            playerId: playerId,
            shooterId: bullet.playerId
          });
          bullets.splice(i, 1);
          break;
        }
      }
    }
    
    // Remove off-screen bullets
    if (bullet.x < 0 || bullet.x > canvas.width || 
        bullet.y < 0 || bullet.y > canvas.height) {
      bullets.splice(i, 1);
    }
  }
}

function draw() {
  // Clear canvas
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  
  // Draw grid
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i < canvas.width; i += 50) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, canvas.height);
    ctx.stroke();
  }
  for (let i = 0; i < canvas.height; i += 50) {
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(canvas.width, i);
    ctx.stroke();
  }
  
  // Draw players
  for (let id in players) {
    const player = players[id];
    const isMe = id === myId;
    
    // Draw player body
    ctx.fillStyle = player.color;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_SIZE, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw player direction
    ctx.strokeStyle = isMe ? '#fff' : player.color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(
      player.x + Math.cos(player.angle) * PLAYER_SIZE * 1.5,
      player.y + Math.sin(player.angle) * PLAYER_SIZE * 1.5
    );
    ctx.stroke();
    
    // Draw health bar
    const barWidth = 40;
    const barHeight = 5;
    const healthPercent = player.health / 100;
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.fillRect(player.x - barWidth/2, player.y - PLAYER_SIZE - 10, barWidth, barHeight);
    
    ctx.fillStyle = healthPercent > 0.5 ? '#51cf66' : healthPercent > 0.25 ? '#ffd43b' : '#ff6b6b';
    ctx.fillRect(player.x - barWidth/2, player.y - PLAYER_SIZE - 10, barWidth * healthPercent, barHeight);
    
    // Draw player label
    if (isMe) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 12px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('YOU', player.x, player.y - PLAYER_SIZE - 15);
    }
  }
  
  // Draw bullets
  ctx.fillStyle = '#ffd43b';
  bullets.forEach(bullet => {
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, 4, 0, Math.PI * 2);
    ctx.fill();
  });
}

function updateUI() {
  if (players[myId]) {
    document.getElementById('health').textContent = `Health: ${players[myId].health}`;
    document.getElementById('score').textContent = `Score: ${players[myId].score}`;
  }
}

function updatePlayerCount() {
  document.getElementById('playerCount').textContent = `Players: ${Object.keys(players).length}`;
}

function gameLoop() {
  updatePlayer();
  updateBullets();
  draw();
  updateUI();
  requestAnimationFrame(gameLoop);
}

gameLoop();
