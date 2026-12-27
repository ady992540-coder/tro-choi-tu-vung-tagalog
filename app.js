/* Trò chơi từ vựng Tagalog — HTML/CSS/JS thuần, dữ liệu từ data.json */
(function () {
  "use strict";

  var STORE_KEY = "tagalog_learned_v1";
  var PAIRS_PER_ROUND = 6;

  var state = {
    data: null,
    group: "all",
    mode: "vi_tl",
    cards: [],
    first: null,
    lock: false,
    score: 0,
    streak: 0,
    matched: 0,
    seconds: 0,
    timerId: null,
    learned: {},
    cursor: 0,
    deck: []
  };

  var el = {
    groupSelect: document.getElementById("groupSelect"),
    modeBtns: Array.prototype.slice.call(document.querySelectorAll(".mode-btn")),
    newRoundBtn: document.getElementById("newRoundBtn"),
    nextRoundBtn: document.getElementById("nextRoundBtn"),
    resetBtn: document.getElementById("resetBtn"),
    board: document.getElementById("board"),
    winPanel: document.getElementById("winPanel"),
    winText: document.getElementById("winText"),
    hint: document.getElementById("hint"),
    statScore: document.getElementById("statScore"),
    statMatched: document.getElementById("statMatched"),
    statStreak: document.getElementById("statStreak"),
    statTime: document.getElementById("statTime"),
    progressFill: document.getElementById("progressFill"),
    progressText: document.getElementById("progressText")
  };

  function loadLearned() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      var map = {};
      for (var i = 0; i < arr.length; i++) map[arr[i]] = true;
      return map;
    } catch (e) {
      return {};
    }
  }

  function saveLearned() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(Object.keys(state.learned)));
    } catch (e) { /* bỏ qua nếu trình duyệt chặn localStorage */ }
  }

  function learnedCount() {
    return Object.keys(state.learned).length;
  }

  function formatTime(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }

  function updateProgress() {
    var total = state.data ? state.data.tu.length : 95;
    var n = learnedCount();
    el.progressText.textContent = "Đã học " + n + " / " + total + " từ";
    var pct = total ? Math.round((n / total) * 100) : 0;
    el.progressFill.style.width = pct + "%";
  }

  function updateStats() {
    el.statScore.textContent = String(state.score);
    el.statMatched.textContent = String(state.matched);
    el.statStreak.textContent = String(state.streak);
    el.statTime.textContent = formatTime(state.seconds);
  }

  function startTimer() {
    if (state.timerId) return;
    state.timerId = setInterval(function () {
      state.seconds += 1;
      el.statTime.textContent = formatTime(state.seconds);
    }, 1000);
  }

  function stopTimer() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }

  function itemsForCurrentGroup() {
    if (!state.data) return [];
    if (state.group === "all") return state.data.tu.slice();
    var gid = Number(state.group);
    return state.data.tu.filter(function (it) { return it.nhom === gid; });
  }

  function pickPairs() {
    var pool = itemsForCurrentGroup();
    if (!pool.length) return [];

    // Xáo lại bộ bài khi dùng hết.
    if (!state.deck.length || state.cursor >= state.deck.length) {
      state.deck = shuffle(pool.map(function (it) { return it.id; }));
      state.cursor = 0;
    }

    var byId = {};
    for (var i = 0; i < pool.length; i++) byId[pool[i].id] = pool[i];

    var picked = [];
    var guard = 0;
    while (picked.length < PAIRS_PER_ROUND && guard < state.deck.length * 3) {
      if (state.cursor >= state.deck.length) {
        state.deck = shuffle(pool.map(function (it) { return it.id; }));
        state.cursor = 0;
      }
      var id = state.deck[state.cursor];
      state.cursor += 1;
      guard += 1;
      if (byId[id] && picked.indexOf(id) === -1) picked.push(id);
    }
    return picked.map(function (id) { return byId[id]; });
  }

  function makeCards(pairs) {
    var cards = [];
    pairs.forEach(function (item) {
      if (state.mode === "vi_tl") {
        cards.push({ key: item.id + "-vi", itemId: item.id, kind: "vi", text: item.vi, tag: "VIỆT" });
        cards.push({ key: item.id + "-tl", itemId: item.id, kind: "tl", text: item.tl, tag: "TAGALOG" });
      } else {
        cards.push({ key: item.id + "-tl", itemId: item.id, kind: "tl", text: item.tl, tag: "TAGALOG" });
        cards.push({ key: item.id + "-ndef", itemId: item.id, kind: "ndef", text: item.dinh_nghia, tag: "GIẢI THÍCH" });
      }
    });
    return shuffle(cards);
  }

  function cardClass(c) {
    var cls = "card";
    if (c.kind === "vi") cls += " vi";
    if (c.kind === "tl") cls += " tl";
    if (c.kind === "ndef") cls += " ndef";
    return cls;
  }

  function renderBoard() {
    el.board.innerHTML = "";
    state.cards.forEach(function (c) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = cardClass(c) + " back";
      btn.setAttribute("data-key", c.key);
      btn.setAttribute("data-item", String(c.itemId));

      var tag = document.createElement("span");
      tag.className = "tag " + (c.kind === "vi" ? "vi" : c.kind === "tl" ? "tl" : "def");
      tag.textContent = c.tag;

      var text = document.createElement("span");
      text.className = "text" + (c.kind === "tl" ? " tl-word" : c.kind === "ndef" ? " def-text" : "");
      text.textContent = "?";

      btn.appendChild(tag);
      btn.appendChild(text);
      btn.addEventListener("click", function () { onCardClick(btn, c); });
      el.board.appendChild(btn);
    });
  }

  function showCard(btn, c) {
    var text = btn.querySelector(".text");
    text.textContent = c.text;
    btn.classList.remove("back");
  }

  function hideCard(btn) {
    var text = btn.querySelector(".text");
    text.textContent = "?";
    btn.classList.add("back");
  }

  function onCardClick(btn, c) {
    if (state.lock) return;
    if (btn.classList.contains("matched")) return;
    if (state.first && state.first.key === c.key) return;

    startTimer();
    showCard(btn, c);

    if (!state.first) {
      state.first = { key: c.key, itemId: c.itemId, btn: btn };
      btn.classList.add("selected");
      el.hint.textContent = "🟡 Chọn thẻ tương ứng còn lại.";
      return;
    }

    var a = state.first;
    state.first = null;
    a.btn.classList.remove("selected");

    if (a.itemId === c.itemId) {
      // Đúng
      state.streak += 1;
      state.score += 10 + Math.min(state.streak - 1, 5) * 2;
      a.btn.classList.add("matched", "locked");
      btn.classList.add("matched", "locked");
      state.matched += 1;
      state.learned[c.itemId] = true;
      saveLearned();
      updateProgress();
      updateStats();

      var item = findItem(c.itemId);
      el.hint.textContent = "🟢 Đúng! " + (item ? item.tl + " = " + item.vi : "Ghép đúng");

      if (state.matched >= PAIRS_PER_ROUND) {
        finishRound();
      }
    } else {
      // Sai
      state.lock = true;
      state.streak = 0;
      state.score = Math.max(0, state.score - 2);
      a.btn.classList.add("wrong");
      btn.classList.add("wrong");
      el.hint.textContent = "🔴 Chưa đúng, thử lại nhé.";
      updateStats();
      setTimeout(function () {
        hideCard(a.btn);
        hideCard(btn);
        a.btn.classList.remove("wrong");
        btn.classList.remove("wrong");
        state.lock = false;
      }, 800);
    }
  }

  function findItem(id) {
    if (!state.data) return null;
    for (var i = 0; i < state.data.tu.length; i++) {
      if (state.data.tu[i].id === id) return state.data.tu[i];
    }
    return null;
  }

  function finishRound() {
    stopTimer();
    el.winPanel.classList.remove("hidden");
    el.winText.textContent =
      "Điểm: " + state.score + " · Thời gian: " + formatTime(state.seconds) +
      " · Đã học: " + learnedCount() + "/" + (state.data ? state.data.tu.length : 95) + " từ";
    el.hint.textContent = "🎉 Tuyệt vời! Bấm 'Ván tiếp' để chơi tiếp.";
  }

  function newRound() {
    stopTimer();
    state.seconds = 0;
    state.matched = 0;
    state.first = null;
    state.lock = false;
    el.winPanel.classList.add("hidden");
    el.hint.textContent = "Chọn 2 thẻ tương ứng. Ghép xong 6 cặp là thắng ván.";
    updateStats();

    var pairs = pickPairs();
    if (!pairs.length) {
      el.board.innerHTML = "";
      el.hint.textContent = "🔴 Không có dữ liệu cho nhóm này.";
      return;
    }
    state.cards = makeCards(pairs);
    renderBoard();
  }

  function fillGroups() {
    var sel = el.groupSelect;
    sel.innerHTML = "";
    var optAll = document.createElement("option");
    optAll.value = "all";
    optAll.textContent = "Tất cả (" + state.data.tu.length + " chủ đề)";
    sel.appendChild(optAll);
    state.data.nhom.forEach(function (g) {
      var opt = document.createElement("option");
      opt.value = String(g.id);
      opt.textContent = g.id + ". " + g.ten;
      sel.appendChild(opt);
    });
  }

  function bindEvents() {
    el.groupSelect.addEventListener("change", function () {
      state.group = el.groupSelect.value;
      state.deck = [];
      state.cursor = 0;
      newRound();
    });

    el.modeBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        state.mode = btn.getAttribute("data-mode");
        el.modeBtns.forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        newRound();
      });
    });

    el.newRoundBtn.addEventListener("click", function () {
      state.score = 0;
      state.streak = 0;
      newRound();
    });

    el.nextRoundBtn.addEventListener("click", function () {
      newRound();
    });

    el.resetBtn.addEventListener("click", function () {
      state.learned = {};
      saveLearned();
      updateProgress();
      el.hint.textContent = "🟡 Đã xóa tiến độ học.";
    });
  }

  function init() {
    state.learned = loadLearned();
    fetch("data.json")
      .then(function (r) { return r.json(); })
      .then(function (data) {
        state.data = data;
        fillGroups();
        bindEvents();
        updateProgress();
        updateStats();
        newRound();
      })
      .catch(function () {
        el.hint.textContent = "🔴 Không tải được data.json.";
      });
  }

  init();
})();
