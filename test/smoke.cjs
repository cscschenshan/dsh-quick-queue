'use strict'

/*
 * Offline smoke tests for dsh-quick-queue.
 *
 * client.js is a plain browser script (no bundler, no imports). These tests load it in
 * a vm sandbox with a tiny React-compatible renderer and a fake DSH host context, then
 * click through the real UI tree: snippets, the queue runner, the settings modal, etc.
 *
 * Run with:  node test/smoke.cjs
 */

const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')

const ROOT = path.resolve(__dirname, '..')
const CLIENT_SRC = fs.readFileSync(path.join(ROOT, 'client.js'), 'utf8')
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/* ----------------------------------------------------------- tiny React */

function depsEqual(a, b) {
  if (!a || !b || a.length !== b.length) return false
  for (let i = 0; i < a.length; i++) {
    if (!Object.is(a[i], b[i])) return false
  }
  return true
}

function createReact() {
  let current = null
  const React = {
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) {
      const p = Object.assign({}, props || {})
      if (children.length === 1) p.children = children[0]
      else if (children.length > 1) p.children = children
      return { type, props: p }
    },
    useState(init) {
      const inst = current
      const i = inst.index++
      if (!(i in inst.hooks)) inst.hooks[i] = { value: typeof init === 'function' ? init() : init }
      const hook = inst.hooks[i]
      const set = (v) => {
        const next = typeof v === 'function' ? v(hook.value) : v
        if (!Object.is(next, hook.value)) {
          hook.value = next
          inst.dirty = true
        }
      }
      return [hook.value, set]
    },
    useReducer(reducer, init) {
      const inst = current
      const i = inst.index++
      if (!(i in inst.hooks)) inst.hooks[i] = { value: init }
      const hook = inst.hooks[i]
      const dispatch = (action) => {
        const next = reducer(hook.value, action)
        if (!Object.is(next, hook.value)) {
          hook.value = next
          inst.dirty = true
        }
      }
      return [hook.value, dispatch]
    },
    useRef(init) {
      const inst = current
      const i = inst.index++
      if (!(i in inst.hooks)) inst.hooks[i] = { current: init }
      return inst.hooks[i]
    },
    useCallback(fn, deps) {
      const inst = current
      const i = inst.index++
      const hook = inst.hooks[i]
      if (!hook || !depsEqual(hook.deps, deps)) inst.hooks[i] = { fn, deps }
      return inst.hooks[i].fn
    },
    useMemo(fn, deps) {
      const inst = current
      const i = inst.index++
      const hook = inst.hooks[i]
      if (!hook || !depsEqual(hook.deps, deps)) inst.hooks[i] = { value: fn(), deps }
      return inst.hooks[i].value
    },
    useEffect(fn, deps) {
      const inst = current
      const i = inst.index++
      const hook = inst.hooks[i] || (inst.hooks[i] = { cleanup: null })
      const first = !('deps' in hook)
      if (first || deps === undefined || !depsEqual(hook.deps, deps)) {
        hook.deps = deps
        inst.pending.push({ hook, fn })
      }
    },
    __getCurrent() { return current },
    __setCurrent(inst) { current = inst },
  }
  return React
}

function createRenderer(React) {
  const instances = new Map()
  let rootNode = null
  let dirty = true

  function renderChildren(children, path) {
    if (children === undefined || children === null || children === false || children === true) return []
    if (Array.isArray(children)) {
      const out = []
      children.forEach((child, i) => {
        const key = child && typeof child === 'object' && child.props && child.props.key != null ? 'k' + child.props.key : 'i' + i
        out.push(...renderChildren(child, path + '/' + key))
      })
      return out
    }
    if (typeof children !== 'object') return [String(children)]
    return renderNode(children, path)
  }

  function renderNode(node, path) {
    if (node === null || node === undefined || node === false || node === true) return []
    if (typeof node !== 'object') return [String(node)]
    if (Array.isArray(node)) return renderChildren(node, path)

    if (node.type === React.Fragment) {
      return renderChildren(node.props.children, path + '/f')
    }

    if (typeof node.type === 'function') {
      const key = String(path)
      let inst = instances.get(key)
      if (!inst) {
        inst = { hooks: [], index: 0, dirty: false, pending: [] }
        instances.set(key, inst)
      }
      if (inst.dirty) dirty = true
      const prev = React.__getCurrent()
      React.__setCurrent(inst)
      inst.index = 0
      inst.dirty = false
      let out
      try {
        out = node.type(node.props)
      } finally {
        React.__setCurrent(prev)
      }
      const rendered = renderNode(out, path + '>')
      return rendered
    }

    if (typeof node.type === 'string') {
      if (node.props && node.props.ref && typeof node.props.ref === 'object') {
        node.props.ref.current = {
          querySelector: () => null,
          querySelectorAll: () => [],
          contains: () => false,
          focus() {},
          getBoundingClientRect: () => ({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }),
          style: {},
        }
      }
      return [{
        kind: 'host',
        type: node.type,
        props: node.props,
        key: String(path),
        children: renderChildren(node.props.children, path + '>' + node.type),
      }]
    }
    return []
  }

  function flushEffects() {
    const pending = []
    for (const inst of instances.values()) {
      if (inst.dirty) dirty = true
      inst.dirty = false
      while (inst.pending.length) pending.push(inst.pending.shift())
    }
    for (const item of pending) {
      if (typeof item.hook.cleanup === 'function') {
        try { item.hook.cleanup() } catch (e) { /* ignore cleanup errors */ }
      }
      const cleanup = item.fn()
      item.hook.cleanup = typeof cleanup === 'function' ? cleanup : null
    }
  }

  let mount = () => null

  function render() {
    const out = renderChildren(mount(), 'root')
    rootNode = { kind: 'host', type: 'div', props: {}, key: 'root', children: out }
    return rootNode
  }

  const renderer = {
    mount(fn) {
      mount = fn
      dirty = true
    },
    tree: null,
    flush() {
      for (let i = 0; i < 50; i++) {
        const wasDirty = dirty
        dirty = false
        if (wasDirty || !rootNode) renderer.tree = render()
        let hasPending = false
        for (const inst of instances.values()) if (inst.pending.length) hasPending = true
        flushEffects()
        if (!dirty && !hasPending) break
      }
      return renderer.tree
    },
    unmount() {
      for (const inst of instances.values()) {
        for (const hook of inst.hooks) {
          if (hook && typeof hook.cleanup === 'function') {
            try { hook.cleanup() } catch (e) { /* ignore */ }
          }
        }
      }
      instances.clear()
      rootNode = null
    },
  }
  return renderer
}

function findAll(node, pred, out) {
  const res = out || []
  if (!node || typeof node !== 'object') return res
  if (node.kind === 'host') {
    if (pred(node)) res.push(node)
    for (const child of node.children) findAll(child, pred, res)
  }
  return res
}

function textOf(node) {
  if (node === null || node === undefined) return ''
  if (typeof node === 'string') return node
  if (!node.children) return ''
  return node.children.map(textOf).join('')
}

/* ------------------------------------------------------------- fake host */

function createHarness(initialState) {
  const React = createReact()
  const docListeners = new Map()
  const winListeners = new Map()
  const createdStyles = []
  const requests = []
  const saves = []
  const channels = []
  const prompts = []
  const appliers = []
  const registrations = []
  const localeData = {}
  const server = { state: initialState === undefined ? null : initialServerState(initialState) }

  function initialServerState(s) {
    return JSON.parse(JSON.stringify(s))
  }

  const document = {
    documentElement: { lang: 'zh-CN' },
    visibilityState: 'visible',
    activeElement: null,
    head: { appendChild(el) { createdStyles.push(el) } },
    body: { style: {} },
    createElement(tag) {
      return { tag, attrs: {}, textContent: '', setAttribute(k, v) { this.attrs[k] = v }, remove() {} }
    },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, [])
      docListeners.get(type).push(fn)
    },
    removeEventListener(type, fn) {
      const list = docListeners.get(type)
      if (list) {
        const idx = list.indexOf(fn)
        if (idx >= 0) list.splice(idx, 1)
      }
    },
  }

  const window = {
    __ModuleLoader__: { load(def) { window.__def = def } },
    innerWidth: 1280,
    innerHeight: 800,
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, [])
      winListeners.get(type).push(fn)
    },
    removeEventListener(type, fn) {
      const list = winListeners.get(type)
      if (list) {
        const idx = list.indexOf(fn)
        if (idx >= 0) list.splice(idx, 1)
      }
    },
  }

  class FakeBroadcastChannel {
    constructor(name) {
      this.name = name
      this.onmessage = null
      channels.push(this)
    }
    postMessage(data) {
      for (const ch of channels) {
        if (ch !== this && typeof ch.onmessage === 'function') ch.onmessage({ data })
      }
    }
    close() {}
  }

  function jsonResponse(payload) {
    return { ok: true, json: async () => payload }
  }

  async function fakeFetch(url, options) {
    const method = (options && options.method) || 'GET'
    requests.push({ url, method, body: options && options.body ? JSON.parse(options.body) : null })
    if (method === 'GET') return jsonResponse({ ok: true, state: server.state })
    if (method === 'POST') {
      const body = JSON.parse(options.body)
      server.state = JSON.parse(JSON.stringify(body.state))
      saves.push(body.state)
      return jsonResponse({ ok: true, savedAt: Date.now() })
    }
    return jsonResponse({ ok: false, error: 'unexpected method' })
  }

  const snapshot = { running: false, awaitingFirstTurn: false, pendingSubmissions: [], removed: false }
  let reqCount = 0
  const session = {
    getSnapshot() { return snapshot },
    beginSubmission(input) {
      const requestId = 'req-' + (++reqCount)
      return { requestId, abandon() {} }
    },
    prompt(content, mode, signal, requestId) {
      prompts.push({ text: content[0].text, mode, requestId })
      return Promise.resolve({ ok: true })
    },
    projections: { faceOf: () => ({ getSnapshot: () => ({ 'next-turn': [] }) }) },
  }

  const sessions = {
    binding: () => ({ session }),
    retain: () => ({ ready: Promise.resolve({ session }), binding: null, release() {} }),
    scope: () => ({ get: () => ({ input: { for: () => ({ notify() {} }) } }) }),
  }

  const sandbox = {
    window,
    document,
    navigator: { language: 'zh-CN' },
    fetch: fakeFetch,
    BroadcastChannel: FakeBroadcastChannel,
    console,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    queueMicrotask,
  }

  vm.runInNewContext(CLIENT_SRC, sandbox, { filename: 'client.js' })
  assert.equal(window.__def.id, 'dsh-quick-queue')
  const plugin = window.__def.factory((name) => (name === 'react' ? React : {}))

  const pluginCtx = {
    effect(fn) {
      const cleanup = fn()
      if (typeof cleanup === 'function') appliers.push(cleanup)
      return cleanup
    },
    locale: {
      register(ns, dicts) { localeData[ns] = dicts; return () => {} },
      bind(ns) {
        return (key) => {
          const dict = localeData[ns]
          return (dict && dict.zh && dict.zh[key]) || key
        }
      },
    },
    slots: {
      inject(owner, fn) { return fn() },
      register(opts, comp) {
        registrations.push({ opts, comp })
        return () => {}
      },
    },
    sessions,
  }

  function mountSlot(name) {
    const entry = registrations.find((r) => r.opts.name === name)
    assert.ok(entry, 'slot ' + name + ' is registered')
    const Portal = (props) => React.createElement('div', { className: 'dqs-portal' }, props.children)
    const props = {
      sessionId: 'sess-1',
      inputActions: { setDraft() {}, submit() {} },
      useDocumentPortal: () => Portal,
    }
    const renderer = createRenderer(React)
    let propsOverride = props
    const mountFn = () => React.createElement(entry.comp, propsOverride)
    renderer.mount(mountFn)
    renderer.setProps = (next) => { propsOverride = Object.assign({}, propsOverride, next) }
    return renderer
  }

  async function until(renderer, check, label, timeout) {
    const start = Date.now()
    const limit = timeout || 8000
    for (;;) {
      renderer.flush()
      if (check(renderer.tree)) return
      if (Date.now() - start > limit) {
        throw new Error('timed out waiting for: ' + label)
      }
      await sleep(25)
    }
  }

  function clickPath(renderer, predicate, label) {
    const nodes = findAll(renderer.tree, (n) => n.type === 'button' && predicate(n))
    assert.ok(nodes.length >= 1, 'button found: ' + (label || '?'))
    assert.ok(!nodes[0].props.disabled, 'button enabled: ' + (label || '?'))
    nodes[0].props.onClick({ preventDefault() {}, stopPropagation() {}, currentTarget: nodes[0] })
    renderer.flush()
  }

  function emitDoc(type, event) {
    const list = (docListeners.get(type) || []).slice()
    for (const fn of list) fn(event)
  }

  return {
    React,
    window,
    document,
    plugin,
    pluginCtx,
    sandbox,
    registrations,
    localeData,
    server,
    requests,
    saves,
    channels,
    prompts,
    snapshot,
    session,
    createdStyles,
    appliers,
    mountSlot,
    clickPath,
    emitDoc,
    until,
  }
}

/* ---------------------------------------------------------------- fixtures */

function fixtureState() {
  return {
    version: 1,
    snippets: [
      { id: 'a', label: 'Alpha', icon: '', group: 'G1', content: 'alpha-content', action: 'send', confirm: false, mode: 'auto' },
      { id: 'b', label: 'Beta', icon: '', group: 'G2', content: 'beta-content', action: 'fill', confirm: false, mode: 'auto' },
    ],
    batches: [
      { id: 'bat-1', name: 'BatchOne', items: [{ id: 'i1', text: 'task-one' }, { id: 'i2', text: 'task-two' }, { id: 'i3', text: 'task-three' }] },
    ],
    settings: {
      placement: 'dock', density: 'comfy', showLabels: true, maxVisible: 8, confirmSend: false,
      sendMode: 'queue', activeBatchId: 'bat-1', collapsed: false, drag: null, groupFilter: 'all',
    },
    run: null,
  }
}

/* ------------------------------------------------------------------- tests */

const tests = []
function test(name, fn) { tests.push({ name, fn }) }

test('registers three slots, locale keys and styles', async () => {
  const h = createHarness(fixtureState())
  assert.deepEqual(Array.from(h.plugin.inject), ['slots', 'sessions', 'locale'])
  h.plugin.apply(h.pluginCtx)
  assert.equal(h.registrations.length, 3)
  assert.deepEqual(h.registrations.map((r) => r.opts.name), ['conversation.input.dock', 'conversation.composer.dock', 'conversation.input.right'])
  assert.ok(h.registrations.every((r) => r.opts.id === 'quick-send'))
  assert.deepEqual(h.registrations.map((r) => r.opts.order), [150, 30, 30])
  const dicts = h.localeData.quickSend
  assert.deepEqual(Object.keys(dicts.zh).sort(), Object.keys(dicts.en).sort())
  assert.ok(h.createdStyles.some((el) => el.attrs && 'data-dsh-quick-queue' in el.attrs))
  for (const cleanup of h.appliers) cleanup()
})

test('loads server state, respects group filter, resumes stored run as paused', async () => {
  const state = fixtureState()
  state.settings.groupFilter = 'G1'
  state.run = { sessionId: 'sess-1', batchId: 'bat-1', index: 1, total: 3, status: 'running' }
  const h = createHarness(state)
  h.plugin.apply(h.pluginCtx)
  const r = h.mountSlot('conversation.input.dock')
  await h.until(r, (tree) => textOf(tree).includes('Alpha'), 'bar loaded')
  const text = textOf(r.tree)
  assert.ok(text.includes('Alpha'), 'G1 snippet visible')
  assert.ok(!text.includes('Beta'), 'G2 snippet filtered out')
  assert.ok(text.includes('已暂停'), 'stored running state resumes as paused')
  assert.ok(text.includes('BatchOne'), 'run status shows batch name')
  const allButtons = findAll(r.tree, (n) => n.type === 'button')
  assert.ok(allButtons.some((b) => b.props.title === '跳过此条'), 'skip button offered for paused run')
  r.unmount()
  for (const cleanup of h.appliers) cleanup()
})

test('clicking a snippet sends it through the session and flashes success', async () => {
  const h = createHarness(fixtureState())
  h.plugin.apply(h.pluginCtx)
  const r = h.mountSlot('conversation.input.dock')
  await h.until(r, (tree) => textOf(tree).includes('Alpha'), 'bar loaded')
  h.clickPath(r, (b) => String(b.props.className || '').includes('dqs-chip') && String(b.props.title || '').startsWith('Alpha'), 'Alpha chip')
  await h.until(r, () => h.prompts.length === 1, 'prompt sent')
  assert.equal(h.prompts[0].text, 'alpha-content')
  assert.equal(h.prompts[0].mode, 'queue')
  assert.equal(h.prompts[0].requestId, 'req-1')
  await h.until(r, (tree) => findAll(tree, (n) => n.type === 'button' && String(n.props.className || '').includes('dqs-chip-ok')).length === 1, 'success flash')
  r.unmount()
  for (const cleanup of h.appliers) cleanup()
})

test('queue runs tasks in order and completes', async () => {
  const h = createHarness(fixtureState())
  h.plugin.apply(h.pluginCtx)
  const r = h.mountSlot('conversation.input.dock')
  await h.until(r, (tree) => textOf(tree).includes('BatchOne'), 'bar loaded')
  h.clickPath(r, (b) => textOf(b).includes('BatchOne'), 'start batch (arm)')
  h.clickPath(r, (b) => textOf(b).includes('再点一次启动'), 'start batch (confirm)')
  await h.until(r, () => h.prompts.length === 1, 'first task sent')
  assert.equal(h.prompts[0].text, 'task-one')
  assert.equal(h.prompts[0].mode, 'queue')
  h.snapshot.running = true
  r.flush()
  await sleep(300)
  h.snapshot.running = false
  r.flush()
  await h.until(r, () => h.prompts.length === 2, 'second task sent')
  assert.equal(h.prompts[1].text, 'task-two')
  h.snapshot.running = true
  r.flush()
  await sleep(300)
  h.snapshot.running = false
  r.flush()
  await h.until(r, () => h.prompts.length === 3, 'third task sent')
  assert.equal(h.prompts[2].text, 'task-three')
  await h.until(r, (tree) => textOf(tree).includes('已完成') && textOf(tree).includes('3/3'), 'completed at 3/3')
  r.unmount()
  for (const cleanup of h.appliers) cleanup()
})

test('paused run can skip the failed task and finish the rest', async () => {
  const h = createHarness(fixtureState())
  h.plugin.apply(h.pluginCtx)
  const r = h.mountSlot('conversation.input.dock')
  await h.until(r, (tree) => textOf(tree).includes('BatchOne'), 'bar loaded')
  h.clickPath(r, (b) => textOf(b).includes('BatchOne'), 'start batch (arm)')
  h.clickPath(r, (b) => textOf(b).includes('再点一次启动'), 'start batch (confirm)')
  await h.until(r, () => h.prompts.length === 1, 'first task sent')
  h.snapshot.running = true
  r.flush()
  await h.until(r, (tree) => textOf(tree).includes('运行中'), 'run running')
  h.clickPath(r, (b) => b.props.title === '暂停', 'pause')
  await h.until(r, (tree) => textOf(tree).includes('已暂停'), 'paused')
  await sleep(300)
  h.snapshot.running = false
  r.flush()
  h.clickPath(r, (b) => b.props.title === '跳过此条', 'skip task')
  await h.until(r, () => h.prompts.length === 2, 'second task sent after skip')
  assert.equal(h.prompts[1].text, 'task-three')
  await h.until(r, (tree) => textOf(tree).includes('已完成') && textOf(tree).includes('3/3'), 'completed at 3/3')
  r.unmount()
  for (const cleanup of h.appliers) cleanup()
})

test('collapse button shrinks the bar and persists through server save', async () => {
  const h = createHarness(fixtureState())
  h.plugin.apply(h.pluginCtx)
  const r = h.mountSlot('conversation.input.dock')
  await h.until(r, (tree) => textOf(tree).includes('Alpha'), 'bar loaded')
  h.clickPath(r, (b) => b.props.title === '折叠', 'collapse')
  await h.until(r, (tree) => findAll(tree, (n) => String((n.props && n.props.className) || '').includes('dqs-collapsed')).length === 1, 'collapsed shape')
  await h.until(r, () => h.saves.length > 0 && h.saves[h.saves.length - 1].settings.collapsed === true, 'collapsed persisted')
  assert.ok(!textOf(r.tree).includes('Beta'), 'snippets hidden while collapsed')
  h.clickPath(r, (b) => b.props.title === '展开快捷条', 'expand')
  await h.until(r, (tree) => textOf(tree).includes('Alpha'), 'expanded again')
  r.unmount()
  for (const cleanup of h.appliers) cleanup()
})

test('modal tabs render, settings include group filter, Escape closes the modal', async () => {
  const h = createHarness(fixtureState())
  h.plugin.apply(h.pluginCtx)
  const r = h.mountSlot('conversation.input.dock')
  await h.until(r, (tree) => textOf(tree).includes('Alpha'), 'bar loaded')
  h.clickPath(r, (b) => b.props.title === '管理', 'open settings')
  await h.until(r, (tree) => textOf(tree).includes('快捷发送设置'), 'modal open')
  h.clickPath(r, (b) => b.props.role === 'tab' && textOf(b) === '设置', 'settings tab')
  await h.until(r, (tree) => textOf(tree).includes('显示分组') && textOf(tree).includes('全局发送确认'), 'settings fields')
  const selects = findAll(r.tree, (n) => n.type === 'select')
  const groupSelect = selects.find((s) => s.children.some((c) => textOf(c) === '全部'))
  assert.ok(groupSelect, 'group filter select exists')
  assert.deepEqual(groupSelect.children.map((c) => textOf(c)).sort(), ['G1', 'G2', '全部'].sort())
  h.emitDoc('keydown', { key: 'Escape', preventDefault() {} })
  r.flush()
  await h.until(r, (tree) => !textOf(tree).includes('快捷发送设置'), 'modal closed by Escape')
  r.unmount()
  for (const cleanup of h.appliers) cleanup()
})

test('another tab saving triggers a reload', async () => {
  const h = createHarness(fixtureState())
  h.plugin.apply(h.pluginCtx)
  const r = h.mountSlot('conversation.input.dock')
  await h.until(r, (tree) => textOf(tree).includes('Alpha'), 'bar loaded')
  const before = h.requests.filter((q) => q.method === 'GET').length
  const next = fixtureState()
  next.snippets[0].label = 'Renamed'
  next.snippets[0].content = 'renamed-content'
  h.server.state = next
  assert.ok(h.channels.length >= 1, 'BroadcastChannel created')
  h.channels[h.channels.length - 1].onmessage({ data: { type: 'saved' } })
  await h.until(r, (tree) => textOf(tree).includes('Renamed'), 'reloaded from server')
  assert.ok(h.requests.filter((q) => q.method === 'GET').length > before)
  r.unmount()
  for (const cleanup of h.appliers) cleanup()
})

/* ------------------------------------------------------------------- runner */

;(async () => {
  let failed = 0
  for (const item of tests) {
    try {
      await item.fn()
      console.log('ok   - ' + item.name)
    } catch (err) {
      failed++
      console.error('FAIL - ' + item.name)
      console.error(err && err.stack ? err.stack : err)
    }
  }
  if (failed > 0) {
    console.error('\n' + failed + ' test(s) failed')
    process.exitCode = 1
  } else {
    console.log('\n' + tests.length + ' tests passed')
  }
  /* Do not let leftover client timers keep the process alive. */
  setTimeout(() => process.exit(process.exitCode || 0), 300).unref()
})()
