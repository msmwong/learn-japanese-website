"use strict";
const $ = (s, el) => (el || document).querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem("learn-japanese-" + k)) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem("learn-japanese-" + k, JSON.stringify(v)); }
};
let AUDIO = {};
let currentAudio = null;
function speakFallback(text) {
  if (!("speechSynthesis" in window)) { alert("Speech is not supported in this browser."); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ja-JP"; u.rate = 0.85;
  const voice = speechSynthesis.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith("ja"));
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}
/* Lesson phrases, signs, vocab, kana and kana rows use pre-generated
   recordings of the same Japanese TTS voice as the voice warm-ups.
   data/audio.json (+ audio-2..7.json) maps exact text -> embedded base64 MP3 data URI
   (data:audio/mpeg;base64,...), so the static site needs no separate
   .mp3 files. Dictionary coverage is all 1,227 entries (1,296 recordings). Anything else —
   your own added words — falls back to the browser's Japanese voice. */
function speak(text) {
  const src = AUDIO[text];
  if (!src || !src.startsWith("data:audio/")) { speakFallback(text); return; }
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  if (currentAudio) { currentAudio.pause(); currentAudio.currentTime = 0; }
  currentAudio = new Audio(src);
  currentAudio.play().catch(() => speakFallback(text));
}
function touchStreak() {
  const today = new Date().toISOString().slice(0, 10);
  const days = store.get("study-days", []);
  if (!days.includes(today)) { days.push(today); store.set("study-days", days); }
  let streak = 0; const d = new Date();
  while (days.includes(d.toISOString().slice(0, 10))) { streak++; d.setDate(d.getDate() - 1); }
  return streak;
}
const HIRAGANA = "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん";
const KATAKANA = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン";
const SOUNDS = "a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa wo n".split(" ");

let DATA = null;
let DICT = [];
const allPhrases = () => DATA.lessons.flatMap(l => l.phrases.map(p => ({...p, lesson: l.title})));
const deck = () => [...DATA.vocab, ...store.get("custom-words", [])];

function renderStats() {
  const done = store.get("lessons-done", []);
  const known = Object.values(store.get("card-ratings", {})).filter(v => v === "know").length;
  $("#stats").innerHTML =
    `<span class="stat">📚 ${done.length}/${DATA.lessons.length} lessons</span>` +
    `<span class="stat">🃏 ${known} words known</span>` +
    `<span class="stat">🔥 ${touchStreak()}-day streak</span>`;
}
function phraseHTML(p) {
  return `<div class="phrase"><button class="speak" data-speak="${esc(p.jp)}" aria-label="Listen">🔊</button>
    <div><div class="jp" lang="ja">${esc(p.jp)}</div>
    <div class="romaji">${esc(p.romaji)}</div>
    <div class="en">${esc(p.en)}</div><div class="yue">${esc(p.yue)}</div></div></div>`;
}
function renderLessons() {
  const done = store.get("lessons-done", []);
  $("#lessons").innerHTML = DATA.lessons.map(l => `
    <article class="lesson">
      <h3>${l.icon} ${esc(l.title)} <span class="muted">${esc(l.subtitle)}</span>
      ${done.includes(l.id) ? '<span class="done">✓ done</span>' : ""}</h3>
      <p class="muted">${esc(l.intro)}</p>
      ${l.phrases.map(phraseHTML).join("")}
      <button class="btn" data-complete="${l.id}" ${done.includes(l.id) ? "disabled" : ""}>
        ${done.includes(l.id) ? "Lesson complete ✓" : "Mark lesson complete 完成"}</button>
    </article>`).join("");
  $("#signs").innerHTML = DATA.signs.map(s => `
    <div class="sign"><div class="kanji" lang="ja">${esc(s.kanji)}</div>
    <div class="romaji">${esc(s.reading)}</div><div>${esc(s.en)}</div>
    <div class="yue muted">${esc(s.yue)}</div>
    <button class="speak" data-speak="${esc(s.kanji)}" aria-label="Listen">🔊</button></div>`).join("");
}
/* Traditional gojūon （五十音） layout: 10 columns (vowel, k, s, t, n, h, m, y, r, w)
   × 5 rows (a, i, u, e, o). Each cell is [hiragana, katakana, romaji] or null for
   the obsolete yi/ye/wi/we sounds. ん/ン sits in the u-row w-column and を/ヲ in
   the o-row w-column, as on the printed chart. */
const GOJUON = [
  [["あ","ア","a"],["か","カ","ka"],["さ","サ","sa"],["た","タ","ta"],["な","ナ","na"],["は","ハ","ha"],["ま","マ","ma"],["や","ヤ","ya"],["ら","ラ","ra"],["わ","ワ","wa"]],
  [["い","イ","i"],["き","キ","ki"],["し","シ","shi"],["ち","チ","chi"],["に","ニ","ni"],["ひ","ヒ","hi"],["み","ミ","mi"],null,["り","リ","ri"],null],
  [["う","ウ","u"],["く","ク","ku"],["す","ス","su"],["つ","ツ","tsu"],["ぬ","ヌ","nu"],["ふ","フ","fu"],["む","ム","mu"],["ゆ","ユ","yu"],["る","ル","ru"],["ん","ン","n"]],
  [["え","エ","e"],["け","ケ","ke"],["せ","セ","se"],["て","テ","te"],["ね","ネ","ne"],["へ","ヘ","he"],["め","メ","me"],null,["れ","レ","re"],null],
  [["お","オ","o"],["こ","コ","ko"],["そ","ソ","so"],["と","ト","to"],["の","ノ","no"],["ほ","ホ","ho"],["も","モ","mo"],["よ","ヨ","yo"],["ろ","ロ","ro"],["を","ヲ","o"]]
];
function renderKana() {
  const build = script => GOJUON.flatMap(row => row.map(cell => {
    if (!cell) return `<div class="kana blank" aria-hidden="true"></div>`;
    const kana = cell[script], romaji = cell[2];
    return `<button type="button" class="kana" data-kana="${kana}" role="gridcell" aria-label="${kana}, ${romaji} — tap to hear"><span lang="ja">${kana}</span><small class="romaji">${romaji}</small></button>`;
  })).join("");
  $("#hiragana").innerHTML = build(0);
  $("#katakana").innerHTML = build(1);
  const rows = [["あいうえお","vowels"],["かきくけこ","k"],["さしすせそ","s"],["たちつてと","t"],
    ["なにぬねの","n"],["はひふへほ","h"],["まみむめも","m"],["やゆよ","y"],["らりるれろ","r"],["わをん","w"]];
  $("#kanaRows").innerHTML = rows.map(([row, label]) =>
    `<button type="button" class="btn" data-speak="${row}" aria-label="Hear the ${label} row">🔊 <span lang="ja">${row}</span></button>`).join(" ");
}
/* Flashcards */
let currentCard = null, flipped = false;
function pickCard() {
  const ratings = store.get("card-ratings", {});
  const pool = deck().flatMap(w => ratings[w.jp] === "know" ? [w] : [w, w, w]);
  currentCard = pool[Math.floor(Math.random() * pool.length)];
  flipped = false; renderCard();
}
function renderCard() {
  if (!currentCard) return;
  $("#flashcard").innerHTML = `<div class="card" id="fc">
    <div class="front" lang="ja">${esc(currentCard.jp)}</div>
    ${flipped ? `<div class="romaji">${esc(currentCard.romaji)}</div>
      <div class="back">${esc(currentCard.en)}</div>
      <div class="muted">${esc(currentCard.yue || "")}</div>`
      : `<div class="muted">Tap to flip 撳嚟睇答案</div>`}
    </div>`;
  $("#fc").addEventListener("click", () => { flipped = !flipped; renderCard(); });
  const ratings = store.get("card-ratings", {});
  const known = deck().filter(w => ratings[w.jp] === "know").length;
  $("#deckInfo").textContent = `Deck: ${deck().length} words · ${known} known · ${deck().length - known} still learning`;
}
function rate(v) {
  const ratings = store.get("card-ratings", {});
  ratings[currentCard.jp] = v; store.set("card-ratings", ratings);
  touchStreak(); renderStats(); pickCard();
}
/* Export / import custom words as JSON, so the deck can move between
   browsers/devices (localStorage does not sync). Export shape:
   { version, exportedAt, words: [{ japanese, romaji, meaning }] }.
   Import accepts that shape, a bare array, and the internal
   { jp, romaji, en } field names. */
const wordKey = w => String(w.jp || "").trim() + "\u0000" + String(w.romaji || "").trim().toLowerCase();
function normalizeImportedWord(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const japanese = raw.japanese ?? raw.jp;
  const romaji = raw.romaji ?? "";
  const meaning = raw.meaning ?? raw.en ?? raw.english;
  if (typeof japanese !== "string" || typeof romaji !== "string" || typeof meaning !== "string") return null;
  const word = { jp: japanese.trim(), romaji: romaji.trim(), en: meaning.trim(), yue: typeof raw.yue === "string" ? raw.yue.trim() : "" };
  if (!word.jp || !word.en) return null;
  return word;
}
function parseWordsImport(text) {
  const data = JSON.parse(text);
  const list = Array.isArray(data) ? data : (data && Array.isArray(data.words) ? data.words : null);
  if (!list) throw new Error("Expected a JSON array or an object with a words array.");
  return list;
}
function mergeImportedWords(existing, imported) {
  const words = [...existing];
  const seen = new Set(words.map(wordKey));
  let added = 0, skipped = 0;
  for (const raw of imported) {
    const word = normalizeImportedWord(raw);
    if (!word || seen.has(wordKey(word))) { skipped++; continue; }
    seen.add(wordKey(word));
    words.push(word);
    added++;
  }
  return { words, added, skipped };
}
function exportWords() {
  const payload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    words: store.get("custom-words", []).map(w => ({
      japanese: w.jp, romaji: w.romaji || "", meaning: w.en
    }))
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "learn-japanese-my-words.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  $("#importStatus").textContent =
    `Exported ${payload.words.length} word(s) to learn-japanese-my-words.json. 已匯出 ${payload.words.length} 個生字。`;
}
async function importWords(file) {
  const status = $("#importStatus");
  try {
    const list = parseWordsImport(await file.text());
    const { words, added, skipped } = mergeImportedWords(store.get("custom-words", []), list);
    store.set("custom-words", words);
    renderCustom(); pickCard();
    status.textContent =
      `Imported ${added} word(s), skipped ${skipped} (duplicates or invalid). 已匯入 ${added} 個，略過 ${skipped} 個。`;
  } catch (e) {
    status.textContent =
      "Could not import that file — please choose a valid words JSON file exported from this site. 匯入失敗，請揀返由呢個網站匯出嘅 JSON 檔案。";
  }
}
function renderCustom() {
  const words = store.get("custom-words", []);
  $("#customWords").innerHTML = words.length
    ? "<h4>Your words 你嘅生字</h4>" + words.map((w, i) =>
      `<div class="phrase"><button class="speak" data-speak="${esc(w.jp)}">🔊</button>
       <div><span class="jp" lang="ja">${esc(w.jp)}</span> <span class="romaji">${esc(w.romaji)}</span>
       — ${esc(w.en)} <button class="btn warn" data-del="${i}">Delete</button></div></div>`).join("")
    : `<p class="muted">No words added yet. 你未加生字。</p>`;
}
/* Quizzes */
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
let quiz = null;
function makeQuiz(kind) {
  let qs = [];
  if (kind === "vocab") {
    qs = shuffle(DATA.vocab).slice(0, 10).map(w => ({
      q: w.jp, sub: w.romaji, answer: w.en,
      choices: shuffle([w.en, ...shuffle(DATA.vocab.filter(x => x.en !== w.en)).slice(0, 3).map(x => x.en)])
    }));
  } else if (kind === "kana") {
    const idx = shuffle([...HIRAGANA].map((c, i) => i)).slice(0, 10);
    qs = idx.map(i => ({
      q: HIRAGANA[i] + " / " + KATAKANA[i], sub: "How is this read?", answer: SOUNDS[i],
      choices: shuffle([SOUNDS[i], ...shuffle(SOUNDS.filter((s, j) => j !== i)).slice(0, 3)])
    }));
  } else {
    const phrases = allPhrases();
    qs = shuffle(phrases).slice(0, 10).map(p => ({
      q: p.jp, sub: p.romaji, answer: p.en,
      choices: shuffle([p.en, ...shuffle(phrases.filter(x => x.en !== p.en)).slice(0, 3).map(x => x.en)])
    }));
  }
  quiz = { kind, qs, i: 0, score: 0 };
  renderQuiz();
}
function renderQuiz() {
  const el = $("#quiz");
  if (!quiz) { el.innerHTML = ""; return; }
  if (quiz.i >= quiz.qs.length) {
    const scores = store.get("quiz-scores", {});
    const best = Math.max(scores[quiz.kind] || 0, quiz.score);
    scores[quiz.kind] = best; store.set("quiz-scores", scores);
    touchStreak(); renderStats(); renderScores();
    el.innerHTML = `<div class="quiz-q"><div class="q">🎉 ${quiz.score} / ${quiz.qs.length}</div>
      <p>${quiz.score >= 8 ? "すごい！ Excellent!" : quiz.score >= 5 ? "いいね！ Good going — review the flashcards and retry." : "頑張って！ Keep going — flashcards will help."}</p>
      <button class="btn" id="quizAgain">Try again</button></div>`;
    $("#quizAgain").addEventListener("click", () => makeQuiz(quiz.kind));
    return;
  }
  const q = quiz.qs[quiz.i];
  el.innerHTML = `<div class="quiz-q">
    <div class="muted">Question ${quiz.i + 1} / ${quiz.qs.length} · Score ${quiz.score}</div>
    <div class="q" lang="ja">${esc(q.q)}</div><div class="romaji">${esc(q.sub)}</div>
    <div class="choices">${q.choices.map(c =>
      `<button class="choice" data-choice="${esc(c)}">${esc(c)}</button>`).join("")}</div>
    <p id="quizFeedback"></p></div>`;
  el.querySelectorAll(".choice").forEach(btn => btn.addEventListener("click", () => {
    const ok = btn.dataset.choice === q.answer;
    if (ok) quiz.score++;
    el.querySelectorAll(".choice").forEach(b => {
      b.disabled = true;
      if (b.dataset.choice === q.answer) b.classList.add("correct");
      else if (b === btn) b.classList.add("wrong");
    });
    $("#quizFeedback").innerHTML = (ok ? "✓ Correct! " : "✗ Answer: " + esc(q.answer) + " ") +
      `<button class="btn" id="quizNext">Next →</button>`;
    $("#quizNext").addEventListener("click", () => { quiz.i++; renderQuiz(); });
  }));
}
function renderScores() {
  const s = store.get("quiz-scores", {});
  const label = { vocab: "Vocabulary", kana: "Kana", phrase: "Phrases" };
  const parts = Object.keys(label).filter(k => s[k] != null).map(k => `${label[k]} best: ${s[k]}/10`);
  $("#quizScores").textContent = parts.length ? parts.join(" · ") : "No quiz scores yet — pick one above.";
}
function renderPhrasebook(filter) {
  const f = (filter || "").toLowerCase();
  const rows = allPhrases().filter(p => !f ||
    [p.jp, p.romaji, p.en, p.yue, p.lesson].join(" ").toLowerCase().includes(f));
  $("#phraseResults").innerHTML = rows.length
    ? rows.map(p => phraseHTML(p) + `<div class="muted" style="margin:-.3rem 0 .4rem 2.9rem">${esc(p.lesson)}</div>`).join("")
    : `<p class="muted">No phrases match “${esc(filter)}”.</p>`;
}
/* Dictionary: search by romaji (partial, macron-insensitive), kana, kanji,
   Chinese or English. Exact matches rank first, then prefix, then substring. */
const normRomaji = s => String(s || "").toLowerCase().normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
function dictScore(e, q, qn) {
  const romaji = normRomaji(e.romaji);
  if (qn && romaji === qn) return 0;
  if (e.japanese === q || e.kana === q) return 0;
  if (qn && romaji.startsWith(qn)) return 1;
  if (e.japanese.startsWith(q) || e.kana.startsWith(q)) return 1;
  if (qn && romaji.includes(qn)) return 2;
  if (e.japanese.includes(q) || e.kana.includes(q)) return 2;
  if (e.chinese.includes(q) || e.english.toLowerCase().includes(q.toLowerCase())) return 3;
  if (e.category.toLowerCase().includes(q.toLowerCase())) return 4;
  return -1;
}
function renderDictionary(query) {
  const q = (query || "").trim();
  const box = $("#dictResults"), count = $("#dictCount");
  if (!q) {
    count.textContent = DICT.length + " words in the dictionary 字典入面有 " + DICT.length + " 個詞";
    box.innerHTML = `<p class="muted">Start typing above — for example <strong>eki</strong>, <strong>えき</strong> or <strong>駅</strong>. 喺上面打字就得。</p>`;
    return;
  }
  const qn = normRomaji(q);
  const rows = DICT.map(e => ({ e, s: dictScore(e, q, qn) }))
    .filter(r => r.s >= 0)
    .sort((a, b) => a.s - b.s || a.e.romaji.length - b.e.romaji.length || a.e.romaji.localeCompare(b.e.romaji))
    .slice(0, 50);
  count.textContent = rows.length ? rows.length + " result(s) 搵到 " + rows.length + " 個" : "";
  box.innerHTML = rows.length ? rows.map(({ e }) => `
    <div class="dict-entry">
      <button class="speak" data-speak="${esc(AUDIO[e.japanese] ? e.japanese : (e.kana || e.japanese))}" aria-label="Listen">🔊</button>
      <div>
        <span class="jp" lang="ja">${esc(e.japanese)}</span>
        ${e.kana && e.kana !== e.japanese ? `<span class="kana-reading" lang="ja">${esc(e.kana)}</span>` : ""}
        <span class="romaji">${esc(e.romaji)}</span>
        <span class="dict-cat">${esc(e.category)}</span>
        <div class="dict-zh">${esc(e.chinese)}</div>
        <div class="dict-en">${esc(e.english)}</div>
      </div>
    </div>`).join("")
    : `<p class="muted">No match for “${esc(q)}” — try romaji (eki), kana （えき）, kanji （駅）, Chinese or English. 搵唔到，試下打羅馬字、假名、漢字、中文或者英文。</p>`;
}
async function init() {
  try {
    DATA = await (await fetch("data/content.json")).json();
  } catch (e) {
    document.querySelector("main").innerHTML =
      "<p>Could not load data/content.json. If you opened this file directly, serve it over HTTP instead: <code>python3 -m http.server</code></p>";
    return;
  }
  try {
    DICT = (await (await fetch("data/dictionary.json")).json()).entries || [];
  } catch (e) { DICT = []; }
  try {
    AUDIO = Object.assign({}, ...(await Promise.all(["data/audio.json","data/audio-2.json","data/audio-3.json","data/audio-4.json","data/audio-5.json","data/audio-6.json","data/audio-7.json"].map(async u => { try { return await (await fetch(u)).json(); } catch { return {}; } }))));
  } catch (e) { AUDIO = {}; }
  renderStats(); renderLessons(); renderKana(); pickCard(); renderCustom(); renderScores(); renderPhrasebook(""); renderDictionary("");
  $("#romajiToggle").addEventListener("change", e =>
    document.body.classList.toggle("hide-romaji", !e.target.checked));
  $("#tabs").addEventListener("click", e => {
    const btn = e.target.closest("[data-tab]"); if (!btn) return;
    document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("active", b === btn));
    document.querySelectorAll(".tab").forEach(t =>
      t.classList.toggle("active", t.id === "tab-" + btn.dataset.tab));
  });
  document.body.addEventListener("click", e => {
    const sp = e.target.closest("[data-speak]");
    if (sp) { speak(sp.dataset.speak); return; }
    const done = e.target.closest("[data-complete]");
    if (done) {
      const list = store.get("lessons-done", []);
      if (!list.includes(done.dataset.complete)) list.push(done.dataset.complete);
      store.set("lessons-done", list); touchStreak(); renderLessons(); renderStats(); return;
    }
    const kana = e.target.closest("[data-kana]");
    if (kana) { speak(kana.dataset.kana); return; }
    const ex = e.target.closest("[data-dict-example]");
    if (ex) { $("#dictSearch").value = ex.dataset.dictExample; renderDictionary(ex.dataset.dictExample); return; }
    const del = e.target.closest("[data-del]");
    if (del) {
      const words = store.get("custom-words", []);
      words.splice(Number(del.dataset.del), 1);
      store.set("custom-words", words); renderCustom(); pickCard();
      $("#addWordStatus").textContent = "Word deleted. 已刪除。";
    }
  });
  $("#btnKnow").addEventListener("click", () => rate("know"));
  $("#btnLearning").addEventListener("click", () => rate("learning"));
  $("#addWord").addEventListener("submit", e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const words = store.get("custom-words", []);
    const word = { jp: fd.get("jp").trim(), romaji: fd.get("romaji").trim(), en: fd.get("en").trim(), yue: "" };
    words.push(word);
    store.set("custom-words", words); e.target.reset(); renderCustom(); pickCard();
    $("#addWordStatus").textContent = `Added ${word.jp} to your flashcards. 已加入生字卡。`;
  });
  $("#btnExportWords").addEventListener("click", exportWords);
  $("#btnImportWords").addEventListener("click", () => $("#importWordsFile").click());
  $("#importWordsFile").addEventListener("change", e => {
    const file = e.target.files[0];
    e.target.value = "";
    if (file) importWords(file);
  });
  $("#quizPicker").addEventListener("click", e => {
    const btn = e.target.closest("[data-quiz]");
    if (btn) makeQuiz(btn.dataset.quiz);
  });
  $("#search").addEventListener("input", e => renderPhrasebook(e.target.value));
  $("#dictSearch").addEventListener("input", e => renderDictionary(e.target.value));
}
if (typeof document !== "undefined") init();
if (typeof module !== "undefined" && module.exports) {
  module.exports = { normalizeImportedWord, parseWordsImport, mergeImportedWords };
}
