const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const uiLayer = document.getElementById('ui-layer');
const startBtn = document.getElementById('startBtn');
const titleText = document.getElementById('title');
const instructionsText = document.getElementById('instructions');

// Game State
let gameState = 'START'; // START, PLAYING, GAMEOVER, VICTORY
let score = 0;
let keys = {};
let frameCount = 0;
let bossActive = false;

// Entities
let player;
let bullets = [];
let enemies = [];
let powerUps = [];
let particles = [];
let stars = [];

// Configuration
const BOSS_TRIGGER_SCORE = 300;

// Listeners
window.addEventListener('keydown', (e) => keys[e.code] = true);
window.addEventListener('keyup', (e) => keys[e.code] = false);

startBtn.addEventListener('click', () => {
    initGame();
    gameState = 'PLAYING';
    uiLayer.style.display = 'none';
});

// --- Classes ---

class Player {
    constructor() {
        this.width = 40;
        this.height = 40;
        this.x = canvas.width / 2 - this.width / 2;
        this.y = canvas.height - 80;
        this.speed = 6;
        this.hp = 100;
        this.maxHp = 100;
        this.weaponLevel = 1;
        this.shootCooldown = 0;
    }

    update() {
        if (keys['ArrowLeft'] && this.x > 0) this.x -= this.speed;
        if (keys['ArrowRight'] && this.x + this.width < canvas.width) this.x += this.speed;
        if (keys['ArrowUp'] && this.y > 0) this.y -= this.speed;
        if (keys['ArrowDown'] && this.y + this.height < canvas.height) this.y += this.speed;

        if (this.shootCooldown > 0) this.shootCooldown--;

        if (keys['Space'] && this.shootCooldown === 0) {
            this.shoot();
        }
    }

    shoot() {
        if (this.weaponLevel === 1) {
            bullets.push(new Bullet(this.x + this.width / 2 - 3, this.y, -10, false, '#66fcf1'));
        } else if (this.weaponLevel >= 2) {
            bullets.push(new Bullet(this.x + 5, this.y, -10, false, '#66fcf1'));
            bullets.push(new Bullet(this.x + this.width - 11, this.y, -10, false, '#66fcf1'));
        }
        this.shootCooldown = 15;
    }

    draw() {
        // Spaceship shape
        ctx.fillStyle = '#c5c6c7';
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2, this.y);
        ctx.lineTo(this.x + this.width, this.y + this.height);
        ctx.lineTo(this.x + this.width / 2, this.y + this.height - 10);
        ctx.lineTo(this.x, this.y + this.height);
        ctx.fill();

        // Engine flame
        ctx.fillStyle = 'orange';
        ctx.beginPath();
        ctx.moveTo(this.x + this.width / 2 - 5, this.y + this.height - 8);
        ctx.lineTo(this.x + this.width / 2 + 5, this.y + this.height - 8);
        ctx.lineTo(this.x + this.width / 2, this.y + this.height + (Math.random() * 10 + 5));
        ctx.fill();
    }
}

class Bullet {
    constructor(x, y, dy, isEnemy, color = '#ff004c') {
        this.x = x;
        this.y = y;
        this.width = 6;
        this.height = 15;
        this.dy = dy;
        this.isEnemy = isEnemy;
        this.color = color;
        this.markedForDeletion = false;
    }

    update() {
        this.y += this.dy;
        if (this.y < 0 || this.y > canvas.height) this.markedForDeletion = true;
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
    }
}

class Enemy {
    constructor(x, y, hp, type) {
        this.x = x;
        this.y = y;
        this.width = 35;
        this.height = 35;
        this.dy = Math.random() * 2 + 1;
        this.hp = hp;
        this.type = type;
        this.markedForDeletion = false;
    }

    update() {
        this.y += this.dy;
        if (this.y > canvas.height) this.markedForDeletion = true;
    }

    draw() {
        ctx.fillStyle = '#ed4c67';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.fillStyle = '#fff';
        ctx.fillRect(this.x + 5, this.y + 10, 10, 10);
        ctx.fillRect(this.x + 20, this.y + 10, 10, 10);
    }
}

class Boss {
    constructor() {
        this.width = 150;
        this.height = 100;
        this.x = canvas.width / 2 - this.width / 2;
        this.y = -150; // Start off screen
        this.hp = 500;
        this.maxHp = 500;
        this.dx = 3;
        this.dy = 1;
        this.shootTimer = 0;
        this.markedForDeletion = false;
    }

    update() {
        // Entrance animation
        if (this.y < 50) {
            this.y += this.dy;
        } else {
            // Movement pattern
            this.x += this.dx;
            if (this.x <= 0 || this.x + this.width >= canvas.width) this.dx *= -1;

            // Attack pattern
            this.shootTimer++;
            if (this.shootTimer % 60 === 0) {
                // Tri-shot
                bullets.push(new Bullet(this.x + this.width / 2, this.y + this.height, 5, true));
                bullets.push(new Bullet(this.x + 20, this.y + this.height, 5, true));
                bullets.push(new Bullet(this.x + this.width - 20, this.y + this.height, 5, true));
            }
        }
    }

    draw() {
        ctx.fillStyle = '#833471';
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.fillStyle = '#B53471';
        ctx.beginPath();
        ctx.arc(this.x + this.width / 2, this.y + this.height / 2, 30, 0, Math.PI * 2);
        ctx.fill();
        
        // Boss HP Bar
        ctx.fillStyle = 'red';
        ctx.fillRect(this.x, this.y - 15, this.width, 10);
        ctx.fillStyle = '#66fcf1';
        ctx.fillRect(this.x, this.y - 15, this.width * (this.hp / this.maxHp), 10);
    }
}

class PowerUp {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.radius = 18;
        this.dy = 2;
        this.type = type; // 'weapon' or 'heal'
        this.markedForDeletion = false;
    }

    update() {
        this.y += this.dy;
        if (this.y > canvas.height) this.markedForDeletion = true;
    }

    draw() {
        // Draw the Bubble
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fillStyle = this.type === 'weapon' ? 'rgba(69, 162, 158, 0.4)' : 'rgba(102, 252, 241, 0.4)';
        ctx.fill();
        ctx.strokeStyle = this.type === 'weapon' ? '#45a29e' : '#66fcf1';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw the Icon inside
        ctx.fillStyle = '#fff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '16px bold Arial';
        ctx.fillText(this.type === 'weapon' ? 'W' : 'H', this.x, this.y);
    }
}

// Background Starfield
function createStars() {
    stars = [];
    for (let i = 0; i < 100; i++) {
        stars.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            size: Math.random() * 2,
            speed: Math.random() * 3 + 0.5
        });
    }
}

function updateStars() {
    ctx.fillStyle = 'white';
    stars.forEach(star => {
        star.y += star.speed;
        if (star.y > canvas.height) {
            star.y = 0;
            star.x = Math.random() * canvas.width;
        }
        ctx.fillRect(star.x, star.y, star.size, star.size);
    });
}

// Collision Detection (AABB for rects, distance for circles)
function rectIntersect(r1, r2) {
    return !(r2.x > r1.x + r1.width || 
             r2.x + r2.width < r1.x || 
             r2.y > r1.y + r1.height ||
             r2.y + r2.height < r1.y);
}

function circleRectIntersect(circle, rect) {
    let distX = Math.abs(circle.x - rect.x - rect.width / 2);
    let distY = Math.abs(circle.y - rect.y - rect.height / 2);

    if (distX > (rect.width / 2 + circle.radius)) return false;
    if (distY > (rect.height / 2 + circle.radius)) return false;
    if (distX <= (rect.width / 2)) return true;
    if (distY <= (rect.height / 2)) return true;

    let dx = distX - rect.width / 2;
    let dy = distY - rect.height / 2;
    return (dx * dx + dy * dy <= (circle.radius * circle.radius));
}

// Initialization & Loop
function initGame() {
    player = new Player();
    bullets = [];
    enemies = [];
    powerUps = [];
    score = 0;
    frameCount = 0;
    bossActive = false;
    keys = {};
    createStars();
}

function spawnEnemies() {
    if (bossActive) return; // Stop normal spawns during boss fight

    if (frameCount % 60 === 0) {
        let x = Math.random() * (canvas.width - 35);
        enemies.push(new Enemy(x, -40, 20, 'basic'));
    }

    if (score >= BOSS_TRIGGER_SCORE && !bossActive) {
        bossActive = true;
        enemies.push(new Boss());
    }
}

function handleCollisions() {
    // Bullets hitting Enemies/Boss or Player
    bullets.forEach(bullet => {
        if (bullet.isEnemy) {
            if (rectIntersect(bullet, player)) {
                player.hp -= 10;
                bullet.markedForDeletion = true;
            }
        } else {
            enemies.forEach(enemy => {
                if (rectIntersect(bullet, enemy)) {
                    enemy.hp -= 10;
                    bullet.markedForDeletion = true;
                    if (enemy.hp <= 0) {
                        enemy.markedForDeletion = true;
                        
                        // Boss defeat condition
                        if (enemy instanceof Boss) {
                            score += 500;
                            setTimeout(() => { endGame('VICTORY'); }, 1000);
                        } else {
                            score += 10;
                            // 15% chance to drop a powerup in a bubble
                            if (Math.random() < 0.15) {
                                let type = Math.random() > 0.5 ? 'weapon' : 'heal';
                                powerUps.push(new PowerUp(enemy.x + enemy.width/2, enemy.y, type));
                            }
                        }
                    }
                }
            });
        }
    });

    // Player hitting Enemies
    enemies.forEach(enemy => {
        if (rectIntersect(player, enemy)) {
            player.hp -= 20;
            enemy.markedForDeletion = true;
        }
    });

    // Player collecting PowerUps
    powerUps.forEach(pu => {
        if (circleRectIntersect(pu, player)) {
            pu.markedForDeletion = true;
            if (pu.type === 'weapon') {
                player.weaponLevel = 2; // Upgrades to double shot
            } else if (pu.type === 'heal') {
                player.hp = Math.min(player.maxHp, player.hp + 30);
            }
        }
    });

    if (player.hp <= 0) {
        endGame('GAMEOVER');
    }
}

function drawUI() {
    ctx.fillStyle = '#fff';
    ctx.font = '20px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(`Score: ${score}`, 10, 30);

    // Player HP Bar
    ctx.fillStyle = 'red';
    ctx.fillRect(10, 40, 100, 10);
    ctx.fillStyle = '#66fcf1';
    ctx.fillRect(10, 40, 100 * (player.hp / player.maxHp), 10);
    
    if(bossActive) {
        ctx.fillStyle = 'red';
        ctx.textAlign = 'center';
        ctx.font = '24px Arial bold';
        ctx.fillText('WARNING: BOSS APPROACHING', canvas.width/2, canvas.height/2 + Math.sin(frameCount * 0.1) * 10);
    }
}

function endGame(result) {
    gameState = result;
    uiLayer.style.display = 'flex';
    if (result === 'VICTORY') {
        titleText.innerText = 'MISSION ACCOMPLISHED';
        titleText.style.color = '#66fcf1';
        instructionsText.innerText = `Final Score: ${score}\nYou defeated the boss!`;
    } else {
        titleText.innerText = 'GAME OVER';
        titleText.style.color = '#ff004c';
        instructionsText.innerText = `Final Score: ${score}\nThe galaxy falls to darkness...`;
    }
    startBtn.innerText = 'PLAY AGAIN';
}

function gameLoop() {
    if (gameState === 'PLAYING') {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        updateStars();

        player.update();
        player.draw();

        spawnEnemies();

        // Update & Draw Arrays
        [...bullets, ...enemies, ...powerUps].forEach(entity => {
            entity.update();
            entity.draw();
        });

        // Cleanup
        bullets = bullets.filter(b => !b.markedForDeletion);
        enemies = enemies.filter(e => !e.markedForDeletion);
        powerUps = powerUps.filter(p => !p.markedForDeletion);

        handleCollisions();
        drawUI();

        frameCount++;
    }

    requestAnimationFrame(gameLoop);
}

// Start visual background loop before game starts
createStars();
gameLoop();
