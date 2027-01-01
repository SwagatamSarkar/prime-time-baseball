// The menu: splash, home tiles, match setup, the ballpark picker, the international modes, settings and how to play. DOM only;
// the game hands in what each button does.
import { esc } from '@prime-time/engine/core/esc.js';
import { playMapZoom } from '@prime-time/engine/menu/mapzoom.js';
import { COUNTRIES } from '@prime-time/engine/menu/worldmap.js';
import { TEAMS, NATIONS, teamById, teamName, rosterOf, DIFFICULTY } from './teams.js';
import { PARKS, parkById, LEVELS, TIMES, WEATHERS } from './field.js';
import { TIME_LABEL, WEATHER_LABEL } from './look.js';
import { hex, inkOn } from './broadcast.js';
import { OUTLINES, mapVenue, parkScene, parkTags, parkFacts, filterParks, OPTION_HELP, keyPlayers } from './menuinfo.js';
import * as C from './modes/cup.js';
import { CHALLENGES } from './modes/challenges.js';
import { BADGES } from './progress.js';

for (const [name, rings] of Object.entries(OUTLINES)) COUNTRIES[name] ??= rings;

const SETTINGS = [
  ['camera', 'Camera', [['broadcast', 'Broadcast (behind the plate)'], ['tv', 'TV (centre field)'], ['gameplay', 'Gameplay (close)']]],
  ['cuts', 'Cutscenes', [['full', 'Full'], ['short', 'Short'], ['off', 'Off']]],
  ['graphics', 'Graphics', [['auto', 'Auto (High on a computer, Low on a phone)'], ['low', 'Low'], ['standard', 'Standard'], ['high', 'High (most detail)']]],
  ['speech', 'Announcer voice', [['off', 'Captions only'], ['on', 'Speak (browser voice)']]],
  ['why', 'Explain calls', [['surprising', 'Surprising only'], ['all', 'All'], ['off', 'Off']]],
  ['tips', 'Suggested plays', [['auto', 'On for Rookie'], ['on', 'On'], ['off', 'Off']]],
  ['hints', 'Control hints', [['on', 'On'], ['off', 'Off']]],
  ['ring', 'Swing timing ring', [['auto', 'On for Rookie and Pro'], ['on', 'On'], ['off', 'Off']]],
  ['plain', 'Plain-words help', [['auto', 'On for Rookie'], ['on', 'On'], ['off', 'Off']]],
  ['volume', 'Volume', [0, 25, 50, 80, 100].map((v) => [v, `${v}%`])],
];

export function createMenu({ $, cfg, saveCfg, preview, playCup, progress, keep, startLesson, startChallenge }) {
  let screen = 'splash', mode = 'worldcup', skipMap = () => {};
  const filter = { q: '', level: 'any', time: 'any' };
  const pick = { user: 'nat-usa', opp: 'nat-jpn', length: 3 };

  function go(next) {
    screen = next; skipMap();
    for (const el of $('menu').querySelectorAll('[data-screen]')) el.hidden = el.dataset.screen !== next;
    render(); $('menu').scrollTop = 0;
  }

  // ------------------------------------------------------------ small pieces
  const seg = (id, label, items, value, help = '') => `<div class="seg" role="group" aria-label="${label}"><span>${label}</span><div>${items.map(([v, t]) => `<button type="button" data-k="${id}" data-v="${v}" class="${String(v) === String(value) ? 'on' : ''}" aria-pressed="${String(v) === String(value)}">${esc(t)}</button>`).join('')}</div>${help ? `<em>${esc(help)}</em>` : ''}</div>`;
  const select = (id, label, items, value) => `<label>${label}<select id="o_${id}">${items.map(([v, t]) => `<option value="${v}" ${String(v) === String(value) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
  const groupedTeams = (id, label, list, value) => {
    const groups = list === NATIONS ? [['National teams', NATIONS]] : Object.entries(LEVELS).map(([level, name]) => [name, TEAMS.filter((t) => t.level === level)]);
    return `<label>${label}<select id="${id}">${groups.map(([name, teams]) => `<optgroup label="${name}">${teams.map((t) => `<option value="${t.id}" ${t.id === value ? 'selected' : ''}>${esc(teamName(t))}</option>`).join('')}</optgroup>`).join('')}</select></label>`;
  };
  const teamBlock = (t, note = '') => `<div class="vs-team" style="background:${hex(t.colors.primary)};color:${inkOn(t.colors.primary)};border-color:${hex(t.colors.secondary)}"><span>${esc(note)}</span><b>${esc(teamName(t))}</b></div>`;
  const parkFor = () => parkById(cfg.park === 'home' ? teamById(cfg.home).park : cfg.park);

  // ------------------------------------------------------------ screens
  function banner() {
    const a = teamById(cfg.away), h = teamById(cfg.home), p = parkFor();
    $('welcome').hidden = progress.welcomed || progress.wins + progress.losses > 0;
    $('dayCard').innerHTML = `<div class="vs-row">${teamBlock(a, 'Visitors')}<span class="vs-at">AT</span>${teamBlock(h, 'Home')}</div><div class="note">${esc(p.name)}, ${esc(p.city)} · ${cfg.innings} innings · ${esc(DIFFICULTY[cfg.difficulty]?.label ?? '')}</div>`;
    for (const kind of Object.keys(C.KINDS)) {
      const cup = C.loadCup(localStorage, kind), live = cup && !C.status(cup).over;
      const el = $(`${kind}Btn`).querySelector('small'); el.textContent = live ? 'Continue' : el.dataset.blurb;
    }
  }
  function rating(v) { const n = Math.max(1, Math.min(5, Math.round((v - 0.35) * 10))); return `<i>${'●'.repeat(n)}</i><s>${'●'.repeat(5 - n)}</s>`; }
  function matchCard() {
    $('match').innerHTML = [['away', cfg.away], ['home', cfg.home]].map(([side, id]) => {
      const t = teamById(id), r = rosterOf(t), mean = (k) => r.lineup.reduce((n, p) => n + p[k], 0) / r.lineup.length, k = keyPlayers(r);
      return `<div class="club" style="border-color:${hex(t.colors.secondary)};background:linear-gradient(135deg,${hex(t.colors.primary)}f2,#0b1220cc)">
        <span class="abbr">${esc(t.abbr)}</span><b>${side === 'away' ? 'Visitors' : 'Home'}</b>
        <dl><dt>Contact</dt><dd>${rating(mean('contact'))}</dd><dt>Power</dt><dd>${rating(mean('power'))}</dd><dt>Pitching</dt><dd>${rating((r.pitcher.velocity + r.pitcher.control) / 2)}</dd></dl>
        <ul>${k.bats.map((p) => `<li>${esc(p.name)} <small>${p.pos}</small></li>`).join('')}</ul><small>Starter: ${esc(k.arm)}</small></div>`;
    }).join('');
  }
  function setup() {
    const nations = !!teamById(cfg.home).nation, list = nations ? NATIONS : TEAMS;
    $('sides').innerHTML = seg('sides', 'Teams', [['clubs', 'Clubs'], ['nations', 'Nations']], nations ? 'nations' : 'clubs');
    $('teams').innerHTML = [groupedTeams('o_away', 'Away team', list, cfg.away), '<b class="at">at</b>', groupedTeams('o_home', 'Home team', list, cfg.home)].join('');
    matchCard();
    const p = parkFor();
    $('venue').innerHTML = `<span class="scene">${parkScene(p)}</span><span><b>${esc(p.name)}</b><span>${esc(p.city)}, ${esc(p.st)} · ${parkFacts(p)}${cfg.park === 'home' ? " · home team's park" : ''}</span></span><em>Change</em>`;
    $('quick').innerHTML = [
      seg('innings', 'Length', [[1, '1 inning'], [3, '3 innings'], [9, '9 innings']], cfg.innings, OPTION_HELP.innings[cfg.innings]),
      seg('difficulty', 'Difficulty', Object.entries(DIFFICULTY).map(([k, v]) => [k, v.label]), cfg.difficulty, OPTION_HELP.difficulty[cfg.difficulty]),
      seg('human', 'You play', [['home', 'Home'], ['away', 'Away'], ['both', 'Two players']], cfg.human, OPTION_HELP.human[cfg.human]),
    ].join('');
    $('setupOpts').innerHTML = [
      select('time', 'Time of day', [['auto', "Park's usual"], ...TIMES.map((t) => [t, TIME_LABEL[t]])], cfg.time),
      select('weather', 'Weather', [['auto', 'Typical for the city'], ...WEATHERS.map((w) => [w, WEATHER_LABEL[w]])], cfg.weather),
      select('assist', 'Batting', [['full', 'Full aim (ring + timing)'], ['timing', 'Timing assist (easier)']], cfg.assist),
    ].join('');
    for (const side of ['away', 'home']) $(`o_${side}`).onchange = (e) => {
      const other = side === 'home' ? 'away' : 'home', before = cfg[side];
      cfg[side] = e.target.value; if (cfg[other] === cfg[side]) cfg[other] = before; changed();
    };
    for (const k of ['time', 'weather', 'assist']) $(`o_${k}`).onchange = (e) => { cfg[k] = e.target.value; changed(); };
  }
  const changed = () => { saveCfg(); render(); preview(); };

  function picker() {
    $('parkFilters').innerHTML = seg('level', 'Level', [['any', 'All'], ['major', 'Major'], ['minor', 'Minor']], filter.level) + seg('ptime', 'Usual time', [['any', 'Any'], ...TIMES.map((t) => [t, t[0].toUpperCase() + t.slice(1)])], filter.time);
    cards();
  }
  function cards() {
    const found = filterParks(PARKS, filter);
    const home = `<button type="button" class="park ${cfg.park === 'home' ? 'on' : ''}" data-park="home"><b>Home team's park</b><span>Follows the home team</span></button>`;
    $('parkGrid').innerHTML = home + found.map((p) => `<button type="button" class="park ${cfg.park === p.id ? 'on' : ''}" data-park="${p.id}">${parkScene(p)}<b>${esc(p.name)}</b><span>${esc(p.city)}, ${esc(p.st)} · ${esc(LEVELS[p.level])}</span><span>${parkFacts(p)}</span><span class="tags">${parkTags(p).map((t) => `<i>${t}</i>`).join('')}</span></button>`).join('')
      + (found.length ? '' : '<p class="note">No park matches.</p>');
  }
  function choosePark(id) {
    cfg.park = id; saveCfg(); preview();
    if (id === 'home' || matchMedia('(prefers-reduced-motion:reduce)').matches) { go('setup'); return; }
    skipMap = playMapZoom(mapVenue(parkById(id)), { venues: PARKS.map(mapVenue), continentOf: () => 'North America', done: () => { skipMap = () => {}; if (screen === 'picker') go('setup'); } });
  }

  // ------------------------------------------------------------ the international modes
  const flag = (id) => `<i class="chip" style="background:${hex(teamById(id).colors.primary)};border-color:${hex(teamById(id).colors.secondary)}"></i>`;
  const name = (cup, id) => `${flag(id)}${id === cup.user ? '<b>' : ''}${esc(teamName(teamById(id)))}${id === cup.user ? '</b>' : ''}`;
  const line = (cup, f) => `<li><span>${name(cup, f.away)}</span><em>${f.result ? `${f.result.away} – ${f.result.home}` : 'at'}</em><span>${name(cup, f.home)}</span></li>`;
  function cupScreen() {
    $('cupTitle').textContent = C.KINDS[mode];
    const cup = C.loadCup(localStorage, mode), body = $('cupBody');
    if (!cup) {
      body.innerHTML = `<div class="teams">${groupedTeams('cupUser', 'Your nation', NATIONS, pick.user)}${mode === 'series' ? `<b class="at">v</b>${groupedTeams('cupOpp', 'Opponent', NATIONS, pick.opp)}` : ''}</div>
        ${mode === 'series' ? seg('length', 'Series', [[3, 'Best of 3'], [5, 'Best of 5']], pick.length) : ''}
        ${seg('innings', 'Length', [[3, '3 innings'], [9, '9 innings']], cfg.innings)}
        ${seg('difficulty', 'Difficulty', Object.entries(DIFFICULTY).map(([k, v]) => [k, v.label]), cfg.difficulty)}
        <p class="note">${mode === 'worldcup' ? '16 nations in four pools. The top two of each reach the quarter-finals.' : mode === 'knockout' ? 'Eight nations. Three wins take the title.' : 'Home and away swap after every game.'}</p>
        <div class="row"><button class="big" type="button" data-cup="start">Start</button></div>`;
      $('cupUser').onchange = (e) => { pick.user = e.target.value; if (pick.opp === pick.user) pick.opp = NATIONS.find((n) => n.id !== pick.user).id; render(); };
      if (mode === 'series') $('cupOpp').onchange = (e) => { pick.opp = e.target.value; if (pick.opp === pick.user) pick.user = NATIONS.find((n) => n.id !== pick.opp).id; render(); };
      return;
    }
    const s = C.status(cup), next = C.nextFixture(cup);
    let html = '';
    if (s.over) html += `<div class="champ" style="border-color:${hex(teamById(s.champion).colors.secondary)}"><span>🏆 ${s.champion === cup.user ? 'You are the champions' : 'Champions'}</span><b>${esc(teamName(teamById(s.champion)))}</b></div>`;
    if (next) html += `<div class="next"><span>${esc(C.STAGES[next.stage])}${next.group ? ` · Pool ${next.group}` : ''} · ${esc(parkById(teamById(next.home).park).name)}</span><div class="vs-row">${teamBlock(teamById(next.away), next.away === cup.user ? 'You' : 'Visitors')}<span class="vs-at">AT</span>${teamBlock(teamById(next.home), next.home === cup.user ? 'You' : 'Home')}</div></div>`;
    html += `<div class="row">${next ? '<button class="big" type="button" data-cup="play">Play ball</button>' : ''}<button class="big alt" type="button" data-cup="end">${s.over ? 'New competition' : 'Abandon'}</button></div>`;
    if (cup.kind === 'series') { const sc = C.seriesScore(cup); html += `<h2>Best of ${cup.length}: ${sc.userWins}–${sc.oppWins}</h2><ul class="games">${cup.fixtures.filter((f) => f.result).map((f) => line(cup, f)).join('')}</ul>`; }
    else {
      const ko = cup.fixtures.filter((f) => f.stage !== 'pool');
      for (const stage of ['final', 'semis', 'quarters']) if (ko.some((f) => f.stage === stage)) html += `<h2>${C.STAGES[stage]}</h2><ul class="games">${ko.filter((f) => f.stage === stage).map((f) => line(cup, f)).join('')}</ul>`;
      if (cup.groups) html += `<div class="pools">${C.GROUPS.map((g) => `<table><caption>Pool ${g}</caption><tr><th></th><th>W</th><th>L</th><th>+/−</th></tr>${C.table(cup, g).map((r, i) => `<tr class="${i < 2 ? 'thru' : ''}"><td>${name(cup, r.id)}</td><td>${r.won}</td><td>${r.lost}</td><td>${r.for - r.against > 0 ? '+' : ''}${r.for - r.against}</td></tr>`).join('')}</table>`).join('')}</div>`;
    }
    body.innerHTML = html;
  }
  function cupAction(action, button) {
    if (action === 'start') {
      const seed = crypto.getRandomValues(new Uint32Array(1))[0];
      C.saveCup(localStorage, mode, C.newCup({ kind: mode, user: pick.user, opp: pick.opp, length: pick.length, innings: cfg.innings, seed }));
      render();
    } else if (action === 'end') {
      const cup = C.loadCup(localStorage, mode);
      if (cup && !C.status(cup).over && button.dataset.sure !== '1') { button.dataset.sure = '1'; button.textContent = 'Tap again to abandon'; return; }
      C.saveCup(localStorage, mode, null); render();
    } else { const cup = C.loadCup(localStorage, mode), f = cup && C.nextFixture(cup); if (f) playCup(cup, f); }
  }

  function challenges() {
    $('challengeList').innerHTML = CHALLENGES.map((c) => `<button type="button" class="tile ${progress.challenges[c.id] ? 'gold' : ''}" data-challenge="${c.id}"><b>${esc(c.name)}${progress.challenges[c.id] ? ' ✓' : ''}</b><small>${esc(c.text)}</small></button>`).join('');
  }
  function record() {
    let longest = 0; try { longest = JSON.parse(localStorage.getItem('baseball-practice'))?.longest || 0; } catch { /* none yet */ }
    $('recordBody').innerHTML = `<div class="stats">${[['Wins', progress.wins], ['Losses', progress.losses], ['Daily streak', progress.streak.n], ['Best streak', progress.streak.best], ['Longest hit', longest ? `${longest} ft` : '–']].map(([k, v]) => `<div><b>${v}</b><span>${k}</span></div>`).join('')}</div>
      <ul class="badges">${Object.entries(BADGES).map(([id, [n, how]]) => `<li class="${progress.badges[id] ? 'got' : ''}"><b>${progress.badges[id] ? '🏅' : '○'} ${n}</b><span>${how}</span></li>`).join('')}</ul>`;
  }

  function settings() {
    $('opts').innerHTML = SETTINGS.map(([k, label, items]) => select(k, label, items, cfg[k])).join('');
    for (const [k] of SETTINGS) $(`o_${k}`).onchange = (e) => { cfg[k] = k === 'volume' ? Number(e.target.value) : e.target.value; saveCfg(); if (k === 'graphics') location.reload(); };   // the renderer and figures are built at load
  }

  function render() {
    ({ home: banner, setup, picker, cup: cupScreen, settings, challenges, record })[screen]?.();
  }

  // ------------------------------------------------------------ input
  $('menu').addEventListener('click', (e) => {
    const el = e.target.closest('button'); if (!el) return;
    if (el.id === 'enter') go('home');
    else if (el.id === 'learnYes') startLesson({ easy: true });
    else if (el.id === 'learnNo') { progress.welcomed = true; keep(); render(); }
    else if (el.id === 'lessonBtn') startLesson();
    else if (el.dataset.challenge) startChallenge(el.dataset.challenge);
    else if (el.dataset.go) { if (el.dataset.mode) mode = el.dataset.mode; go(el.dataset.go); }
    else if (el.dataset.park) choosePark(el.dataset.park);
    else if (el.dataset.cup) cupAction(el.dataset.cup, el);
    else if (el.dataset.k) {
      const k = el.dataset.k, v = el.dataset.v;
      if (k === 'level') filter.level = v; else if (k === 'ptime') filter.time = v; else if (k === 'length') pick.length = Number(v);
      else if (k === 'sides') { const nations = v === 'nations'; if (nations !== !!teamById(cfg.home).nation) { cfg.away = nations ? 'nat-usa' : 'coyotes'; cfg.home = nations ? 'nat-jpn' : 'gulls'; cfg.park = 'home'; preview(); } }
      else { cfg[k] = k === 'innings' ? Number(v) : v; }
      saveCfg(); render();
      $('menu').querySelector(`[data-screen="${screen}"] [data-k="${k}"][data-v="${v}"]`)?.focus();
    }
  });
  $('parkSearch').addEventListener('input', (e) => { filter.q = e.target.value; cards(); });
  addEventListener('keydown', (e) => {
    if ($('menu').style.display === 'none' || ['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return;
    if (screen === 'splash') { e.preventDefault(); go('home'); }
    else if (e.key === 'Escape' && screen !== 'home') go(screen === 'picker' ? 'setup' : 'home');
  });

  return {
    go,
    /** Shown when a game is left: where the person was, or the home screen. */
    open(next = screen) { go(next); },
    openCup(kind) { mode = kind; go('cup'); },
    get screen() { return screen; },
  };
}
