import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const viteCfg = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');
const gitignore = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8');

const failures = [];
const check = (name, ok) => { if (!ok) failures.push(name); };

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
check('35 tasks defined', (html.match(/\{t:"/g) || []).length === 35);
check('port declared only in vite.config.js', viteCfg.includes('6163') && !pkg.scripts.dev.includes('6163') && !pkg.scripts.preview.includes('6163'));
check('.gitignore covers node_modules/dist/logs', gitignore.includes('node_modules/') && gitignore.includes('dist/') && gitignore.includes('vite.log'));

if (failures.length) {
  console.error('FAIL:\n- ' + failures.join('\n- '));
  process.exit(1);
}
console.log('check.mjs: all checks passed (favicon, theme, no-emoji, timer, piano synth, stable ids, storage, a11y, print, hygiene).');
