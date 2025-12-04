const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);

app.use(express.static('public'));

const players = {};
const bullets = [];

io.on('connection', (socket) => {
  console.log('Player connected:', socket.id);

  // Create new player
  players[socket.id] = {
    id: socket.id,
    x: Math.random() * 750 + 25,
    y: Math.random() * 550 + 25,
    angle: 0,
    health: 100,
    score: 0,
    color: `hsl(${Math.random() * 360}, 70%, 50%)`
  };

  // Send current players to new player
  socket.emit('currentPlayers', players);
  
  // Notify others about new player
  socket.broadcast.emit('newPlayer', players[socket.id]);

  // Handle player movement
  socket.on('playerMovement', (movementData) => {
    if (players[socket.id]) {
      players[socket.id].x = movementData.x;
      players[socket.id].y = movementData.y;
      players[socket.id].angle = movementData.angle;
    }
  });

  // Handle shooting
  socket.on('shoot', (bulletData) => {
    const bullet = {
      id: Math.random(),
      x: bulletData.x,
      y: bulletData.y,
      vx: bulletData.vx,
      vy: bulletData.vy,
      playerId: socket.id
    };
    bullets.push(bullet);
    io.emit('bulletFired', bullet);
  });

  // Handle player hit
  socket.on('playerHit', (data) => {
    if (players[data.playerId]) {
      players[data.playerId].health -= 20;
      
      if (players[data.playerId].health <= 0) {
        players[data.playerId].health = 100;
        players[data.playerId].x = Math.random() * 750 + 25;
        players[data.playerId].y = Math.random() * 550 + 25;
        
        if (players[data.shooterId]) {
          players[data.shooterId].score += 1;
        }
      }
      
      io.emit('updatePlayers', players);
    }
  });

  // Handle disconnect
  socket.on('disconnect', () => {
    console.log('Player disconnected:', socket.id);
    delete players[socket.id];
    io.emit('playerDisconnected', socket.id);
  });
});

// Game loop for bullets
setInterval(() => {
  for (let i = bullets.length - 1; i >= 0; i--) {
    bullets[i].x += bullets[i].vx;
    bullets[i].y += bullets[i].vy;
    
    // Remove bullets that are off screen
    if (bullets[i].x < 0 || bullets[i].x > 800 || 
        bullets[i].y < 0 || bullets[i].y > 600) {
      bullets.splice(i, 1);
    }
  }
}, 16);

const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
  console.log(`🎮 Game server running on http://localhost:${PORT}`);
});
