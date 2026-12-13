import { readFileSync } from 'node:fs';
import { Script } from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const viteCfg = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');
const gitignore = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8');

const failures = [];
const check = (name, ok) => { if (!ok) failures.push(name); };

// --- data-driven assertions: slugs, refs, legacy pins, script syntax ---
const slugify = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item';
const stageBlock = html.slice(html.indexOf('const STAGES = ['), html.indexOf('const TASK_REFS='));
const taskTitles = [...stageBlock.matchAll(/\{t:"([^"]*)"/g)].map(m => m[1]);
const taskSlugs = taskTitles.map(slugify);
check('task slugs are unique', taskSlugs.length > 0 && new Set(taskSlugs).size === taskSlugs.length);
const legacyMatch = html.match(/const LEGACY_ORDER=\[([^\]]*)\]/);
const legacyOrder = legacyMatch ? [...legacyMatch[1].matchAll(/"([^"]+)"/g)].map(m => m[1]) : [];
check('legacy order is 35 unique slugs, all still present', legacyOrder.length === 35 && new Set(legacyOrder).size === 35 && legacyOrder.every(s => taskSlugs.includes(s)));
const stageTitles = [...stageBlock.matchAll(/title:"([^"]*)"/g)].map(m => m[1]);
const stageSlugs = stageTitles.map(slugify);
const legacyStageMatch = html.match(/const LEGACY_STAGE_ORDER=\[([^\]]*)\]/);
const legacyStageOrder = legacyStageMatch ? [...legacyStageMatch[1].matchAll(/"([^"]+)"/g)].map(m => m[1]) : [];
check('legacy stage order pinned to current stage slugs', legacyStageOrder.length === stageSlugs.length && legacyStageOrder.every((s, i) => s === stageSlugs[i]));
const refKeys = [...html.matchAll(/^"([^"]+)":\[/gm)].map(m => m[1]);
check('TASK_REFS is slug-keyed and covers every task in order', refKeys.length === taskSlugs.length && refKeys.every((k, i) => k === taskSlugs[i]));
check('every TASK_REFS entry has references', (html.match(/VR\(|LK\(/g) || []).length >= taskSlugs.length * 2);
let scriptsParse = true;
try { for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(m[1]); } catch (e) { scriptsParse = false; }
check('inline scripts parse', scriptsParse);
check('theme storage key defined once in head', html.includes("window.__pianoThemeKey='piano-theme'") && html.includes('window.__pianoThemeKey||'));

check('favicon link present', /<link rel="icon"/.test(html));
check('html has a default data-theme (no-JS safe)', /<html[^>]*data-theme="dark"/.test(html));
check('no emoji anywhere', !/\p{Extended_Pictographic}/u.test(html));
check('no inline onclick handlers', !/onclick=/.test(html));
check('no native alert()/confirm()', !/\balert\(|\bconfirm\(/.test(html));
check('dead Inter font declaration removed', !/font-family:Inter/.test(html));
check('stage bar track is themed', /\.stage-bar\{height:6px;background:var\(--pill\)/.test(html));
check('milestone tag uses themed color var', /\.tag\.mile\{color:var\(--mile\)/.test(html));
check('print keeps closed ref panels closed', /\.ref-panel:not\(\[hidden\]\)\{display:block!important\}/.test(html));
check(':focus-visible styling present', html.includes(':focus-visible'));
check('prefers-reduced-motion handling present', html.includes('prefers-reduced-motion'));
check('svg sprite symbols present', html.includes('id="i-play"') && html.includes('id="i-sun"'));
check('timer is deadline-based', html.includes('endAt-Date.now()') && html.includes('segmentFor('));
check('timer persists across reloads', html.includes('loadTimer()') && html.includes("addEventListener('pagehide'"));
check('timer persists state with running', html.includes('piano-timer-v1'));
check('piano synth voices + chord playback present', html.includes('function playPianoNote') && html.includes('function playChord') && html.includes('function noteOn') && html.includes('createConvolver') && html.includes("addEventListener('pointerdown'"));
check('no legacy single-oscillator beep left', !html.includes('function playTone'));
check('old segment logic gone', !html.includes('segAt'));
check('stable slug ids + legacy migration', html.includes('slugify(') && html.includes('migratedTaskId') === false && html.includes('loadIdSet('));
check('refs merged into objects (render uses task.refs)', html.includes('task.refs=') && !html.includes('TASK_REFS[idx]'));
check('storage is centralized in store helpers', html.includes('const store={'));
check('checkbox handling is delegated', html.includes("root.addEventListener('change'"));
check('54 tasks defined', (html.match(/\{t:"/g) || []).length === 54);
check('circle of fifths task present in Stage 3', html.includes('Circle of fifths — your map of keys'));
check('legacy positional migration pinned to old order', html.includes('const LEGACY_ORDER=[') && html.includes('LEGACY_ORDER[+m[1]-1]'));
check('scale & technique tasks present', html.includes('C major scale, one octave') && html.includes('Five-finger patterns & relaxed touch') && html.includes('Chord inversions & nearest-note movement'));
check('port declared only in vite.config.js', viteCfg.includes('6163') && !pkg.scripts.dev.includes('6163') && !pkg.scripts.preview.includes('6163'));
check('vite base is relative for Pages subpath', viteCfg.includes("base: './'") || viteCfg.includes('base:"./"'));
check('.gitignore covers node_modules/dist/logs', gitignore.includes('node_modules/') && gitignore.includes('dist/') && gitignore.includes('vite.log'));

if (failures.length) {
  console.error('FAIL:\n- ' + failures.join('\n- '));
  process.exit(1);
}
console.log('check.mjs: all checks passed (favicon, theme, no-emoji, timer, piano synth, roadmap content, stable ids, slug/refs integrity, script syntax, storage, a11y, print, hygiene).');
