// Refresh the shipped PTC tools while retaining Audit-owned persona and capability boundaries.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const row = id => new RegExp(`^- id: ${id}\\n[\\s\\S]*?(?=\\n- id: |(?![\\s\\S]))`, 'm')

export function buildPreset (code, cordis, audit) {
  const required = id => {
    const value = audit.match(row(id))?.[0]
    if (value === undefined) throw new Error('Audit template has no ' + id + ' row')
    return value.trimEnd()
  }
  const persona = required('persona')
  if (!/\n    prefix:/.test(persona)) throw new Error('Audit persona requires the current prefix field')
  const presentation = row('tool-registry-ptc').test(code) ? 'tool-registry-ptc' : 'tool-presentation'
  if (!row('persona').test(code) || !row(presentation).test(code) || !row('tool-goal').test(code)) throw new Error('Shipped PTC composition is incomplete')
  const cordisTool = cordis.match(/- id: tool-cordis\n  name: '@deepseek-ai\/dsh-tool-cordis'/u)?.[0]
  if (cordisTool === undefined) throw new Error('Shipped Cordis composition has no tool-cordis row')
  const pluginManager = row('tool-plugin-manager').test(code)
    ? undefined
    : cordis.match(row('tool-plugin-manager'))?.[0]?.trimEnd()
  return code.replace(row('persona'), persona + '\n')
    .replace(/^- id: tool-goal/m, required('audit-capability-tool') + '\n\n- id: tool-goal')
    .trimEnd() + '\n\n# Model-facing Cordis tools; Audit controls their remediation boundary.\n' + cordisTool + '\n' + (pluginManager === undefined ? '' : '\n' + pluginManager + '\n')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url) && !process.argv.includes('--raw-only')) {
  const source = process.env.DSH_SOURCE
  if (!source) throw new Error('DSH_SOURCE must point to the shipped agent-presets directory')
  const path = name => join(source, name, 'agent.cordis.yml')
  const target = join(root, 'presets/audit/agent.cordis.yml')
  const code = readFileSync(path(existsSync(path('ptc')) ? 'ptc' : 'code'), 'utf8')
  const result = buildPreset(code, readFileSync(path('cordis'), 'utf8'), readFileSync(target, 'utf8'))
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, result)
  console.log('Audit preset refreshed; persona, capability tool and remediation boundaries preserved')
}
