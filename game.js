/* みんなでとんでたおせ — データと計算とえ（ブラウザ・node 共通） */
(function (G) {
  'use strict';

  // なわとび技表（200技）のレベル（なわとびカード工房と同じデータ）
  const WAZA = [];

  // やさしい呼び名
  const YOMI = { 'O': 'まえとび', 'C': 'こうさとび', 'S': 'サイドスイング', 'OO': '2重とび', 'OC': 'はやぶさ', 'CO': 'はやぶさ（こうさから）',
    'CC': 'こうさ2重とび', 'SC': 'サイドクロス', 'SO': 'サイドオープン', 'EB': '前後交差とび', 'TS': '背面交差とび', 'AS': '膝裏背面交差とび',
    'O O O': '3重とび' };

  // 技のリスト。x があれば倍率はそれ、なければ レベル+1
  const TECHS = [];
  const add = (id, name, lv, g, extra) => TECHS.push(Object.assign({ id, name, lv, g }, extra || {}));
  add('r8', '8の字とび', 0, '長なわ', { x: 1, note: '1人とんだら1回' });
  add('r8p', '8人とび', 0, '長なわ', { x: 8, note: '1回で8人ぶん' });
  add('back', 'うしろとび', 0, '1重', { tmp: true });
  add('aya', 'あやとび', 0.5, '1重', { tmp: true });
  WAZA.forEach((w, i) => add('w' + i, YOMI[w[0]] ? `${YOMI[w[0]]}（${w[0]}）` : w[0], w[1], w[2]));
  const FAV = ['w0', 'back', 'aya', 'w1', 'w20', 'w21', 'w66', 'r8', 'r8p'];
  const GROUPS = ['長なわ', '1重', '2重', '3重', '4重', '5重'];
  const HEAVY = ['3重', '4重', '5重'];

  const mult = t => t.x != null ? t.x : t.lv + 1;
  const fmt = n => Math.round(n).toLocaleString('ja-JP');

  const STR = [['やさしい', 0.5], ['ふつう', 1], ['つよい', 2], ['とてもつよい', 4]];
  const BASE = [30, 50, 80, 110, 150, 200, 260, 330, 410, 500];

  const defaults = () => ({ v: 1, team: '', members: [], size: 30, str: 1, log: [] });

  function techList(st) {
    return TECHS.concat((st.custom || []).map((c, i) => ({ id: 'c' + i, name: c[0], lv: +c[1] || 0, g: 'じぶんで登録' })));
  }
  function techById(st, id) { return techList(st).find(t => t.id === id); }

  function hp(k, st) {
    const round = Math.floor(k / BASE.length);
    return Math.max(50, Math.round(st.size * BASE[k % BASE.length] * STR[st.str][1] * (1 + 0.5 * round) / 10) * 10);
  }

  // 記録から、いま何体目のボスで、どれだけ減ったかを出す
  function progress(st) {
    let k = 0, dmg = 0, total = 0, jumps = 0;
    const beaten = [];
    const log = st.log.slice().sort((a, b) => a.t - b.t);
    for (const e of log) {
      total += e.a; jumps += e.n; dmg += e.a;
      while (dmg >= hp(k, st)) { dmg -= hp(k, st); beaten.push({ k, t: e.t }); k++; }
    }
    return { k, dmg, max: hp(k, st), left: hp(k, st) - dmg, total, jumps, beaten };
  }

  const dayKey = t => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

  // 攻撃力 ＝ 回数 × レベル
  const LEVELS = [0.5, 1, 2, 3, 4, 5, 6, 7, 8];
  function attackFor(n, lv) { return Math.round(n * lv); }

  const MASCOT = [['たまご', 0], ['ちびなわ', 1], ['なわぴょん', 4], ['キングなわぴょん', 8]];
  function mascotStage(beatenCount) { let s = 0; MASCOT.forEach((m, i) => { if (beatenCount >= m[1]) s = i; }); return s; }

  /* ---------- え（すべてオリジナル） ---------- */
  const shadow = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${rx * 0.13}" fill="#000" opacity=".18"/>`;
  const eye = (x, y, r, px, py, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${c}" stroke-width="3"/><circle cx="${x + (px || 0)}" cy="${y + (py || 0)}" r="${r * 0.48}" fill="${c}"/><circle cx="${x + (px || 0) - r * 0.18}" cy="${y + (py || 0) - r * 0.2}" r="${r * 0.15}" fill="#fff"/>`;

  const BOSSES = [
    { name: 'ぐうたらぐも', say: 'ふぁ〜あ。とぶなんて、めんどうだよ〜', sky: ['#a9dcff', '#e8f6ff'], ground: '#8fd16a', svg: () => `
      ${shadow(120, 204, 88)}
      <defs><clipPath id="cl1"><path d="M28 132a44 44 0 0 1 52-52a56 56 0 0 1 100 6a44 44 0 0 1 32 70a40 40 0 0 1-44 34H70a40 40 0 0 1-42-58z"/></clipPath></defs>
      <path d="M28 132a44 44 0 0 1 52-52a56 56 0 0 1 100 6a44 44 0 0 1 32 70a40 40 0 0 1-44 34H70a40 40 0 0 1-42-58z" fill="#c9c2ea"/>
      <g clip-path="url(#cl1)"><path d="M0 160q60 30 240-6v80H0z" fill="#a49bd0"/><circle cx="92" cy="80" r="40" fill="#e6e1fb" opacity=".8"/></g>
      <path d="M78 122q14 10 28 0M134 122q14 10 28 0" stroke="#3b3360" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M76 112q16-6 30 0M132 112q16-6 30 0" stroke="#3b3360" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/>
      <ellipse cx="120" cy="150" rx="16" ry="12" fill="#3b3360"/><ellipse cx="120" cy="155" rx="9" ry="5" fill="#e0708c"/>
      <circle cx="70" cy="140" r="9" fill="#f4a7c0" opacity=".7"/><circle cx="170" cy="140" r="9" fill="#f4a7c0" opacity=".7"/>
      <path d="M137 158q4 10 0 16" stroke="#8fd3ff" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M186 44h16l-16 16h16M206 22h11l-11 11h11" stroke="#6c62a3" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>` },

    { name: 'ゴロンいわ', say: 'おれはうごかないぞ。ゴロン。', sky: ['#ffd19c', '#fff1dd'], ground: '#d9a066', svg: () => `
      ${shadow(120, 184, 92)}
      <defs><clipPath id="cl2"><path d="M34 180q-14-70 30-116q40-36 96-20q52 20 50 86q0 38-16 50z"/></clipPath></defs>
      <path d="M34 180q-14-70 30-116q40-36 96-20q52 20 50 86q0 38-16 50z" fill="#a59a8e"/>
      <g clip-path="url(#cl2)"><path d="M150 30q80 60 30 170h60V30z" fill="#7f746a"/><path d="M40 70q30-34 80-30q-50 14-66 60z" fill="#cfc6bb"/></g>
      <path d="M72 58q20-26 46-20q-8-16 14-20q10 14 24 8q-2 18 10 26q-40-12-94 6z" fill="#67b84e"/>
      <path d="M60 100l44 12M180 100l-44 12" stroke="#2e2822" stroke-width="10" stroke-linecap="round"/>
      ${eye(88, 124, 13, 3, 2, '#2e2822')}${eye(152, 124, 13, -3, 2, '#2e2822')}
      <path d="M92 164q28-12 56 0" stroke="#2e2822" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M106 160v8M120 157v9M134 160v8" stroke="#fff" stroke-width="4"/>
      <path d="M176 140l10 14-6 12M50 150l14 8" stroke="#5d544b" stroke-width="3" fill="none" stroke-linecap="round"/>` },

    { name: 'からまりダコ', say: 'なわを からませちゃうぞ〜！', sky: ['#7fd6e0', '#dcfbff'], ground: '#f2d9a0', svg: () => `
      ${shadow(120, 206, 96)}
      <g fill="none" stroke-linecap="round">
        <path d="M70 140q-50 10-40 50q10 20 30 4q16-16-6-24q-20-6-26 12" stroke="#f0a83c" stroke-width="13"/>
        <path d="M95 150q-10 40-30 46" stroke="#f0a83c" stroke-width="13"/>
        <path d="M145 150q10 40 34 44q22 2 18-18q-6-18-22-6q-10 12 8 18" stroke="#f0a83c" stroke-width="13"/>
        <path d="M170 140q44 0 44 40" stroke="#f0a83c" stroke-width="13"/>
        <path d="M120 156q-4 30 10 44" stroke="#f0a83c" stroke-width="13"/>
        <g stroke="#b86e12" stroke-width="3" stroke-dasharray="4 7">
          <path d="M70 140q-50 10-40 50q10 20 30 4q16-16-6-24q-20-6-26 12"/><path d="M95 150q-10 40-30 46"/>
          <path d="M145 150q10 40 34 44q22 2 18-18q-6-18-22-6q-10 12 8 18"/><path d="M170 140q44 0 44 40"/><path d="M120 156q-4 30 10 44"/></g>
      </g>
      <defs><clipPath id="cl3"><path d="M52 118q0-86 68-86t68 86q0 40-68 40t-68-40z"/></clipPath></defs>
      <path d="M52 118q0-86 68-86t68 86q0 40-68 40t-68-40z" fill="#ef6a8a"/>
      <g clip-path="url(#cl3)"><path d="M150 20q60 50 20 150h60V20z" fill="#cf4a6c"/><ellipse cx="92" cy="60" rx="22" ry="14" fill="#ffa3b8" opacity=".8"/></g>
      <circle cx="80" cy="72" r="7" fill="#cf4a6c"/><circle cx="150" cy="58" r="5" fill="#cf4a6c"/><circle cx="160" cy="92" r="6" fill="#ffa3b8"/>
      ${eye(96, 108, 15, 4, 3, '#3a1826')}${eye(144, 108, 15, -4, 3, '#3a1826')}
      <ellipse cx="120" cy="140" rx="10" ry="8" fill="#a8304f"/><ellipse cx="120" cy="140" rx="4" ry="3" fill="#3a1826"/>` },

    { name: 'ねむねむキノコ', say: 'ぐぅ…。あしたから とべばいいよ…', sky: ['#cdeccf', '#f4fbf2'], ground: '#6fae54', svg: () => `
      ${shadow(120, 204, 80)}
      <path d="M84 108h72l8 88H76z" fill="#f3e3c3"/><path d="M138 108h18l8 88h-30z" fill="#dcc79f"/>
      <defs><clipPath id="cl7"><path d="M18 118q0-98 102-98t102 98q-102 22-204 0z"/></clipPath></defs>
      <path d="M18 118q0-98 102-98t102 98q-102 22-204 0z" fill="#d9534f"/>
      <g clip-path="url(#cl7)"><path d="M150 8q80 50 72 124h40V8z" fill="#b63d3a"/>
        <circle cx="70" cy="60" r="14" fill="#fff"/><circle cx="122" cy="40" r="10" fill="#fff"/><circle cx="164" cy="72" r="13" fill="#fff"/><circle cx="104" cy="88" r="8" fill="#fff"/><circle cx="46" cy="98" r="7" fill="#fff"/></g>
      <path d="M94 146q8 6 16 0M130 146q8 6 16 0" stroke="#4a3a22" stroke-width="5" fill="none" stroke-linecap="round"/>
      <ellipse cx="120" cy="168" rx="6" ry="5" fill="#4a3a22"/>
      <circle cx="90" cy="160" r="6" fill="#f4a7a0" opacity=".7"/><circle cx="150" cy="160" r="6" fill="#f4a7a0" opacity=".7"/>
      <circle cx="136" cy="176" r="10" fill="#bfe6ff" stroke="#8cc8ee" stroke-width="2" opacity=".9"/>
      <path d="M190 20h14l-14 14h14M210 4h9l-9 9h9" stroke="#4f7d3c" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>` },

    { name: 'ヒエヒエつらら', say: 'さむくて からだが うごかないだろ〜', sky: ['#cfe6ff', '#ffffff'], ground: '#eef6ff', svg: () => `
      ${shadow(120, 206, 84)}
      <path d="M54 110l-30 40 20-6-6 26 30-44z" fill="#bfe6ff" stroke="#6bb4e8" stroke-width="3" stroke-linejoin="round"/>
      <path d="M186 110l30 40-20-6 6 26-30-44z" fill="#bfe6ff" stroke="#6bb4e8" stroke-width="3" stroke-linejoin="round"/>
      <path d="M120 18l62 60-8 100-54 20-54-20-8-100z" fill="#a8dcff"/>
      <path d="M120 18l62 60-8 100-54 20z" fill="#79bff0"/>
      <path d="M120 18l-62 60 30-8z" fill="#e8f7ff"/><path d="M120 18v180" stroke="#5aa5de" stroke-width="2" opacity=".6"/>
      <path d="M86 194l6 14 6-12M140 196l6 16 6-18" fill="#a8dcff" stroke="#6bb4e8" stroke-width="2"/>
      <path d="M86 104l22 8M154 104l-22 8" stroke="#1d3e66" stroke-width="6" stroke-linecap="round"/>
      <path d="M86 118q11 8 22 0M132 118q11 8 22 0" stroke="#1d3e66" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M104 148h32l-5 8h-22z" fill="#1d3e66"/>
      <g fill="#fff" opacity=".9"><circle cx="150" cy="150" r="6"/><circle cx="164" cy="146" r="8"/><circle cx="180" cy="150" r="6"/></g>
      <path d="M40 40l6 6M46 40l-6 6M200 30l6 6M206 30l-6 6" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` },

    { name: 'ビリビリうなぎ', say: 'しびれて あしが うごかないぞ〜！', sky: ['#2b3a67', '#5b6fa8'], ground: '#1f2b4d', svg: () => `
      ${shadow(120, 204, 86)}
      <path d="M44 188q-24-52 28-62t40-50q-4-30 30-40" stroke="#d99a00" stroke-width="42" fill="none" stroke-linecap="round"/>
      <path d="M44 188q-24-52 28-62t40-50q-4-30 30-40" stroke="#ffd23f" stroke-width="30" fill="none" stroke-linecap="round"/>
      <path d="M44 188q-24-52 28-62t40-50q-4-30 30-40" stroke="#fff3b0" stroke-width="6" fill="none" stroke-dasharray="3 16" stroke-linecap="round"/>
      <defs><clipPath id="cl8"><ellipse cx="160" cy="50" rx="40" ry="31"/></clipPath></defs>
      <ellipse cx="160" cy="50" rx="40" ry="31" fill="#ffd23f"/>
      <g clip-path="url(#cl8)"><ellipse cx="180" cy="72" rx="40" ry="22" fill="#e6b400"/></g>
      ${eye(148, 44, 10, 3, 1, '#2b2a10')}${eye(174, 44, 10, 3, 1, '#2b2a10')}
      <path d="M144 64q18 14 36 0" stroke="#2b2a10" stroke-width="5" fill="#fff" stroke-linecap="round"/>
      <path d="M204 96l-16 24h13l-11 24 28-32h-13l11-16z" fill="#7fe3ff"/>
      <path d="M30 40l-10 16h9l-7 16 18-22h-9l7-10z" fill="#7fe3ff"/>
      <path d="M126 24l-8-8M196 22l8-8M200 50h10" stroke="#7fe3ff" stroke-width="4" stroke-linecap="round"/>` },

    { name: 'ドッスン大ガエル', say: 'すわったまま いちばん つよいのだ。ドッスン！', sky: ['#bfe39a', '#f0fae2'], ground: '#5f9c3e', svg: () => `
      ${shadow(120, 206, 100)}
      <path d="M30 196q-10-40 20-44l30 36zM210 196q10-40-20-44l-30 36z" fill="#5a3fa0"/>
      <defs><clipPath id="cl5"><path d="M24 160q0-84 96-84t96 84q0 40-96 40t-96-40z"/></clipPath></defs>
      <path d="M24 160q0-84 96-84t96 84q0 40-96 40t-96-40z" fill="#7b5cc4"/>
      <g clip-path="url(#cl5)"><ellipse cx="120" cy="186" rx="64" ry="42" fill="#c0adf0"/><path d="M180 70q60 60 10 140h60V70z" fill="#6446ad" opacity=".8"/></g>
      <circle cx="80" cy="80" r="26" fill="#7b5cc4"/><circle cx="160" cy="80" r="26" fill="#7b5cc4"/>
      <circle cx="80" cy="78" r="17" fill="#ffd84a" stroke="#3a2466" stroke-width="3"/><circle cx="160" cy="78" r="17" fill="#ffd84a" stroke="#3a2466" stroke-width="3"/>
      <rect x="74" y="66" width="8" height="24" rx="4" fill="#3a2466"/><rect x="158" y="66" width="8" height="24" rx="4" fill="#3a2466"/>
      <path d="M60 128q60 34 120 0" stroke="#3a2466" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M128 140q6 22 20 14" stroke="#ef6a8a" stroke-width="9" fill="none" stroke-linecap="round"/>
      <circle cx="60" cy="150" r="5" fill="#a58be0"/><circle cx="184" cy="148" r="6" fill="#a58be0"/><circle cx="170" cy="168" r="4" fill="#a58be0"/>` },

    { name: 'アツアツかざんトカゲ', say: 'あつくて とびたくなくなるだろ〜', sky: ['#ffb38a', '#ffe4cf'], ground: '#8a4b3a', svg: () => `
      ${shadow(120, 204, 92)}
      <path d="M170 176q56 0 48-52q-4-18-18-10" stroke="#e85d2a" stroke-width="18" fill="none" stroke-linecap="round"/>
      <path d="M196 110q-14-24 6-44q0 16 14 18q-2 16-20 26z" fill="#ffc93c" stroke="#f08a24" stroke-width="3"/>
      <path d="M66 104l10-22 10 16 10-24 10 22 10-24 10 22 10-24 10 22 10-20 8 24z" fill="#a83a18"/>
      <defs><clipPath id="cl9"><path d="M46 196q-10-96 74-96t74 96z"/></clipPath></defs>
      <path d="M46 196q-10-96 74-96t74 96z" fill="#e85d2a"/>
      <g clip-path="url(#cl9)"><path d="M160 90q60 50 30 120h50V90z" fill="#c94a1c"/><ellipse cx="120" cy="184" rx="44" ry="34" fill="#ffc06a"/></g>
      <path d="M78 122l26 8M162 122l-26 8" stroke="#3a1608" stroke-width="7" stroke-linecap="round"/>
      ${eye(96, 142, 12, 2, 2, '#3a1608')}${eye(144, 142, 12, -2, 2, '#3a1608')}
      <path d="M102 168q18 10 36 0" stroke="#3a1608" stroke-width="5" fill="none" stroke-linecap="round"/>
      <ellipse cx="70" cy="198" rx="16" ry="8" fill="#c94a1c"/><ellipse cx="170" cy="198" rx="16" ry="8" fill="#c94a1c"/>
      <path d="M30 60q6-12 0-22M44 44q6-10 0-18" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>` },

    { name: 'モヤモヤおばけ', say: 'できないかも…って モヤモヤさせちゃうぞ〜', sky: ['#3d3558', '#7a6a9e'], ground: '#2b2440', svg: () => `
      ${shadow(120, 206, 62)}
      <g fill="#b9a8ff" opacity=".35"><circle cx="40" cy="70" r="16"/><circle cx="58" cy="52" r="10"/><circle cx="200" cy="120" r="14"/><circle cx="210" cy="96" r="8"/></g>
      <path d="M60 124q-34-4-40-34" stroke="#e9e4ff" stroke-width="18" fill="none" stroke-linecap="round"/>
      <path d="M180 124q34-4 40-34" stroke="#e9e4ff" stroke-width="18" fill="none" stroke-linecap="round"/>
      <defs><clipPath id="cl10"><path d="M60 182V96q0-70 60-70t60 70v86q-10 12-20 0q-10 12-20 0q-10 12-20 0q-10 12-20 0q-10 12-20 0q-10 12-20 0z"/></clipPath></defs>
      <path d="M60 182V96q0-70 60-70t60 70v86q-10 12-20 0q-10 12-20 0q-10 12-20 0q-10 12-20 0q-10 12-20 0q-10 12-20 0z" fill="#e9e4ff"/>
      <g clip-path="url(#cl10)"><path d="M150 20q50 60 30 180h40V20z" fill="#c9c0f0"/><ellipse cx="94" cy="60" rx="16" ry="22" fill="#fff"/></g>
      <ellipse cx="100" cy="100" rx="12" ry="16" fill="#2b2440"/><ellipse cx="140" cy="100" rx="12" ry="16" fill="#2b2440"/>
      <circle cx="96" cy="94" r="4" fill="#fff"/><circle cx="136" cy="94" r="4" fill="#fff"/>
      <path d="M100 138q5-6 10 0t10 0t10 0t10 0" stroke="#2b2440" stroke-width="4" fill="none" stroke-linecap="round"/>
      <circle cx="84" cy="124" r="6" fill="#f4a7c0" opacity=".6"/><circle cx="156" cy="124" r="6" fill="#f4a7c0" opacity=".6"/>` },

    { name: 'ダラダラ大王', say: 'ダラダラこそ さいこう！ おまえたちも ダラダラしようぞ…', sky: ['#4a2f6b', '#b36a8a'], ground: '#3a2450', dark: true, svg: () => `
      ${shadow(120, 208, 104)}
      <path d="M36 190q-6-70 30-110l54 20 54-20q36 40 30 110z" fill="#c8372e"/>
      <defs><clipPath id="cl6"><path d="M48 190q-8-96 72-110q80 14 72 110q-10 2-12 14-6-16-14-2-4-14-14-2q-6 12-10 0-8-16-16 0-6 10-12 0-8-14-16 2-6-10-12-2-8-12-16 4-2-14-10-6z"/></clipPath></defs>
      <path d="M48 190q-8-96 72-110q80 14 72 110q-10 2-12 14-6-16-14-2-4-14-14-2q-6 12-10 0-8-16-16 0-6 10-12 0-8-14-16 2-6-10-12-2-8-12-16 4-2-14-10-6z" fill="#ff8a3d"/>
      <g clip-path="url(#cl6)"><path d="M160 70q50 60 20 150h60V70z" fill="#e06a22"/><ellipse cx="92" cy="110" rx="20" ry="28" fill="#ffb27a" opacity=".8"/></g>
      <path d="M70 196q2 10-2 14M172 198q2 8 0 12" stroke="#ff8a3d" stroke-width="7" stroke-linecap="round"/>
      <path d="M78 70l8-40 20 24 14-30 14 30 20-24 8 40z" fill="#ffc93c" stroke="#b5861a" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="120" cy="58" r="6" fill="#4fc3f7"/><circle cx="96" cy="62" r="4" fill="#ef6a8a"/><circle cx="144" cy="62" r="4" fill="#8bd46a"/>
      <path d="M84 120q14-8 28 0M128 120q14-8 28 0" stroke="#3a1810" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M84 128q14 8 28 0M128 128q14 8 28 0" stroke="#c45a14" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M100 150q20 14 40 0q-20 30-40 0z" fill="#3a1810"/>
      <path d="M200 90l12 110" stroke="#ffc93c" stroke-width="6" stroke-linecap="round"/><circle cx="200" cy="86" r="10" fill="#ffc93c" stroke="#b5861a" stroke-width="3"/>` }
  ];

  // なかま（みんなでたおすほど しんかする）
  function mascotSvg(stage) {
    const rope = (d, w) => `<path d="${d}" stroke="#f0a83c" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#b86e12" stroke-width="2" stroke-dasharray="3 5" fill="none"/>`;
    if (stage === 0) return `<svg viewBox="0 0 120 120" aria-hidden="true">${shadow(60, 110, 30)}
      <path d="M60 14q34 0 34 52t-34 44q-34 8-34-44t34-52z" fill="#fff6d8" stroke="#e8c36a" stroke-width="3"/>
      ${rope('M30 62q15-10 30 0t30 0', 7)}<path d="M50 30l6 6M70 38l-4 6" stroke="#e8c36a" stroke-width="3" stroke-linecap="round"/></svg>`;
    const big = stage >= 2, king = stage === 3;
    return `<svg viewBox="0 0 120 120" aria-hidden="true">${shadow(60, 112, big ? 38 : 30)}
      ${king ? '<path d="M24 100q-6-40 36-46q42 6 36 46z" fill="#2f7de1"/>' : ''}
      ${big ? rope('M14 70q-6-60 46-66q52 6 46 66', 6) : ''}
      <path d="M${big ? 24 : 32} 80q0-44 36-44t36 44q0 26-36 26t-36-26z" fill="#ffd84a"/>
      <path d="M${big ? 66 : 64} 38q30 6 30 42q0 26-34 26q30-10 4-68z" fill="#f2b82e"/>
      ${eye(48, 74, 8, 1, 1, '#3a2a10')}${eye(72, 74, 8, 1, 1, '#3a2a10')}
      <path d="M52 90q8 7 16 0" stroke="#3a2a10" stroke-width="3" fill="none" stroke-linecap="round"/>
      <circle cx="40" cy="88" r="4" fill="#ff9a8a" opacity=".8"/><circle cx="80" cy="88" r="4" fill="#ff9a8a" opacity=".8"/>
      ${stage === 1 ? rope('M60 36q-4-18 10-24', 5) : ''}
      ${big ? `<circle cx="${big ? 18 : 26}" cy="72" r="6" fill="#c97b12"/><circle cx="${big ? 102 : 94}" cy="72" r="6" fill="#c97b12"/>` : ''}
      ${king ? '<path d="M42 40l4-18 8 10 6-14 6 14 8-10 4 18z" fill="#ffc93c" stroke="#b5861a" stroke-width="2.5" stroke-linejoin="round"/>' : ''}
    </svg>`;
  }

  function bossSvg(k, opts) {
    const b = BOSSES[k % BOSSES.length];
    const id = (opts && opts.id) || 'm';
    const body = b.svg().replace(/id="cl(\d+)"/g, `id="${id}cl$1"`).replace(/url\(#cl(\d+)\)/g, `url(#${id}cl$1)`);
    return `<svg viewBox="0 0 240 220" role="img" aria-label="${b.name}">${body}</svg>`;
  }

  G.GAME = { LEVELS, WAZA, TECHS, FAV, GROUPS, HEAVY, STR, BASE, BOSSES, MASCOT, defaults, techList, techById, mult, fmt, hp, progress, attackFor, dayKey, mascotStage, mascotSvg, bossSvg };
})(typeof window !== 'undefined' ? window : globalThis);
