// The rule profiles. Triple-A starts as a copy of MLB: a difference goes in as a named setting only once it is verified, and
// none of Triple-A's 2026 changes touches anything in this game. Double-A and Single-A use Triple-A's for now.
const mlb = Object.freeze({ name: 'mlb', extraInningRunner: true, minBattersFaced: 3 });
export const PROFILES = Object.freeze({ mlb, aaa: Object.freeze({ ...mlb, name: 'aaa' }) });
/** Chosen by the home team's level. */
export const profileFor = (level) => (level === 'major' ? PROFILES.mlb : PROFILES.aaa);
