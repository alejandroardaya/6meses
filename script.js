// ==========================================================
// JUEGO: "Feliz 6 meses" - Plataformas de un solo botón
// El personaje avanza SOLO hacia la derecha en todo momento.
// El jugador únicamente puede saltar (espacio o botón táctil)
// para esquivar 6 obstáculos y recoger 6 monedas (solo
// alcanzables saltando). El piso es continuo (sin huecos).
// Al llegar al corazón final:
//   - Si juntó las 6 monedas -> mensaje de "Feliz 6 meses..."
//   - Si le faltó alguna moneda -> mensaje de "Inténtalo de nuevo"
// ==========================================================

(function () {
  // -----------------------------
  // Referencias a elementos del DOM
  // -----------------------------
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const endMessage = document.getElementById('endMessage');
  const endText = document.getElementById('endText');
  const jumpButton = document.getElementById('jumpButton');
  const coinCountEl = document.getElementById('coinCount');

  const W = canvas.width;   // ancho visible del canvas
  const H = canvas.height;  // alto visible del canvas

  // -----------------------------
  // Constantes de física / velocidad
  // -----------------------------
  const GRAVITY = 0.7;
  const JUMP_FORCE = -13;
  const AUTO_SPEED = 3;       // velocidad de avance automático (scroll del mundo)
  const GROUND_Y = H - 60;    // altura del piso base

  // -----------------------------
  // Estado del juego
  // -----------------------------
  let gameRunning = true;
  let cameraX = 0;      // cuánto se ha desplazado el "mundo" hacia la izquierda
  let coinsCollected = 0;

  // Jugador (su posición X en pantalla es fija, el mundo se mueve)
  const player = {
    screenX: 45,
    y: GROUND_Y - 34,
    w: 30,
    h: 34,
    vy: 0,
    onGround: true
  };

  // Posición del jugador en el "mundo" (coordenada absoluta, no en pantalla)
  let worldX = player.screenX;

  // -----------------------------
  // Diseño del nivel
  // El piso es UN SOLO tramo continuo (sin huecos), así el jugador
  // nunca se cae. Hay 6 obstáculos y, justo después de cada uno,
  // una moneda ubicada en el aire (solo alcanzable saltando).
  // -----------------------------

  // Posiciones base de cada obstáculo (separados uniformemente)
  const OBSTACLE_XS = [300, 600, 900, 1200, 1500, 1800];

  // Obstáculos: bloques bajos que se esquivan saltando por arriba
  const lowObstacles = OBSTACLE_XS.map(x => ({ x: x, w: 14, h: 20 }));

  // Monedas: cada una ubicada en el punto medio entre dos obstáculos
  // consecutivos, y a una altura que SOLO se puede alcanzar saltando
  // (no caminando).
  const COIN_HEIGHT_ABOVE_GROUND = 75; // más alto que el jugador parado (34px)

  // Corazón (meta final), ubicado después del último obstáculo
  const heart = { x: OBSTACLE_XS[OBSTACLE_XS.length - 1] + 300, y: GROUND_Y - 50, size: 40 };

  // Puntos de referencia para calcular los puntos medios: cada obstáculo,
  // seguido por el corazón al final (así la 6ª moneda queda entre el
  // último obstáculo y el corazón).
  const referencePoints = [...OBSTACLE_XS, heart.x];

  const coins = OBSTACLE_XS.map((x, i) => ({
    x: (referencePoints[i] + referencePoints[i + 1]) / 2,
    y: GROUND_Y - COIN_HEIGHT_ABOVE_GROUND,
    r: 10,
    taken: false
  }));

  // Largo total del mundo (un poco después del corazón)
  const WORLD_LENGTH = heart.x + 150;

  const groundSegments = [
    { x: 0, w: WORLD_LENGTH + 200 } // piso continuo de principio a fin
  ];

  // -----------------------------
  // Entradas del jugador
  // -----------------------------
  function doJump() {
    if (!gameRunning) return;
    if (player.onGround) {
      player.vy = JUMP_FORCE;
      player.onGround = false;
    }
  }

  // Teclado: barra espaciadora
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      doJump();
    }
  });

  // Botón táctil / click (para celulares y Safari en general)
  jumpButton.addEventListener('touchstart', (e) => {
    e.preventDefault();
    doJump();
  });
  jumpButton.addEventListener('mousedown', (e) => {
    e.preventDefault();
    doJump();
  });

  // -----------------------------
  // Utilidad: ¿hay piso debajo de esta posición X del mundo?
  // -----------------------------
  function isGroundAt(worldPosX) {
    return groundSegments.some(seg => worldPosX >= seg.x && worldPosX <= seg.x + seg.w);
  }

  // ¿El jugador choca contra algún obstáculo?
  function hitsObstacle() {
    const playerLeft = worldX;
    const playerRight = worldX + player.w;
    const playerBottom = player.y + player.h;

    return lowObstacles.some(obs => {
      const obsLeft = obs.x;
      const obsRight = obs.x + obs.w;
      const obsTop = GROUND_Y - obs.h;
      const overlapX = playerRight > obsLeft && playerLeft < obsRight;
      const overlapY = playerBottom > obsTop;
      return overlapX && overlapY;
    });
  }

  // -----------------------------
  // Reiniciar al jugador (por ejemplo, si choca un obstáculo)
  // -----------------------------
  function resetPlayer() {
    worldX = 0;
    cameraX = 0;
    player.y = GROUND_Y - player.h;
    player.vy = 0;
    player.onGround = true;
    coinsCollected = 0;
    coins.forEach(c => c.taken = false);
    coinCountEl.textContent = coinsCollected;
  }

  // -----------------------------
  // Actualización del estado cada frame
  // -----------------------------
  function update() {
    if (!gameRunning) return;

    // Avance automático hacia la derecha
    worldX += AUTO_SPEED;
    cameraX = worldX - player.screenX;

    // Gravedad
    player.vy += GRAVITY;
    player.y += player.vy;

    // Chequeo de piso en la posición actual del jugador (usamos su centro)
    const centerX = worldX + player.w / 2;
    const standingOnGround = isGroundAt(centerX);

    if (standingOnGround && player.y + player.h >= GROUND_Y) {
      player.y = GROUND_Y - player.h;
      player.vy = 0;
      player.onGround = true;
    } else {
      player.onGround = false;
    }

    // Si por algún motivo cae fuera de pantalla, reinicia (medida de seguridad)
    if (player.y > H + 50) {
      resetPlayer();
      return;
    }

    // Colisión con obstáculos -> reinicia el recorrido
    if (hitsObstacle()) {
      resetPlayer();
      return;
    }

    // Colisión con monedas (se recogen solo si el jugador está saltando
    // lo suficientemente alto, ya que están posicionadas en el aire)
    const playerLeft = worldX;
    const playerRight = worldX + player.w;
    const playerTop = player.y;
    const playerBottom = player.y + player.h;

    coins.forEach(c => {
      if (!c.taken) {
        const dx = (playerLeft + playerRight) / 2 - c.x;
        const dy = (playerTop + playerBottom) / 2 - c.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < c.r + 18) {
          c.taken = true;
          coinsCollected++;
          coinCountEl.textContent = coinsCollected;
        }
      }
    });

    // Colisión con el corazón (meta) -> termina el juego
    const heartLeft = heart.x - heart.size / 2;
    const heartRight = heart.x + heart.size / 2;
    const heartTop = heart.y - heart.size / 2;
    const heartBottom = heart.y + heart.size / 2;

    const overlapX = playerRight > heartLeft && playerLeft < heartRight;
    const overlapY = playerBottom > heartTop && playerTop < heartBottom;

    if (overlapX && overlapY) {
      endGame();
    }
  }

  // -----------------------------
  // Finalizar el juego mostrando el mensaje correspondiente
  // -----------------------------
  function endGame() {
    gameRunning = false;

    if (coinsCollected === coins.length) {
      endText.textContent = 'Feliz 6 meses mi amor, te amo muchísimo';
      document.getElementById('endIcon').textContent = '❤️';
    } else {
      endText.textContent = 'Inténtalo de nuevo';
      document.getElementById('endIcon').textContent = '🔁';
    }

    endMessage.classList.remove('hidden');
  }

  // -----------------------------
  // Dibujo de cada frame
  // -----------------------------
  function draw() {
    ctx.clearRect(0, 0, W, H);

    // Nubes decorativas de fondo
    drawClouds();

    // Piso continuo
    ctx.fillStyle = '#8d6e63';
    groundSegments.forEach(seg => {
      const screenSegX = seg.x - cameraX;
      if (screenSegX + seg.w > 0 && screenSegX < W) {
        ctx.fillRect(screenSegX, GROUND_Y, seg.w, H - GROUND_Y);
        ctx.fillStyle = '#7cb342';
        ctx.fillRect(screenSegX, GROUND_Y, seg.w, 8);
        ctx.fillStyle = '#8d6e63';
      }
    });

    // Obstáculos
    ctx.fillStyle = '#d6336c';
    lowObstacles.forEach(obs => {
      const screenObsX = obs.x - cameraX;
      if (screenObsX + obs.w > 0 && screenObsX < W) {
        ctx.fillRect(screenObsX, GROUND_Y - obs.h, obs.w, obs.h);
      }
    });

    // Monedas
    coins.forEach(c => {
      if (!c.taken) {
        const screenCX = c.x - cameraX;
        if (screenCX + c.r > 0 && screenCX - c.r < W) {
          ctx.beginPath();
          ctx.fillStyle = '#ffd700';
          ctx.arc(screenCX, c.y, c.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#c9a300';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    });

    // Corazón (meta)
    drawHeart(heart.x - cameraX, heart.y);

    // Jugador
    ctx.fillStyle = '#4a4a8a';
    ctx.fillRect(player.screenX, player.y, player.w, player.h);
    // ojitos
    ctx.fillStyle = '#fff';
    ctx.fillRect(player.screenX + 5, player.y + 8, 6, 6);
    ctx.fillRect(player.screenX + 18, player.y + 8, 6, 6);
    ctx.fillStyle = '#000';
    ctx.fillRect(player.screenX + 7, player.y + 10, 3, 3);
    ctx.fillRect(player.screenX + 20, player.y + 10, 3, 3);
  }

  // Dibuja un corazón simple usando curvas
  function drawHeart(x, y) {
    const s = heart.size / 2;
    ctx.fillStyle = '#ff4d6d';
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.6);
    ctx.bezierCurveTo(x, y, x - s, y, x - s, y + s * 0.6);
    ctx.bezierCurveTo(x - s, y + s * 1.3, x, y + s * 1.6, x, y + s * 2);
    ctx.bezierCurveTo(x, y + s * 1.6, x + s, y + s * 1.3, x + s, y + s * 0.6);
    ctx.bezierCurveTo(x + s, y, x, y, x, y + s * 0.6);
    ctx.fill();
  }

  // Nubes de fondo con efecto parallax leve
  function drawClouds() {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    const positions = [80, 260, 440, 620, 800, 980, 1160, 1340, 1520, 1700];
    positions.forEach((baseX, i) => {
      const parallaxX = baseX - cameraX * 0.4;
      const wrapped = ((parallaxX % (W + 200)) + (W + 200)) % (W + 200) - 100;
      const y = 50 + (i % 3) * 20;
      ctx.beginPath();
      ctx.ellipse(wrapped, y, 22, 12, 0, 0, Math.PI * 2);
      ctx.ellipse(wrapped + 18, y + 4, 16, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(wrapped - 18, y + 4, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // -----------------------------
  // Bucle principal del juego
  // -----------------------------
  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }

  // Inicio
  resetPlayer();
  loop();
})();
