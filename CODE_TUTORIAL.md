# 🐍 貪食蛇遊戲 - 代碼詳細教學

> 本文件適合初學 JavaScript 和遊戲開發的開發者，逐行解釋每個代碼的含義和用途。

## 📖 目錄
1. [全局設置](#全局設置)
2. [工具函數](#工具函數)
3. [遊戲機制](#遊戲機制)
4. [更新與繪製](#更新與繪製)
5. [代碼流程圖](#代碼流程圖)
6. [學習重點](#學習重點)

---

## 全局設置

```javascript
const GRID_SIZE = 30;
const board = document.getElementById('gameBoard');
let snake, direction, nextDirection, food, score, speed, gameInterval, isRunning;
```

### 📌 解釋

| 變量 | 類型 | 含義 | 初始值 |
|------|------|------|--------|
| `GRID_SIZE` | const | 遊戲棋盤的大小（30×30格） | 30 |
| `board` | HTMLElement | 指向 HTML 中 id="gameBoard" 的 `<div>` | DOM 元素 |
| `snake` | Array | 蛇的身體，每一段是 `{x, y}` 座標 | undefined（待初始化） |
| `direction` | Object | 蛇**當前**移動的方向，如 `{x: 1, y: 0}` 表示向右 | undefined |
| `nextDirection` | Object | 蛇**下一幀**即將移動的方向（緩存機制） | undefined |
| `food` | Object | 食物的座標 `{x, y}` | undefined |
| `score` | Number | 當前分數（吃掉幾個食物） | undefined |
| `speed` | Number | 遊戲更新的時間間隔（毫秒），數值越小遊戲越快 | undefined |
| `gameInterval` | Number/ID | `setInterval()` 返回的計時器 ID，用於控制遊戲迴圈 | undefined |
| `isRunning` | Boolean | 遊戲是否在運行（true = 運行中，false = 已暫停/結束） | undefined |

### 🤔 為什麼要有 `direction` 和 `nextDirection`？

試想一個場景：
- 蛇正在向右移動（`direction = {x: 1, y: 0}`）
- 玩家快速按下 3 個按鍵：↑ → ↓
- 但遊戲每 200ms 才更新一次

**如果只有 `direction`**：玩家的指令可能丟失
**有了 `nextDirection`**：
1. 玩家按 ↑ → `nextDirection` 更新為上
2. 玩家按 → → `nextDirection` 更新為右
3. 玩家按 ↓ → `nextDirection` 更新為下
4. 遊戲每幀執行時才將 `nextDirection` 套用到 `direction`

這樣就能捕捉到玩家最後按下的按鍵！

---

## 工具函數

### 1. 隨機生成食物位置

```javascript
function randomFood() {
  return {
    x: Math.floor(Math.random() * GRID_SIZE),
    y: Math.floor(Math.random() * GRID_SIZE),
  };
}
```

#### 🔍 逐行分析

| 代碼 | 含義 |
|------|------|
| `Math.random()` | 生成 0~1 之間的隨機小數 |
| `Math.random() * GRID_SIZE` | 乘以 30，得到 0~30 的小數 |
| `Math.floor(...)` | 向下取整，得到 0~29 的整數 |
| `return { x: ..., y: ... }` | 回傳一個對象，包含 x 和 y 座標 |

#### 例子
```javascript
randomFood() 
// 可能返回：{x: 5, y: 17}  或  {x: 28, y: 0}  或  {x: 14, y: 14}
```

---

### 2. 邊界環繞處理

```javascript
function wrapPosition({ x, y }) {
  if (x < 0) x = GRID_SIZE - 1;  // 向左超出邊界 → 出現在右邊
  if (x >= GRID_SIZE) x = 0;     // 向右超出邊界 → 出現在左邊
  if (y < 0) y = GRID_SIZE - 1;  // 向上超出邊界 → 出現在下面
  if (y >= GRID_SIZE) y = 0;     // 向下超出邊界 → 出現在上面
  return { x, y };
}
```

#### 🎮 實際效果

想像蛇在 30×30 的棋盤上：
```
向右移動到邊界：
座標 (29, 15) → 移動 → (30, 15) → 處理 → (0, 15) ✅

向上移動到邊界：
座標 (10, 0) → 移動 → (10, -1) → 處理 → (10, 29) ✅
```

#### ⚡ 語法解釋：`{x, y}` 是什麼？

這是 **ES6 解構賦值**（Destructuring）：
```javascript
// 傳統寫法
function wrapPosition(pos) {
  let x = pos.x;
  let y = pos.y;
}

// ES6 簡寫
function wrapPosition({ x, y }) {  // 直接解構
  // x 和 y 可以直接使用
}
```

---

### 3. 檢查自碰撞

```javascript
function isCollision({ x, y }) {
  return snake.some(seg => seg.x === x && seg.y === y);
}
```

#### 🔍 解釋

| 部分 | 含義 |
|------|------|
| `snake.some()` | 陣列方法，檢查是否**至少有一個**元素滿足條件 |
| `seg => seg.x === x && seg.y === y` | 箭頭函數：檢查該段蛇是否在座標 (x, y) |

#### 例子
```javascript
snake = [{x: 5, y: 5}, {x: 5, y: 4}, {x: 5, y: 3}];

isCollision({x: 5, y: 4})  // true ✓ (蛇的第二段在這裡)
isCollision({x: 10, y: 10}) // false ✗ (沒有蛇身在這裡)
```

---

### 4. 計算新蛇頭位置

```javascript
function moveSnake() {
  direction = { ...nextDirection };  // ⭐️ 重要：更新當前方向
  const head = snake[0];             // 取出蛇頭（陣列第一個元素）
  return wrapPosition({ 
    x: head.x + direction.x, 
    y: head.y + direction.y 
  });
}
```

#### 🔍 逐句分析

```javascript
direction = { ...nextDirection };
```
- `...nextDirection` 是**展開運算符**（Spread Operator）
- 作用：複製 `nextDirection` 的內容到新對象
- 為什麼要複製？防止對象引用問題

#### 移動原理
```javascript
蛇頭目前在 (5, 5)，方向 {x: 1, y: 0} (向右)

新位置 = {
  x: 5 + 1 = 6
  y: 5 + 0 = 5
}

所以蛇移動到 (6, 5) ✓
```

---

## 遊戲機制

### 1. 初始化棋盤

```javascript
function initBoard() {
  board.innerHTML = '';  // 清空 DOM
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      cell.dataset.x = x;
      cell.dataset.y = y;
      board.appendChild(cell);
    }
  }
}
```

#### 📌 做了什麼？

1. **清空棋盤**：`board.innerHTML = ''`
2. **雙層迴圈**：建立 30×30 = 900 個格子
3. **每個格子**：
   - `createElement('div')` → 創建 `<div>` 元素
   - `classList.add('cell')` → 添加 CSS 類別 `cell`
   - `dataset.x` 和 `dataset.y` → 儲存座標（自訂屬性）
   - `appendChild()` → 添加到棋盤

#### HTML 結果
```html
<div id="gameBoard">
  <div class="cell" data-x="0" data-y="0"></div>
  <div class="cell" data-x="1" data-y="0"></div>
  <div class="cell" data-x="2" data-y="0"></div>
  ...（共 900 個）
</div>
```

#### 🤔 為什麼用 `dataset`？

`dataset` 是 HTML5 的自訂屬性方式：
```javascript
// 設置
cell.dataset.x = 5;  // 變成 data-x="5" 的 HTML 屬性

// 取得
const x = cell.dataset.x;  // 得到 "5"
```

---

### 2. 處理吃食物邏輯

```javascript
function handleFood(head) {
  if (head.x === food.x && head.y === food.y) {
    score++;
    document.getElementById('score').textContent = `Score: ${score}`;
    food = randomFood();
    speed = Math.max(10, speed - 2);
    clearInterval(gameInterval);
    gameInterval = setInterval(gameLoop, speed);
    return true;
  }
  return false;
}
```

#### 📋 順序流程

| 步驟 | 代碼 | 含義 |
|------|------|------|
| 1️⃣ | `if (head.x === food.x && head.y === food.y)` | 檢查蛇頭是否與食物重疊 |
| 2️⃣ | `score++` | 分數加 1 |
| 3️⃣ | 更新 UI | 在頁面上顯示新分數 |
| 4️⃣ | `food = randomFood()` | 生成新食物 |
| 5️⃣ | `speed = Math.max(10, speed - 2)` | 加速：減少 2ms，但最快 10ms |
| 6️⃣ | 重設計時器 | 以新速度開始遊戲迴圈 |
| 7️⃣ | `return true` | 表示成功進食 |

#### ⚡ `Math.max()` 做什麼？

```javascript
Math.max(10, speed - 2)
```

這確保速度不會低於 10ms：
```javascript
如果 speed = 200，則新速度 = max(10, 198) = 198 ✓
如果 speed = 12，則新速度 = max(10, 10) = 10 ✓
如果 speed = 9，則... 這不會發生，因為最低就是 10
```

---

## 更新與繪製

### 1. 更新遊戲狀態

```javascript
function update() {
  const newHead = moveSnake();
  if (isCollision(newHead)) {
    clearInterval(gameInterval);
    isRunning = false;
    alert('Game Over');
    return;
  }
  snake.unshift(newHead);
  if (!handleFood(newHead)) snake.pop();
}
```

#### 🔄 執行流程

```
1️⃣ 計算新蛇頭位置
   newHead = moveSnake()
   例如：{x: 6, y: 5}

2️⃣ 檢查碰撞
   如果碰到自己 → 遊戲結束 ❌

3️⃣ 蛇頭向前移動
   snake.unshift(newHead)  // 在陣列前面插入
   
   例如：
   原本：[{x: 5, y: 5}, {x: 5, y: 4}, {x: 5, y: 3}]
   插入後：[{x: 6, y: 5}, {x: 5, y: 5}, {x: 5, y: 4}, {x: 5, y: 3}]

4️⃣ 檢查是否吃到食物
   if (!handleFood(newHead))  // 沒吃到
   snake.pop()                // 移除蛇尾（保持長度）
   
   如果吃到 → handleFood 返回 true，不執行 pop()，蛇變長
```

#### 📊 蛇的長度邏輯

```javascript
沒吃到食物：
[新頭, 舊段, 舊段, 舊段] → [新頭, 舊段, 舊段] （移除舊尾）
長度不變 ✓

吃到食物：
[新頭, 舊段, 舊段, 舊段] → [新頭, 舊段, 舊段, 舊段]
長度增加 1 ✓
```

---

### 2. 取得指定座標的格子

```javascript
function getCell(x, y) {
  return document.querySelector(`.cell[data-x="${x}"][data-y="${y}"]`);
}
```

#### 🔍 CSS 選擇器解析

```javascript
`.cell[data-x="${x}"][data-y="${y}"]`
```

這是 **attribute selector**（屬性選擇器）：
```css
.cell           /* 類別為 cell */
[data-x="5"]    /* 且 data-x 屬性等於 5 */
[data-y="3"]    /* 且 data-y 屬性等於 3 */
```

#### 例子
```javascript
getCell(5, 3)
// 查找的 HTML：<div class="cell" data-x="5" data-y="3"></div>
// 返回該 DOM 元素
```

---

### 3. 清空棋盤顯示

```javascript
function clearBoard() {
  document.querySelectorAll('.cell').forEach(c => c.classList.remove('snake', 'food'));
}
```

#### 🎨 做了什麼？

1. `querySelectorAll('.cell')` → 選中所有格子
2. `forEach(c => ...)` → 遍歷每個格子
3. `classList.remove('snake', 'food')` → 移除 CSS 類別

效果：所有藍色的蛇和紅色的食物都消失（回復為灰色）

---

### 4. 繪製食物

```javascript
function drawFood() {
  const cell = getCell(food.x, food.y);
  if (cell) {
    cell.classList.add('food');
  }
}
```

#### 🔍 邏輯

1. 根據食物座標找到對應的格子
2. `if (cell)` → 確保格子存在（防止 null 錯誤）
3. 添加 `food` 類別 → 變成紅色（CSS 中 `.food { background: red; }` ）

---

### 5. 繪製蛇身

```javascript
function drawSnake() {
  for (const segment of snake) {
    const cell = getCell(segment.x, segment.y);
    if (cell) {
      cell.classList.add('snake');
    }
  }
}
```

#### 📌 解釋

- `for (const segment of snake)` → 迴圈遍歷蛇的每一段
- 對每一段，找到對應的格子
- 添加 `snake` 類別 → 變成白色（CSS 中 `.snake { background: white; }` ）

---

### 6. 完整繪製流程

```javascript
function draw() {
  clearBoard();    // 1️⃣ 清空所有舊的蛇和食物
  drawFood();      // 2️⃣ 繪製食物
  drawSnake();     // 3️⃣ 繪製蛇
}
```

#### 🎬 為什麼要分開？

因為每次都要**完全重新渲染**：
```
遊戲迴圈 #1：清空 → 畫食物 → 畫蛇（位置 A）
遊戲迴圈 #2：清空 → 畫食物 → 畫蛇（位置 B）
遊戲迴圈 #3：清空 → 畫食物 → 畫蛇（位置 C）
...
```

這樣才能產生移動的動畫效果！

---

## 控制系統

### 1. 遊戲主迴圈

```javascript
function gameLoop() {
  if (!isRunning) return;
  update();
  draw();
}
```

#### 🔄 執行流程

```javascript
每 200ms 執行一次：
├─ 檢查遊戲是否還在運行
├─ 更新蛇的位置和狀態
└─ 重新繪製棋盤
```

#### 🤔 為什麼要 `if (!isRunning) return;`？

因為 `gameInterval` 通常不會自動停止，即使遊戲結束，定時器仍在運行。所以需要用 `isRunning` 旗標來控制。

---

### 2. 開始遊戲

```javascript
function startGame() {
  clearInterval(gameInterval);
  initBoard();
  snake = [{ x: 2, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 0 }];
  direction = { x: 1, y: 0 };
  nextDirection = { ...direction };
  food = randomFood();
  score = 0;
  speed = 200;
  isRunning = true;
  document.getElementById('score').textContent = `Score: ${score}`;
  gameInterval = setInterval(gameLoop, speed);
}
```

#### 📋 初始化步驟

| 步驟 | 代碼 | 含義 |
|------|------|------|
| 1️⃣ | `clearInterval(gameInterval)` | 停止上一次的遊戲迴圈 |
| 2️⃣ | `initBoard()` | 重新建立 900 個格子 |
| 3️⃣ | `snake = [...]` | 設置蛇的初始位置和長度 |
| 4️⃣ | `direction = { x: 1, y: 0 }` | 初始方向向右 |
| 5️⃣ | `nextDirection = { ...direction }` | 複製方向 |
| 6️⃣ | `food = randomFood()` | 生成隨機食物 |
| 7️⃣ | `score = 0` | 分數歸零 |
| 8️⃣ | `speed = 200` | 設置遊戲速度 |
| 9️⃣ | `isRunning = true` | 遊戲狀態 = 運行中 |
| 🔟 | 更新 UI | 在頁面顯示分數 |
| 1️⃣1️⃣ | `setInterval(gameLoop, speed)` | **啟動遊戲迴圈** |

#### 蛇的初始位置

```javascript
snake = [
  { x: 2, y: 0 },  // 蛇頭（最前面）
  { x: 1, y: 0 },  // 蛇身
  { x: 0, y: 0 }   // 蛇尾（最後面）
]

視覺上：[頭] [身] [尾] 向右排列，準備向右移動
```

---

### 3. 暫停 / 繼續

```javascript
function togglePause() {
  if (!isRunning) return;
  if (gameInterval) {
    clearInterval(gameInterval);
    gameInterval = null;
  } else {
    gameInterval = setInterval(gameLoop, speed);
  }
}
```

#### 🎮 邏輯

```javascript
第一次按 Pause：
  gameInterval 有值（指向計時器）
  → 執行 clearInterval()，停止遊戲迴圈
  → gameInterval = null

第二次按 Pause（繼續）：
  gameInterval 是 null
  → 重新啟動遊戲迴圈
  → gameInterval 重新獲得新的計時器 ID
```

#### ⚠️ 為什麼要檢查 `if (!isRunning)`？

如果遊戲已結束（`isRunning = false`），就無法暫停。只有運行中的遊戲才能暫停。

---

### 4. 鍵盤控制

```javascript
function handleKey(e) {
  const dirs = {
    ArrowUp:    { x: 0, y: -1 },
    ArrowDown:  { x: 0, y: 1 },
    ArrowLeft:  { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 },
  };
  const newDir = dirs[e.code];
  if (newDir && (newDir.x + direction.x !== 0 || newDir.y + direction.y !== 0)) {
    nextDirection = newDir;
  }
}
```

#### 📌 方向對應表

| 按鍵 | 代碼 | x | y | 含義 |
|------|------|---|---|------|
| ↑ | ArrowUp | 0 | -1 | 向上（y 減少） |
| ↓ | ArrowDown | 0 | 1 | 向下（y 增加） |
| ← | ArrowLeft | -1 | 0 | 向左（x 減少） |
| → | ArrowRight | 1 | 0 | 向右（x 增加） |

#### 🚫 防止 180° 掉頭

```javascript
if (newDir && (newDir.x + direction.x !== 0 || newDir.y + direction.y !== 0))
```

這是防止掉頭的邏輯，讓我分解：

```javascript
假設蛇現在向右：direction = {x: 1, y: 0}

玩家按 ←（左）：newDir = {x: -1, y: 0}
檢查：
  newDir.x + direction.x = -1 + 1 = 0
  newDir.y + direction.y = 0 + 0 = 0
  (0 !== 0 || 0 !== 0) = (false || false) = false
  → 不更新方向！❌ 忽略 ← 指令

玩家按 ↑（上）：newDir = {x: 0, y: -1}
檢查：
  newDir.x + direction.x = 0 + 1 = 1
  newDir.y + direction.y = -1 + 0 = -1
  (1 !== 0 || -1 !== 0) = (true || true) = true
  → 更新方向！✓ 蛇轉向上
```

**總結**：如果新方向和當前方向相反（和為 0），則忽略該按鍵。

---

## 初始化

```javascript
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('pauseBtn').addEventListener('click', togglePause);
window.addEventListener('keydown', handleKey);

initBoard();
```

#### 📌 做了什麼？

1. **事件監聽**
   - Start 按鈕被點擊 → 執行 `startGame()`
   - Pause 按鈕被點擊 → 執行 `togglePause()`
   - 任何按鍵按下 → 執行 `handleKey(e)`

2. **初始化**
   - 頁面載入時，先建立空棋盤（等待玩家按 Start）

---

## 代碼流程圖

```
頁面載入
   ↓
建立 900 個格子 (initBoard)
   ↓
等待玩家按 Start
   ↓
[開始遊戲] startGame()
   ├─ 初始化蛇、食物、分數
   └─ 啟動計時器 (gameInterval)
   ↓
[遊戲迴圈] 每 200ms 執行一次 (gameLoop)
   ├─ update()
   │  ├─ 計算新蛇頭位置 (moveSnake)
   │  ├─ 檢查碰撞 (isCollision)
   │  └─ 處理進食 (handleFood)
   ├─ draw()
   │  ├─ 清空舊的蛇和食物 (clearBoard)
   │  ├─ 繪製新食物 (drawFood)
   │  └─ 繪製新蛇 (drawSnake)
   └─ 返回上一行，持續執行
   ↓
[玩家按 Pause]
   └─ togglePause() → 暫停或繼續
   ↓
[蛇碰到自己]
   ├─ 停止計時器
   ├─ isRunning = false
   └─ alert('Game Over')
       ↓
    遊戲結束，等待玩家按 Start 重來
```

---

## 學習重點

### 🎯 核心概念

| 概念 | 解釋 |
|------|------|
| **狀態機制** | 用 Boolean (`isRunning`) 和 ID (`gameInterval`) 管理遊戲狀態 |
| **MVC 模式** | 分離數據（`snake`, `food`）和 UI（`draw()`） |
| **緩存機制** | `direction` 和 `nextDirection` 分開，避免輸入丟失 |
| **環繞邊界** | 用模運算（`GRID_SIZE - 1` 和 `0`）實現無邊界效果 |
| **碰撞檢測** | 用 `.some()` 遍歷陣列，檢查是否有匹配項 |
| **定時迴圈** | `setInterval()` 規律地觸發遊戲迴圈 |

### ⭐️ JavaScript 語法重點

| 語法 | 使用處 | 含義 |
|------|--------|------|
| **箭頭函數** | `e => ...` | 簡潔的函數寫法 |
| **解構賦值** | `{ x, y }` | 從對象中提取屬性 |
| **展開運算符** | `...nextDirection` | 複製對象或陣列 |
| **樣板字符串** | `` `Score: ${score}` `` | 插入變量的字符串 |
| **陣列方法** | `.some()`, `.forEach()`, `.unshift()`, `.pop()` | 操作陣列的常用方法 |
| **DOM 操作** | `.querySelector()`, `.classList` | 查找和修改 HTML 元素 |
| **事件監聽** | `.addEventListener()` | 監聽用戶操作 |

### 💡 常見問題

**Q: 為什麼遊戲速度會變快？**
A: 每吃一個食物，`speed` 減少 2ms：`speed = Math.max(10, speed - 2)` → 定時器更頻繁地執行

**Q: 蛇是怎麼伸長的？**
A: 正常情況下，蛇移動時 `unshift(新頭)` 再 `pop(舊尾)` 保持長度。吃到食物時只 `unshift()` 不 `pop()`，所以增長了。

**Q: 為什麼需要 `nextDirection`？**
A: 防止玩家快速按鍵時，某些按鍵被遊戲迴圈跳過。用 `nextDirection` 緩存最後按下的方向。

---

## 🚀 拓展學習方向

1. **加入難度選擇** → 不同初始速度
2. **記錄最高分** → 用 `localStorage` 儲存
3. **添加刻板道具** → 如減速、加分
4. **多人模式** → 觀察兩條蛇的交互
5. **優化效能** → 用 `requestAnimationFrame()` 代替 `setInterval()`
6. **音效** → 用 `Web Audio API`
7. **按鈕樣式** → 玩家按下方向鍵時改變外觀

---

## 🔧 實戰演練

### 練習 1：理解數據流

試著回答這些問題：

1. **當蛇吃到食物時，哪些變量會改變？**
   - 答案：`snake`, `food`, `score`, `speed`, `gameInterval`

2. **`direction` 和 `nextDirection` 何時相同？**
   - 答案：遊戲迴圈開始時，執行 `direction = { ...nextDirection }`

3. **如果移除 `wrapPosition()`，會發生什麼？**
   - 答案：蛇移出邊界時座標變成負數或超過 30，會出現在棋盤外消失

### 練習 2：修改遊戲

試著修改以下內容：

```javascript
// 修改 1：改變初始速度
// 原本
speed = 200;
// 改為
speed = 150;  // 遊戲會更快開始

// 修改 2：改變蛇的初始長度
// 原本
snake = [{ x: 2, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 0 }];
// 改為
snake = [
  { x: 4, y: 0 }, 
  { x: 3, y: 0 }, 
  { x: 2, y: 0 }, 
  { x: 1, y: 0 }, 
  { x: 0, y: 0 }
];  // 蛇的初始長度變為 5

// 修改 3：改變加速倍率
// 原本
speed = Math.max(10, speed - 2);
// 改為
speed = Math.max(50, speed - 5);  // 加速更快，但最低 50ms
```

---

## 📱 性能最佳化建議

### 1. 減少 DOM 查詢

```javascript
// 不好的做法：每次都查詢 DOM
function drawSnake() {
  for (const segment of snake) {
    const cell = document.querySelector(`.cell[data-x="${segment.x}"][data-y="${segment.y}"]`);
    cell.classList.add('snake');
  }
}

// 更好的做法：快取 DOM 節點
const cellCache = {};
function getCell(x, y) {
  const key = `${x},${y}`;
  if (!cellCache[key]) {
    cellCache[key] = document.querySelector(`.cell[data-x="${x}"][data-y="${y}"]`);
  }
  return cellCache[key];
}
```

### 2. 使用 `requestAnimationFrame`

```javascript
// 現在的做法：固定時間間隔
gameInterval = setInterval(gameLoop, speed);

// 更平滑的做法：使用瀏覽器幀率
let lastTime = 0;
function animatedGameLoop(currentTime) {
  if (currentTime - lastTime >= speed) {
    update();
    draw();
    lastTime = currentTime;
  }
  requestAnimationFrame(animatedGameLoop);
}
```

### 3. 批量更新 DOM

```javascript
// 不好：多次修改 DOM
function draw() {
  clearBoard();      // 修改 900 個元素
  drawFood();        // 修改 1 個元素
  drawSnake();       // 修改 N 個元素
}

// 更好：用 CSS 類別一次性修改
// HTML 中預先設置所有 data-x 和 data-y
// JS 中只修改類別，讓 CSS 處理視覺效果
```

---

## 🎨 CSS 進階

### 平滑動畫

```css
/* 添加過渡效果 */
.cell {
  background-color: #161616;
  transition: background-color 0.05s ease;
}

.snake {
  background-color: #fff;
  box-shadow: 0 0 4px rgba(255, 255, 255, 0.5);
}

.food {
  background-color: red;
  animation: pulse 0.5s infinite alternate;
}

@keyframes pulse {
  from {
    background-color: red;
    box-shadow: 0 0 0 0 rgba(255, 0, 0, 0.7);
  }
  to {
    background-color: #ff6666;
    box-shadow: 0 0 8px rgba(255, 0, 0, 0.7);
  }
}
```

---

## 🐛 常見 Bug 解決

### Bug 1：蛇穿過自己

**原因**：碰撞檢測在 `moveSnake()` 之後
**解決**：在移動前檢查

```javascript
// 錯誤
const newHead = moveSnake();
if (isCollision(newHead)) { /* 遊戲結束 */ }

// 正確
// 已經是這樣了！
```

### Bug 2：食物生成在蛇身上

**原因**：`randomFood()` 沒檢查蛇的位置
**解決**：

```javascript
function randomFood() {
  let pos;
  do {
    pos = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    };
  } while (isCollision(pos));  // 重複直到位置不在蛇身上
  return pos;
}
```

### Bug 3：快速轉向不反應

**原因**：`nextDirection` 緩存機制可能不夠
**解決**：已經用 `nextDirection` 解決了

---

## 🚀 進階功能實現

### 1. 分數儲存

```javascript
const HIGH_SCORE_KEY = 'snakeHighScore';

function loadHighScore() {
  return parseInt(localStorage.getItem(HIGH_SCORE_KEY)) || 0;
}

function saveHighScore() {
  if (score > loadHighScore()) {
    localStorage.setItem(HIGH_SCORE_KEY, score);
  }
}

// 遊戲結束時呼叫
function endGame() {
  isRunning = false;
  saveHighScore();
  alert(`Game Over! Score: ${score}`);
}
```

### 2. 遊戲難度

```javascript
const DIFFICULTIES = {
  easy: { speed: 300, name: 'Easy' },
  medium: { speed: 200, name: 'Medium' },
  hard: { speed: 100, name: 'Hard' }
};

let currentDifficulty = 'medium';

function startGame(difficulty = 'medium') {
  // ... 其他初始化
  speed = DIFFICULTIES[difficulty].speed;
  currentDifficulty = difficulty;
  // ... 啟動遊戲
}
```

### 3. 暫停功能增強

```javascript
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
```

---

## 📊 遊戲統計

追蹤遊戲數據：

```javascript
const STATS = {
  totalGames: 0,
  totalScore: 0,
  highScore: 0,
  averageScore: 0,
};

function recordGame() {
  STATS.totalGames++;
  STATS.totalScore += score;
  if (score > STATS.highScore) {
    STATS.highScore = score;
  }
  STATS.averageScore = Math.round(STATS.totalScore / STATS.totalGames);
  
  // 儲存到 localStorage
  localStorage.setItem('gameStats', JSON.stringify(STATS));
}

function loadStats() {
  const saved = localStorage.getItem('gameStats');
  if (saved) {
    Object.assign(STATS, JSON.parse(saved));
  }
}
```

---

**祝你學習愉快！🎮**
