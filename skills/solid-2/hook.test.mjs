// node --test skills/solid-2/hook.test.mjs
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'

process.env.SOLID2_HOOK_TEST = '1'
const { scan } = await import('./hook.mjs')
const HOOK = fileURLToPath(new URL('./hook.mjs', import.meta.url))
const T = realpathSync(mkdtempSync(join(tmpdir(), 'solid2-')))
after(() => rmSync(T, { recursive: true, force: true }))

const put = (p, text) => { mkdirSync(join(T, p, '..'), { recursive: true }); writeFileSync(join(T, p), text); return join(T, p) }
for (const [app, v] of [['two', '2.0.4'], ['one', '1.9.14']]) put(`${app}/node_modules/solid-js/package.json`, JSON.stringify({ version: v }))
const sheet = put('two/node_modules/solid-js/skills/solid-2.0-cheatsheet/SKILL.md', '# шпаргалка')
const good = put('two/src/Good.tsx', "import { Show } from 'solid-js'\nexport const Good = (props: { a: string }) => <Show when={props.a}><b /></Show>\n")
const bad = put('two/src/Bad.tsx', "import { onMount, Show } from 'solid-js'\nexport const Bad = () => <p classList={{ a: true }} />\n")
const old = put('one/src/Old.tsx', "import { onMount } from 'solid-js'\n")

let n = 0
const session = () => {
  const session_id = `test-${process.pid}-${n++}`
  return (hook_event_name, tool_name, tool_input, more = {}) => {
    const env = { ...process.env, TMPDIR: T, SOLID2_HOOK_DEBUG: '1' }
    delete env.SOLID2_HOOK_TEST
    const r = spawnSync('node', [HOOK], { env, encoding: 'utf8', input: JSON.stringify({ session_id, cwd: join(T, 'two'), hook_event_name, tool_name, tool_input, ...more }) })
    assert.equal(r.stderr, '')
    return r.stdout ? JSON.parse(r.stdout) : null
  }
}
const denied = (r) => r?.hookSpecificOutput?.permissionDecision === 'deny'
const read = (h, more = {}, ctx) => h('PostToolUse', 'Read', { file_path: sheet, ...more }, ctx)

test('правка до шпаргалки не проходит, после — проходит', () => {
  const h = session()
  const r = h('PreToolUse', 'Edit', { file_path: good })
  assert.ok(denied(r)); assert.ok(r.hookSpecificOutput.permissionDecisionReason.includes(sheet))
  read(h, { limit: 5 }); assert.ok(denied(h('PreToolUse', 'Edit', { file_path: good })), 'первые строки — не прочтение')
  read(h); assert.equal(h('PreToolUse', 'Edit', { file_path: good }), null)
})
test('сжатие контекста и новый файл', () => {
  const h = session(); read(h)
  h('SessionStart', undefined, undefined, { source: 'compact' })
  assert.ok(denied(h('PreToolUse', 'Write', { file_path: join(T, 'two/src/New.tsx') })))
})
test('у помощника свой контекст', () => {
  const h = session(); read(h)
  assert.ok(denied(h('PreToolUse', 'Edit', { file_path: good }, { agent_id: 'a1' })))
  read(h, {}, { agent_id: 'a1' }); assert.equal(h('PreToolUse', 'Edit', { file_path: good }, { agent_id: 'a1' }), null)
})
test('Solid 1 и посторонние файлы не трогает', () => {
  const h = session()
  assert.equal(h('PreToolUse', 'Edit', { file_path: old }), null)
  assert.equal(h('PreToolUse', 'Edit', { file_path: join(T, 'two/a.css') }), null)
  assert.equal(h('PostToolUse', 'Edit', { file_path: old }), null)
})
test('терминал: запись ловит, чтение пропускает', () => {
  const h = session(), bash = (command) => denied(h('PreToolUse', 'Bash', { command }))
  for (const c of ["sed -i '' 's/a/b/' src/Good.tsx", 'cat > src/New.tsx <<E\nx\nE', `cd /; cd "${T}/two" && python3 - <<'E'\np='src/Good.tsx'\nopen(p,'w').write(s)\nE`, "python3 -c \"B='src/'; open(B+'Good.tsx','w').write('')\""]) assert.ok(bash(c), c)
  for (const c of ['cat src/Good.tsx', "grep -n 'a' src/*.tsx | head", 'git add src/Good.tsx', `cd ${T}/one && sed -i '' 's/a/b/' src/Old.tsx`, 'bun run build > /tmp/b.log 2>&1; grep tsx /tmp/b.log']) assert.ok(!bash(c), c)
})
test('остатки Solid 1: сразу, без повтора, и один раз в конце', () => {
  const h = session()
  const text = h('PostToolUse', 'Edit', { file_path: bad }).hookSpecificOutput.additionalContext
  assert.match(text, /Bad\.tsx:1 — onMount/); assert.match(text, /Bad\.tsx:2 — classList/)
  assert.equal(h('PostToolUse', 'Edit', { file_path: bad }), null)
  assert.equal(h('Stop').decision, 'block'); assert.equal(h('Stop'), null)
  assert.equal(h('PostToolUse', 'Edit', { file_path: good }), null)
})
test('Stop молчит, если исправлено или уже напоминали', () => {
  const h = session(), f = put('two/src/Fix.tsx', "import { batch } from 'solid-js'\n")
  assert.ok(h('PostToolUse', 'Write', { file_path: f }))
  assert.equal(h('Stop', undefined, undefined, { stop_hook_active: true }), null)
  writeFileSync(f, 'export {}\n'); assert.equal(h('Stop'), null)
})
test('scan: комментарии, похожие имена, пропсы', () => {
  assert.deepEqual(scan("// onMount из solid-js/web\nimport { Show, flush as batch } from 'solid-js'\nimport { on } from './bus'\nconst x = <a onClick={f} class={{ a: 1 }} href=\"https://x\" />"), [])
  assert.equal(scan('export function Card({ name }) {}').length, 1)
  assert.equal(scan("import {\n  Show,\n  createResource,\n} from 'solid-js'")[0].line, 3)
  assert.equal(scan("import { render } from 'solid-js/web'").length, 1)
})
