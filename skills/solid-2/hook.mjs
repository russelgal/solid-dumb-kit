#!/usr/bin/env node
// Хук Claude Code к скиллу solid-2. Одна программа на все события, что пришло — видно по hook_event_name.
//   PreToolUse   правка .tsx/.jsx не проходит, пока шпаргалка Solid 2 не прочитана (Read) в этой сессии
//   PostToolUse  прочитали шпаргалку — запомнить; поправили файл — найти в нём остатки Solid 1
//   SessionStart после сжатия контекста и /clear прочитанное не считается
//   Stop         что нашли и не исправили — напомнить один раз
// Проекты без Solid 2 не трогает. Сломался сам — молча пропускает: работу хук не останавливает.
// Выключить: SOLID2_HOOK_DISABLED=1.
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, isAbsolute, join, resolve } from 'node:path'

const SHEET = 'solid-js/skills/solid-2.0-cheatsheet/SKILL.md'
const UI = /\.(tsx|jsx)$/

/** Убранное из solid-js → чем заменить (таблицы «Renames» и «Removed» шпаргалки) */
const GONE = {
  Suspense: '<Loading>', SuspenseList: '<Reveal>', ErrorBoundary: '<Errored>', mergeProps: 'merge', splitProps: 'omit',
  unwrap: 'snapshot', onMount: 'onSettled', createSelector: 'createProjection', equalFn: 'isEqual', getListener: 'getObserver',
  batch: 'не нужен; применить сразу — flush()', createComputed: 'createMemo', createResource: 'createMemo(() => обещание) + <Loading>',
  startTransition: 'isPending / <Loading>', useTransition: 'isPending / <Loading>', on: 'первая фаза createEffect', onError: '<Errored>',
  catchError: '<Errored>', produce: 'сеттер стора и так даёт черновик', createMutable: 'createStore', modifyMutable: 'createStore',
  observable: 'createEffect, обратно — from', Index: '<For keyed={false}>', indexArray: 'mapArray',
}
const MOVED = { web: '@solidjs/web', store: 'solid-js', h: '@solidjs/h', html: '@solidjs/html', universal: '@solidjs/universal' }
const PATTERNS = [
  [/\sclassList=\{/g, 'classList убран — class={{…}} или массив'],
  [/\suse:[\w-]+(=|\s|>)/g, 'директив use: нет — ref={fn(…)}'],
  [/\s(attr|bool|on|oncapture):[\w-]+=/g, 'префиксов attr:, bool:, on: нет — обычный атрибут или onClick'],
  [/<\w+\.Provider[\s>]/g, 'Provider убран — <Context value={…}>'],
  [/\stabIndex=/g, 'атрибуты строчными — tabindex'],
  [/(?:function\s+[A-Z]\w*\s*(?:<[^>()]*>)?|(?:const|let)\s+[A-Z]\w*\s*(?::[^=\n]+)?=\s*)\(\s*\{\s*\w/g, 'пропсы компонента не раскладывать — props.имя, иначе теряется реактивность'],
]

export function scan(text) {
  const found = []
  const add = (index, what) => found.push({ line: text.slice(0, index).split('\n').length, what })
  // комментарии глушим пробелами, чтобы номера строк не съехали
  const code = text.replace(/\/\*[\s\S]*?\*\/|(^|[\s;{}])\/\/[^\n]*/g, (m) => m.replace(/[^\n]/g, ' '))
  for (const m of code.matchAll(/import\s+(?:type\s+)?\{([^}]*)\}\s*from\s*['"]solid-js['"]/g))
    for (const raw of m[1].split(',')) {
      const name = raw.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0]
      if (Object.hasOwn(GONE, name)) add(m.index + m[0].search(new RegExp(`\\b${name}\\b`)), `${name} в Solid 2 нет — ${GONE[name]}`)
    }
  for (const m of code.matchAll(/from\s*['"]solid-js\/(web|store|h|html|universal)['"]/g)) add(m.index, `solid-js/${m[1]} переехал — ${MOVED[m[1]]}`)
  for (const [re, what] of PATTERNS) for (const m of code.matchAll(re)) add(m.index + m[0].search(/\S/), what)
  return found.sort((a, b) => a.line - b.line)
}

/** Шпаргалка Solid 2 для файла: ближайший вверх solid-js; null — не Solid 2, sheet null — пакет без скиллов */
export function solid2(file) {
  for (let dir = dirname(file); ; dir = dirname(dir)) {
    const pkg = join(dir, 'node_modules/solid-js/package.json')
    if (existsSync(pkg)) {
      if (!/^2\./.test(JSON.parse(readFileSync(pkg, 'utf8')).version)) return null
      const sheet = join(dir, 'node_modules', SHEET)
      return { sheet: existsSync(sheet) ? sheet : null }
    }
    if (dir === dirname(dir)) return null
  }
}

const WRITES = /\bsed\s+(-\w+\s+)*-i|\bperl\s+-\w*i|\.write\(|\.write_text\(|writeFile|Bun\.write|\btee\s|>\s*["']?[^\s"'<>|&;]+\.(tsx|jsx)|\bgit\s+apply|\bpatch\s+-/
/** Файлы .tsx/.jsx, которые правит команда терминала. Угадываем: полного разбора оболочки здесь нет */
export function bashTargets(command, cwd) {
  if (!/\.(tsx|jsx)\b/.test(command) || !WRITES.test(command)) return []
  const dirs = [cwd]
  for (const m of command.matchAll(/(?:^|[\s;&(])cd\s+(?:"([^"]+)"|'([^']+)'|([^\s;&|)]+))/g))
    dirs.push(resolve(dirs.at(-1), (m[1] ?? m[2] ?? m[3]).replace(/^~(?=\/|$)/, homedir())))
  const out = new Set()
  for (const m of command.matchAll(/[^\s'"`;|&<>(){}=,:]+\.(?:tsx|jsx)\b/g)) {
    const at = isAbsolute(m[0]) ? [m[0]] : dirs.map((d) => resolve(d, m[0]))
    // путь мог быть собран внутри скрипта — тогда судим по последней папке
    out.add(at.findLast((p) => existsSync(p)) ?? at.findLast((p) => existsSync(dirname(p))) ?? resolve(dirs.at(-1), 'x.tsx'))
  }
  return [...out]
}

function main() {
  if (process.env.SOLID2_HOOK_DISABLED) return
  const e = JSON.parse(readFileSync(0, 'utf8'))
  const event = e.hook_event_name, tool = e.tool_name, input = e.tool_input ?? {}
  // у помощника свой контекст: прочитанное основной сессией он не видел
  const id = `${e.session_id ?? 'x'}-${e.agent_id ?? 'main'}`.replace(/[^\w-]/g, '_')
  const stateFile = join(tmpdir(), 'claude-solid-2', `${id}.json`)
  const read = () => { try { return JSON.parse(readFileSync(stateFile, 'utf8')) } catch { return { sheet: false, files: [], said: [] } } }
  const save = (s) => { mkdirSync(dirname(stateFile), { recursive: true }); writeFileSync(stateFile, JSON.stringify(s)) }
  const say = (o) => process.stdout.write(JSON.stringify(o))

  if (event === 'SessionStart') {
    if (e.source === 'compact') { const s = read(); if (s.sheet) save({ ...s, sheet: false }) } else if (e.source === 'clear') rmSync(stateFile, { force: true })
    return
  }
  if (event === 'PostToolUse' && tool === 'Read') {
    if (String(input.file_path).endsWith(SHEET) && !(input.offset > 1) && !(input.limit < 700)) save({ ...read(), sheet: true })
    return
  }
  const targets = tool === 'Bash' ? bashTargets(String(input.command ?? ''), e.cwd ?? process.cwd()) : UI.test(input.file_path ?? '') ? [input.file_path] : []

  if (event === 'PreToolUse') {
    if (!targets.length || read().sheet) return
    const sheet = targets.map((f) => solid2(f)?.sheet).find(Boolean)
    if (!sheet) return
    say({ hookSpecificOutput: { hookEventName: event, permissionDecision: 'deny', permissionDecisionReason:
      `Проект на Solid 2, а шпаргалка в этой сессии ещё не прочитана (или контекст сжимался). Прочитай целиком инструментом Read, не через терминал: ${sheet} — и повтори правку. Свой компонент — сначала скилл solid-dumb-kit: вдруг есть готовый.` } })
    return
  }

  const s = read()
  if (event === 'PostToolUse') {
    // из терминала — только то, что правда изменилось сейчас
    const files = targets.filter((f) => existsSync(f) && (tool !== 'Bash' || Date.now() - statSync(f).mtimeMs < 60_000) && solid2(f))
    if (!files.length) return
    s.files = [...new Set([...s.files, ...files])]
  } else if (event !== 'Stop' || e.stop_hook_active || !s.files.length) return

  const stop = event === 'Stop', prefix = stop ? 'stop ' : ''
  const lines = []
  for (const f of s.files) {
    if (!existsSync(f)) continue
    for (const x of scan(readFileSync(f, 'utf8'))) {
      const key = `${prefix}${f} ${x.what}`
      if (s.said.includes(key)) continue
      s.said.push(key)
      lines.push(`${f}:${x.line} — ${x.what}`)
    }
  }
  save(s)
  if (!lines.length) return
  const text = `Остатки Solid 1 в проекте на Solid 2${stop ? ' так и не исправлены' : ''}:\n${lines.slice(0, 15).join('\n')}${lines.length > 15 ? `\n…и ещё ${lines.length - 15}` : ''}\nИсправь; если так задумано — скажи одной строкой почему.`
  say(stop ? { decision: 'block', reason: text } : { hookSpecificOutput: { hookEventName: event, additionalContext: text } })
}

if (process.argv[2] === '--scan') {
  for (const f of process.argv.slice(3)) for (const x of scan(readFileSync(f, 'utf8'))) console.log(`${f}:${x.line} — ${x.what}`)
} else if (!process.env.SOLID2_HOOK_TEST) {
  try { main() } catch (err) { if (process.env.SOLID2_HOOK_DEBUG) console.error(err) }
}
