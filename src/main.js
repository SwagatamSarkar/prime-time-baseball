// Prime Time Baseball: the browser side. The rules and the physics are in game.js and its neighbours (pure and tested); this file
// reads the keys, runs the TV broadcast (cameras, graphics, cutscenes, replays), the crowd and the sound, and calls the engine for the
// things any game needs (seeds, share links, screens, sound, the crowd model, replays, hit-stop, quality, the WebGL guard).
import { playIntro } from './intro.js';
import * as THREE from 'three';
import { seedRandom, forkRng, randomSeed } from '@prime-time/engine/core/rng.js';
import { pixelRatioFor, normalizeTier, startsLowUa } from '@prime-time/engine/render/quality.js';
import { showNoWebGL, createGlGuard } from '@prime-time/engine/render/glguard.js';
import { FxClock } from '@prime-time/engine/render/fxclock.js';
import { CrowdMood, noiseBase } from '@prime-time/engine/stadium/crowd.js';
import { FrameRing, BallRecorder, createReplayTiming, bracket, blend } from '@prime-time/engine/camera/replay.js';
import { collectNodes, frameSize, capture, apply } from '@prime-time/engine/camera/replayrig.js';
import { esc } from '@prime-time/engine/core/esc.js';
import { Match, METER_T, METER_SWEET } from './game.js';
import { snapshot } from './play.js';
import { TEAMS, teamById, teamName, rosterOf, DIFFICULTY } from './teams.js';
import { PARKS, parkById, LEVELS, TIMES, WEATHERS, weatherFor } from './field.js';
import { TIME_LABEL, WEATHER_LABEL, lookFor, timeFor } from './look.js';
import { PITCH_TYPES } from './pitch.js';
import { isStrike } from './pitch.js';
import { AIM_RADIUS } from './bat.js';
import { HIT_Z, PLATE_Z, ZONE } from './field.js';
import * as R from './rules/index.js';
import { suggest } from './suggest.js';
import { buildPark, buildSky, shade } from './view.js';
import { Stage, UPRIGHT_PLAY } from './stage.js';
import { lightFigures } from './rigfigures.js';
import { Broadcast, say, pitchName, statLine, hex, inkOn } from './broadcast.js';
import { BoxScore } from './boxscore.js';
import { Director, chooseShot, preShot } from './director.js';
import { drawRadar, radarMarks } from './radar.js';
import { SoundFX } from './audio.js';
import { canChange } from './states.js';
import { pressureOf, Momentum } from './pressure.js';
import { controlsHint, swingCue, swingFeedback } from './coach.js';
import { stealFrom } from './steal.js';
import { staminaFor, tiredness, tiredWord } from './bullpen.js';
import { createMenu } from './menu.js';
import { Practice, SPEEDS, PLACES, SETUP, newTally, tally } from './modes/nets.js';
import { Lesson, STEPS } from './modes/lesson.js';
import { CHALLENGES, challengeById, setUp } from './modes/challenges.js';
import { canSim, startSim, stepSim, simSummary } from './modes/siminning.js';
import { plainCall } from './plain.js';
import * as P from './progress.js';
import { ChartLog, spraySvg, pitchSvg, HIT_KEY, PITCH_KEY } from './charts.js';
import { halfStart, halfRecap, dueUp, pitcherLine } from './halftime.js';
import { loadCup, saveCup, nextFixture, record } from './modes/cup.js';
import { simFixture } from './modes/cupsim.js';
import { dailyGame, randomGame, gameFromLink, linkFor, dateKey, shareNote } from './shareplay.js';

const BUILD = '0.40.1';
const $ = (id) => document.getElementById(id);
const canvas = $('c'), ov = $('ov'), octx = ov.getContext('2d');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); } catch { showNoWebGL(); throw new Error('no WebGL'); }
const params = new URLSearchParams(location.search);
// The graphics level: ?quality=, else the menu's choice, else Low on a phone or tablet and High on a computer.
const savedGraphics = () => { try { const v = JSON.parse(localStorage.getItem('baseball-cfg'))?.graphics; return v === 'auto' ? null : v; } catch { return null; } };
const tier = normalizeTier(params.get('quality') || savedGraphics() || (startsLowUa(navigator.userAgent) ? 'low' : 'high'));
renderer.setPixelRatio(pixelRatioFor(tier, window.devicePixelRatio, startsLowUa(navigator.userAgent)));
const guard = createGlGuard(canvas, { onRestored() { /* the park is rebuilt on the next game */ } });

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 0.3, 2400);
// Colour and shadows: neutral tone mapping everywhere, sun shadows on Standard and High (Low keeps to the cheap picture).
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = tier !== 'low';
renderer.shadowMap.type = THREE.PCFShadowMap;
const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.4); scene.add(sun); scene.add(sun.target);
// one shadow map over the diamond, the stands round it and most of the outfield
sun.castShadow = tier !== 'low';
sun.shadow.mapSize.setScalar(tier === 'high' ? 4096 : 2048);
Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 40, far: 380 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04; sun.shadow.radius = 2;
// The pitcher and batter are on the engine's shared rig with the smooth body. ?rig=parts is the same rig with its stacked-part
// body; ?rig=old is the earlier figures, for comparing frame rates and looks.
const rigBuild = params.get('rig') === 'old' ? null : params.get('rig') === 'parts' ? 'classic' : 'smooth';
const stage = new Stage(scene, { rig: rigBuild, detail: tier });
shade(stage.group, true, false);
const sound = new SoundFX();
const bc = new Broadcast($);
const director = new Director();
const fx = new FxClock();
const timing = createReplayTiming({ startFlag: 1, impactFlag: 2, leadIn: 0.5, slowRate: 0.35, slowAfterImpact: 1.1 });
const rec = new BallRecorder((size) => new FrameRing(1000, size));
let nodes = null;

// ------------------------------------------------------------ settings
const DEFAULTS = { away: 'coyotes', home: 'gulls', park: 'home', time: 'auto', weather: 'auto', innings: 3, difficulty: 'pro', human: 'home', assist: 'full', camera: 'broadcast', cuts: 'full', speech: 'off', volume: 80, why: 'surprising', tips: 'auto', hints: 'on', ring: 'auto', graphics: 'auto', plain: 'auto' };
let cfg = { ...DEFAULTS };
try { Object.assign(cfg, JSON.parse(localStorage.getItem('baseball-cfg') || '{}')); } catch { /* storage may be off */ }
const saveCfg = () => { try { localStorage.setItem('baseball-cfg', JSON.stringify(cfg)); } catch { /* storage may be off */ } };
for (const k of Object.keys(DEFAULTS)) { const v = params.get(k); if (v !== null) cfg[k] = k === 'innings' || k === 'volume' ? Number(v) : v; }
if (cfg.away === cfg.home || !!teamById(cfg.away).nation !== !!teamById(cfg.home).nation) { cfg.away = DEFAULTS.away; cfg.home = DEFAULTS.home; }

// ------------------------------------------------------------ state
let state = 'menu', m = null, game = null, parkView = null, park = null, look = null, weather = 'clear', time = 'day';
const box = new BoxScore();
let acc = 0, last = performance.now(), simT = 0, paused = false, mood = null, waveT = -1, waveDur = 0, thunderAt = 0;
const st = { camera: 'broadcast', cutscene: false, homer: false, fielded: false, hadPlay: false };
let scenes = [], rplay = null, recEnd = -1, flags = 0, simAdvanced = 0, autoReplayAt = -1, lastSnap = null, overShown = false, previewT = 0, previewTimer = 0;
const aim = { x: 0, y: 0.8 }, keys = new Set();
const go = (next) => { if (state !== next && !canChange(state, next)) console.warn('baseball: state change not in the table', state, next); state = next; };

// ------------------------------------------------------------ the park and the light
function applyLook() {
  scene.background = new THREE.Color(look.horizon);
  hemi.color.set(look.hemiSky); hemi.groundColor.set(look.hemiGround); hemi.intensity = look.hemi;
  sun.color.set(look.sunColor); sun.intensity = look.sun; sun.target.position.set(0, 0, -30); sun.position.set(...look.sunDir).setLength(200).add(sun.target.position);
  renderer.toneMappingExposure = look.exposure;
  if (rigBuild) lightFigures(time);
}
let skyView = null;
function buildScene(parkObj, home, away, seed) {
  if (parkView) { scene.remove(parkView.group); parkView.dispose(); }
  if (skyView) { scene.remove(skyView.group); skyView.group.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); }
  parkView = buildPark(parkObj, { tier, time, weather, home, away, seed }); scene.add(parkView.group);
  skyView = buildSky(look); scene.add(skyView.group);
  applyLook();
}
/** Day, twilight, night, in turn, during a game: only the picture changes, so the park is rebuilt and the match is untouched. */
function cycleTime() {
  if (!m || state === 'menu' || sim) return;
  time = TIMES[(TIMES.indexOf(time) + 1) % TIMES.length]; look = lookFor(time, weather); game.time = time;
  buildScene(park, m.teams.home, m.teams.away, game.seed);
  thunderAt = weather === 'rain' && time === 'night' ? performance.now() / 1000 + 8 + Math.random() * 20 : 1e9;
  refreshBug(); parkView.step(performance.now(), mood.v, -9, camera);
  $('pauseTime').textContent = `Time: ${TIME_LABEL[time]}`; bc.caption(TIME_LABEL[time], 1500);
}
const pickPark = (c) => parkById(c.park === 'home' ? teamById(c.home).park : c.park);

// ------------------------------------------------------------ cutscenes (timed steps; a blocking one pauses the match)
function scene_(def) { scenes.push({ t: 0, fired: 0, block: false, skippable: true, ...def }); st.cutscene = scenes.some((s) => s.block); }
function runScenes(raw) {
  for (const s of scenes) { s.t += raw; while (s.fired < s.steps.length && s.t >= s.steps[s.fired].at) s.steps[s.fired++].fn(); }
  const done = scenes.filter((s) => s.t >= s.dur);
  if (done.length) { scenes = scenes.filter((s) => s.t < s.dur); for (const s of done) if (s.onEnd) s.onEnd(); }
  st.cutscene = scenes.some((s) => s.block);
  $('skip').classList.toggle('show', scenes.some((s) => s.block && s.skippable));
  $('picker').style.visibility = st.cutscene ? 'hidden' : 'visible';
}
function skipScene() { const s = scenes.find((x) => x.block && x.skippable); if (s) { s.t = s.dur; } }
const charts = new ChartLog();
let drill = null;   // batting practice: the tally of this session
const progress = P.load(localStorage);
const keep = () => P.save(localStorage, progress);
function earn(id) { const name = P.award(progress, id); if (!name) return; keep(); setTimeout(() => showWhy(`🏅 Badge earned: ${name}`, 4000), 900); }
const solo = () => !!(drill || game?.lesson);   // no scoreboard, no cards: practice or the lesson
const dur = (x) => (cfg.cuts === 'short' ? x * 0.55 : x);

/** The two clubs side by side in their colours, each with its starting pitcher. */
function vsRow(away, home, rosters) {
  const box = (t, side) => `<div class="vs-team" style="background:${hex(t.colors.primary)};color:${inkOn(t.colors.primary)};border-color:${hex(t.colors.secondary)}"><span>${side === 'away' ? 'Visitors' : 'Home'}</span><b>${esc(teamName(t))}</b><small>SP ${esc(rosters[side].pitcher.name)}</small></div>`;
  return `<div class="vs-row">${box(away, 'away')}<span class="vs-at">AT</span>${box(home, 'home')}</div>`;
}
function introScene() {
  const away = m.teams.away, home = m.teams.home;
  const venue = `${esc(park.name)}`, wx = `${esc(TIME_LABEL[time])} · ${esc(WEATHER_LABEL[weather])}`;
  if (cfg.cuts === 'off') { director.cut(preShot(m, st)); bc.pitcherCard(m, 3500); return; }
  const D = dur(7.5);
  director.cut('flyover', { dur: D });
  sound.sting('open'); sound.setPressure(0.2);
  scene_({
    block: true, dur: D,
    steps: [
      { at: 0.1, fn: () => bc.bumper(`<span class="live">LIVE</span><h2>${esc(LEVELS[park.level])} · ${esc(park.city)}, ${esc(park.st)}</h2><h1>${venue}</h1><h2>${wx}</h2>`, 0, 'clear') },
      { at: dur(2.6), fn: () => { sound.chime(); bc.bumper(`<h2>${esc(m.opts.innings + '-inning game')}</h2>${vsRow(away, home, m.rosters)}`, 0); } },
      { at: dur(5.4), fn: () => { bc.bumper('<h1>Play ball!</h1>', 0, 'clear'); sound.cheer(0.5); sound.organTune('walkup'); } },
    ],
    onEnd: () => { bc.hideBumper(); if (!st.lock) director.cut(preShot(m, st)); bc.pitcherCard(m, 4000); afterScene(); },
  });
}
function afterScene() { /* the sim resumes by itself once no blocking scene is left */ }

// The break between half innings, as television has it: the score card, then the pitcher warming up with who is due up.
let half = null;   // the figures as the half began
const BREAK = { card: 3.2, next: 3.2 };
function endBreak() { document.body.classList.remove('atbreak'); stage.warmUp(false); }
function halfScene() {
  if (cfg.cuts === 'off') { bc.pitcherCard(m, 3000); return; }
  const g = m.g, ended = g.half === 'bot' ? `Middle of the ${R.ordinal(g.inning)}` : `End of the ${R.ordinal(g.inning - 1)}`;
  const side = R.other(m.batting), batted = m.teams[side], next = m.teams[m.batting], hit = charts.batted(side);
  const spray = hit.length ? `<div class="mini"><small>${esc(batted.abbr)} batted balls</small>${spraySvg(park, hit)}</div>` : '';
  const recap = `${batted.abbr}: ${halfRecap(m, half)}`, wipe = () => bc.wipe(next.colors.primary, next.colors.secondary);
  let fresh = false;
  director.cut('orbit'); sound.sting('close'); document.body.classList.add('atbreak'); bc.hideBanner(); wipe();
  scene_({
    block: true, dur: dur(BREAK.card + BREAK.next),
    steps: [
      { at: 0.05, fn: () => bc.breakScore(m, ended, recap, spray) },
      { at: dur(2.4), fn: () => { if (g.inning === 7 && g.half === 'bot') sound.organTune('stretch'); } },
      { at: dur(BREAK.card), fn: () => {
        // a reliever is introduced here, so there is no jog from the bullpen afterwards
        if (newArm && newArm.pitcher.id === m.pitcher.id) { stage.newArm(m); stage.toSpots(); newArm = null; fresh = true; }
        wipe(); stage.warmUp(true); director.cut('warmup'); bc.breakNext(m, dueUp(m), pitcherLine(m, box), fresh);
      } },
    ],
    onEnd: () => { endBreak(); bc.hideBumper(); wipe(); if (!st.lock) director.cut(preShot(m, st)); bc.pitcherCard(m, 3600); },
  });
}

function homerScene() {
  st.homer = true; const b = stage.ballPos, phi = Math.atan2(b.x, -b.z) * 180 / Math.PI;
  director.cut('bleachers'); bc.banner('HOME RUN!', 'big', 2600); sound.horn(); sound.cheer(1); sound.organ();
  const crowd = (s) => mood.hit(s);
  crowd(m.batting === 'home' ? 'bigA' : 'bigB');
  fx.trigger({ flash: 0.5, shake: 0.5, shakeDur: 0.4, punch: 0.04, punchDur: 0.3 });
  scene_({ block: false, dur: dur(4.2), steps: [{ at: dur(1.9), fn: () => director.cut('crowd', { phi: clampPhi(phi) }) }, { at: dur(3.3), fn: () => { if (m.phase === 'play') director.cut('track'); } }], onEnd: () => { st.homer = false; } });
}
const clampPhi = (p) => Math.max(-70, Math.min(70, p));

// ------------------------------------------------------------ starting a game
async function startGame(setup) {
  sound.init(); sound.setVolume(cfg.volume);
  const seed = setup.seed ?? randomSeed();
  seedRandom(seed);
  const hp = parkById(setup.park || (cfg.park === 'home' ? teamById(setup.home).park : cfg.park));
  park = hp; const wxRnd = forkRng(seed, 'weather');
  weather = WEATHERS.includes(setup.weather) ? setup.weather : cfg.weather !== 'auto' && WEATHERS.includes(cfg.weather) ? cfg.weather : weatherFor(hp, wxRnd);
  time = TIMES.includes(setup.time) ? setup.time : timeFor(hp, cfg.time);
  look = lookFor(time, weather);
  game = { ...setup, seed, park: hp.id, time, weather };
  m = new (setup.lesson ? Lesson : setup.practice ? Practice : Match)({ feed: cfg.feed, away: setup.away, home: setup.home, innings: setup.innings, difficulty: setup.lesson ? 'rookie' : cfg.difficulty, human: setup.human ?? cfg.human, assist: cfg.assist, park: hp.id, start: setup.start, single: setup.single });
  if (setup.challenge) setUp(m, challengeById(setup.challenge));
  buildScene(hp, m.teams.home, m.teams.away, seed);
  mood = new CrowdMood(Math.random, { sides: ['a', 'b', 'neutral'], reactions: {
    goodA: { a: 0.8, b: -0.5, neutral: 0.5, hold: 2 }, goodB: { a: -0.5, b: 0.8, neutral: 0.5, hold: 2 },
    bigA: { a: 1, b: -0.8, neutral: 0.9, hold: 4 }, bigB: { a: -0.8, b: 1, neutral: 0.9, hold: 4 },
    tense: { a: 0.3, b: 0.3, neutral: 0.35, hold: 1.4 }, groan: { a: -0.4, b: -0.4, neutral: -0.2, hold: 1.2 } } });
  sound.rain(weather === 'rain' ? 1 : 0); thunderAt = weather === 'rain' && time === 'night' ? 8 + Math.random() * 20 : 1e9;
  momentum = new Momentum(m.g);
  box.reset(); charts.reset(); drill = setup.practice ? newTally() : null;
  document.body.classList.toggle('drill', !!drill); document.body.classList.toggle('lesson', !!setup.lesson); closeCharts();
  endBreak(); stage.group.visible = true; stage.t = 0; stage.dressAll(m); rec.reset(); nodes = collectNodes(stage.roots);
  dropSim(); document.body.classList.toggle('nosim', !!(drill || setup.lesson || setup.challenge));
  st.camera = cfg.camera; st.homer = false; st.fielded = false; st.hadPlay = false; scenes = []; rplay = null; overShown = false; paused = false;
  acc = 0; simT = 0; hideWhy(); bc.clearDots(); bc.hidePitchInfo(); bc.setSpeech(cfg.speech === 'on');
  $('menu').style.display = 'none'; $('over').style.display = 'none'; $('pause').style.display = 'none'; $('bumper').className = '';
  go('game');
  $('pauseTime').textContent = `Time: ${TIME_LABEL[time]}`;
  for (const e of m.drain()) onEvent(e);
  refreshBug(); buildPicker(); note_ = ''; newArm = null; warned.clear();
  if (drill) { director.cut(preShot(m, st)); buildDrill(); }
  else if (setup.lesson) { director.cut(preShot(m, st)); showLesson(); }
  else if (setup.challenge) { director.cut(preShot(m, st)); showWhy(challengeById(setup.challenge).text, 6000); bc.batterCard(m); }
  else introScene();
}

// ------------------------------------------------------------ match events -> sound, crowd, graphics
// A pitching change is shown once nothing else holds the screen: the new pitcher jogs in, close, with a card.
let newArm = null;
const warned = new Set();
function changeScene() {
  const { pitcher } = newArm; newArm = null;
  if (m.pitcher.id !== pitcher.id) return;
  const text = `Pitching change: #${pitcher.num} ${pitcher.name}`;
  if (cfg.cuts === 'off') { bc.caption(text, 2600); bc.pitcherCard(m, 3000); return; }
  stage.newArm(m); director.cut('newArm'); sound.sting('open');
  bc.caption(text, 2800); bc.pitcherCard(m, 2800); bc.hidePitchInfo();
  scene_({ block: true, dur: dur(3), steps: [], onEnd: () => { if (!st.lock) director.cut(preShot(m, st)); bc.batterCard(m); } });
}
/** Say once that your pitcher is tiring, so the bullpen is not a surprise. */
function warnTired() {
  if (!m.humanPitches || !m.tired || warned.has(m.pitcher.id)) return;
  warned.add(m.pitcher.id);
  showWhy(`${m.pitcher.name} is tiring: slower and wilder from here. Bring in a reliever with BULLPEN (N).`, 6000);
}
const homeSide = () => m.batting === 'home';
let momentum = null, pinchNote = '';
const lineScore = (g) => ({ line: g.line, hits: g.hits, errors: g.errors, innings: g.innings });
const refreshBug = () => { bc.bug(m, { pressure: pressureOf(m.g), momentum: momentum.value }); parkView.board.draw({ ...lineScore(m.g), home: m.g.score.home, away: m.g.score.away, text: `${R.halfLabel(m.g)} · ${m.g.outs} out · ${m.g.balls}-${m.g.strikes}` }); };
function goodFor(side, big) { mood.hit((big ? 'big' : 'good') + (side === 'home' ? 'A' : 'B')); }
function cheerLevel(kind) { return { homer: 1, triple: 0.8, double: 0.65, single: 0.45, walk: 0.3, stolenBase: 0.4, strikeout: 0.45, dp: 0.7, out: 0.2 }[kind] ?? 0.25; }

function onEvent(e) {
  stage.onEvent(e, m); box.onEvent(e, m); charts.onEvent(e, m);
  if (drill) drillEvent(e);
  if (game.lesson) {
    m.watch(e);
    if (e.type === 'lessonPassed') markLesson(e.id);
    if (e.type === 'lessonStep') newLesson();
    if (e.type === 'lessonDone') { lessonDone(); return; }
    if (e.type === 'batter') buildPicker();
    showLesson();
  }
  switch (e.type) {
    case 'half':
      if (!e.first) halfScene();
      half = halfStart(m); refreshBug(); break;
    case 'batter':
      st.fielded = false; st.hadPlay = false; st.homer = false;   // recEnd stands: this comes 1 s after a ball or strike, inside the replay's tail
      refreshBug(); buildPicker();
      if (state === 'game' && !solo()) setTimeout(() => { if (m && m.phase !== 'over' && !st.cutscene) bc.batterCard(m); }, 350);
      sound.setPressure(noiseBase(R.leverage(m.g)));
      if (!st.cutscene && !st.homer && !st.lock) director.cut(preShot(m, st));
      bc.hidePitchInfo();
      if (state === 'game' && !solo()) { showTip(); callPressure(); if (pinchNote) bc.caption(pinchNote, 2600); }
      pinchNote = '';
      break;
    case 'windup': sound.whoosh(); note_ = ''; break;
    case 'pitchingChange': newArm = { ...e }; buildPicker(); break;
    case 'pinchHit': pinchNote = `Pinch hitter: #${e.batter.num} ${e.batter.name}`; break;
    case 'runnerGoes': bc.caption('The runner goes!', 1600); break;
    case 'throwDown': sound.whoosh(); break;
    case 'pickoffThrow': sound.whoosh(); $('lower').classList.remove('show'); bc.caption(`Throw to ${e.from === 1 ? 'first' : 'second'}...`, 1100); break;
    case 'pickoffSafe': sound.glove(0.9); sound.call('safe'); bc.caption('Back in time.', 1200); buildPicker(); break;
    case 'release': {
      if (solo()) $('lower').classList.remove('show');
      nodes = collectNodes(stage.roots); rec.begin(frameSize(nodes)); flags |= 1; recEnd = -1;
      warnTired();
      bc.pitchInfo(e.mph, pitchName(e.ptype)); sound.whoosh(); break;
    }
    case 'swing': sound.whoosh(); if (e.human) note_ = swingFeedback(m.swung, m.batter.hand, { aimed: m.opts.assist !== 'timing' }); break;
    case 'take': bc.addDot(e.x, e.y, e.strike); sound.pop(); sound.call(e.strike ? 'strike' : 'ball'); break;
    case 'whiff': { const l = m.lastLoc || [0, 0.8]; bc.addDot(l[0], l[1], isStrike(l[0], l[1])); sound.pop(0.8); mood.hit(m.fielding === 'home' ? 'goodA' : 'goodB'); break; }
    case 'tip': sound.crack(0.15); break;
    case 'square': if (e.on) bc.caption(say('bunt'), 1100); sound.ui(); break;
    case 'bunt': {
      sound.crack(e.result === 'hit' ? 0.2 : 0.1);
      if (e.result === 'miss') mood.hit(m.fielding === 'home' ? 'goodA' : 'goodB');
      break;
    }
    case 'hit': {
      $('lower').classList.remove('show'); hideWhy();
      flags |= 2; st.hadPlay = true; st.fielded = false; st.homer = false;
      const l = m.lastLoc || [0, 0.8]; bc.addDot(l[0], l[1], isStrike(l[0], l[1]));
      sound.crack(e.q); fx.trigger({ hitStop: 0.03 + 0.05 * e.q, slowDur: 0.55, slowScale: 0.5, shake: 0.15 + 0.25 * e.q, shakeDur: 0.25 });
      mood.hit('tense'); sound.ooh(0.4 + 0.5 * e.q);
      const spot = m.play?.pred?.landed;
      bc.hitInfo({ mph: Math.round(e.ev * 2.237), angle: Math.round(e.la), feet: spot && e.la > 8 ? Math.round(Math.hypot(spot.x, spot.z) * 3.281) : 0 }); break;
    }
    case 'play:catch': case 'play:field': st.fielded = true; sound.glove(); if (e.type === 'play:catch') sound.clap(3, 0.4); break;
    case 'play:bobble': case 'play:drop': sound.gasp(); mood.hit('groan'); break;
    case 'play:throw': sound.whoosh(); break;
    case 'play:receive': sound.glove(0.9); break;
    case 'play:wall': sound.thump(0.9); sound.ooh(0.7); break;
    case 'play:landed': sound.thump(0.5); break;
    case 'play:out': sound.glove(1); sound.call('out'); break;
    case 'play:homer': homerScene(); break;
    case 'play:infieldfly': bc.banner('Infield fly: batter out', '', 1800); break;
    case 'play:groundrule': bc.banner('Ground-rule double', '', 1800); break;
    case 'play:foul': case 'play:foulout': break;
    case 'play:score': sound.clap(6, 0.9); break;
    case 'runs': { goodFor(e.side, e.runs > 1 || e.tied); sound.cheer(Math.min(1, 0.5 + e.runs * 0.2)); sound.organTune('walkup'); parkView.board.draw({ ...lineScore(m.g), home: e.score.home, away: e.score.away, text: 'RUN SCORES' }); break; }
    case 'result': onResult(e); break;
    case 'over': onOver(e); break;
    default: break;
  }
}

let whyTimer = 0;
function showWhy(text, ms = 5000) {
  const el = $('why'); el.textContent = text; el.classList.add('show');
  clearTimeout(whyTimer); whyTimer = setTimeout(() => el.classList.remove('show'), ms);
}
const hideWhy = () => { clearTimeout(whyTimer); $('why').classList.remove('show'); };
/** A suggestion before the at-bat, if the player wants them and this side is theirs. */
function showTip() {
  if (cfg.tips === 'off' || (cfg.tips === 'auto' && cfg.difficulty !== 'rookie')) return;
  const tip = suggest(m.g, { power: m.batter.power, bench: Math.max(0, ...m.bench.map((p) => p.power)), tired: m.tired > 0, speed: (id) => (m.players[id] || { speed: 0.5 }).speed }).find((t) => (t.side === m.fielding ? m.humanPitches : m.humanBats));
  if (tip) showWhy(`Suggested: ${{ steal: 'steal a base (G)', bunt: 'bunt (B)', pinchHit: 'a pinch hitter (H)', changePitcher: 'a pitching change (N)' }[tip.action] || 'intentional walk (I)'}. ${tip.reason}`, 6000);
}
/** A tense at-bat is called out as the batter steps in. */
function callPressure() {
  const p = pressureOf(m.g);
  if (p.level >= 2 && p.note && !st.cutscene) bc.caption(`${p.label}: ${p.note}`, 2600);
}
function onResult(e) {
  if (solo()) {
    if (!['strike', 'ball', 'foul'].includes(e.kind)) { bc.banner(e.text, e.kind === 'out' ? 'bad' : 'good', 1400); if (e.kind === 'homer') sound.cheer(1); }
    recEnd = simT + 1.4; return;
  }
  const w = m.lastWhy;
  if (w && cfg.why !== 'off' && (w.surprising || cfg.why === 'all')) showWhy(w.why);
  else if (cfg.plain === 'on' || (cfg.plain === 'auto' && cfg.difficulty === 'rookie')) { const text = plainCall(e.kind, m.g); if (text) showWhy(text, 4200); }
  const badge = !game.lesson && P.badgeFor(e.kind, m.opts.human, charts.now?.bat); if (badge) earn(badge);
  const k = e.kind, bat = m.batting, fld = m.fielding;
  const small = k === 'strike' || k === 'ball' || k === 'foul';
  recEnd = simT + 1.4;   // before the early return below: every pitch can be replayed, not only a ball in play
  const swing = momentum.update(m.g, e.pa);
  refreshBug();
  if (k === 'foul') sound.call('foul');
  if (k === 'stolenBase') sound.call('safe'); else if (k === 'caughtStealing' || k === 'pickoff') sound.call('out');
  if (small) { bc.caption(`${say(k === 'strike' && m.swung ? 'whiff' : k)}  ${R.countText(m.g)}`, 1800); return; }
  const hitKinds = ['single', 'double', 'triple', 'homer'], goodBat = hitKinds.includes(k) || k === 'walk' || k === 'ibb' || k === 'droppedThird' || k === 'hbp' || k === 'error' || k === 'stolenBase';
  const label = e.text.startsWith('Strikeout') ? 'STRIKEOUT' : e.text;
  if (m.lastResult?.end !== 'homer') bc.banner(label, goodBat ? 'good' : 'bad', 1900);
  // a play that moves the game a long way says so
  const team = m.teams[swing >= 0 ? 'home' : 'away'];
  bc.caption(Math.abs(swing) >= 0.15 && !m.g.over ? `Big swing to ${team.nick}: now ${Math.round((swing >= 0 ? momentum.wp : 1 - momentum.wp) * 100)}% to win` : say(k === 'foulout' ? 'foulout' : k), 2600);
  if (goodBat) goodFor(bat, hitKinds.includes(k) && k !== 'single'); else goodFor(fld, k === 'dp');
  if (k === 'strikeout') { sound.call(e.text === 'Strikeout looking' ? 'strikethree' : 'out'); sound.organTune('strikeout'); sound.clap(6, 0.8); }
  else if (k === 'dp') sound.organTune('double');
  else if (k === 'double' || k === 'triple') sound.organTune('hit');
  sound[goodBat ? 'cheer' : 'clap'](...(goodBat ? [cheerLevel(k)] : [4, 0.7]));
  if (k === 'homer' && cfg.cuts !== 'off') autoReplayAt = 1.3;
  if (k === 'strikeout' && !st.hadPlay) { /* the iso shot is chosen by chooseShot */ }
}
function onOver(e) {
  go('over'); recEnd = simT + 0.5;
  const w = e.winner, away = m.teams.away, home = m.teams.home;
  const wt = m.teams[w];
  bc.banner(`${wt.nick} win!`, 'big', 3000); sound.sting('close'); sound.cheer(1); sound.organ();
  director.cut('final'); mood.hit(w === 'home' ? 'bigA' : 'bigB');
  // a cup game is written down now, so leaving early cannot lose it
  const tag = game.cup, cup = tag ? recordCup(tag, { home: m.g.score.home, away: m.g.score.away }) : null;
  // the person's own record: only a game one person played to the end
  const human = m.opts.human, mine = human === 'home' || human === 'away', won = mine && w === human, challenge = game.challenge;
  if (challenge) { if (won) { progress.challenges[challenge] = true; keep(); earn('challenge'); } }
  else if (mine) {
    progress[won ? 'wins' : 'losses']++;
    if (game.kind === 'daily') P.playedDaily(progress, game.date);
    keep(); if (won) earn('win'); if (progress.streak.n >= 3) earn('streak3');
  }
  const link = location.origin + location.pathname + linkFor({ seed: game.seed, build: BUILD, away: m.opts.away, home: m.opts.home, innings: m.opts.innings, park: park.id, time, weather });
  setTimeout(() => {
    if (state !== 'over') return;
    $('over').style.display = 'flex'; overShown = true; HUD.forEach((id) => { $(id).style.visibility = 'hidden'; }); bc.hidePitchInfo();
    $('overCard').innerHTML = `<span class="live" style="background:#b0182e;padding:2px 12px;border-radius:4px;font-weight:900;letter-spacing:.2em;font-size:14px">FINAL</span><div class="final-row">${[away, home].map((t, i) => `<div style="background:${hex(t.colors.primary)};color:${inkOn(t.colors.primary)};border-color:${hex(t.colors.secondary)}"><span>${esc(t.abbr)}</span><span>${m.g.score[i ? 'home' : 'away']}</span></div>`).join('')}</div><h2 style="margin:0;color:var(--dim);font-weight:500">${esc(teamName(wt))} win at ${esc(park.name)}, ${esc(park.city)}</h2>${bc.linescore(m)}
      <div class="leaders">${box.leaders().map((l) => `<div><small>${esc(l.title)}</small><b>${esc(l.name)}</b> ${esc(l.line)}</div>`).join('')}</div>
      <div class="note">Strikeouts ${m.stats.strikeouts.away + m.stats.strikeouts.home} · Walks ${m.stats.walks.away + m.stats.walks.home} · Home runs ${m.g.hrs.away + m.g.hrs.home} · ${esc(TIME_LABEL[time])}, ${esc(WEATHER_LABEL[weather].toLowerCase())}</div>
      <div class="row">${tag ? '<button class="big" id="cupNext" type="button">Continue</button><button class="big alt" id="tomenu" type="button">Menu</button>' : `<button class="big" id="again" type="button">Rematch</button><button class="big alt" id="newg" type="button">New game</button><button class="big alt" id="copy" type="button">Copy game link</button><button class="big alt" id="tomenu" type="button">Menu</button>`}</div><div class="note" id="overNote"></div>`;
    const more = document.createElement('button'); more.type = 'button'; more.className = 'big alt'; more.id = 'overCharts'; more.textContent = 'Charts'; more.onclick = openCharts; $('overCard').querySelector('.row').appendChild(more);
    if (challenge) {
      const row = $('overCard').querySelector('.row');
      row.innerHTML = '<button class="big" id="retry" type="button">Try again</button><button class="big alt" id="chal" type="button">Challenges</button>';
      $('retry').onclick = () => begin({ ...game, seed: randomSeed() }); $('chal').onclick = () => toMenu('challenges');
      $('overNote').textContent = won ? 'Challenge cleared!' : 'Not this time.'; return;
    }
    if (tag) { $('cupNext').onclick = () => { menu.openCup(tag.kind); toMenu('cup'); }; $('tomenu').onclick = () => toMenu('home'); if (!cup) $('overNote').textContent = 'This result was not added to the competition.'; return; }
    $('again').onclick = () => begin({ ...game, seed: randomSeed(), kind: 'random' });
    $('newg').onclick = () => begin({ ...randomGame({ away: cfg.away, home: cfg.home, innings: cfg.innings }) });
    $('tomenu').onclick = toMenu;
    $('copy').onclick = async () => { try { await navigator.clipboard.writeText(link); $('overNote').textContent = 'Link copied. It opens this exact game: same teams, park, hour and weather, same seed.'; } catch { $('overNote').textContent = link; } };
  }, dur(3.2) * 1000);
}

// ------------------------------------------------------------ charts
const key = (items) => `<p class="key">${items.map(([t, c]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}</p>`;
function openCharts() {
  if (!m) return;
  const sides = drill ? ['away'] : ['away', 'home'];
  $('chartsBody').innerHTML = sides.map((side) => `<section><h2>${esc(teamName(m.teams[side]))}</h2><div class="pair"><figure><figcaption>Where they hit it</figcaption>${spraySvg(park, charts.batted(side))}</figure><figure><figcaption>${drill ? 'Pitches you saw' : 'Pitches they threw'}</figcaption>${pitchSvg(drill ? charts.pitches : charts.thrown(side))}</figure></div></section>`).join('') + key(HIT_KEY) + key(PITCH_KEY);
  $('charts').style.display = 'flex';
}
const closeCharts = () => { $('charts').style.display = 'none'; };
$('chartsBack').onclick = closeCharts; $('pauseCharts').onclick = openCharts;

// ------------------------------------------------------------ the tutorial
const LESSONS_KEY = 'baseball-lessons';
const lessonsDone = () => { try { const d = JSON.parse(localStorage.getItem(LESSONS_KEY)); return Array.isArray(d) ? d : []; } catch { return []; } };
function markLesson(id) { try { localStorage.setItem(LESSONS_KEY, JSON.stringify([...new Set([...lessonsDone(), id])])); } catch { /* private window */ } }
function showLesson() {
  const s = m?.lesson; if (!s) return;
  const title = `Step ${s.n} of ${s.of} · ${s.name}${s.need > 1 ? ` (${Math.min(s.count, s.need)}/${s.need})` : ''}`;
  const said = `${m.said}${s.misses >= 2 ? ` Tip: ${s.tip}` : ''}`;
  for (const [id, text] of [['lessonTitle', title], ['lessonText', touch.matches ? s.touch : s.keys], ['lessonSaid', said]]) if ($(id).textContent !== text) $(id).textContent = text;
}
/** A new step: the camera for its side, the aim back in the middle, nothing left over from the last. */
function newLesson() { aim.x = 0; aim.y = ZONE.cy; note_ = ''; if (benchOpen()) closeBench(); buildPicker(); director.cut(preShot(m, st)); }
function lessonDone() {
  const all = lessonsDone().length >= STEPS.length, next = STEPS.find((s) => !lessonsDone().includes(s.id));
  progress.welcomed = true; keep(); if (all) earn('school'); go('over'); overShown = true;
  HUD.forEach((id) => { $(id).style.visibility = 'hidden'; }); document.body.classList.remove('lesson');
  $('over').style.display = 'flex';
  const [h, p] = all ? ['You are ready', 'Every lesson done. Time to play.'] : ['Lesson over', 'Carry on, pick another, or play.'];
  $('overCard').innerHTML = `<h1>${h}</h1><p>${p}</p><div class="row">${next ? '<button class="big" id="nextLesson" type="button">Next lesson</button>' : ''}<button class="big${next ? ' alt' : ''}" id="first" type="button">Play a 1-inning game</button><button class="big alt" id="allLessons" type="button">All lessons</button><button class="big alt" id="tomenu" type="button">Menu</button></div>`;
  if (next) $('nextLesson').onclick = () => startLesson({ start: next.id });
  $('first').onclick = () => quickOne(); $('allLessons').onclick = openLessons; $('tomenu').onclick = () => toMenu('home');
}
const quickOne = () => begin({ ...randomGame({ away: cfg.away, home: cfg.home, innings: 1 }), human: 'home' });
/** `easy` (the welcome card's offer) also turns the easy settings on for the games that follow. */
function startLesson({ start, single = false, easy = false } = {}) {
  if (easy) { Object.assign(cfg, { difficulty: 'rookie', assist: 'timing', plain: 'on', hints: 'on', tips: 'on' }); saveCfg(); }
  progress.welcomed = true; keep();
  const resume = STEPS.find((s) => !lessonsDone().includes(s.id));
  begin({ ...randomGame({ away: 'coyotes', home: 'gulls', innings: 3 }), lesson: true, start: start || resume?.id, single });
}
function openLessons() {
  const done = lessonsDone();
  openPanel('lessons', 'Lessons', 'Back');
  $('benchNow').textContent = `${done.length} of ${STEPS.length} done. Pick one to play it.`;
  $('benchList').innerHTML = STEPS.map((s, i) => `<button type="button" class="hitter" data-id="${s.id}"><b>${done.includes(s.id) ? '✓ ' : ''}${i + 1}. ${esc(s.name)}</b><span>${s.human === 'away' ? 'Batting' : 'Pitching'}</span></button>`).join('');
}
/** Light up the control the step is about; for aiming it is the gold ring itself. */
function pointOut(dpr) {
  const point = game?.lesson && state === 'game' && m?.lesson && !m.passed ? m.lesson.point : '';
  for (const id of ['act', 'bunt', 'steal', 'pen', 'pinch', 'picker']) $(id).classList.toggle('teach', point === id);
  for (const b of $('picker').children) b.classList.toggle('teach', b.dataset.i === point);
  if (point !== 'aim') return;
  const [x, y] = proj(aim.x, aim.y, HIT_Z);
  octx.beginPath(); octx.arc(x, y, (30 + 8 * Math.sin(performance.now() / 180)) * dpr, 0, 7); octx.setLineDash([8 * dpr, 7 * dpr]); octx.lineWidth = 2.5 * dpr; octx.strokeStyle = '#ffd04a'; octx.stroke(); octx.setLineDash([]);
}
$('lessonSkip').onclick = () => toMenu('home');
$('lessonNext').onclick = () => { $('lessonNext').blur(); if (game.lesson && m.lesson) { m.skip(); for (const e of m.drain()) onEvent(e); } };
$('lessonList').onclick = () => { $('lessonList').blur(); openLessons(); };

// ------------------------------------------------------------ batting practice
const best = () => { try { return JSON.parse(localStorage.getItem('baseball-practice'))?.longest || 0; } catch { return 0; } };
function buildDrill() {
  const pick = (id, label, items, value) => `<label>${label}<select id="d_${id}">${items.map(([v, t]) => `<option value="${v}" ${v === value ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`;
  const feed = m.feed;
  $('drillPicks').innerHTML = pick('type', 'Pitch', [['FB', 'Fastball'], ['SL', 'Slider'], ['CB', 'Curveball'], ['CH', 'Changeup'], ['mix', 'Mix them']], feed.type)
    + pick('speed', 'Speed', Object.entries(SPEEDS).map(([k, v]) => [k, v.label]), feed.speed)
    + pick('place', 'Where', Object.entries(PLACES).map(([k, v]) => [k, v.label]), feed.place)
    + pick('aim', 'Batting', [['timing', 'Timing only'], ['full', 'Aim + timing']], m.opts.assist);
  for (const k of ['type', 'speed', 'place']) $(`d_${k}`).onchange = (e) => { feed[k] = e.target.value; cfg.feed = { ...feed }; saveCfg(); e.target.blur(); };
  $('d_aim').onchange = (e) => { m.opts.assist = e.target.value; e.target.blur(); };
  $('drillLast').textContent = 'Swing as the ball reaches the plate.';
  showDrill();
}
function showDrill() {
  const t = drill;
  $('drillTally').textContent = `${t.swings} swings · ${t.contact} hit the ball · ${t.fair} in play · ${t.homers} HR · longest ${t.longest} ft · best ever ${Math.max(best(), t.longest)} ft`;
  $('drillSpray').innerHTML = spraySvg(park, charts.batted());
}
function drillEvent(e) {
  tally(drill, e, m);
  if (e.type === 'swing' && e.human) $('drillLast').textContent = swingFeedback(m.swung, m.batter.hand, { aimed: m.opts.assist !== 'timing' });
  else if (e.type === 'take') $('drillLast').textContent = e.strike ? 'That was a strike. Swing at those.' : 'Ball: good to leave it.';
  if (e.type === 'result') {
    if (drill.longest > best()) { try { localStorage.setItem('baseball-practice', JSON.stringify({ longest: drill.longest })); } catch { /* private window */ } }
    if (drill.longest >= 400) earn('long');
    showDrill();
  }
}
$('drillCharts').onclick = openCharts;

// ------------------------------------------------------------ replays
function startReplay() {
  if (state !== 'game' || rplay || st.cutscene) return false;
  if (rec.recording && (m.phase === 'result' || m.phase === 'ready')) { rec.end(); recEnd = -1; }   // asked for in the recording's tail: the pitch is over
  const ring = rec.recording ? null : rec.cur; if (!ring || ring.length < 3) return false;
  nodes = collectNodes(stage.roots);
  const saved = new Float32Array(frameSize(nodes)); capture(nodes, saved);
  rplay = { ring, t: timing.replayStart(ring), tmp: new Float32Array(ring.size), saved, hitAt: null };
  for (let i = 0; i < ring.length; i++) if (ring.flag(i) & 2) { rplay.hitAt = ring.time(i); break; }
  go('replay'); bc.hideBanner(); bc.replayTag(true); sound.sting('open'); director.cut('replaySide'); bc.hidePitchInfo();
  return true;
}
function stepReplay(raw) {
  const r = rplay; r.t = timing.advance(r.ring, r.t, raw);
  const b = bracket(r.ring, r.t); if (b) { blend(r.tmp, r.ring.frame(b.a), r.ring.frame(b.b), b.u); apply(nodes, r.tmp); }
  if (r.hitAt !== null && r.t > r.hitAt + 0.9 && director.name === 'replaySide') { director.cut('replayHigh'); bc.replayTag(true); }
  if (r.t >= r.ring.time(r.ring.length - 1) - 1e-3) endReplay();
}
function endReplay() {
  if (!rplay) return; apply(nodes, rplay.saved); rplay = null; bc.replayTag(false);
  const s = $('rtag'); s.className = ''; go(m.done ? 'over' : 'game'); director.cut(m.phase === 'play' ? 'track' : preShot(m, st));
}

// ------------------------------------------------------------ sim inning
// Nothing is drawn or heard while it runs: only the box score, the charts and momentum follow the events. The half's end, and the
// game's, then play out on screen as usual.
let sim = null, armTimer = 0;
const SIM_LABEL = $('bSim').innerHTML;
const SIM_STEPS = 240;   // a frame: two seconds of the game, so a half-inning goes by in about a second
const canSimNow = () => state === 'game' && m && !sim && !st.cutscene && !newArm && !solo() && !game.challenge && !benchOpen() && canSim(m);
const simReady = () => !paused && canSimNow();
function disarmSim() { clearTimeout(armTimer); $('bSim').classList.remove('arm'); $('bSim').innerHTML = SIM_LABEL; }
function dropSim() { sim = null; disarmSim(); document.body.classList.remove('simming'); }
function requestSim() {
  if (!simReady()) return;
  disarmSim(); sound.init(); sound.ui();
  sim = startSim(m);
  drag = null; keys.clear(); scenes = []; st.cutscene = false; autoReplayAt = -1; recEnd = -1;
  clearTimeout(bc.bannerT); bc.hideBanner(); bc.hideBumper(); bc.hidePitchInfo(); hideWhy(); note_ = '';
  for (const id of ['lower', 'cap', 'skip']) $(id).classList.remove('show');
  $('picker').style.display = 'none';
  document.body.classList.add('simming'); renderSim();
}
// the button needs a second tap, so a stray touch cannot throw away an at-bat; the O key is instant
function tapSim() {
  if (!simReady()) return;
  if ($('bSim').classList.contains('arm')) { requestSim(); return; }
  sound.init(); sound.ui(); $('bSim').classList.add('arm'); $('bSim').textContent = 'Sure?'; armTimer = setTimeout(disarmSim, 3000);
}
const haltSim = () => { if (sim) sim.stop = true; };
function renderSim() {
  const g = m.g;
  $('simScore').textContent = `${m.teams.away.abbr} ${g.score.away} — ${g.score.home} ${m.teams.home.abbr}`;
  $('simWhere').textContent = `${R.halfLabel(g)} · ${g.outs} out`;
}
function simEvent(e) {
  box.onEvent(e, m); charts.onEvent(e, m);
  if (e.type === 'result') momentum.update(m.g, e.pa);
}
function runSim() {
  const done = stepSim(m, sim, SIM_STEPS, simEvent);
  renderSim(); refreshBug();
  if (!done) return;
  const text = simSummary(m, sim);
  dropSim();
  rec.reset(); flags = 0; simAdvanced = 0; acc = 0; lastSnap = null; st.fielded = false; st.hadPlay = false; st.homer = false;
  stage.dressAll(m); for (const f of stage.runnerPool) f.px = null; stage.newBatter(m);
  nodes = collectNodes(stage.roots);
  bc.clearDots(); refreshBug(); buildPicker(); director.cut(preShot(m, st));
  bc.caption(text, 2600);
  // the half (or the game) is over: go straight to the break, not the last out with the sides already changed over
  if (m.phase === 'result' && (m.endKind || m.g.over)) { m.timer = 0; m.step(); for (const e of m.drain()) onEvent(e); }
}
$('bSim').onclick = () => { $('bSim').blur(); tapSim(); };   // blur: Space must not press it again
$('simStop').onclick = haltSim;

// ------------------------------------------------------------ input
const rayTmp = new THREE.Raycaster(), planeTmp = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hitTmp = new THREE.Vector3(), nd = new THREE.Vector2();
function aimFromPointer(cx, cy) {
  nd.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1); rayTmp.setFromCamera(nd, camera);
  planeTmp.constant = -(m.humanPitches && !m.humanBats ? PLATE_Z : HIT_Z);
  if (rayTmp.ray.intersectPlane(planeTmp, hitTmp)) { aim.x = Math.max(-0.75, Math.min(0.75, hitTmp.x)); aim.y = Math.max(0.1, Math.min(1.7, hitTmp.y)); }
}
const humanTurn = () => state === 'game' && m && !st.cutscene && !paused && (m.humanBats || m.humanPitches);
function primary() {
  sound.init();
  if (scenes.some((s) => s.block && s.skippable)) { skipScene(); return; }
  if (state === 'replay') { endReplay(); return; }
  if (!humanTurn()) return;
  if (m.phase === 'ready' && m.humanPitches) { m.sel.aim = [aim.x, aim.y]; if (m.pitchStart()) { sound.ui(); } }
  else if (m.phase === 'meter') m.pitchRelease();
  else if (m.phase === 'flight' && m.humanBats) { if (m.swing([aim.x, aim.y])) sound.whoosh(); }
}
function selectPitch(i) { if (!m || !m.humanPitches) return; const t = m.pitcher.types[i]; if (t) { m.sel.type = t; buildPicker(); sound.ui(); } }
addEventListener('keydown', (e) => {
  if (e.repeat && !/^Arrow|^[wasd]$/i.test(e.key)) return;
  keys.add(e.key.toLowerCase()); if (guard.blocked) return;
  if (sim && !paused) { if (e.key === ' ' || e.key === 'Escape') { e.preventDefault(); haltSim(); } else if (e.key === 'm' || e.key === 'M') bMute(); return; }
  if (benchOpen()) { if (['Escape', 'h', 'H', 'n', 'N'].includes(e.key)) closeBench(); return; }
  if (e.key === ' ') { e.preventDefault(); primary(); }
  else if (e.key >= '1' && e.key <= '4') selectPitch(Number(e.key) - 1);
  else if (e.key === 'i' || e.key === 'I') intentionalWalk();
  else if (e.key === 'g' || e.key === 'G') orderSteal();
  else if (e.key === 't' || e.key === 'T') pickoff();
  else if (e.key === 'b' || e.key === 'B') toggleBunt();
  else if (e.key === 'h' || e.key === 'H') openBench();
  else if (e.key === 'n' || e.key === 'N') openPen();
  else if (e.key === 'o' || e.key === 'O') requestSim();
  else if (e.key === 'c' || e.key === 'C') cycleCamera();
  else if (e.key === 'l' || e.key === 'L') cycleTime();
  else if (e.key === 'r' || e.key === 'R') { if (rplay) endReplay(); else startReplay(); }
  else if (e.key === 'm' || e.key === 'M') { sound.init(); bMute(); }
  else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') togglePause();
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
// A mouse points at the spot. A thumb drags: the ring moves by how far the thumb moves, from anywhere on the screen.
const DRAG = 0.0042;   // metres on the plate per CSS pixel: about 120 px of drag crosses the strike zone
let drag = null;
const canAim = () => state === 'game' && m && !st.cutscene && (m.humanBats || m.humanPitches);
canvas.addEventListener('pointerdown', (e) => {
  sound.init();
  if (e.pointerType === 'mouse') { if (canAim()) aimFromPointer(e.clientX, e.clientY); primary(); return; }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (scenes.length) primary();
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') { if (canAim()) aimFromPointer(e.clientX, e.clientY); return; }
  if (!drag || drag.id !== e.pointerId || !canAim()) return;
  // which way +x runs on screen depends on the end the camera is at
  const right = Math.sign(proj(aim.x + 0.1, aim.y, PLATE_Z)[0] - proj(aim.x, aim.y, PLATE_Z)[0]) || 1;
  aim.x = Math.max(-0.75, Math.min(0.75, aim.x + (e.clientX - drag.x) * DRAG * right)); aim.y = Math.max(0.1, Math.min(1.7, aim.y - (e.clientY - drag.y) * DRAG));
  drag.x = e.clientX; drag.y = e.clientY;
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => { if (drag && drag.id === e.pointerId) drag = null; });
$('act').addEventListener('pointerdown', (e) => { e.preventDefault(); primary(); });
const CAMERAS = { broadcast: 'broadcast (behind the plate)', tv: 'TV (centre field)', gameplay: 'gameplay (close)' };
function cycleCamera() { const list = Object.keys(CAMERAS); st.camera = list[(list.indexOf(st.camera) + 1) % list.length]; cfg.camera = st.camera; saveCfg(); if (m) director.cut(preShot(m, st)); bc.caption(`Camera: ${CAMERAS[st.camera]}`, 1500); }
function bMute() { const mu = sound.toggleMute(); $('bMute').textContent = $('pMute').textContent = mu ? 'Muted' : 'Sound'; }
function togglePause() { if (state === 'menu' || state === 'over' || benchOpen()) return; paused = !paused; $('pause').style.display = paused ? 'flex' : 'none'; sound.hush(paused); if (paused) $('pSim').disabled = !canSimNow(); }
$('bCam').onclick = cycleCamera; $('bRep').onclick = () => { if (rplay) endReplay(); else startReplay(); }; $('bMute').onclick = bMute; $('bPause').onclick = togglePause;
// the upright phone's tool buttons, in the pause menu; all but Sound go back to the game first, where their effect is seen
$('pCam').onclick = () => { togglePause(); cycleCamera(); };
$('pRep').onclick = () => { togglePause(); if (rplay) endReplay(); else startReplay(); };
$('pMute').onclick = bMute;
$('pSim').onclick = () => { togglePause(); requestSim(); };   // two taps to get here, so no "Sure?"
$('resume').onclick = togglePause; $('pauseTime').onclick = cycleTime; $('quit').onclick = () => { paused = false; $('pause').style.display = 'none'; if (game?.cup) { menu.openCup(game.cup.kind); toMenu('cup'); } else toMenu(); };

// The bench and the bullpen: one panel, and the game waits while it is open.
const benchOpen = () => $('benchPanel').style.display === 'flex';
function openBench() {
  if (!humanTurn() || !m.canPinchHit()) return;
  const b = m.batter;
  openPanel('pinch', 'Pinch hitter', 'Keep the batter');
  $('benchNow').textContent = `Now batting: #${b.num} ${b.name} · ${statLine(b)}`;
  $('benchList').innerHTML = m.bench.map((p) => `<button type="button" class="hitter" data-id="${p.id}"><b>#${p.num} ${esc(p.name)}</b><span>${esc(statLine(p))}</span></button>`).join('');
}
function openPanel(kind, title, keep) {
  sound.init(); sound.ui(); paused = true; drag = null; keys.clear();
  $('benchPanel').dataset.kind = kind; $('benchPanel').setAttribute('aria-label', title);
  $('benchTitle').textContent = title; $('benchBack').textContent = keep;
  $('benchPanel').style.display = 'flex'; document.body.classList.add('paneled');   // the lesson card steps aside
  $('benchBack').focus({ preventScroll: true });
}
const ROLE = { starter: 'Starter', long: 'Long relief', setup: 'Set-up', closer: 'Closer' };
/** Can be opened whenever the person is waiting to pitch; before the third batter the relievers cannot be picked yet. */
const penOpen = () => humanTurn() && m.humanPitches && m.phase === 'ready' && m.bullpens[m.fielding].length > 0;
function openPen() {
  if (!penOpen()) return;
  const p = m.pitcher, may = m.canChangePitcher(), left = Math.max(0, m.stamina - m.work[m.fielding].pitches);
  openPanel('pen', 'Bullpen', 'Keep the pitcher');
  $('benchNow').textContent = `On the mound: #${p.num} ${p.name} · ${m.work[m.fielding].pitches} pitches, ${tiredWord(m.tired)}${left ? ` (about ${left} left)` : ''}${may ? '' : ' · A pitcher must face three batters first.'}`;
  $('benchList').innerHTML = m.bullpens[m.fielding].map((r) => `<button type="button" class="hitter" data-id="${r.id}" ${may ? '' : 'disabled'}><b>#${r.num} ${esc(r.name)} · ${ROLE[r.role]}</b><span>${esc(statLine(r))} · good for ${staminaFor(r, m.g.innings)} pitches</span></button>`).join('');
}
function closeBench() { $('benchPanel').style.display = 'none'; document.body.classList.remove('paneled'); paused = false; }
$('pinch').addEventListener('click', openBench);
$('pen').addEventListener('click', openPen);
$('benchBack').onclick = closeBench;
$('benchList').onclick = (e) => {
  const el = e.target.closest('[data-id]'); if (!el) return;
  closeBench();
  if ($('benchPanel').dataset.kind === 'lessons') { startLesson({ start: el.dataset.id, single: true }); return; }
  if ($('benchPanel').dataset.kind === 'pen') { if (m.changePitcher(el.dataset.id)) for (const ev of m.drain()) onEvent(ev); return; }
  if (m.pinchHit(el.dataset.id)) { for (const ev of m.drain()) onEvent(ev); bc.batterCard(m); }
};
function intentionalWalk() { if (humanTurn() && m.intentionalWalk()) sound.ui(); }
function toggleBunt() { if (humanTurn()) m.toggleBunt(); }
$('bunt').addEventListener('pointerdown', (e) => { e.preventDefault(); sound.init(); toggleBunt(); });
$('bunt').addEventListener('click', (e) => { if (e.detail === 0) toggleBunt(); });
function pickoff() { if (humanTurn() && m.pickoff()) sound.ui(); }
function orderSteal() { if (humanTurn() && m.orderSteal()) sound.ui(); }
$('steal').addEventListener('pointerdown', (e) => { e.preventDefault(); sound.init(); orderSteal(); });
$('steal').addEventListener('click', (e) => { if (e.detail === 0) orderSteal(); });   // detail 0: the keyboard
function buildPicker() {
  const el = $('picker'); if (!m || !m.humanPitches || m.phase === 'over') { el.style.display = 'none'; return; }
  el.style.display = 'flex'; el.innerHTML = m.pitcher.types.map((t, i) => `<button type="button" data-i="${i}" class="${m.sel.type === t ? 'on' : ''}">${i + 1} · ${esc(PITCH_TYPES[t].name)}</button>`).join('') + '<button type="button" data-i="walk" title="Intentional walk (I)">Walk</button>'
    + (stealFrom(m.g) && m.g.throwsOver < R.MAX_THROWS_OVER ? `<button type="button" data-i="pick" title="Throw over (T)">Pick ${stealFrom(m.g) === 1 ? '1st' : '2nd'}</button>` : '')
    + (m.humanBats ? '<button type="button" data-i="pen" title="Bullpen (N)">Bullpen</button>' : '');
  const press = (e) => { const b = e.target.closest('[data-i]'); if (!b) return; if (b.dataset.i === 'walk') intentionalWalk(); else if (b.dataset.i === 'pick') pickoff(); else if (b.dataset.i === 'pen') openPen(); else selectPitch(Number(b.dataset.i)); };
  el.onpointerdown = press; el.onclick = (e) => { if (e.detail === 0) press(e); };   // detail 0: the keyboard
}
// The line that says what to press now, or how the last swing went.
const touch = matchMedia('(pointer:coarse)');
let note_ = '';
/** The closing ring that shows when to press: on for Rookie and Pro unless the menu says otherwise. */
const ringOn = () => !!game?.lesson || cfg.ring === 'on' || (cfg.ring === 'auto' && (cfg.difficulty === 'rookie' || cfg.difficulty === 'pro'));
function renderCoach() {
  const el = $('coach');
  const text = !m || state !== 'game' || st.cutscene || paused || game.lesson || cfg.hints === 'off' ? '' : note_ || (humanTurn() ? controlsHint(m, { touch: touch.matches, ring: ringOn() }) : '');
  if (el.textContent !== text) el.textContent = text;
  el.classList.toggle('show', !!text);
}

// ------------------------------------------------------------ the overlay: strike zone, reticle, meter, buttons
function proj(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return [(v.x * 0.5 + 0.5) * ov.width, (-v.y * 0.5 + 0.5) * ov.height]; }
function drawOverlay() {
  const dpr = ov.width / innerWidth; octx.clearRect(0, 0, ov.width, ov.height);
  drawPlayMarks(dpr);
  $('bSim').disabled = !simReady();
  const act = $('act'), meter = $('meter'); let label = '';
  const pitching = m && m.humanPitches && !m.humanBats, batting = m && m.humanBats;
  const active = humanTurn() && state === 'game';
  meter.style.display = active && m.phase === 'meter' ? 'block' : 'none';
  if (active && m.phase === 'meter') meter.firstElementChild.style.width = `${Math.min(100, (m.meterT / METER_T) * 100)}%`;
  if (active && (pitching || (m.humanBats && m.humanPitches)) && (m.phase === 'ready' || m.phase === 'meter') && m.humanPitches) {
    zone(octx, dpr, 'rgba(255,255,255,0.75)'); const [x, y] = proj(aim.x, aim.y, PLATE_Z); cross(octx, x, y, 12 * dpr);
    label = m.phase === 'meter' ? 'RELEASE' : 'PITCH'; m.sel.aim = [aim.x, aim.y];
  }
  if (active && batting && ['ready', 'windup', 'flight'].includes(m.phase) && !(m.humanPitches && !m.humanBats)) {
    zone(octx, dpr, 'rgba(255,255,255,0.55)');
    if (m.opts.assist !== 'timing') {
      const [cx, cy] = proj(aim.x, aim.y, HIT_Z), [rx] = proj(aim.x + AIM_RADIUS, aim.y, HIT_Z);
      const rad = Math.max(10 * dpr, Math.abs(rx - cx)); octx.lineWidth = 3 * dpr; octx.strokeStyle = m.swung ? 'rgba(255,208,74,0.35)' : '#ffd04a'; octx.beginPath(); octx.arc(cx, cy, rad, 0, 7); octx.stroke();
      octx.lineWidth = 1.5 * dpr; octx.beginPath(); octx.moveTo(cx - rad * 0.4, cy); octx.lineTo(cx + rad * 0.4, cy); octx.moveTo(cx, cy - rad * 0.4); octx.lineTo(cx, cy + rad * 0.4); octx.stroke();
      m.reticle = [aim.x, aim.y];
    }
    const cue = ringOn() && m.phase === 'flight' && !m.swung && !m.bunting && m.pitch ? swingCue(m.tFlight, m.pitch, m.diff.win * (0.9 + 0.2 * m.batter.contact)) : null;
    if (cue) {
      // with the timing assist there is no aim ring, so the cue closes on the middle of the zone
      const full = m.opts.assist !== 'timing', [x, y] = full ? [aim.x, aim.y] : [0, ZONE.cy];
      const [cx, cy] = proj(x, y, HIT_Z), [rx] = proj(x + AIM_RADIUS, y, HIT_Z), rad = Math.max(10 * dpr, Math.abs(rx - cx));
      octx.lineWidth = (cue.now ? 5 : 2.5) * dpr; octx.strokeStyle = cue.now ? '#6dff7a' : 'rgba(255,255,255,0.9)'; octx.beginPath(); octx.arc(cx, cy, rad * cue.scale, 0, 7); octx.stroke();
    }
    label = m.swung || m.bunting ? '' : 'SWING';
  }
  act.style.display = label ? 'block' : 'none'; if (label) act.textContent = label;
  const steal = $('steal'), can = humanTurn() && state === 'game' && m.canOrderSteal();
  steal.style.display = can ? 'block' : 'none';
  if (can) {
    const text = m.stealOrder ? 'GOING' : `STEAL ${stealFrom(m.g) === 1 ? '2ND' : '3RD'}`;
    if (steal.textContent !== text) { steal.textContent = text; steal.classList.toggle('on', m.stealOrder); steal.setAttribute('aria-pressed', String(m.stealOrder)); }
  }
  $('pinch').style.display = humanTurn() && state === 'game' && m.canPinchHit() ? 'block' : 'none';
  const pen = $('pen'), bull = state === 'game' && m && !m.humanBats && penOpen();
  pen.style.display = bull ? 'block' : 'none';
  if (bull) {
    const t = m.tired, n = m.work[m.fielding].pitches, text = t ? `${n} · ${tiredWord(t)}` : `${n} pitches`;   // short: it has 104 px on a phone
    if (pen.lastChild.textContent !== text) { pen.lastChild.textContent = text; pen.className = t ? tiredWord(t) : ''; }
  }
  const bunt = $('bunt'), may = humanTurn() && state === 'game' && !m.swung && (m.canBunt() || (m.bunting && m.phase === 'flight'));
  bunt.style.display = may ? 'block' : 'none';
  if (may) {
    const text = m.bunting ? 'PULL BACK' : 'BUNT';
    if (bunt.textContent !== text) { bunt.textContent = text; bunt.classList.toggle('on', m.bunting); bunt.setAttribute('aria-pressed', String(m.bunting)); }
  }
  pointOut(dpr);
}
/** Where a ball in the air will come down, until someone has it. */
function landing() {
  if (state !== 'game' || !m.play || m.phase !== 'play' || st.fielded || lastSnap?.ball.state !== 'air') return null;
  return m.play.pred.landed || null;
}
/** The highest point of that ball's path, so the camera can make room for it early. */
function apex() {
  return landing() ? m.play.pred.pts.reduce((top, p) => (p.y > top.y ? p : top)) : null;
}
/** After a hit the ball is a few pixels wide from up here, so it is marked: a ring of one size, a line to the ground under it, and
 * where it will come down. A ball out of the picture gets a mark at the edge. */
function drawPlayMarks(dpr) {
  if (!m || (state !== 'game' && state !== 'replay') || director.name !== 'track' || !stage.ball.group.visible || stage.inGlove || st.cutscene) return;
  const b = stage.ballPos, land = landing(), w = ov.width, h = ov.height, edge = 18 * dpr;
  const ring = (x, y, r, color, width) => { octx.beginPath(); octx.arc(x, y, r, 0, 7); octx.lineWidth = (width + 2.5) * dpr; octx.strokeStyle = 'rgba(0,0,0,0.55)'; octx.stroke(); octx.lineWidth = width * dpr; octx.strokeStyle = color; octx.stroke(); };
  if (land) {
    octx.beginPath();
    for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2, p = proj(land.x + Math.cos(a) * 2.2, 0.05, land.z + Math.sin(a) * 2.2); if (i) octx.lineTo(...p); else octx.moveTo(...p); }
    octx.lineWidth = 3 * dpr; octx.strokeStyle = '#ffd04a'; octx.stroke(); octx.fillStyle = 'rgba(255,208,74,0.25)'; octx.fill();
  }
  const [x, y] = proj(b.x, b.y, b.z), cx = Math.max(edge, Math.min(w - edge, x)), cy = Math.max(edge, Math.min(h - edge, y));
  if (cx !== x || cy !== y) { ring(cx, cy, 8 * dpr, '#ffd04a', 3); return; }
  if (b.y > 1.5) { const [gx, gy] = proj(b.x, 0.05, b.z); octx.beginPath(); octx.moveTo(x, y); octx.lineTo(gx, gy); octx.lineWidth = 1.5 * dpr; octx.strokeStyle = 'rgba(255,255,255,0.6)'; octx.stroke(); ring(gx, gy, 3 * dpr, '#fff', 1.5); }
  ring(x, y, 11 * dpr, '#fff', 2.5);
  octx.beginPath(); octx.arc(x, y, 4 * dpr, 0, 7); octx.fillStyle = '#fff'; octx.fill();
}
/** The strike zone on the screen with a little room round it, in drawing-buffer pixels from the bottom left. */
function zoneWindow() {
  camera.updateMatrixWorld();
  const size = renderer.getDrawingBufferSize(bufferSize), pad = 8 * (size.x / innerWidth);
  const pts = [[ZONE.x0, ZONE.y0], [ZONE.x1, ZONE.y1]].map(([x, y]) => { const v = new THREE.Vector3(x, y, PLATE_Z).project(camera); return [(v.x * 0.5 + 0.5) * size.x, (v.y * 0.5 + 0.5) * size.y]; });
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) + pad, Math.max(...ys) + pad];
}
const bufferSize = new THREE.Vector2();
function zone(g, dpr, color) {
  const c = [[ZONE.x0, ZONE.y0], [ZONE.x1, ZONE.y0], [ZONE.x1, ZONE.y1], [ZONE.x0, ZONE.y1]].map(([x, y]) => proj(x, y, PLATE_Z));
  g.lineWidth = 2 * dpr; g.strokeStyle = color; g.beginPath(); c.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.stroke();
}
function cross(g, x, y, r) { g.lineWidth = 2.5; g.strokeStyle = '#4cc3ff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.moveTo(x - r * 1.6, y); g.lineTo(x + r * 1.6, y); g.moveTo(x, y - r * 1.6); g.lineTo(x, y + r * 1.6); g.stroke(); }

// ------------------------------------------------------------ the menu's live view of the park
function schedulePreview() { clearTimeout(previewTimer); previewTimer = setTimeout(buildPreview, 180); }
async function buildPreview() {
  if (state !== 'menu') return;   // a game started before this delayed redraw: it must not replace the park or hide the players
  const p = pickPark(cfg), wx = cfg.weather === 'auto' ? Object.keys(p.climate).sort((a, b) => p.climate[b] - p.climate[a])[0] : cfg.weather;
  park = p; time = timeFor(p, cfg.time); weather = wx; look = lookFor(time, weather);
  stage.group.visible = false; buildScene(p, teamById(cfg.home), teamById(cfg.away), 1); mood = mood || new CrowdMood(Math.random, { sides: ['a', 'b', 'neutral'], reactions: {} });
}
const HUD = ['bug', 'tracker', 'lower', 'cap', 'coach', 'tools', 'steal', 'bunt', 'pinch', 'pen'];
function toMenu(next) { dropSim(); closeBench(); closeCharts(); endBreak(); drill = null; document.body.classList.remove('drill', 'lesson');
  go('menu'); m = null; $('radar').classList.remove('show'); scenes = []; rplay = null; $('over').style.display = 'none'; $('bumper').className = ''; bc.hidePitchInfo(); $('picker').style.display = 'none'; sound.rain(0); sound.setPressure(0.1);
  HUD.forEach((id) => { $(id).style.visibility = 'hidden'; });
  $('menu').style.display = 'flex'; menu.open(typeof next === 'string' ? next : menu.screen === 'splash' ? 'splash' : 'home'); schedulePreview();
}
function showHud() { HUD.forEach((id) => { $(id).style.visibility = 'visible'; }); }
const begin = (setup) => { showHud(); startGame(setup); };
/** A game of a series or a cup: the person has the side that is their nation, at the home side's ground. */
function playCup(cup, f) {
  begin({ ...randomGame({ away: f.away, home: f.home, innings: cup.innings }), park: teamById(f.home).park, human: f.home === cup.user ? 'home' : 'away', cup: { kind: cup.kind, id: f.id } });
}
/** Writes a finished cup game down and plays the rest of the round. Returns the competition, or null if this was not its game. */
function recordCup(tag, score) {
  const cup = loadCup(localStorage, tag.kind);
  if (!cup || nextFixture(cup)?.id !== tag.id) return null;
  const next = record(cup, tag.id, score, simFixture);
  saveCup(localStorage, tag.kind, next); return next;
}
const menu = createMenu({ $, cfg, saveCfg, preview: schedulePreview, playCup, progress, keep, startLesson,
  startChallenge: (id) => begin({ ...randomGame({ away: cfg.away, home: cfg.home, innings: 3 }), human: challengeById(id).human, challenge: id }) });
const quick = () => begin({ ...randomGame({ away: cfg.away, home: cfg.home, innings: cfg.innings }) });
$('play').onclick = quick; $('playSetup').onclick = quick;
$('daily').onclick = () => { const d = dailyGame(dateKey(), BUILD); begin({ ...d, human: cfg.human }); };
$('netsBtn').onclick = () => begin({ ...randomGame({ away: cfg.away, home: cfg.home, innings: 3 }), practice: true });
$('quickBtn').onclick = quickOne;
$('watch').onclick = () => begin({ ...randomGame({ away: cfg.away, home: cfg.home, innings: cfg.innings }), human: 'none' });
$('random').onclick = () => { const a = TEAMS[(Math.random() * TEAMS.length) | 0]; let h = TEAMS[(Math.random() * TEAMS.length) | 0]; if (h === a) h = TEAMS[(TEAMS.indexOf(a) + 1) % TEAMS.length]; begin({ ...randomGame({ away: a.id, home: h.id, innings: cfg.innings }), park: undefined }); };

// ------------------------------------------------------------ the frame
const calm = matchMedia('(prefers-reduced-motion: reduce)');
let venueDrawn = false;
function resize() { const dpr = Math.min(2, window.devicePixelRatio || 1); renderer.setSize(innerWidth, innerHeight, false); ov.width = Math.round(innerWidth * dpr); ov.height = Math.round(innerHeight * dpr); }
resize();
// A phone that has just turned can report the old size for a moment, or be left scrolled, so taps land beside what is drawn:
// put the page back, measure again shortly after, and let go of any half-finished drag.
function settle() { drag = null; keys.clear(); scrollTo(0, 0); resize(); for (const ms of [150, 500]) setTimeout(() => { scrollTo(0, 0); resize(); }, ms); }
addEventListener('resize', settle); addEventListener('orientationchange', settle);
if (window.visualViewport) visualViewport.addEventListener('resize', resize);

function simulate(dtSim) {
  acc += dtSim; let n = 0;
  while (acc >= 1 / 120 && n++ < 24) {
    m.step(); simT += 1 / 120; acc -= 1 / 120; simAdvanced += 1 / 120;
    for (const e of m.drain()) onEvent(e);
    if (rec.recording && recEnd > 0 && simT > recEnd) { rec.end(); recEnd = -1; }
    if (state !== 'game') break;
  }
}
function updateAim(raw) {
  if (!m || !humanTurn()) return; const v = 1.1 * raw;
  if (keys.has('arrowleft') || keys.has('a')) aim.x -= v * (bc.flip ? -1 : 1); if (keys.has('arrowright') || keys.has('d')) aim.x += v * (bc.flip ? -1 : 1);
  if (keys.has('arrowup') || keys.has('w')) aim.y += v; if (keys.has('arrowdown') || keys.has('s')) aim.y -= v;
  aim.x = Math.max(-0.75, Math.min(0.75, aim.x)); aim.y = Math.max(0.1, Math.min(1.7, aim.y));
}

// ?fps=1: frames a second and the longest frame over the last half second, to report from a real phone
const fpsBox = params.get('fps') === '1' ? document.body.appendChild(Object.assign(document.createElement('div'), { id: 'fps', className: 'hud' })) : null;
// and what the last touch landed on, to report if a button does not answer
let lastTap = '';
if (fpsBox) addEventListener('pointerdown', (e) => { const el = e.target; lastTap = ` · tap ${el.id || el.tagName} at ${Math.round(e.clientX)},${Math.round(e.clientY)} of ${innerWidth}x${innerHeight} scroll ${Math.round(scrollX)},${Math.round(scrollY)} ${m ? m.phase : ''}`; }, true);
if (fpsBox) fpsBox.style.cssText = 'left:8px;top:45%;background:#000b;padding:4px 8px;border-radius:4px;font:12px monospace;z-index:9';
let fpsN = 0, fpsT = 0, fpsMax = 0;
function readFps(dt) {
  fpsN++; fpsT += dt; fpsMax = Math.max(fpsMax, dt);
  if (fpsT < 0.5) return;
  fpsBox.textContent = `${Math.round(fpsN / fpsT)} fps · worst ${Math.round(fpsMax * 1000)} ms · ${tier} · ${renderer.info.render.calls} draws${lastTap}`;
  fpsN = 0; fpsT = 0; fpsMax = 0;
}

function frame(now) {
  if (fpsBox) readFps((now - last) / 1000);
  const raw = Math.min(0.1, (now - last) / 1000); last = now;
  const f = fx.step(raw), tsec = now / 1000;
  if (state === 'menu') {
    // behind the intro's logo the park drifts at half pace, and holds still under reduced motion
    const pace = !document.body.classList.contains('ptg-live') ? 1 : calm.matches ? 0 : 0.5;
    previewT += raw; director.name !== 'orbit' && director.cut('orbit'); director.update(raw * pace, { ball: { x: 0, y: 0, z: -30 }, park: park || PARKS[0], stage });
    if (parkView) { mood && mood.step(raw, { pressure: 0.3 }); parkView.step(now, mood ? mood.v : { a: 0.2, b: 0.1, neutral: 0.15 }, -9); }
  } else if (m && !paused) {
    if (state === 'game' && sim) { runSim(); }
    else if (state === 'game') {
      runScenes(raw);
      if (newArm && !st.cutscene && !st.homer) changeScene();
      if (!st.cutscene) { updateAim(raw); simulate(f.dt); }
      const play = m.play && stage.activePlay ? snapshot(m.play) : null; lastSnap = play;
      stage.update(m, play, st.cutscene ? raw : f.dt);
      if (!st.cutscene) chooseShot(director, m, st);
      if (rec.recording && simAdvanced > 0) { const slot = rec.frame(simAdvanced, flags); if (slot) capture(nodes, slot); flags = 0; simAdvanced = 0; } else { simAdvanced = 0; flags = 0; }
      if (autoReplayAt > 0 && m.phase === 'result') { autoReplayAt -= raw; if (autoReplayAt <= 0) { autoReplayAt = -1; if (!st.homer) startReplay(); } }
    } else if (state === 'replay' && rplay) { stepReplay(raw); if (rplay) { stage.update(m, null, 0); apply(nodes, rplay.tmp); } }   // a replay that has just finished is gone
    else if (state === 'over') { runScenes(raw); stage.update(m, lastSnap, raw); director.name !== 'final' && director.cut('final'); }
    director.update(raw, { ball: stage.ballShown || true ? { x: stage.ballPos.x, y: stage.ballPos.y, z: stage.ballPos.z } : stage.ballPos, park, stage, aspect: innerWidth / innerHeight, land: landing(), apex: apex(), pitching: m.humanPitches && !m.humanBats });
    stage.fit(director.pos, director.name === 'track' && innerWidth < innerHeight ? UPRIGHT_PLAY : 1);
    if (mood) { const wv = mood.step(raw, { pressure: R.leverage(m.g), allowWave: m.phase === 'ready' }); if (wv) { waveT = 0; waveDur = wv; } }
    if (waveT >= 0) { waveT += raw; if (waveT > waveDur) waveT = -1; }
    parkView.step(now, mood.v, waveT >= 0 ? -3.14 + (waveT / waveDur) * 6.28 : -9, camera);
    if (parkView.rain) parkView.rain.update(tsec, camera.position);
    if (tsec > thunderAt && weather === 'rain') { $('flash').style.opacity = 0.8; setTimeout(() => { $('flash').style.opacity = 0; sound.thunder(); }, 140); thunderAt = tsec + 18 + Math.random() * 30; }
    $('radar').classList.toggle('show', (state === 'game' || state === 'over') && !st.cutscene && !overShown);
    if (state === 'game') drawRadar($('radar'), park, radarMarks(stage));
    bc.flip = camera.position.z < 0;
    const aiming = state === 'game' && m.humanPitches && !m.humanBats && (m.phase === 'ready' || m.phase === 'meter');
    if (state === 'game') bc.drawZone(stage.ballKind === 'pitch' && m.pitch ? [stage.ballPos.x, stage.ballPos.y] : aiming ? [aim.x, aim.y] : null);
    drawOverlay();
  }
  renderCoach();
  if (skyView) { skyView.update(now); skyView.group.position.set(camera.position.x, 0, camera.position.z); }
  // the camera, with the effects clock's shake and punch-in
  const aspect = innerWidth / innerHeight;
  director.apply(camera, aspect);
  if (f.shake[0] || f.shake[1]) { camera.position.x += f.shake[0] * 0.08; camera.position.y += f.shake[1] * 0.08; }
  if (f.zoom) { camera.fov *= 1 - f.zoom; camera.updateProjectionMatrix(); }
  if (f.flash) $('flash').style.opacity = Math.max(+($('flash').style.opacity || 0), f.flash * 0.6);
  else if (weather !== 'rain') $('flash').style.opacity = 0;
  // the catcher is see-through over the strike zone: only from behind the plate, and only while a person is pitching or batting
  stage.ghostCatcher(m && state === 'game' && (m.humanPitches || m.humanBats) && (director.name === 'home' || director.name === 'batter') && ['ready', 'meter', 'windup', 'flight'].includes(m.phase) ? zoneWindow() : null);
  renderer.render(scene, camera);
  if (!venueDrawn && parkView) { venueDrawn = true; document.body.classList.add('ptg-venue'); }   // the intro may now show the park behind its logo
  requestAnimationFrame(frame);
}

// ------------------------------------------------------------ boot
const linked = gameFromLink(location.hash);
const note = $('menuNote');
if (linked) {
  if (linked.away) cfg.away = linked.away; if (linked.home) cfg.home = linked.home; cfg.innings = linked.innings;
  note.textContent = shareNote({ kind: 'shared', seed: linked.seed, build: linked.build }, BUILD);
  $('play').querySelector('b').textContent = 'Play shared game'; $('play').onclick = () => begin({ ...linked, kind: 'shared' });
}
window.__baseball = {
  get m() { return m; }, get state() { return state; }, stage, director, cfg, scenes: () => scenes, camera, scene, renderer,
  lock(name, opts) { st.lock = !!name; if (name) director.cut(name, opts); }, start: (o) => begin(o), skip: () => skipScene(), replay: startReplay, step(n = 1) { if (m) { for (let i = 0; i < n; i++) { m.step(); simT += 1 / 120; for (const e of m.drain()) onEvent(e); } } },
};
buildPreview(); toMenu();
if (linked) menu.go('home');
// the intro lies over the title screen and, when done, goes straight on to the home screen
playIntro('baseball', () => document.getElementById('enter')?.click());
if (params.get('autostart')) setTimeout(() => $(params.get('autostart') === 'watch' ? 'watch' : 'play').click(), 400);
requestAnimationFrame(frame);
