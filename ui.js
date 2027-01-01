/* みんなでとんでたおせ — 画面の動き */
{
  const G = window.GAME;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const KEY = 'nawa-minna-battle-v1';

  let S = G.defaults();
  let sel = { who: -1, lv: 1, n: 0 };
  const NUMS = [10, 20, 30, 50, 100];
  let shownK = 0;

  const KEY2 = 'nawa-minna-battle-v2', NSLOT = 5;
  let D = { v: 2, cur: 0, slots: Array(NSLOT).fill(null) };
  const fix = x => x && x.v === 1 ? Object.assign(G.defaults(), x) : null;
  function fromData(j) {
    if (!j || j.v !== 2 || !Array.isArray(j.slots)) return null;
    return { v: 2, cur: Math.min(NSLOT - 1, Math.max(0, j.cur | 0)), slots: Array.from({ length: NSLOT }, (_, i) => fix(j.slots[i])) };
  }
  function loadAll() {
    try {
      const d = fromData(JSON.parse(localStorage.getItem(KEY2) || 'null'));
      if (d) return d;
      const old = fix(JSON.parse(localStorage.getItem(KEY) || 'null'));
      if (old) { const n = { v: 2, cur: 0, slots: Array(NSLOT).fill(null) }; n.slots[0] = old; return n; }
    } catch (e) { }
    return null;
  }
  const store = () => { try { localStorage.setItem(KEY2, JSON.stringify(D)); } catch (e) { } };
  const save = () => { S.saved = Date.now(); D.slots[D.cur] = S; store(); };
  // きろくには名前そのものを入れる（メンバー欄の並びがかわっても、ずれないように）
  const pOf = (x, e) => e.p != null ? e.p : (e.m >= 0 ? (x.members[e.m] || `${e.m + 1}ばん`) : '');
  const who = e => pOf(S, e) || 'みんな';
  const memberName = m => m < 0 ? 'みんな' : (S.members[m] || `${m + 1}ばん`);
  const pin = x => { if (x) x.log.forEach(e => { if (e.p == null) e.p = pOf(x, e); }); return x; };
  const dateStr = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()}`; };
  const timeStr = t => { const d = new Date(t); return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };

  /* ---------- たたかう ---------- */
  function drawArena(p) {
    const b = G.BOSSES[p.k % G.BOSSES.length];
    const round = Math.floor(p.k / G.BOSSES.length);
    $('arena').style.background = `linear-gradient(${b.sky[0]},${b.sky[1]})`;
    $('ground').style.background = b.ground;
    $('bossName').textContent = b.name + (round ? `（${round + 1}しゅうめ）` : '');
    $('say').textContent = b.say;
    $('hpNum').textContent = `HP ${G.fmt(p.left)} / ${G.fmt(p.max)}`;
    $('hpFill').style.width = (100 * p.left / p.max).toFixed(1) + '%';
    const bar = $('hpBar'); bar.setAttribute('aria-valuemax', p.max); bar.setAttribute('aria-valuenow', p.left);
    $('monster').innerHTML = G.bossSvg(p.k);
    $('bossno').textContent = `ボス ${p.k % G.BOSSES.length + 1} / ${G.BOSSES.length}`;
    drawBuddy(p.beaten.length);
  }
  function drawBuddy(n) {
    const s = G.mascotStage(n), next = G.MASCOT[s + 1];
    $('buddy').innerHTML = G.mascotSvg(s) + `<span>なかま：${G.MASCOT[s][0]}${next ? `<br>あと${next[1] - n}体でしんか` : ''}</span>`;
  }

  function fillSelects() {
    const who = $('who');
    $('whoWrap').hidden = !S.members.length;
    who.innerHTML = `<option value="-1">みんな</option>` + S.members.map((m, i) => `<option value="${i}">${esc(m)}</option>`).join('');
    if (sel.who >= S.members.length) sel.who = -1;
    who.value = String(sel.who);
    $('lv').innerHTML = G.LEVELS.map(l => `<button type="button" data-lv="${l}" aria-pressed="${l === sel.lv}" aria-label="レベル${l}">${l}</button>`).join('');
    $('nums').innerHTML = NUMS.map(n => `<button type="button" data-n="${n}" aria-pressed="false">${n}<small>回</small></button>`).join('');
  }

  const curN = () => Math.max(0, Math.min(9999, Math.floor(+$('num').value || 0)));
  function drawCalc() {
    const n = curN(), a = G.attackFor(n, sel.lv);
    $('calc').textContent = n ? `レベル${sel.lv} × ${n}回 ＝ ${G.fmt(a)}` : `レベル${sel.lv}・回数をえらんでね`;
    $('go').disabled = n <= 0;
    $('tapHelp').textContent = n ? `いま ${n}回` : 'とぶのを見ながらタップでかぞえる';
    $('lv').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.lv === sel.lv));
    $('nums').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === n));
  }

  function drawRecent() {
    const e = S.log[S.log.length - 1];
    $('last').innerHTML = e ? `<span>さっき：${esc(who(e))} レベル${e.lv} ${e.n}回 → ${G.fmt(e.a)}</span><button class="x" type="button" data-del="${e.t}">とりけす</button>`
      : '<span>レベルと回数をえらんで「こうげき！」を押そう。</span>';
  }
  function logLi(e) {
    return `<li><span>${timeStr(e.t)}　${esc(who(e))}：${e.w ? esc(e.w) : 'レベル' + e.lv} ${e.n}回 → <b>${G.fmt(e.a)}</b></span><button class="x" type="button" data-del="${e.t}">とりけす</button></li>`;
  }

  function attack() {
    const n = curN(), a = G.attackFor(n, sel.lv), r = { a };
    if (n <= 0) return;
    const before = G.progress(S);
    const t = Math.max(Date.now(), (S.log.length ? S.log[S.log.length - 1].t + 1 : 0));
    S.log.push({ t, m: sel.who, p: sel.who >= 0 ? S.members[sel.who] : '', lv: sel.lv, n, a });
    save();
    const p = G.progress(S);
    $('num').value = '';
    const m = $('monster');
    const pop = document.createElement('div'); pop.className = 'pop'; pop.textContent = r.a ? `-${G.fmt(r.a)}` : 'お休み'; m.appendChild(pop);
    setTimeout(() => pop.remove(), 1200);
    $('buddy').classList.remove('jump'); void $('buddy').offsetWidth; $('buddy').classList.add('jump');
    if (p.k > before.k) {
      $('hpFill').style.width = '0%'; $('hpNum').textContent = `HP 0 / ${G.fmt(before.max)}`;
      m.classList.remove('hit'); void m.offsetWidth; m.classList.add('gone');
      setTimeout(() => showWin(before.k, p), 900);
    } else {
      m.classList.remove('hit'); void m.offsetWidth; m.classList.add('hit');
      $('hpNum').textContent = `HP ${G.fmt(p.left)} / ${G.fmt(p.max)}`;
      $('hpFill').style.width = (100 * p.left / p.max).toFixed(1) + '%';
    }
    drawCalc(); drawRecent();
  }

  function showWin(k, p) {
    const b = G.BOSSES[k % G.BOSSES.length];
    const sBefore = G.mascotStage(p.beaten.length - (p.k - k)), sNow = G.mascotStage(p.beaten.length);
    $('winArt').innerHTML = sNow > sBefore ? G.mascotSvg(sNow) : G.bossSvg(k, { id: 'w' });
    const many = p.k - k;
    $('winTitle').textContent = many > 1 ? `ボスを${many}体たおした！` : `${b.name}をたおした！`;
    $('winText').textContent = sNow > sBefore ? `なかまが「${G.MASCOT[sNow][0]}」にしんかした！ みんなの力だね。` : (k % G.BOSSES.length === G.BOSSES.length - 1 ? 'ぜんぶのボスをたおした！ つぎは、もっと強くなった2しゅうめだ。' : 'みんなでとんだ力で、ボスをたおしたよ。');
    $('win').hidden = false; $('winNext').focus();
  }

  /* ---------- きろく ---------- */
  function drawLog() {
    const p = G.progress(S);
    $('fTotal').textContent = G.fmt(p.total);
    $('fJumps').textContent = G.fmt(p.jumps);
    $('fBeaten').textContent = p.beaten.length + '体';
    const n = Math.max(G.BOSSES.length, p.k + 1);
    $('gallery').innerHTML = Array.from({ length: n }, (_, k) => {
      const done = p.beaten.find(x => x.k === k), b = G.BOSSES[k % G.BOSSES.length];
      const round = Math.floor(k / G.BOSSES.length);
      return `<div class="g${done || k === p.k ? '' : ' locked'}">${G.bossSvg(k, { id: 'g' + k })}${done || k === p.k ? esc(b.name) + (round ? `（${round + 1}）` : '') : '？？？'}<small>${done ? dateStr(done.t) + ' にたおした' : k === p.k ? 'いまたたかっている' : 'まだ会っていない'}</small></div>`;
    }).join('');

    const today = new Date(); const rows = [];
    for (let i = 13; i >= 0; i--) { const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i); rows.push({ d, key: G.dayKey(d.getTime()), a: 0 }); }
    S.log.forEach(e => { const r = rows.find(x => x.key === G.dayKey(e.t)); if (r) r.a += e.a; });
    const mx = Math.max(1, ...rows.map(r => r.a));
    $('days').innerHTML = rows.map(r => `<div class="day"><span>${r.d.getMonth() + 1}/${r.d.getDate()}（${'日月火水木金土'[r.d.getDay()]}）</span><div><i style="width:${(100 * r.a / mx).toFixed(1)}%"></i></div><em>${G.fmt(r.a)}</em></div>`).join('');

    const gone = [...new Set(S.log.map(e => pOf(S, e)).filter(n => n && !S.members.includes(n)))];
    const ms = S.members.map(name => ({ name, key: name })).concat(gone.map(name => ({ name: name + '（いまのメンバーにいない）', key: name })), [{ name: 'みんな（まとめて）', key: '' }]);
    const stat = ms.map(m => { const es = S.log.filter(e => pOf(S, e) === m.key); return { name: m.name, n: es.reduce((s, e) => s + e.n, 0), a: es.reduce((s, e) => s + e.a, 0), lv: es.length ? Math.max(...es.map(e => e.lv)) : null, days: new Set(es.map(e => G.dayKey(e.t))).size }; }).filter((s, i) => i < S.members.length || s.n);
    $('memTable').innerHTML = `<thead><tr><th>なまえ</th><th>とんだ回数</th><th>攻撃力</th><th>いちばん高いレベル</th><th>とんだ日</th></tr></thead><tbody>` +
      (stat.length ? stat.map(s => `<tr><td>${esc(s.name)}</td><td class="n">${G.fmt(s.n)}</td><td class="n">${G.fmt(s.a)}</td><td class="n">${s.lv == null ? '' : 'レベル' + s.lv}</td><td class="n">${s.days}日</td></tr>`).join('') : '<tr><td colspan="5">せっていでメンバーを入れると、ここに出ます。</td></tr>') + '</tbody>';
    const all = S.log.slice().reverse().slice(0, 100);
    $('allLog').innerHTML = all.length ? all.map(logLi).join('') : '<li><span class="hint" style="margin:0">まだきろくがありません。</span></li>';
  }

  /* ---------- せってい ---------- */
  function drawSet() {
    $('sTeam').value = S.team;
    $('sMembers').value = S.members.join('\n');
    $('sSize').value = S.size;
    $('sStr').innerHTML = G.STR.map((s, i) => `<option value="${i}">${s[0]}</option>`).join('');
    $('sStr').value = String(S.str);
    drawHpList();
  }
  function drawHpList() {
    $('hpList').textContent = 'ボスのHP：' + G.BOSSES.map((b, k) => `${b.name} ${G.fmt(G.hp(k, S))}`).join('、') + '（強さや人数をかえると、いまのボスのHPもかわります）';
  }

  function drawTeam() { $('teamName').textContent = S.team || 'わたしたちのチーム'; }
  function drawAll() { drawTeam(); fillSelects(); const p = G.progress(S); shownK = p.k; drawArena(p); drawCalc(); drawRecent(); $('slotNow').textContent = `スロット${D.cur + 1}に自動でセーブしています。`; $('rsAsk').hidden = true; $('rs1').hidden = false; }

  /* ---------- セーブ ---------- */
  function drawSave() {
    $('slots').innerHTML = D.slots.map((x, i) => {
      const cur = i === D.cur;
      if (!x) return `<div class="slot empty"><div><h3>スロット${i + 1}</h3><p>からっぽ</p><div class="chips"><button class="btn" type="button" data-copy="${i}">ここにセーブ</button><button class="btn" type="button" data-new="${i}">あたらしく始める</button></div></div></div>`;
      const p = G.progress(x), b = G.BOSSES[p.k % G.BOSSES.length];
      return `<div class="slot${cur ? ' cur' : ''}"><div>${G.bossSvg(p.k, { id: 's' + i })}</div><div><h3>スロット${i + 1}${cur ? '（いまあそんでいる）' : ''}</h3>
        <p><b>${esc(x.team || 'わたしたちのチーム')}</b><br>${p.k + 1}体目 ${esc(b.name)}・攻撃力 ${G.fmt(p.total)}${x.saved ? '<br>さいごのセーブ ' + timeStr(x.saved) : ''}</p>
        <div class="chips">${cur ? '' : `<button class="btn red" type="button" data-load="${i}">つづきからあそぶ</button><button class="btn" type="button" data-over="${i}">ここにうわがき</button><button class="btn" type="button" data-sdel="${i}">消す</button>`}</div></div></div>`;
    }).join('');
  }
  const clone = x => JSON.parse(JSON.stringify(x));
  function slotAction(e) {
    const t = e.target.closest('button'); if (!t) return;
    const msg = m => { $('saveMsg').textContent = m; };
    const arm = (label) => { if (t.dataset.armed) return true; t.dataset.armed = '1'; t.textContent = label; return false; };
    if (t.dataset.copy) { const i = +t.dataset.copy; save(); D.slots[i] = clone(S); store(); drawSave(); msg(`スロット${i + 1}にセーブしました。いまはスロット${D.cur + 1}であそんでいます。`); }
    else if (t.dataset.over) { const i = +t.dataset.over; if (!arm('ほんとうにうわがき')) return; save(); D.slots[i] = clone(S); store(); drawSave(); msg(`スロット${i + 1}に、いまのきろくをうわがきしました。`); }
    else if (t.dataset.new) { const i = +t.dataset.new; D.slots[i] = G.defaults(); D.cur = i; S = D.slots[i]; sel.who = -1; save(); drawSave(); msg(`スロット${i + 1}で あたらしく始めました。チームの名前は「せってい」で入れられます。`); }
    else if (t.dataset.load) { const i = +t.dataset.load; save(); D.cur = i; S = D.slots[i]; sel.who = -1; store(); msg(''); show('battle'); }
    else if (t.dataset.sdel) { const i = +t.dataset.sdel; if (!arm('ほんとうに消す')) return; D.slots[i] = null; store(); drawSave(); msg(`スロット${i + 1}を消しました。`); }
  }

  function show(v) {
    document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-selected', b.dataset.v === v));
    ['battle', 'log', 'save', 'set'].forEach(x => { $('v-' + x).hidden = x !== v; });
    if (v === 'log') drawLog();
    if (v === 'set') drawSet();
    if (v === 'save') { $('saveMsg').textContent = ''; drawSave(); }
    if (v === 'battle') drawAll();
  }

  function deleteEntry(t) {
    S.log = S.log.filter(e => String(e.t) !== String(t));
    save(); drawAll(); if (!$('v-log').hidden) drawLog();
  }

  function bind() {
    document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => show(b.dataset.v)));
    $('who').addEventListener('change', e => { sel.who = +e.target.value; drawCalc(); });
    $('lv').addEventListener('click', e => { const b = e.target.closest('[data-lv]'); if (!b) return; sel.lv = +b.dataset.lv; drawCalc(); });
    $('nums').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (!b) return; $('num').value = b.dataset.n; drawCalc(); });
    $('num').addEventListener('input', drawCalc);
    const addN = d => { $('num').value = Math.max(0, Math.min(9999, (Math.floor(+$('num').value || 0)) + d)); drawCalc(); };
    $('p10').addEventListener('click', () => addN(10));
    $('m1').addEventListener('click', () => addN(-1));
    $('p1').addEventListener('click', () => { addN(1); const b = $('p1'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); });
    $('p0').addEventListener('click', () => { $('num').value = ''; drawCalc(); });
    $('num').addEventListener('keydown', e => { if (e.key === 'Enter') attack(); });
    $('go').addEventListener('click', attack);
    document.body.addEventListener('click', e => {
      const d = e.target.closest('[data-del]'); if (d) deleteEntry(d.dataset.del);
    });
    $('winNext').addEventListener('click', () => { $('win').hidden = true; $('monster').classList.remove('gone'); drawAll(); $('go').focus(); });
    $('win').addEventListener('keydown', e => { if (e.key === 'Escape') $('winNext').click(); });

    $('sTeam').addEventListener('input', e => { S.team = e.target.value.slice(0, 30); save(); drawTeam(); });
    $('sMembers').addEventListener('change', e => {
      pin(S);
      const old = S.members.length;
      S.members = e.target.value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 200);
      if (S.members.length && (S.size === old || !old)) { S.size = S.members.length; $('sSize').value = S.size; }
      save(); drawHpList(); fillSelects();
    });
    $('sSize').addEventListener('change', e => { S.size = Math.max(1, Math.min(300, Math.floor(+e.target.value || 1))); e.target.value = S.size; save(); drawHpList(); });
    $('sStr').addEventListener('change', e => { S.str = +e.target.value; save(); drawHpList(); });
    $('bCopy').addEventListener('click', () => {
      const txt = JSON.stringify(S);
      Promise.resolve().then(() => navigator.clipboard.writeText(txt)).then(() => { $('copyMsg').textContent = 'コピーしました。メモなどにはりつけてとっておいてね。'; })
        .catch(() => { $('bIn').value = txt; $('bIn').select(); $('copyMsg').textContent = 'コピーできなかったので、下のわくに出しました。自分でコピーしてください。'; });
    });
    $('bLoad').addEventListener('click', () => {
      try {
        const j = JSON.parse($('bIn').value);
        if (!j || j.v !== 1 || !Array.isArray(j.log)) throw 0;
        const d = G.defaults();
        S = { v: 1, team: String(j.team || '').slice(0, 30), members: (j.members || []).map(String).slice(0, 200), size: Math.max(1, +j.size || d.size), str: Math.min(3, Math.max(0, +j.str || 0)),
          log: j.log.filter(e => e && isFinite(e.t) && isFinite(e.a)).map(e => ({ t: +e.t, m: +e.m, p: e.p != null ? String(e.p).slice(0, 40) : undefined, w: e.w ? String(e.w) : undefined, lv: +e.lv || 0, n: +e.n || 0, a: +e.a })) };
        pin(S);
        save(); drawSet(); drawTeam(); fillSelects(); $('bIn').value = ''; $('loadMsg').textContent = `もどしました（きろく${S.log.length}件）。`;
      } catch (e) { $('loadMsg').textContent = 'ひかえの文字が読めませんでした。コピーしたものをそのままはりつけてください。'; }
    });
    $('slots').addEventListener('click', slotAction);
    $('rs1').addEventListener('click', () => { $('rsAsk').hidden = false; $('rs1').hidden = true; $('rs0').focus(); });
    $('rs0').addEventListener('click', () => { $('rsAsk').hidden = true; $('rs1').hidden = false; });
    $('rs2').addEventListener('click', () => { S.log = []; save(); drawAll(); $('slotNow').textContent = `1体目からやり直しました（スロット${D.cur + 1}）。`; });
  }

  function start(data) {
    const d = loadAll() || fromData(data && data.D);
    if (d) D = d;
    D.slots.forEach(pin);
    S = D.slots[D.cur] || G.defaults();
    if (data && data.sel) sel = Object.assign(sel, data.sel);
    bind(); drawAll();
    window.claude?.hot?.snapshot?.(() => ({ D, sel }));
  }
  window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
}
