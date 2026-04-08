const MESSENGER_ANIMALS = ['🐶', '🐱', '🐭', '🐹', '🐰', '🦊', '🐻', '🐼', '🐨', '🐯', '🦁', '🐮', '🐷', '🐸', '🐵', '🐔', '🐧', '🐦', '🐤', '🦆', '🦅', '🦉', '🦇', '🐺', '🐗', '🐴', '🦄', '🐝', '🐛', '🦋', '🐌', '🐞', '🐜', '🐢', '🐍', '🦎', '🦖', '🐙', '🦑', '🦐', '🐠', '🐟', '🐬', '🐳', '🦈', '🐊', '🐅', '🐆', '🦓', '🦍', '🦧', '🐘', '🦛', '🦏', '🐪', '🐫', '🦒', '🦘', '🐃', '🐂'];

const LEVELS = {
    1: { r: 4, c: 8, time: 180, hints: 5, shuffles: 5 },
    2: { r: 6, c: 10, time: 240, hints: 3, shuffles: 3 },
    3: { r: 8, c: 14, time: 300, hints: 2, shuffles: 2 }
};

let grid = [];
let ROWS = 0;
let COLS = 0;
let R = 0;
let C = 0;
let selectedTile = null;
let remainingPairs = 0;
let score = 0;
let hints = 0;
let shuffles = 0;
let timeLeft = 0;
let timerInterval = null;
let isPlaying = false;
let currentLevel = 1;
let elementsMap = new Map(); // r_c -> DOM element

// DOM Elements
const screens = {
    start: document.getElementById('start-screen'),
    play: document.getElementById('playing-screen'),
    pause: document.getElementById('pause-screen'),
    gameOver: document.getElementById('game-over-screen'),
    win: document.getElementById('win-screen')
};

const boardEl = document.getElementById('board');
const svgPaths = document.getElementById('svg-paths');
const scoreEl = document.getElementById('score');
const timeEl = document.getElementById('time');
const hintCountEl = document.getElementById('hint-count');
const shuffleCountEl = document.getElementById('shuffle-count');

// Buttons
document.getElementById('btn-start').addEventListener('click', () => {
    currentLevel = parseInt(document.getElementById('board-size-select').value);
    initGame();
});

document.getElementById('btn-pause').addEventListener('click', () => {
    if(!isPlaying) return;
    isPlaying = false;
    clearInterval(timerInterval);
    showScreen('pause');
});

document.getElementById('btn-resume').addEventListener('click', () => {
    showScreen('play');
    isPlaying = true;
    startTimer();
});

document.getElementById('btn-quit').addEventListener('click', () => {
    showScreen('start');
});

document.getElementById('btn-retry').addEventListener('click', initGame);
document.getElementById('btn-menu-from-lose').addEventListener('click', () => showScreen('start'));
document.getElementById('btn-menu-from-win').addEventListener('click', () => showScreen('start'));

document.getElementById('btn-next-level').addEventListener('click', () => {
    if (currentLevel < 3) {
        currentLevel++;
        document.getElementById('board-size-select').value = currentLevel;
    }
    initGame();
});

document.getElementById('btn-hint').addEventListener('click', useHint);
document.getElementById('btn-shuffle').addEventListener('click', () => {
    if (shuffles > 0) {
        if(shuffleBoard()) {
            shuffles--;
            updateUI();
        }
    }
});

function showScreen(name) {
    Object.values(screens).forEach(screen => screen.classList.remove('active'));
    screens[name].classList.add('active');
}

function initGame() {
    const config = LEVELS[currentLevel];
    R = config.r;
    C = config.c;
    ROWS = R + 2;
    COLS = C + 2;
    timeLeft = config.time;
    hints = config.hints;
    shuffles = config.shuffles;
    score = 0;
    remainingPairs = (R * C) / 2;
    selectedTile = null;
    isPlaying = true;

    boardEl.style.gridTemplateColumns = `repeat(${C}, var(--tile-size))`;
    boardEl.style.gridTemplateRows = `repeat(${R}, var(--tile-size))`;

    generateBoard();
    renderBoard();
    updateUI();
    showScreen('play');
    
    clearInterval(timerInterval);
    startTimer();
}

function generateBoard() {
    grid = Array(ROWS).fill(null).map(() => Array(COLS).fill(null));
    
    let items = [];
    const neededPairs = (R * C) / 2;
    // pick emojis
    for (let i = 0; i < neededPairs; i++) {
        const emoji = MESSENGER_ANIMALS[i % MESSENGER_ANIMALS.length];
        items.push(emoji, emoji);
    }
    // shuffle items
    for (let i = items.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [items[i], items[j]] = [items[j], items[i]];
    }

    let idx = 0;
    for (let r = 1; r <= R; r++) {
        for (let c = 1; c <= C; c++) {
            grid[r][c] = items[idx++];
        }
    }

    if (!hasPlayablePair()) {
        shuffleArrayOnly();
    }
}

function renderBoard() {
    boardEl.innerHTML = '';
    svgPaths.innerHTML = '';
    elementsMap.clear();

    for (let r = 1; r <= R; r++) {
        for (let c = 1; c <= C; c++) {
            const tile = document.createElement('div');
            tile.className = 'tile';
            tile.dataset.r = r;
            tile.dataset.c = c;
            
            if (grid[r][c]) {
                tile.textContent = grid[r][c];
            } else {
                tile.classList.add('empty');
            }

            tile.addEventListener('click', () => handleTileClick(r, c));
            boardEl.appendChild(tile);
            elementsMap.set(`${r}_${c}`, tile);
        }
    }
}

function handleTileClick(r, c) {
    if (!isPlaying) return;
    if (!grid[r][c]) return;

    const currentEl = elementsMap.get(`${r}_${c}`);

    // Deselect if same tile
    if (selectedTile && selectedTile.r === r && selectedTile.c === c) {
        selectedTile.el.classList.remove('selected');
        selectedTile = null;
        return;
    }

    currentEl.classList.add('selected');

    if (selectedTile) {
        const p1 = { r: selectedTile.r, c: selectedTile.c };
        const p2 = { r: r, c: c };
        const path = findPath(p1, p2);

        if (path) {
            // Match found!
            grid[p1.r][p1.c] = null;
            grid[p2.r][p2.c] = null;
            
            drawPath(path);
            
            selectedTile.el.classList.add('removing');
            currentEl.classList.add('removing');
            
            setTimeout(() => {
                selectedTile.el.classList.remove('selected', 'removing');
                currentEl.classList.remove('selected', 'removing');
                selectedTile.el.classList.add('empty');
                currentEl.classList.add('empty');
                selectedTile.el.innerHTML = '';
                currentEl.innerHTML = '';
                svgPaths.innerHTML = '';
                selectedTile = null;
                
                score += 10;
                remainingPairs--;
                updateUI();
                
                if (remainingPairs === 0) {
                    endGame(true);
                } else if (!hasPlayablePair()) {
                    // Auto shuffle if stuck
                    if (!shuffleBoard()) {
                        endGame(false); // No possible matches even after shuffle (rare unless shuffles = 0 and blocked)
                    }
                }
            }, 300); // 300ms animation
            
        } else {
            // Mismatch
            selectedTile.el.classList.add('error');
            currentEl.classList.add('error');
            setTimeout(() => {
                selectedTile.el.classList.remove('selected', 'error');
                currentEl.classList.remove('selected', 'error');
                selectedTile = null;
            }, 400);
        }
    } else {
        selectedTile = { r, c, el: currentEl };
        
        // Remove hint pulses if any
        document.querySelectorAll('.hint-target').forEach(el => el.classList.remove('hint-target'));
    }
}

function checkLine(start, end) {
    if (start.r !== end.r && start.c !== end.c) return false;
    if (start.r === end.r) {
        const minC = Math.min(start.c, end.c);
        const maxC = Math.max(start.c, end.c);
        for (let c = minC + 1; c < maxC; c++) {
            if (grid[start.r][c] !== null) return false;
        }
        return true;
    } else {
        const minR = Math.min(start.r, end.r);
        const maxR = Math.max(start.r, end.r);
        for (let r = minR + 1; r < maxR; r++) {
            if (grid[r][start.c] !== null) return false;
        }
        return true;
    }
}

function findPath(start, end) {
    if (start.r === end.r && start.c === end.c) return null;
    if (grid[start.r][start.c] !== grid[end.r][end.c]) return null;

    // 0 turns
    if (checkLine(start, end)) {
        return [start, end];
    }

    // 1 turn
    if (grid[start.r][end.c] === null && checkLine(start, {r: start.r, c: end.c}) && checkLine({r: start.r, c: end.c}, end)) {
        return [start, {r: start.r, c: end.c}, end];
    }
    if (grid[end.r][start.c] === null && checkLine(start, {r: end.r, c: start.c}) && checkLine({r: end.r, c: start.c}, end)) {
        return [start, {r: end.r, c: start.c}, end];
    }

    // 2 turns
    // Horizontal first
    for (let dir = -1; dir <= 1; dir += 2) {
        let c = start.c + dir;
        while (c >= 0 && c < COLS && grid[start.r][c] === null) {
            if (grid[end.r][c] === null && checkLine({r: start.r, c: c}, {r: end.r, c: c}) && checkLine({r: end.r, c: c}, end)) {
                return [start, {r: start.r, c: c}, {r: end.r, c: c}, end];
            }
            c += dir;
        }
    }
    // Vertical first
    for (let dir = -1; dir <= 1; dir += 2) {
        let r = start.r + dir;
        while (r >= 0 && r < ROWS && grid[r][start.c] === null) {
            if (grid[r][end.c] === null && checkLine({r: r, c: start.c}, {r: r, c: end.c}) && checkLine({r: r, c: end.c}, end)) {
                return [start, {r: r, c: start.c}, {r: r, c: end.c}, end];
            }
            r += dir;
        }
    }

    return null;
}

function getPixelCoord(r, c) {
    const style = getComputedStyle(document.body);
    const tileSize = parseInt(style.getPropertyValue('--tile-size')) || 50;
    const gap = parseInt(style.getPropertyValue('--tile-gap')) || 6;
    
    // Board has padding: calc(var(--tile-size) + var(--tile-gap))
    const padding = tileSize + gap;
    
    // Cell 1,1 top-left is at (padding, padding)
    // Offset by c-1 cols and r-1 rows
    const x = padding + (c - 1) * (tileSize + gap) + tileSize / 2;
    const y = padding + (r - 1) * (tileSize + gap) + tileSize / 2;
    
    return {x, y};
}

function drawPath(path) {
    svgPaths.innerHTML = '';
    
    let d = '';
    path.forEach((pt, idx) => {
        const {x, y} = getPixelCoord(pt.r, pt.c);
        if (idx === 0) d += `M ${x} ${y} `;
        else d += `L ${x} ${y} `;
    });
    
    const pathEl = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    pathEl.setAttribute('d', d);
    pathEl.setAttribute('class', 'connection-path');
    
    // Need exact board dimensions for SVG viewbox
    const style = getComputedStyle(document.body);
    const tileSize = parseInt(style.getPropertyValue('--tile-size')) || 50;
    const gap = parseInt(style.getPropertyValue('--tile-gap')) || 6;
    const padding = tileSize + gap;
    
    const width = C * tileSize + (C - 1) * gap + 2 * padding;
    const height = R * tileSize + (R - 1) * gap + 2 * padding;
    
    svgPaths.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svgPaths.appendChild(pathEl);
}

function hasPlayablePair() {
    for (let r1 = 1; r1 <= R; r1++) {
        for (let c1 = 1; c1 <= C; c1++) {
            if (!grid[r1][c1]) continue;
            
            for (let r2 = 1; r2 <= R; r2++) {
                for (let c2 = 1; c2 <= C; c2++) {
                    if (!grid[r2][c2] || (r1 === r2 && c1 === c2)) continue;
                    
                    if (grid[r1][c1] === grid[r2][c2] && findPath({r: r1, c: c1}, {r: r2, c: c2})) {
                        return { p1: {r: r1, c: c1}, p2: {r: r2, c: c2} };
                    }
                }
            }
        }
    }
    return null;
}

function useHint() {
    if (!isPlaying || hints <= 0) return;
    
    const pair = hasPlayablePair();
    if (pair) {
        document.querySelectorAll('.hint-target').forEach(el => el.classList.remove('hint-target'));
        const el1 = elementsMap.get(`${pair.p1.r}_${pair.p1.c}`);
        const el2 = elementsMap.get(`${pair.p2.r}_${pair.p2.c}`);
        el1.classList.add('hint-target');
        el2.classList.add('hint-target');
        hints--;
        updateUI();
    }
}

function shuffleArrayOnly() {
    let items = [];
    for (let r = 1; r <= R; r++) {
        for (let c = 1; c <= C; c++) {
            if (grid[r][c]) items.push(grid[r][c]);
        }
    }
    
    let attempts = 0;
    while (attempts < 100) {
        // shuffle
        for (let i = items.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [items[i], items[j]] = [items[j], items[i]];
        }
        
        let idx = 0;
        for (let r = 1; r <= R; r++) {
            for (let c = 1; c <= C; c++) {
                if (grid[r][c]) grid[r][c] = items[idx++];
            }
        }
        
        if (hasPlayablePair()) return true;
        attempts++;
    }
    return false;
}

function shuffleBoard() {
    if (!shuffleArrayOnly()) return false;
    
    // update dom elements
    for (let r = 1; r <= R; r++) {
        for (let c = 1; c <= C; c++) {
            const el = elementsMap.get(`${r}_${c}`);
            if (grid[r][c]) {
                el.textContent = grid[r][c];
                el.classList.remove('empty', 'selected', 'error', 'hint-target');
            }
        }
    }
    selectedTile = null;
    return true;
}

function updateUI() {
    scoreEl.textContent = score;
    timeEl.textContent = timeLeft;
    hintCountEl.textContent = hints;
    shuffleCountEl.textContent = shuffles;
    
    if (timeLeft <= 10) timeEl.classList.add('warning');
    else timeEl.classList.remove('warning');
}

function startTimer() {
    timerInterval = setInterval(() => {
        timeLeft--;
        updateUI();
        if (timeLeft <= 0) {
            endGame(false);
        }
    }, 1000);
}

function endGame(win) {
    isPlaying = false;
    clearInterval(timerInterval);
    
    if (win) {
        document.getElementById('win-score').textContent = score;
        showScreen('win');
    } else {
        document.getElementById('final-score').textContent = score;
        showScreen('gameOver');
    }
}

// Add keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (!isPlaying) return;
    if (e.key === 'h' || e.key === 'H') {
        useHint();
    } else if (e.key === 's' || e.key === 'S') {
        document.getElementById('btn-shuffle').click();
    } else if (e.key === 'Escape') {
        document.getElementById('btn-pause').click();
    }
});
