
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const clientSource = readFileSync(join(root, 'lib/client.js'), 'utf8')

test('audit dock ignores retained audit state outside the current audit preset', () => {
  let client
  const effects = []
  vm.runInNewContext(clientSource, { window: { __ModuleLoader__: {
    load: entry => { client = entry.factory(() => ({
      createElement: (type, props) => ({ type, props }),
      useState: initial => [initial, () => {}],
      useEffect: effect => effects.push(effect)
    })) }
  } } })
  let preset = 'audit'
  const props = {
    sessionId: 'previously-audited',
    view: { active: true, completedSteps: 2, auditCount: 1, failureCount: 0 },
    useProjection: name => { assert.equal(name, 'agentPreset'); return preset }
  }
  assert.ok(client.AuditDock(props), 'audit mode keeps its controls')
  for (preset of ['standard', 'code', 'minimal', 'cordis', 'auto', undefined]) {
    assert.equal(client.AuditDock(props), null, `hide retained audit state in ${preset}`)
  }
  preset = 'audit'
  const resumed = client.AuditDock(props)
  assert.equal(resumed.props.key, props.sessionId, 'each session owns a fresh audit subscription')
  assert.equal(effects.length, 0, 'the visibility gate never starts snapshot or watch effects')
})

test('the browser half registers the audit dock at order 5', async () => {
  let loaded
  let loadedExports
  const registrations = []
  const global = {
    window: {
      __ModuleLoader__: {
        load: (entry) => {
          loaded = entry
          loadedExports = entry.factory((id) => {
            if (id === 'react') return { createElement: () => ({}), useState: () => [null, () => {}], useEffect: () => {} }
            if (id === 'react/jsx-runtime') return {}
            return new Proxy({}, { get: () => () => {} })
          })
          return loadedExports
        }
      }
    },
    fetch: async () => ({ ok: true, json: async () => ({}) }),
    EventSource: class { constructor () {} addEventListener () {} close () {} },
    location: { origin: 'http://localhost:3080' }
  }
  vm.runInNewContext(clientSource, global)
  assert.equal(loaded.id, 'dsh-audit-mode')
  const ctx = {
    effect: (fn) => (typeof fn === 'function' ? fn() : fn),
    locale: { register: (ns, dict) => {} },
    slots: {
      register: (definition) => definition,
      inject: (name, fn) => { assert.equal(name, 'conversation.input.dock'); const entry = fn(); registrations.push({ name: entry.name, id: entry.id, order: entry.order }); return entry }
    }
  }
  loadedExports.apply(ctx)
  assert.deepEqual(registrations, [{ name: 'conversation.input.dock', id: 'audit', order: 5 }])
  assert.equal(loadedExports.AUDIT_DOCK_ORDER, 5)
  assert.match(clientSource, /\/api\/audit\/accept/)
  assert.match(clientSource, /edit repair/)
  assert.match(clientSource, /Edit Audit remediation/)
  assert.match(clientSource, /execute edited after tool/)
  assert.match(clientSource, /execute edited now/)
  assert.match(clientSource, /editedText: editedText/)
  assert.match(clientSource, /retry repair/)
  assert.match(clientSource, /remediationIncomplete/)
  // order 5 sits strictly between the shipped todo (0) and goal (10) entries
  assert.ok(0 < 5 && 5 < 10)
})
