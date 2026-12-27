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
    deck: [],
    sound: true,
    cau: []
  };

  var el = {
    groupSelect: document.getElementById("groupSelect"),
    modeBtns: Array.prototype.slice.call(document.querySelectorAll(".mode-btn")),
    newRoundBtn: document.getElementById("newRoundBtn"),
    nextRoundBtn: document.getElementById("nextRoundBtn"),
    resetBtn: document.getElementById("resetBtn"),
    soundBtn: document.getElementById("soundBtn"),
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

  /* ------------------------- Âm thanh (Web Audio) ------------------------- */
  var audioCtx = null;

  function getAudio() {
    try {
      if (!audioCtx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
      }
      if (audioCtx.state === "suspended") audioCtx.resume();
      return audioCtx;
    } catch (e) {
      return null;
    }
  }

  function tone(ctx, freq, start, dur, type, vol) {
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol || 0.18, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function playCorrect() {
    if (!state.sound) return;
    var ctx = getAudio();
    if (!ctx) return;
    var t = ctx.currentTime;
    tone(ctx, 660, t, 0.1, "sine", 0.2);
    tone(ctx, 880, t + 0.11, 0.16, "sine", 0.2);
  }

  function playWrong() {
    if (!state.sound) return;
    var ctx = getAudio();
    if (!ctx) return;
    var t = ctx.currentTime;
    tone(ctx, 220, t, 0.16, "square", 0.12);
    tone(ctx, 165, t + 0.14, 0.2, "square", 0.12);
  }

  function playWin() {
    if (!state.sound) return;
    var ctx = getAudio();
    if (!ctx) return;
    var t = ctx.currentTime;
    var notes = [523, 659, 784, 1047];
    for (var i = 0; i < notes.length; i++) {
      tone(ctx, notes[i], t + i * 0.12, 0.2, "triangle", 0.2);
    }
  }

  /* ------------------------- Lưu tiến độ ------------------------- */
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

  /* ------------------------- Dữ liệu / chọn cặp ------------------------- */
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

  function pairsPerRound() {
    return state.mode === "cau_ngu" ? 4 : PAIRS_PER_ROUND;
  }

  function itemsForCurrentGroup() {
    if (!state.data) return [];
    if (state.mode === "tan_suat") {
      return (state.data.tan_suat || []).map(function (w) {
        return { id: w.id, tl: w.tl, vi: w.vi };
      });
    }
    if (state.mode === "thanh_ngu") {
      return (state.data.thanh_ngu || []).map(function (w) {
        return { id: w.id, tl: w.tl, vi: w.vi };
      });
    }
    if (state.mode === "cau_ngu") {
      return (state.cau || []).map(function (c) {
        return { id: c[0], vi: c[1], tl: c[2] };
      });
    }
    var list = state.data.tu.slice();
    if (state.group !== "all") {
      var g = String(state.group);
      if (g.indexOf("t:") === 0) {
        var tid = Number(g.slice(2));
        list = list.filter(function (it) { return it.id === tid; });
      } else if (g.indexOf("g:") === 0) {
        var gid = Number(g.slice(2));
        list = list.filter(function (it) { return it.nhom === gid; });
      } else {
        var gid2 = Number(g);
        list = list.filter(function (it) { return it.nhom === gid2; });
      }
    }
    if (state.mode === "tl_dn_tn") {
      list = list.filter(function (it) {
        return (it.dong_nghia_tl && it.dong_nghia_tl.length) ||
               (it.trai_nghia_tl && it.trai_nghia_tl.length);
      });
    }
    if (state.mode === "tu_vung") {
      var words = [];
      list.forEach(function (it) {
        (it.tu_vung || []).forEach(function (w) {
          words.push({ id: w.id, tl: w.tl, vi: w.vi });
        });
      });
      return words;
    }
    return list;
  }

  function pickPairs() {
    var pool = itemsForCurrentGroup();
    if (!pool.length) return [];

    if (!state.deck.length || state.cursor >= state.deck.length) {
      state.deck = shuffle(pool.map(function (it) { return it.id; }));
      state.cursor = 0;
    }

    var byId = {};
    for (var i = 0; i < pool.length; i++) byId[pool[i].id] = pool[i];

    var picked = [];
    var guard = 0;
    while (picked.length < pairsPerRound() && guard < state.deck.length * 3) {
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
    pairs.forEach(function (item, idx) {
      if (state.mode === "vi_tl") {
        cards.push({ key: item.id + "-vi", itemId: item.id, kind: "vi", text: item.vi, tag: "VIỆT", pair: idx });
        cards.push({ key: item.id + "-tl", itemId: item.id, kind: "tl", text: item.tl, tag: "TAGALOG", pair: idx });
      } else if (state.mode === "tl_ndef") {
        cards.push({ key: item.id + "-tl", itemId: item.id, kind: "tl", text: item.tl, tag: "TAGALOG", pair: idx });
        cards.push({ key: item.id + "-ndef", itemId: item.id, kind: "ndef", text: item.dinh_nghia, tag: "GIẢI THÍCH", pair: idx });
      } else if (state.mode === "tu_vung" || state.mode === "tan_suat") {
        cards.push({ key: item.id + "-wvi", itemId: item.id, kind: "vvi", text: item.vi, tag: "NGHĨA VIỆT", pair: idx });
        cards.push({ key: item.id + "-wtl", itemId: item.id, kind: "vtl", text: item.tl, tag: "TAGALOG", pair: idx });
      } else if (state.mode === "thanh_ngu") {
        cards.push({ key: item.id + "-wvi", itemId: item.id, kind: "vvi", text: item.vi, tag: "NGHĨA VIỆT", pair: idx });
        cards.push({ key: item.id + "-wtl", itemId: item.id, kind: "vtl", text: item.tl, tag: "THÀNH NGỮ", pair: idx });
      } else if (state.mode === "cau_ngu") {
        cards.push({ key: item.id + "-svi", itemId: item.id, kind: "svi", text: item.vi, tag: "CÂU VIỆT", pair: idx });
        cards.push({ key: item.id + "-stl", itemId: item.id, kind: "stl", text: item.tl, tag: "CÂU TAGALOG", pair: idx });
      } else {
        // Chế độ 3: Tagalog ↔ Tagalog (đồng nghĩa / trái nghĩa)
        var syn = item.dong_nghia_tl || [];
        var ant = item.trai_nghia_tl || [];
        var opts = [];
        if (syn.length) {
          opts.push({ kind: "syn", text: syn[Math.floor(Math.random() * syn.length)], tag: "ĐỒNG NGHĨA" });
        }
        if (ant.length) {
          opts.push({ kind: "ant", text: ant[Math.floor(Math.random() * ant.length)], tag: "TRÁI NGHĨA" });
        }
        if (!opts.length) return;
        var pick = opts[Math.floor(Math.random() * opts.length)];
        cards.push({ key: item.id + "-tl", itemId: item.id, kind: "tl", text: item.tl, tag: "TAGALOG", pair: idx });
        cards.push({ key: item.id + "-" + pick.kind, itemId: item.id, kind: pick.kind, text: pick.text, tag: pick.tag, pair: idx });
      }
    });
    return shuffle(cards);
  }

  function cardClass(c) {
    var cls = "card";
    if (c.kind === "vi" || c.kind === "vvi" || c.kind === "svi") cls += " vi";
    else if (c.kind === "tl" || c.kind === "vtl" || c.kind === "stl") cls += " tl";
    else if (c.kind === "ndef") cls += " ndef";
    else if (c.kind === "syn") cls += " syn";
    else if (c.kind === "ant") cls += " ant";
    return cls;
  }

  function tagClass(kind) {
    if (kind === "vi" || kind === "vvi" || kind === "svi") return "vi";
    if (kind === "tl" || kind === "vtl" || kind === "stl") return "tl";
    if (kind === "ndef") return "def";
    if (kind === "syn") return "syn";
    if (kind === "ant") return "ant";
    return "def";
  }

  function textClass(kind) {
    if (kind === "svi") return "text sent-text";
    if (kind === "stl") return "text sent-text tl-word";
    if (kind === "tl" || kind === "vtl") return "text tl-word";
    if (kind === "ndef") return "text def-text";
    if (kind === "syn") return "text syn-word";
    if (kind === "ant") return "text ant-word";
    return "text";
  }

  function renderBoard() {
    el.board.innerHTML = "";
    state.cards.forEach(function (c) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = cardClass(c);
      btn.setAttribute("data-key", c.key);
      btn.setAttribute("data-item", String(c.itemId));

      var tag = document.createElement("span");
      tag.className = "tag " + tagClass(c.kind);
      tag.textContent = c.tag;

      var text = document.createElement("span");
      text.className = textClass(c.kind);
      text.textContent = c.text;

      btn.appendChild(tag);
      btn.appendChild(text);
      btn.addEventListener("click", function () { onCardClick(btn, c); });
      el.board.appendChild(btn);
    });
  }

  function onCardClick(btn, c) {
    if (state.lock) return;
    if (btn.classList.contains("matched")) return;
    if (state.first && state.first.key === c.key) return;

    getAudio();
    startTimer();

    if (!state.first) {
      state.first = { key: c.key, itemId: c.itemId, pair: c.pair, btn: btn, text: c.text, kind: c.kind };
      btn.classList.add("selected");
      el.hint.textContent = "🟡 Chọn thẻ tương ứng còn lại.";
      return;
    }

    var a = state.first;
    state.first = null;
    a.btn.classList.remove("selected");

    if (a.itemId === c.itemId) {
      state.streak += 1;
      state.score += 10 + Math.min(state.streak - 1, 5) * 2;
      a.btn.classList.add("matched", "locked", "pair-" + a.pair);
      btn.classList.add("matched", "locked", "pair-" + c.pair);
      state.matched += 1;
      if (c.itemId < 1000) state.learned[c.itemId] = true;
      saveLearned();
      updateProgress();
      updateStats();
      playCorrect();

      var item = findItem(c.itemId);
      if (state.mode === "tl_dn_tn" && item) {
        var loai = (c.kind === "syn" || a.kind === "syn") ? "đồng nghĩa" : "trái nghĩa";
        var tuKhac = c.kind === "tl" ? a.text : c.text;
        el.hint.textContent = "🟢 Đúng! " + item.tl + " – " + loai + ": " + tuKhac;
      } else {
        el.hint.textContent = "🟢 Đúng! " + (item ? item.tl + " = " + item.vi : "Ghép đúng");
      }

      if (state.matched >= pairsPerRound()) {
        finishRound();
      }
    } else {
      state.lock = true;
      state.streak = 0;
      state.score = Math.max(0, state.score - 2);
      a.btn.classList.add("wrong");
      btn.classList.add("wrong");
      el.hint.textContent = "🔴 Chưa đúng, thử lại nhé.";
      updateStats();
      playWrong();
      setTimeout(function () {
        a.btn.classList.remove("wrong");
        btn.classList.remove("wrong");
        state.lock = false;
      }, 800);
    }
  }

  function findItem(id) {
    if (!state.data) return null;
    for (var i = 0; i < state.data.tu.length; i++) {
      var t = state.data.tu[i];
      if (t.id === id) return t;
      var tv = t.tu_vung || [];
      for (var j = 0; j < tv.length; j++) {
        if (tv[j].id === id) return { tl: tv[j].tl, vi: tv[j].vi, is_word: true };
      }
    }
    var ts = state.data.tan_suat || [];
    for (var k = 0; k < ts.length; k++) {
      if (ts[k].id === id) return { tl: ts[k].tl, vi: ts[k].vi, is_word: true };
    }
    var tn = state.data.thanh_ngu || [];
    for (var m = 0; m < tn.length; m++) {
      if (tn[m].id === id) return { tl: tn[m].tl, vi: tn[m].vi, is_word: true };
    }
    var cau = state.cau || [];
    for (var n = 0; n < cau.length; n++) {
      if (cau[n][0] === id) return { tl: cau[n][2], vi: cau[n][1], is_word: true };
    }
    return null;
  }

  function finishRound() {
    stopTimer();
    playWin();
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
    el.hint.textContent = "Chọn 2 thẻ tương ứng. Ghép xong " + pairsPerRound() + " cặp là thắng ván.";
    updateStats();

    var pairs = pickPairs();
    if (!pairs.length) {
      el.board.innerHTML = "";
      el.hint.textContent = state.mode === "tu_vung"
        ? "🔴 Nhóm này chưa có từ vựng chi tiết (đang mở dần theo buổi)."
        : "🔴 Không có dữ liệu cho nhóm này.";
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
      var og = document.createElement("optgroup");
      og.label = g.id + ". " + g.ten;

      var optNhom = document.createElement("option");
      optNhom.value = "g:" + g.id;
      optNhom.textContent = "— Cả nhóm " + g.id + ": " + g.ten + " —";
      og.appendChild(optNhom);

      state.data.tu.forEach(function (t) {
        if (t.nhom !== g.id) return;
        var opt = document.createElement("option");
        opt.value = "t:" + t.id;
        opt.textContent = t.khoa + " " + t.vi + " · " + t.tl;
        og.appendChild(opt);
      });

      sel.appendChild(og);
    });
  }

  function updateSoundBtn() {
    if (!el.soundBtn) return;
    el.soundBtn.textContent = state.sound ? "🔊 Âm thanh: Bật" : "🔇 Âm thanh: Tắt";
    el.soundBtn.setAttribute("aria-pressed", state.sound ? "true" : "false");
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
        state.deck = [];
        state.cursor = 0;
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

    if (el.soundBtn) {
      el.soundBtn.addEventListener("click", function () {
        state.sound = !state.sound;
        updateSoundBtn();
        if (state.sound) playCorrect();
      });
    }
  }

  function init() {
    state.learned = loadLearned();
    Promise.all([
      fetch("data.json").then(function (r) { return r.json(); }),
      fetch("cau.json").then(function (r) { return r.json(); }).catch(function () { return { cau: [] }; })
    ])
      .then(function (res) {
        state.data = res[0];
        state.cau = (res[1] && res[1].cau) || [];
        fillGroups();
        bindEvents();
        updateSoundBtn();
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
