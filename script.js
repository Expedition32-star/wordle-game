/* ---------- 模拟 API ---------- */
async function fetchWordleData(dateString) {
  // 模拟延迟（假装在网络加载中）
  await new Promise(resolve => setTimeout(resolve, 500));

  // 模拟返回的数据
  const mockData = {
    "2025-10-17": "BIRTH",
    "2025-10-18": "DREAM",
    "2025-10-19": "LIGHT",
    "2025-10-20": "HEART",
  };

  // 如果找不到日期，默认返回 SMOKE
  const todayWord = mockData[dateString] || "SMOKE";

  return {
    date: dateString,
    solution: todayWord
  };
}


/* ---------- DOM 引用 ---------- */
const startScreen = document.getElementById("start-screen");
const gameScreen = document.getElementById("game-screen");
const startBtn = document.getElementById("startBtn");
const restartBtn = document.getElementById("restartBtn");
const boardEl = document.getElementById("board");
const keyboardEl = document.getElementById("keyboard");
const messageEl = document.getElementById("message");

/* ---------- 配置 ---------- */
const ANSWER = "SMOKE"; // 示例答案
const ROWS = 6;
const COLS = 5;

/* ---------- 状态 ---------- */
let boardState = Array.from({ length: ROWS }, () => Array(COLS).fill(""));
let currentRow = 0;
let currentCol = 0;
let isGameOver = false;

/* ---------- 事件绑定 ---------- */
startBtn.addEventListener("click", () => {
  startScreen.style.display = "none";
  gameScreen.style.display = "block";
  init();
});

restartBtn.addEventListener("click", () => window.location.reload());

/* ---------- 初始化 ---------- */
async function init() {
  // 获取当前日期（格式 yyyy-MM-dd）
  const today = new Date().toISOString().split("T")[0];
  
  // 模拟请求 API
  const data = await fetchWordleData(today);

  // 将答案改为从“API”取到的值
  window.ANSWER = data.solution.toUpperCase();

  buildBoard();
  buildKeyboard();
  attachEvents();
  showMessage(`今日挑战词加载完成！（${data.solution}）`);
}

/* ---------- 构造棋盘 ---------- */
/* 说明：改为直接在 #board 上生成 6*5 个 .tile 元素，便于配合 grid 布局 */
function buildBoard() {
  if (!boardEl) return;
  boardEl.innerHTML = ""; // 清空

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const tile = document.createElement("div");
      tile.className = "tile";
      tile.id = `tile-${r}-${c}`;
      // 初始内容为空
      tile.textContent = "";
      boardEl.appendChild(tile);
    }
  }

  // 调试：在控制台输出生成数量（方便验证）
  // console.log("buildBoard: tiles generated =", document.querySelectorAll("#board .tile").length);
}



/* ---------- 构造键盘 ---------- */
function buildKeyboard() {
  keyboardEl.innerHTML = "";
  const rows = [
    "QWERTYUIOP".split(""),
    "ASDFGHJKL".split(""),
    ["Enter", "Z", "X", "C", "V", "B", "N", "M", "Del"],
  ];

  rows.forEach((r) => {
    const rowWrap = document.createElement("div");
    rowWrap.className = "key-row";
    r.forEach((k) => {
      const btn = document.createElement("button");
      btn.className = "key";
      if (k === "Enter" || k === "Del") btn.classList.add("wide");
      btn.textContent = k;
      btn.dataset.key = k;
      btn.addEventListener("click", () => handleKey(k));
      rowWrap.appendChild(btn);
    });
    keyboardEl.appendChild(rowWrap);
  });
}

/* ---------- 事件绑定 ---------- */
function attachEvents() {
  window.addEventListener("keydown", (e) => {
    if (isGameOver) return;
    let key = e.key;
    if (key === "Backspace") key = "Del";
    if (key === "Enter") key = "Enter";
    handleKey(key);
  });
}

/* ---------- 提示信息 ---------- */
function showMessage(text, timeout = 2500) {
  messageEl.textContent = text;
  if (timeout > 0) {
    setTimeout(() => {
      if (messageEl.textContent === text) messageEl.textContent = "";
    }, timeout);
  }
}

/* ---------- 按键处理 ---------- */
function handleKey(key) {
  if (isGameOver) return;
  if (/^[a-zA-Z]$/.test(key)) {
    insertLetter(key.toUpperCase());
  } else if (key === "Del") {
    deleteLetter();
  } else if (key === "Enter") {
    submitGuess();
  }
}

/* ---------- 插入字母 ---------- */
function insertLetter(ch) {
  if (currentCol >= COLS) return;
  boardState[currentRow][currentCol] = ch;
  const tile = document.getElementById(`tile-${currentRow}-${currentCol}`);
  tile.textContent = ch;
  tile.classList.add("filled");
  currentCol++;
}

/* ---------- 删除字母 ---------- */
function deleteLetter() {
  if (currentCol <= 0) return;
  currentCol--;
  boardState[currentRow][currentCol] = "";
  const tile = document.getElementById(`tile-${currentRow}-${currentCol}`);
  tile.textContent = "";
  tile.classList.remove("filled");
}

/* ---------- 提交猜测 ---------- */
function submitGuess() {
  if (currentCol !== COLS) {
    showMessage("请填满 5 个字母后再提交");
    return;
  }

  const guess = boardState[currentRow].join("");
  const solution = ANSWER.toUpperCase();
  const resultStates = evaluateGuess(guess, solution);

  // 给当前行的每个格子上色
  for (let c = 0; c < COLS; c++) {
    const tile = document.getElementById(`tile-${currentRow}-${c}`);
    tile.classList.add(resultStates[c]);
  }

  // ✅ 放在循环外面！
  updateKeyboardColors(boardState[currentRow], resultStates);

  // 判断是否正确
  if (guess === solution) {
    showMessage("🎉 猜对了！你赢了！");
    isGameOver = true;
  } else {
    currentRow++;
    currentCol = 0;
    if (currentRow >= ROWS) {
      isGameOver = true;
      showMessage(`游戏结束，答案是：${solution}`);
    } else {
      showMessage("继续加油！");
    }
  }
}


/* ---------- 评估猜测 ---------- */
function evaluateGuess(guess, solution) {
  const res = Array(COLS).fill("absent");
  const solArr = solution.split("");
  const guessArr = guess.split("");

  for (let i = 0; i < COLS; i++) {
    if (guessArr[i] === solArr[i]) {
      res[i] = "correct";
      solArr[i] = null;
      guessArr[i] = null;
    }
  }

  for (let i = 0; i < COLS; i++) {
    if (guessArr[i] && solArr.includes(guessArr[i])) {
      res[i] = "present";
      solArr[solArr.indexOf(guessArr[i])] = null;
    }
  }

  return res;
}

/* ---------- 更新键盘颜色 ---------- */
function updateKeyState(letter, state) {
  const btn = Array.from(document.querySelectorAll("button.key"))
    .find(b => b.dataset.key === letter);
  if (!btn) return;
  const priority = { correct: 3, present: 2, absent: 1 };
  const prev = btn.dataset.state;
  if (!prev || priority[state] > (priority[prev] || 0)) {
    btn.dataset.state = state;
  }
}
/* ---------- 更新键盘颜色（修正版） ---------- */
function updateKeyboardColors(guess, states) {
  for (let i = 0; i < guess.length; i++) {
    const letter = guess[i];
    const state = states[i];

    const keyButton = document.querySelector(`.key[data-key="${letter}"]`);
    if (!keyButton) continue;

    // 颜色优先级：correct > present > absent
    const priority = { correct: 3, present: 2, absent: 1 };
    const prevState = keyButton.dataset.state;

    if (!prevState || priority[state] > (priority[prevState] || 0)) {
      keyButton.dataset.state = state;

      // 根据状态更新颜色
      if (state === "correct") {
        keyButton.style.backgroundColor = "#6aaa64"; // 绿色
        keyButton.style.color = "white";
      } else if (state === "present") {
        keyButton.style.backgroundColor = "#c9b458"; // 黄色
        keyButton.style.color = "white";
      } else if (state === "absent") {
        keyButton.style.backgroundColor = "#787c7e"; // 灰色
        keyButton.style.color = "white";
      }
    }
  }
}


/* ---------- 重置游戏 ---------- */
function resetGame() {
  boardEl.innerHTML = "";
  keyboardEl.innerHTML = "";
  init();
}
