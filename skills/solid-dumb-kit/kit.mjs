#!/usr/bin/env node
// Справочник solid-dumb-kit из терминала: те же ответы, что у MCP кита, из живых исходников.
// node kit.mjs                      — что умеет
// node kit.mjs search кнопка        — первый обязательный параметр можно без имени
// node kit.mjs docs page=DumbTable  — остальные как имя=значение
import { fileURLToPath } from 'node:url'
import { fileSource } from '../../mcp/sources.mjs'
import { handle, TOOLS } from '../../mcp/tools.mjs'

// скилл подключают ссылкой: node раскрывает её до репы, поэтому корень — от самого файла
const ROOT = fileURLToPath(new URL('../..', import.meta.url)).replace(/\/$/, '')

const [name, ...rest] = process.argv.slice(2)
const tool = TOOLS.find((t) => t.name === name)
if (!tool) {
  for (const t of TOOLS) console.log(`${t.name} ${Object.keys(t.inputSchema.properties).map((k) => t.inputSchema.required?.includes(k) ? `<${k}>` : `[${k}=]`).join(' ')}`)
  process.exit(name ? 1 : 0)
}
const props = tool.inputSchema.properties
const args = {}
const plain = []
for (const a of rest) {
  const [, k, v] = a.match(/^(\w+)=(.*)$/s) ?? []
  if (k in props) args[k] = props[k].type === 'number' || props[k].type === 'integer' ? Number(v) : v
  else plain.push(a)
}
if (plain.length) args[tool.inputSchema.required?.[0] ?? Object.keys(props)[0]] = plain.join(' ')
const r = await handle(fileSource(ROOT), { method: 'tools/call', params: { name, arguments: args } })
console.log(r.content.map((c) => c.text).join('\n'))
if (r.isError) process.exitCode = 1
