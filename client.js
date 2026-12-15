/* dsh-quick-queue — click-to-send quick buttons and a sequential task queue for DeepSeek Harness. */
window.__ModuleLoader__.load({
  id: 'dsh-quick-queue',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useState, useEffect, useRef, useCallback } = React
    const NS = 'quickSend'
    const API = '/dsh-quick-queue/state'
    const POLL_MS = 250
    const MAX_IDLE_WAIT = 30 * 60 * 1000
    const START_WAIT = 15 * 1000

    /* ------------------------------------------------------------------ i18n */

    const zh = {
      title: '快捷发送', modalTitle: '快捷发送设置', manage: '管理', more: '更多', send: '发送', fill: '填入',
      confirmSend: '再点一次确认', armedStart: '再点一次启动', startBatch: '启动队列',
      pause: '暂停', resume: '继续', stop: '停止', running: '运行中', paused: '已暂停', error: '出错', done: '已完成',
      snippets: '快捷短语', batches: '任务队列', settings: '设置',
      newSnippet: '新建快捷短语', editSnippet: '编辑快捷短语', newBatch: '新建队列',
      edit: '编辑', delete: '删除', confirmDelete: '再点一次删除', save: '保存', cancel: '取消', close: '关闭',
      label: '名称', icon: '图标', group: '分组', content: '内容', action: '点击行为',
      actionSend: '发送', actionFill: '填入输入框', confirm: '发送前确认',
      mode: '发送方式', modeAuto: '跟随全局设置', modeQueue: '排队（等本轮结束）', modeSteer: '打断（立即发送）',
      phLabel: '例如：继续', phIcon: '1–4 个字符，如 ✓', phGroup: '可选分组名', phContent: '要发送或填入的完整文本',
      phBatchName: '队列名称', phItem: '输入一条要发送的任务…',
      maxVisible: '最多显示几个', density: '密度', densityComfy: '舒适', densityCompact: '紧凑',
      showLabels: '显示文字标签', placement: '显示位置',
      placementDock: '输入框上方（快捷栏）', placementBottom: '输入框下方（快捷栏）', placementRight: '输入框右侧（紧凑按钮）',
      confirmGlobal: '全局发送确认', sendMode: '默认发送方式',
      saved: '已保存', saving: '保存中…', autoSaved: '自动保存',
      errRequired: '名称和内容不能为空', errSession: '当前会话尚未就绪', errSend: '发送失败', errFill: '填入输入框失败',
      errEmptyBatch: '队列里还没有任务', errNoBatch: '队列不存在', errTimeout: '等待回答超时',
      emptySnippets: '还没有快捷短语，点“新建快捷短语”添加一个。',
      emptyBatches: '还没有任务队列，点“新建队列”把多条常用任务串起来。',
      emptyItems: '队列里还没有任务。在下方输入一条，或从快捷短语添加。',
      addItem: '添加任务', addFromSnippet: '从快捷短语添加…',
      startHint: '队列会在当前会话里按顺序发送，每条任务等上一次回答结束后再发下一条。',
      newBatchDefault: '任务队列',
      snippetsHint: '点击栏里的按钮会发送对应内容；“填入”只会替换输入框草稿。',
      modeHint: '“排队”等当前回答结束后发送；“打断”立即插入当前轮。',
      fillHint: '队列里的任务始终按顺序排队发送。',
      placementHint: '修改显示位置后，快捷栏会立即出现在输入框的上方、下方或右侧。',
      dataHint: '配置保存在 DSH_HOME/dsh-quick-queue/state.json，改动会自动保存。',
      footerHint: '快捷发送 · 本地存储',
      deleteBatch: '删除队列',
      collapse: '折叠', expand: '展开快捷条', drag: '拖动（双击复位）', resetPosition: '重置位置',
      dragHint: '按住左侧的拖动手柄可以把快捷栏拖到窗口任意位置；双击手柄或点“重置位置”回到输入框旁。',
      collapseHint: '折叠后快捷栏只保留一个小按钮，点击它即可重新展开。',
      skip: '跳过此条', groupFilter: '显示分组', allGroups: '全部', runInOther: '另一会话',
    }

    const en = {
      title: 'Quick Send', modalTitle: 'Quick Send settings', manage: 'Manage', more: 'More', send: 'Send', fill: 'Fill',
      confirmSend: 'Click again to confirm', armedStart: 'Click again to start', startBatch: 'Start queue',
      pause: 'Pause', resume: 'Resume', stop: 'Stop', running: 'running', paused: 'paused', error: 'error', done: 'done',
      snippets: 'Snippets', batches: 'Queues', settings: 'Settings',
      newSnippet: 'New snippet', editSnippet: 'Edit snippet', newBatch: 'New queue',
      edit: 'Edit', delete: 'Delete', confirmDelete: 'Click again to delete', save: 'Save', cancel: 'Cancel', close: 'Close',
      label: 'Name', icon: 'Icon', group: 'Group', content: 'Content', action: 'Click action',
      actionSend: 'Send', actionFill: 'Fill input', confirm: 'Confirm before sending',
      mode: 'Send mode', modeAuto: 'Use global setting', modeQueue: 'Queue (after this turn)', modeSteer: 'Steer (interrupt now)',
      phLabel: 'e.g. Continue', phIcon: '1–4 chars, e.g. ✓', phGroup: 'Optional group name', phContent: 'Full text to send or fill',
      phBatchName: 'Queue name', phItem: 'Type one task to send…',
      maxVisible: 'Max buttons shown', density: 'Density', densityComfy: 'Comfortable', densityCompact: 'Compact',
      showLabels: 'Show text labels', placement: 'Placement',
      placementDock: 'Above composer (bar)', placementBottom: 'Below composer (bar)', placementRight: 'Right of composer (compact button)',
      confirmGlobal: 'Confirm every send', sendMode: 'Default send mode',
      saved: 'Saved', saving: 'Saving…', autoSaved: 'Autosave',
      errRequired: 'Name and content are required', errSession: 'Session is not ready yet', errSend: 'Send failed', errFill: 'Could not fill the input',
      errEmptyBatch: 'The queue has no tasks yet', errNoBatch: 'Queue not found', errTimeout: 'Timed out waiting for the answer',
      emptySnippets: 'No snippets yet. Click “New snippet” to add one.',
      emptyBatches: 'No queues yet. Click “New queue” to chain several tasks together.',
      emptyItems: 'No tasks in this queue yet. Add one below or pick a snippet.',
      addItem: 'Add task', addFromSnippet: 'Add from snippet…',
      startHint: 'The queue sends tasks in order in this conversation, each waiting for the previous answer to finish.',
      newBatchDefault: 'Queue',
      snippetsHint: 'Clicking a bar button sends its content; “Fill” only replaces the input draft.',
      modeHint: '“Queue” waits for the current answer to finish; “Steer” interrupts the current turn.',
      fillHint: 'Tasks in a queue are always sent in order.',
      placementHint: 'After changing the placement, the bar moves above, below or beside the composer.',
      dataHint: 'Settings are stored in DSH_HOME/dsh-quick-queue/state.json and saved automatically.',
      footerHint: 'Quick Send · local storage',
      deleteBatch: 'Delete queue',
      collapse: 'Collapse', expand: 'Expand quick bar', drag: 'Drag (double-click to reset)', resetPosition: 'Reset position',
      dragHint: 'Drag the handle on the left to move the bar anywhere in the window; double-click the handle or click Reset position to dock it back.',
      collapseHint: 'When collapsed the bar shrinks to a small button; click it to expand again.',
      skip: 'Skip this task', groupFilter: 'Group filter', allGroups: 'All groups', runInOther: 'other chat',
    }

    /* ------------------------------------------------------------ data model */

    function uid(prefix) {
      return prefix + '-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
    }

    function prefersZh() {
      try {
        const lang = (document.documentElement && document.documentElement.lang) || ''
        if (/^zh/i.test(lang)) return true
        const nav = (navigator && (navigator.language || (navigator.languages && navigator.languages[0]))) || ''
        return /^zh/i.test(nav)
      } catch (e) {
        return false
      }
    }

    function defaultData() {
      const zhLike = prefersZh()
      const snippets = zhLike
        ? [
            { id: uid('s'), label: '继续', icon: '▶', group: '常用', content: '继续', action: 'send', confirm: false, mode: 'auto' },
            { id: uid('s'), label: '总结进度', icon: '≡', group: '常用', content: '请总结一下目前的进度和下一步计划。', action: 'send', confirm: false, mode: 'auto' },
            { id: uid('s'), label: '继续下一步', icon: '→', group: '常用', content: '请继续执行下一步。', action: 'send', confirm: false, mode: 'auto' },
          ]
        : [
            { id: uid('s'), label: 'Continue', icon: '▶', group: 'Common', content: 'Continue', action: 'send', confirm: false, mode: 'auto' },
            { id: uid('s'), label: 'Summarize', icon: '≡', group: 'Common', content: 'Please summarize the current progress and the next steps.', action: 'send', confirm: false, mode: 'auto' },
            { id: uid('s'), label: 'Next step', icon: '→', group: 'Common', content: 'Please proceed with the next step.', action: 'send', confirm: false, mode: 'auto' },
          ]
      return {
        version: 1,
        snippets,
        batches: [],
        settings: { placement: 'dock', density: 'comfy', showLabels: true, maxVisible: 8, confirmSend: false, sendMode: 'queue', activeBatchId: null, collapsed: false, drag: null, groupFilter: 'all' },
        run: null,
      }
    }

    function normalizeSettings(raw) {
      const base = { placement: 'dock', density: 'comfy', showLabels: true, maxVisible: 8, confirmSend: false, sendMode: 'queue', activeBatchId: null, collapsed: false, drag: null, groupFilter: 'all' }
      const s = Object.assign(base, raw && typeof raw === 'object' ? raw : {})
      if (s.placement !== 'dock' && s.placement !== 'bottom' && s.placement !== 'right') s.placement = 'dock'
      if (s.density !== 'comfy' && s.density !== 'compact') s.density = 'comfy'
      if (s.sendMode !== 'queue' && s.sendMode !== 'steer') s.sendMode = 'queue'
      if (typeof s.groupFilter !== 'string' || !s.groupFilter) s.groupFilter = 'all'
      const n = Number(s.maxVisible)
      s.maxVisible = Number.isFinite(n) ? Math.min(30, Math.max(1, Math.round(n))) : 8
      s.showLabels = s.showLabels !== false
      s.confirmSend = s.confirmSend === true
      s.activeBatchId = typeof s.activeBatchId === 'string' ? s.activeBatchId : null
      s.collapsed = s.collapsed === true
      const d = s.drag
      if (d && typeof d === 'object' && Number.isFinite(Number(d.x)) && Number.isFinite(Number(d.y))) {
        s.drag = { x: Math.max(0, Math.round(Number(d.x))), y: Math.max(0, Math.round(Number(d.y))) }
      } else {
        s.drag = null
      }
      return s
    }

    function normalizeSnippet(raw) {
      if (!raw || typeof raw !== 'object') return null
      const content = typeof raw.content === 'string' ? raw.content : ''
      if (!content.trim()) return null
      return {
        id: typeof raw.id === 'string' && raw.id ? raw.id : uid('s'),
        label: typeof raw.label === 'string' && raw.label.trim() ? raw.label : content.trim().slice(0, 12),
        icon: typeof raw.icon === 'string' ? raw.icon.slice(0, 4) : '',
        group: typeof raw.group === 'string' ? raw.group : '',
        content,
        action: raw.action === 'fill' ? 'fill' : 'send',
        confirm: raw.confirm === true,
        mode: raw.mode === 'queue' || raw.mode === 'steer' ? raw.mode : 'auto',
      }
    }

    function normalizeBatch(raw) {
      if (!raw || typeof raw !== 'object') return null
      const items = Array.isArray(raw.items)
        ? raw.items.map((it) => {
            if (typeof it === 'string') return { id: uid('i'), text: it }
            if (!it || typeof it !== 'object') return null
            return { id: typeof it.id === 'string' && it.id ? it.id : uid('i'), text: typeof it.text === 'string' ? it.text : '' }
          }).filter(Boolean)
        : []
      return {
        id: typeof raw.id === 'string' && raw.id ? raw.id : uid('b'),
        name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : 'Queue',
        items,
      }
    }

    function normalizeRun(raw) {
      if (!raw || typeof raw !== 'object') return null
      if (typeof raw.sessionId !== 'string' || !raw.sessionId) return null
      if (typeof raw.batchId !== 'string' || !raw.batchId) return null
      const statuses = ['running', 'paused', 'error', 'completed']
      let status = statuses.indexOf(raw.status) >= 0 ? raw.status : 'paused'
      /* A queue that was mid-run when the page closed resumes in the paused state. */
      if (status === 'running') status = 'paused'
      const idx = Number(raw.index)
      const total = Number(raw.total)
      return {
        sessionId: raw.sessionId,
        batchId: raw.batchId,
        index: Number.isFinite(idx) ? Math.max(0, Math.round(idx)) : 0,
        total: Number.isFinite(total) ? Math.max(0, Math.round(total)) : 0,
        status,
        error: status === 'error' && typeof raw.error === 'string' ? raw.error : null,
      }
    }

    function normalizeData(raw) {
      const base = defaultData()
      if (!raw || typeof raw !== 'object') return base
      return {
        version: 1,
        snippets: Array.isArray(raw.snippets) ? raw.snippets.map(normalizeSnippet).filter(Boolean) : base.snippets,
        batches: Array.isArray(raw.batches) ? raw.batches.map(normalizeBatch).filter(Boolean) : base.batches,
        settings: normalizeSettings(raw.settings),
        run: normalizeRun(raw.run),
      }
    }

    function scopedSnippets(data) {
      const filter = data.settings ? data.settings.groupFilter : 'all'
      if (!filter || filter === 'all') return data.snippets
      if (!data.snippets.some((s) => s.group === filter)) return data.snippets
      return data.snippets.filter((s) => s.group === filter)
    }

    /* ----------------------------------------------------------------- store */

    const store = {
      state: { loaded: false, error: null, data: null, saving: false, savedAt: null, modal: null, run: null },
      subs: new Set(),
      get() { return this.state },
      set(patch) {
        this.state = Object.assign({}, this.state, typeof patch === 'function' ? patch(this.state) : patch)
        for (const fn of Array.from(this.subs)) {
          try { fn() } catch (e) { console.error('[quick-send] listener failed', e) }
        }
      },
      subscribe(fn) {
        this.subs.add(fn)
        return () => { this.subs.delete(fn) }
      },
    }

    function useApp(selector) {
      const [, bump] = React.useReducer((x) => x + 1, 0)
      useEffect(() => store.subscribe(bump), [])
      return selector(store.state)
    }

    let qctx = null
    let loadStarted = false
    let runnerToken = 0
    let saveTimer = null
    let saveSeq = 0
    let syncChannel = null

    function openModal(tab) { store.set({ modal: { tab: tab || 'snippets' } }) }
    function closeModal() { store.set({ modal: null }) }

    function loadData() {
      fetch(API, { credentials: 'same-origin', headers: { Accept: 'application/json' } })
        .then((res) => res.json())
        .then((payload) => {
          if (!payload || payload.ok !== true) throw new Error((payload && payload.error) || 'load failed')
          const data = normalizeData(payload.state)
          store.set({ data, run: data.run, loaded: true, error: null })
        })
        .catch((err) => {
          console.error('[quick-send] load failed', err)
          store.set({ data: normalizeData(null), run: null, loaded: true, error: String((err && err.message) || err) })
        })
    }

    function initSync() {
      try {
        if (typeof BroadcastChannel === 'function') {
          syncChannel = new BroadcastChannel('dsh-quick-queue')
          syncChannel.onmessage = (event) => {
            if (!event || !event.data || event.data.type !== 'saved') return
            const cur = store.state.run
            if (cur && cur.status === 'running') return
            if (saveTimer || store.state.saving) return
            loadData()
          }
        }
      } catch (e) { syncChannel = null }
      try {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState !== 'visible') return
          const cur = store.state.run
          if (cur && cur.status === 'running') return
          if (saveTimer || store.state.saving) return
          loadData()
        })
      } catch (e) { /* ignore */ }
    }

    function scheduleSave() {
      if (saveTimer) clearTimeout(saveTimer)
      store.set({ saving: true })
      saveTimer = setTimeout(() => { saveTimer = null; flushSave() }, 500)
    }

    function flushSave() {
      const data = store.state.data
      if (!data) return
      const seq = ++saveSeq
      fetch(API, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: data }),
      })
        .then((res) => res.json())
        .then((payload) => {
          if (!payload || payload.ok !== true) throw new Error((payload && payload.error) || 'save failed')
          if (seq !== saveSeq) return
          store.set({ saving: false, savedAt: Date.now(), error: null })
          try { if (syncChannel) syncChannel.postMessage({ type: 'saved', at: Date.now() }) } catch (e) { /* ignore */ }
        })
        .catch((err) => {
          if (seq !== saveSeq) return
          store.set({ saving: false, error: String((err && err.message) || err) })
        })
    }

    function mutate(fn) {
      const cur = store.state.data
      if (!cur) return
      const next = JSON.parse(JSON.stringify(cur))
      fn(next)
      store.set({ data: next })
      scheduleSave()
    }

    function setRun(run) {
      store.set({ run: run || null })
      const cur = store.state.data
      if (!cur) return
      const saved = run ? JSON.parse(JSON.stringify(run)) : null
      if (saved) delete saved.token
      store.set({ data: Object.assign({}, cur, { run: saved }) })
      scheduleSave()
    }

    /* --------------------------------------------------------------- session */

    function getSessionSync(sessionId) {
      try {
        const s = qctx && qctx.ctx && qctx.ctx.sessions
        if (!s || typeof s.binding !== 'function') return undefined
        const b = s.binding(sessionId)
        return b ? b.session : undefined
      } catch (e) {
        return undefined
      }
    }

    function holdSession(sessionId) {
      let ref = null
      try {
        const sessions = qctx && qctx.ctx && qctx.ctx.sessions
        if (sessions && typeof sessions.retain === 'function') ref = sessions.retain(sessionId, { source: 'dsh-quick-queue' })
      } catch (e) {
        ref = null
      }
      if (ref) {
        return {
          async get() {
            try {
              const b = await ref.ready
              if (b && b.session) return b.session
            } catch (e) { /* fall through */ }
            try {
              if (ref.binding && ref.binding.session) return ref.binding.session
            } catch (e) { /* fall through */ }
            return getSessionSync(sessionId)
          },
          release() {
            try { if (ref && typeof ref.release === 'function') ref.release() } catch (e) { /* ignore */ }
          },
        }
      }
      return {
        async get() { return getSessionSync(sessionId) },
        release() { /* nothing held */ },
      }
    }

    function snapshotOf(session) {
      try { return session && typeof session.getSnapshot === 'function' ? session.getSnapshot() : undefined } catch (e) { return undefined }
    }

    function inboxCountOf(session) {
      try {
        const projections = session && session.projections
        if (!projections || typeof projections.faceOf !== 'function') return 0
        const face = projections.faceOf('inbox')
        const snap = face && typeof face.getSnapshot === 'function' ? face.getSnapshot() : undefined
        const rows = snap && snap['next-turn']
        return Array.isArray(rows) ? rows.length : 0
      } catch (e) {
        return 0
      }
    }

    function isBusy(session) {
      const snap = snapshotOf(session)
      if (!snap) return false
      if (snap.running === true) return true
      if (snap.awaitingFirstTurn === true) return true
      if (Array.isArray(snap.pendingSubmissions) && snap.pendingSubmissions.length > 0) return true
      return inboxCountOf(session) > 0
    }

    function sleep(ms) { return new Promise((resolve) => setTimeout(resolve, ms)) }

    async function waitFor(predicate, token, timeoutMs) {
      const start = Date.now()
      for (;;) {
        if (token !== null && token !== runnerToken) return false
        if (predicate()) return true
        if (Date.now() - start >= timeoutMs) return false
        await sleep(POLL_MS)
      }
    }

    function describeError(e) {
      if (!e) return ''
      if (typeof e === 'string') return e
      if (e && typeof e.message === 'string' && e.message) return e.message
      try { return JSON.stringify(e) } catch (x) { return String(e) }
    }

    async function sendText(sessionId, text, mode) {
      const session = getSessionSync(sessionId)
      if (!session) return { ok: false, error: qctx ? qctx.t('errSession') : 'session not ready' }
      const resolvedMode = mode === 'steer' ? 'steer' : 'queue'
      let submission = null
      try {
        let accept = null
        const acceptance = new Promise((resolve) => { accept = resolve })
        submission = session.beginSubmission({
          mode: resolvedMode,
          text,
          attachments: [],
          onAccept: () => { try { if (accept) accept() } catch (e) { /* ignore */ } },
        })
        const promptPromise = session.prompt([{ type: 'text', text }], resolvedMode, undefined, submission.requestId).then(
          (result) => ({ result }),
          (error) => ({ error }),
        )
        const race = await Promise.race([promptPromise, acceptance.then(() => ({ accepted: true }))])
        if (race && race.accepted) return { ok: true }
        if (race && race.result && race.result.ok === true) return { ok: true }
        const err = race && race.error ? race.error : (race && race.result && race.result.error ? race.result.error : null)
        try { submission.abandon() } catch (e) { /* ignore */ }
        return { ok: false, error: err ? describeError(err) : (qctx ? qctx.t('errSend') : 'send failed') }
      } catch (err) {
        if (submission) { try { submission.abandon() } catch (e) { /* ignore */ } }
        return { ok: false, error: describeError(err) }
      }
    }

    function notifyError(sessionId, text) {
      try {
        const ctx = qctx.ctx
        const sessions = ctx.sessions
        if (!sessions || typeof sessions.scope !== 'function') return
        const actx = sessions.scope(sessionId)
        if (!actx || typeof actx.get !== 'function') return
        const conversation = actx.get('conversation')
        const input = conversation && conversation.input && typeof conversation.input.for === 'function' ? conversation.input.for(actx) : null
        if (input && typeof input.notify === 'function') input.notify('error', text)
      } catch (e) { /* ignore */ }
    }

    /* ----------------------------------------------------------------- queue */

    function startRun(sessionId, batchId) {
      const data = store.state.data
      if (!data) return
      const batch = data.batches.find((b) => b.id === batchId)
      if (!batch || batch.items.length === 0) return
      runnerToken += 1
      const token = runnerToken
      setRun({ token, sessionId, batchId, index: 0, total: batch.items.length, status: 'running', error: null })
      runLoop(token, sessionId, batchId)
    }

    function pauseRun() {
      const run = store.state.run
      if (!run || run.status !== 'running') return
      runnerToken += 1
      setRun(Object.assign({}, run, { status: 'paused' }))
    }

    function resumeRun() {
      const run = store.state.run
      if (!run || run.status === 'running' || run.status === 'completed') return
      const data = store.state.data
      const batch = data && data.batches.find((b) => b.id === run.batchId)
      if (!batch) return
      runnerToken += 1
      const token = runnerToken
      setRun(Object.assign({}, run, { token, status: 'running', error: null, total: batch.items.length }))
      runLoop(token, run.sessionId, run.batchId)
    }

    function skipRun() {
      const run = store.state.run
      if (!run || run.status === 'running') return
      const data = store.state.data
      const batch = data && data.batches.find((b) => b.id === run.batchId)
      const total = batch ? batch.items.length : run.total
      const nextIndex = run.index + 1
      if (nextIndex >= total) {
        setRun(Object.assign({}, run, { index: nextIndex, total, status: 'completed', error: null }))
        return
      }
      runnerToken += 1
      const token = runnerToken
      setRun(Object.assign({}, run, { token, index: nextIndex, total, status: 'running', error: null }))
      runLoop(token, run.sessionId, run.batchId)
    }

    function stopRun() {
      runnerToken += 1
      setRun(null)
    }

    async function runLoop(token, sessionId, batchId) {
      const hold = holdSession(sessionId)
      try {
        for (;;) {
          if (token !== runnerToken) return
          const run = store.state.run
          if (!run || run.token !== token || run.status !== 'running') return
          const data = store.state.data
          const batch = data && data.batches.find((b) => b.id === batchId)
          if (!batch) {
            const cur = store.state.run
            if (cur && cur.token === token) setRun(Object.assign({}, cur, { status: 'error', error: qctx.t('errNoBatch') }))
            return
          }
          if (run.index >= batch.items.length) {
            const cur = store.state.run
            if (cur && cur.token === token) setRun(Object.assign({}, cur, { status: 'completed', total: batch.items.length, error: null }))
            return
          }
          const item = batch.items[run.index]
          const session = await hold.get()
          if (!session) throw new Error(qctx.t('errSession'))
          if (!(await waitFor(() => !isBusy(session), token, MAX_IDLE_WAIT))) {
            if (token !== runnerToken) return
            throw new Error(qctx.t('errTimeout'))
          }
          if (token !== runnerToken) return
          const sent = await sendText(sessionId, item.text, 'queue')
          const cur = store.state.run
          if (cur && cur.token === token && cur.sessionId === sessionId && cur.batchId === batchId) {
            const nextIndex = cur.index + 1
            if (cur.status === 'paused' && token !== runnerToken) {
              setRun(Object.assign({}, cur, { index: nextIndex }))
              return
            }
            if (!sent.ok) {
              setRun(Object.assign({}, cur, { status: 'error', error: sent.error }))
              return
            }
            const afterData = store.state.data
            const afterBatch = afterData && afterData.batches.find((b) => b.id === batchId)
            const totalNow = afterBatch ? afterBatch.items.length : cur.total
            if (nextIndex >= totalNow) {
              setRun(Object.assign({}, cur, { index: nextIndex, total: totalNow, status: 'completed', error: null }))
              return
            }
            setRun(Object.assign({}, cur, { index: nextIndex, total: totalNow, error: null }))
          } else {
            if (!sent.ok) return
          }
          /* Wait for the agent to start reacting, then for that answer to finish, before the next item. */
          const started = await waitFor(() => isBusy(session), token, START_WAIT)
          if (token !== runnerToken) return
          if (started) {
            if (!(await waitFor(() => !isBusy(session), token, MAX_IDLE_WAIT))) {
              if (token !== runnerToken) return
              throw new Error(qctx.t('errTimeout'))
            }
          } else {
            await sleep(400)
          }
        }
      } catch (err) {
        const run = store.state.run
        if (run && run.sessionId === sessionId && run.batchId === batchId && run.status === 'running') {
          setRun(Object.assign({}, run, { status: 'error', error: describeError(err) }))
        }
      } finally {
        hold.release()
      }
    }

    /* ----------------------------------------------------------------- icons */

    const ICONS = {
      bolt: { filled: true, paths: ['M13.2 2.6 4.4 14h5.9l-1.3 7.4L18.8 10h-5.7l1.1-7.4z'] },
      play: { filled: true, paths: ['M8 5v14l11-7z'] },
      pause: { filled: true, paths: ['M7 5h3.6v14H7z', 'M13.4 5H17v14h-3.6z'] },
      stop: { filled: true, paths: ['M6 6h12v12H6z'] },
      gear: {
        filled: false,
        paths: [
          'M4 7h9', 'M17 7h3', 'M15 5a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
          'M4 12h3', 'M11 12h9', 'M9 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
          'M4 17h11', 'M19 17h1', 'M17 15a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
        ],
      },
      plus: { filled: false, paths: ['M12 5v14', 'M5 12h14'] },
      x: { filled: false, paths: ['M6 6l12 12', 'M18 6 6 18'] },
      trash: { filled: false, paths: ['M4 7h16', 'M9.5 7V4.5h5V7', 'M6.5 7l.9 12.5h9.2l.9-12.5', 'M10 11v5.5', 'M14 11v5.5'] },
      edit: { filled: false, paths: ['M4 20l4.2-.9L19 8.3 15.7 5 5 15.8z', 'M13.6 7.1l3.3 3.3'] },
      up: { filled: false, paths: ['M6 14.5l6-6 6 6'] },
      down: { filled: false, paths: ['M6 9.5l6 6 6-6'] },
      check: { filled: false, paths: ['M5 12.5l4.6 4.6L19 7.5'] },
      dots: { filled: false, paths: ['M5 12h.01', 'M12 12h.01', 'M19 12h.01'] },
      grip: { filled: false, paths: ['M9 6h.01', 'M15 6h.01', 'M9 12h.01', 'M15 12h.01', 'M9 18h.01', 'M15 18h.01'] },
      chevLeft: { filled: false, paths: ['M14.5 6l-5.5 6 5.5 6'] },
      chevRight: { filled: false, paths: ['M9.5 6l5.5 6-5.5 6'] },
      skip: { filled: true, paths: ['M5 5h2.4v14H5z', 'M10 5l9 7-9 7z'] },
    }

    function Ico(props) {
      const def = ICONS[props.name]
      if (!def) return null
      const size = props.size || 14
      return h('svg', {
        className: 'dqs-ico', viewBox: '0 0 24 24', width: size, height: size, 'aria-hidden': true,
        fill: def.filled ? 'currentColor' : 'none',
        stroke: def.filled ? 'none' : 'currentColor',
        strokeWidth: def.filled ? undefined : (props.strokeWidth || 1.8),
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }, def.paths.map((d, i) => h('path', { key: i, d })))
    }

    /* ------------------------------------------------------------------- css */

    const CSS = `
.dqs-bar { display:inline-flex; align-items:center; max-width:100%; box-sizing:border-box; padding:3px; flex-wrap:wrap; align-self:flex-start; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-card-fill, var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base))); border:1px solid var(--dsw-alias-border-l2); border-radius:14px; box-shadow: 0 1px 2px rgba(0,0,0,.04); }
.dqs-bar-main { display:flex; align-items:center; gap:2px; flex-wrap:wrap; min-width:0; flex:1 1 auto; }
.dqs-bar-side { display:flex; align-items:center; gap:2px; flex:0 0 auto; }
.dqs-vsep { width:1px; height:16px; flex:0 0 auto; margin:0 4px; background: var(--dsw-alias-border-l2); }
.dqs-grip { display:inline-flex; align-items:center; justify-content:center; width:20px; height:28px; padding:0; flex:0 0 auto; border:0; border-radius:8px; background:transparent; color: var(--dsw-alias-label-tertiary); cursor:grab; touch-action:none; }
.dqs-grip:hover { color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-interactive-bg-hover); }
.dqs-grip:active { cursor:grabbing; }
.dqs-bar-floating { max-width: calc(100vw - 8px); box-shadow: 0 8px 24px rgba(0,0,0,.18), 0 1px 2px rgba(0,0,0,.06); }
.dqs-dot { width:6px; height:6px; flex:0 0 auto; border-radius:999px; background: var(--dsw-alias-brand-primary); }
.dqs-dot-warn { background: var(--dsw-alias-state-warn-primary); }
.dqs-dot-err { background: var(--dsw-alias-state-error-primary); }
.dqs-bar-compact { flex-wrap:nowrap; }
.dqs-btn { display:inline-flex; align-items:center; gap:5px; height:28px; box-sizing:border-box; padding:0 10px; border-radius:9px; border:1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-card-fill, transparent); color: var(--dsw-alias-label-primary); font:inherit; font-size:12px; line-height:1; cursor:pointer; white-space:nowrap; transition: background .12s ease, border-color .12s ease, color .12s ease; }
.dqs-btn:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dqs-btn:active { background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover)); }
.dqs-btn:disabled { opacity:.45; cursor:default; }
.dqs-btn:disabled:hover { background: var(--dsw-alias-card-fill, transparent); }
.dqs-btn-icon { width:28px; padding:0; justify-content:center; }
.dqs-btn-primary { background: var(--dsw-alias-button-primary-fill); border-color: transparent; color: var(--dsw-alias-label-primary-foreground); }
.dqs-btn-primary:hover { background: var(--dsw-alias-button-primary-hover); }
.dqs-btn-ghost { background: transparent; border-color: transparent; }
.dqs-btn-ghost:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dqs-btn-danger { color: var(--dsw-alias-state-error-primary); }
.dqs-btn-armed { border-color: var(--dsw-alias-state-warn-primary); color: var(--dsw-alias-state-warn-primary); }
.dqs-bar .dqs-btn { border-color: transparent; background: transparent; }
.dqs-bar .dqs-btn:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dqs-bar .dqs-btn:active { background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover)); }
.dqs-bar .dqs-btn-ghost { color: var(--dsw-alias-label-secondary); }
.dqs-bar .dqs-btn-armed { color: var(--dsw-alias-state-warn-primary); background: var(--dsw-alias-interactive-bg-hover); box-shadow: inset 0 0 0 1px var(--dsw-alias-state-warn-primary); }
.dqs-bar .dqs-chip { padding:0 9px; }
.dqs-bar .dqs-chip-ico { color: var(--dsw-alias-label-secondary); }
.dqs-bar .dqs-chip:hover .dqs-chip-ico { color: var(--dsw-alias-label-primary); }
.dqs-bar .dqs-chip-ok { color: var(--dsw-alias-state-success-primary); }
.dqs-bar .dqs-chip-ok .dqs-chip-ico { color: var(--dsw-alias-state-success-primary); }
.dqs-chip-ico { display:inline-flex; align-items:center; justify-content:center; width:14px; height:14px; font-size:12px; line-height:1; }
.dqs-label { display:inline-block; max-width:140px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dqs-ico { display:inline-flex; align-items:center; justify-content:center; flex:0 0 auto; }
.dqs-error { font-size:12px; color: var(--dsw-alias-state-error-primary); max-width: 260px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.dqs-compact .dqs-btn { height:24px; padding:0 8px; }
.dqs-compact .dqs-btn-icon { width:24px; padding:0; }
.dqs-menu { position: fixed; z-index: 2147483000; box-sizing:border-box; max-height: 60vh; overflow:auto; padding:6px; border-radius:12px; border:1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-overlay, var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base))); box-shadow: 0 12px 32px rgba(0,0,0,.22); color: var(--dsw-alias-label-primary); font-size:13px; }
.dqs-menu-item { display:flex; align-items:center; gap:8px; width:100%; box-sizing:border-box; text-align:left; padding:7px 8px; border:0; background:transparent; color:inherit; font:inherit; font-size:13px; border-radius:8px; cursor:pointer; }
.dqs-menu-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dqs-menu-item:disabled { opacity:.45; cursor:default; background:transparent; }
.dqs-menu-text { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color: var(--dsw-alias-label-tertiary); font-size:12px; flex:0 0 auto; }
.dqs-menu-sep { height:1px; margin:5px 4px; background: var(--dsw-alias-border-l2); }
.dqs-overlay { position:fixed; inset:0; z-index:2147482000; display:flex; align-items:center; justify-content:center; background: var(--dsw-alias-bg-mask-3, rgba(0,0,0,.32)); padding:24px; box-sizing:border-box; }
.dqs-modal { width: min(820px, 94vw); height: min(660px, 90vh); display:flex; flex-direction:column; background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base)); color: var(--dsw-alias-label-primary); border:1px solid var(--dsw-alias-border-l2); border-radius: var(--dsw-radius-xl, 16px); box-shadow: 0 24px 64px rgba(0,0,0,.28); overflow:hidden; font-size:13px; }
.dqs-modal-head { display:flex; align-items:center; gap:14px; padding:14px 16px 0; flex:0 0 auto; }
.dqs-modal-title { display:flex; align-items:center; gap:8px; font-size:14px; font-weight:600; white-space:nowrap; }
.dqs-tabs { display:flex; align-items:center; gap:2px; margin-left:8px; flex:1 1 auto; }
.dqs-tab { appearance:none; border:0; background:transparent; color: var(--dsw-alias-label-secondary); font:inherit; font-size:13px; padding:8px 10px; border-radius:8px; cursor:pointer; }
.dqs-tab:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dqs-tab-active { color: var(--dsw-alias-brand-text, var(--dsw-alias-label-primary)); font-weight:600; background: var(--dsw-alias-button-ghost-active-fill, transparent); }
.dqs-modal-body { flex:1 1 auto; min-height:0; overflow:auto; padding:14px 16px; }
.dqs-modal-foot { flex:0 0 auto; display:flex; align-items:center; justify-content:space-between; gap:12px; padding:10px 16px; border-top:1px solid var(--dsw-alias-border-l2); font-size:12px; color: var(--dsw-alias-label-tertiary); }
.dqs-save-state { color: var(--dsw-alias-label-tertiary); }
.dqs-save-err { color: var(--dsw-alias-state-error-primary); }
.dqs-hint { color: var(--dsw-alias-label-tertiary); font-size:12px; line-height:1.5; }
.dqs-tabpane { display:flex; flex-direction:column; gap:12px; min-height:100%; box-sizing:border-box; }
.dqs-pane-head { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; }
.dqs-editor-title { font-size:14px; font-weight:600; }
.dqs-form-grid { display:grid; grid-template-columns: 1fr 1fr; gap:10px 12px; }
.dqs-field { display:flex; flex-direction:column; gap:5px; min-width:0; }
.dqs-field-label { font-size:12px; color: var(--dsw-alias-label-secondary); }
.dqs-input, .dqs-textarea, .dqs-select { width:100%; box-sizing:border-box; padding:7px 10px; border-radius:10px; border:1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1, var(--dsw-alias-bg-base)); color: var(--dsw-alias-label-primary); font:inherit; font-size:13px; outline:none; }
.dqs-input:focus, .dqs-textarea:focus, .dqs-select:focus { border-color: var(--dsw-alias-brand-primary); }
.dqs-textarea { min-height:80px; resize:vertical; line-height:1.5; }
.dqs-select { cursor:pointer; }
.dqs-select-inline { width:auto; }
.dqs-checks { display:flex; align-items:center; gap:16px; flex-wrap:wrap; }
.dqs-check { display:inline-flex; align-items:center; gap:6px; font-size:13px; cursor:pointer; user-select:none; }
.dqs-check input { accent-color: var(--dsw-alias-brand-primary); margin:0; }
.dqs-check-row { display:flex; align-items:center; gap:16px; flex-wrap:wrap; padding-top:2px; }
.dqs-field-inline { display:inline-flex; align-items:center; gap:8px; font-size:13px; }
.dqs-btn-row { display:flex; align-items:center; gap:8px; padding-top:2px; }
.dqs-list { display:flex; flex-direction:column; gap:6px; }
.dqs-row { display:flex; align-items:center; gap:10px; padding:8px 10px; border:1px solid var(--dsw-alias-border-l2); border-radius:12px; background: var(--dsw-alias-bg-layer-1, transparent); }
.dqs-row-ico { width:28px; height:28px; flex:0 0 auto; display:inline-flex; align-items:center; justify-content:center; border-radius:9px; background: var(--dsw-alias-button-ghost-active-fill, var(--dsw-alias-interactive-bg-hover)); color: var(--dsw-alias-brand-text, var(--dsw-alias-label-primary)); font-size:13px; font-weight:600; }
.dqs-row-main { flex:1 1 auto; min-width:0; display:flex; flex-direction:column; gap:3px; }
.dqs-row-title { display:flex; align-items:center; gap:6px; flex-wrap:wrap; font-size:13px; font-weight:500; }
.dqs-row-sub { font-size:12px; color: var(--dsw-alias-label-secondary); white-space:pre-wrap; overflow:hidden; max-height:38px; line-height:1.45; word-break:break-word; }
.dqs-row-actions { display:flex; align-items:center; gap:2px; flex:0 0 auto; }
.dqs-badge { display:inline-flex; align-items:center; padding:1px 7px; border-radius:999px; font-size:11px; font-weight:400; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-interactive-bg-hover, transparent); border:1px solid var(--dsw-alias-border-l2); white-space:nowrap; }
.dqs-empty { padding:28px 12px; text-align:center; color: var(--dsw-alias-label-tertiary); font-size:13px; border:1px dashed var(--dsw-alias-border-l2); border-radius:12px; }
.dqs-batches { display:flex; gap:12px; min-height:0; flex:1 1 auto; }
.dqs-batch-list { width:190px; flex:0 0 auto; display:flex; flex-direction:column; gap:4px; overflow:auto; max-height:440px; padding-right:2px; }
.dqs-batch-nav { display:flex; align-items:center; justify-content:space-between; gap:6px; width:100%; box-sizing:border-box; text-align:left; padding:8px 10px; border:1px solid transparent; border-radius:10px; background:transparent; color: var(--dsw-alias-label-primary); font:inherit; font-size:13px; cursor:pointer; }
.dqs-batch-nav:hover { background: var(--dsw-alias-interactive-bg-hover); }
.dqs-batch-nav-active { background: var(--dsw-alias-button-ghost-active-fill, var(--dsw-alias-interactive-bg-hover)); border-color: var(--dsw-alias-border-l2); font-weight:600; }
.dqs-batch-nav-name { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1 1 auto; }
.dqs-batch-nav-count { font-size:11px; color: var(--dsw-alias-label-tertiary); flex:0 0 auto; }
.dqs-batch-detail { flex:1 1 auto; min-width:0; display:flex; flex-direction:column; gap:10px; border-left:1px solid var(--dsw-alias-border-l2); padding-left:12px; }
.dqs-batch-head { display:flex; align-items:center; gap:8px; }
.dqs-batch-head .dqs-input { flex:1 1 auto; font-weight:600; }
.dqs-items { display:flex; flex-direction:column; gap:6px; overflow:auto; max-height:300px; padding-right:2px; }
.dqs-item { display:flex; align-items:flex-start; gap:8px; padding:7px 8px; border:1px solid var(--dsw-alias-border-l2); border-radius:10px; background: var(--dsw-alias-bg-layer-1, transparent); }
.dqs-item-index { width:20px; flex:0 0 auto; font-size:11px; color: var(--dsw-alias-label-tertiary); padding-top:3px; text-align:right; }
.dqs-item-text { flex:1 1 auto; min-width:0; white-space:pre-wrap; word-break:break-word; line-height:1.5; font-size:13px; padding-top:1px; }
.dqs-add-row { display:flex; align-items:flex-end; gap:8px; }
.dqs-add-row .dqs-textarea { flex:1 1 auto; min-height:38px; }
.dqs-run-row { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.dqs-run-status { font-size:12px; color: var(--dsw-alias-label-secondary); }
.dqs-settings-grid { display:grid; grid-template-columns: 1fr 1fr; gap:12px; }
.dqs-sep { height:1px; background: var(--dsw-alias-border-l2); margin:2px 0; }
`

    /* -------------------------------------------------------------- UI atoms */

    function Btn(props) {
      const cls = 'dqs-btn'
        + (props.primary ? ' dqs-btn-primary' : '')
        + (props.ghost ? ' dqs-btn-ghost' : '')
        + (props.danger ? ' dqs-btn-danger' : '')
        + (props.armed ? ' dqs-btn-armed' : '')
        + (props.icon ? ' dqs-btn-icon' : '')
        + (props.className ? ' ' + props.className : '')
      return h('button', {
        type: 'button',
        className: cls,
        title: props.title,
        disabled: props.disabled,
        'aria-label': props.label || props.title,
        'aria-pressed': props.pressed === undefined ? undefined : (props.pressed ? 'true' : 'false'),
        onClick: props.onClick,
      }, props.children)
    }

    function Field(props) {
      return h('label', { className: 'dqs-field' },
        h('span', { className: 'dqs-field-label' }, props.label),
        props.children)
    }

    function Check(props) {
      return h('label', { className: 'dqs-check' },
        h('input', { type: 'checkbox', checked: props.checked === true, onChange: (e) => props.onChange(e.target.checked) }),
        h('span', null, props.label))
    }

    function useArmed(ms) {
      const [armed, setArmed] = useState(null)
      const timer = useRef(null)
      const armKey = useCallback((key) => {
        setArmed(key)
        if (timer.current) clearTimeout(timer.current)
        timer.current = setTimeout(() => { setArmed(null); timer.current = null }, ms)
      }, [ms])
      const clearArmed = useCallback(() => {
        setArmed(null)
        if (timer.current) { clearTimeout(timer.current); timer.current = null }
      }, [])
      useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
      return [armed, armKey, clearArmed]
    }

    function FloatingMenu(props) {
      const anchor = props.anchor
      const Portal = props.Portal
      const onClose = props.onClose
      const width = props.width || 260
      const ref = useRef(null)
      const [box, setBox] = useState(null)
      useEffect(() => {
        const el = anchor && anchor.current
        const rect = el ? el.getBoundingClientRect() : null
        if (!rect) { setBox({ left: 12, top: 12, width }); return }
        const vw = window.innerWidth
        const vh = window.innerHeight
        const left = Math.max(8, Math.min(rect.left, vw - width - 8))
        const openUp = vh - rect.bottom < 260 && rect.top > 280
        setBox(openUp ? { left, bottom: Math.max(8, vh - rect.top + 6), width } : { left, top: rect.bottom + 6, width })
      }, [])
      useEffect(() => {
        function onDown(e) {
          const el = ref.current
          if (el && e.target instanceof Node && el.contains(e.target)) return
          if (anchor && anchor.current && e.target instanceof Node && anchor.current.contains(e.target)) return
          onClose()
        }
        function onKey(e) { if (e.key === 'Escape') onClose() }
        document.addEventListener('mousedown', onDown, true)
        document.addEventListener('keydown', onKey, true)
        return () => {
          document.removeEventListener('mousedown', onDown, true)
          document.removeEventListener('keydown', onKey, true)
        }
      }, [])
      if (!box) return null
      return h(Portal, null, h('div', { className: 'dqs-menu', style: box, ref, role: 'menu' }, props.children))
    }

    /* ------------------------------------------------------------ bars (full) */

    function QuickSendFull(props) {
      const qctx = props.qctx
      const t = qctx.t
      const placement = props.placement
      const sessionId = props.sessionId
      const inputActions = props.inputActions
      const Portal = props.useDocumentPortal()

      const loaded = useApp((s) => s.loaded)
      const data = useApp((s) => s.data)
      const run = useApp((s) => s.run)
      const modal = useApp((s) => s.modal)
      const [armed, armKey, clearArmed] = useArmed(3000)
      const [menu, setMenu] = useState(null)
      const [err, setErr] = useState(null)
      const [dragPos, setDragPos] = useState(null)
      const [okKey, setOkKey] = useState(null)
      const errTimer = useRef(null)
      const okTimer = useRef(null)
      const moreRef = useRef(null)
      const batchRef = useRef(null)
      const barRef = useRef(null)
      const dragPosRef = useRef(null)
      const dragInfo = useRef(null)
      const lastTapRef = useRef(0)
      const flashErr = useCallback((text) => {
        if (errTimer.current) clearTimeout(errTimer.current)
        setErr(text || '')
        errTimer.current = setTimeout(() => setErr(null), 6000)
      }, [])
      const flashOk = useCallback((key) => {
        setOkKey(key)
        if (okTimer.current) clearTimeout(okTimer.current)
        okTimer.current = setTimeout(() => { setOkKey(null); okTimer.current = null }, 1400)
      }, [])
      useEffect(() => () => {
        if (errTimer.current) clearTimeout(errTimer.current)
        if (okTimer.current) clearTimeout(okTimer.current)
      }, [])

      const settings = data ? data.settings : null

      const clampPos = useCallback((pos) => {
        const el = barRef.current
        const w = el && el.offsetWidth ? el.offsetWidth : 280
        const ht = el && el.offsetHeight ? el.offsetHeight : 36
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
        const vh = typeof window !== 'undefined' ? window.innerHeight : 800
        const x = Math.min(Math.max(4, pos.x), Math.max(4, vw - w - 4))
        const y = Math.min(Math.max(4, pos.y), Math.max(4, vh - ht - 4))
        return { x: Math.round(x), y: Math.round(y) }
      }, [])

      useEffect(() => {
        if (!settings || !settings.drag || dragInfo.current) return
        if (!barRef.current) return
        const clamped = clampPos(settings.drag)
        if (clamped.x !== Math.round(settings.drag.x) || clamped.y !== Math.round(settings.drag.y)) {
          mutate((d) => { d.settings.drag = clamped })
        }
      }, [settings])

      useEffect(() => {
        function onResize() {
          const cur = store.state.data
          if (!cur || !cur.settings || !cur.settings.drag || dragInfo.current) return
          const clamped = clampPos(cur.settings.drag)
          if (clamped.x !== Math.round(cur.settings.drag.x) || clamped.y !== Math.round(cur.settings.drag.y)) {
            mutate((d) => { d.settings.drag = clamped })
          }
        }
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
      }, [clampPos])

      if (!loaded || !data || !settings || settings.placement !== placement) return null

      /* The queue is global: show and control it from whichever conversation is open. */
      const myRun = run
      const activeBatch = data.batches.find((b) => b.id === settings.activeBatchId) || data.batches[0] || null
      const runBatch = myRun ? (data.batches.find((b) => b.id === myRun.batchId) || null) : null

      function trigger(snippet) {
        if (snippet.action === 'fill') {
          try { inputActions.setDraft(snippet.content) } catch (e) { flashErr(t('errFill')) }
          return
        }
        const needConfirm = settings.confirmSend === true || snippet.confirm === true
        const key = 'snip:' + snippet.id
        if (needConfirm && armed !== key) { armKey(key); return }
        clearArmed()
        const mode = snippet.mode === 'queue' || snippet.mode === 'steer' ? snippet.mode : settings.sendMode
        sendText(sessionId, snippet.content, mode).then((result) => {
          if (result.ok) flashOk(key)
          else flashErr((result.error || t('errSend')))
        })
      }

      function resetDrag() {
        const cur = store.state.data
        if (!cur || !cur.settings || !cur.settings.drag) return
        mutate((d) => { d.settings.drag = null })
      }

      function startDrag(e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return
        e.preventDefault()
        e.stopPropagation()
        const el = barRef.current
        const rect = el ? el.getBoundingClientRect() : { left: 24, top: 24 }
        const base = dragPosRef.current || settings.drag || { x: rect.left, y: rect.top }
        const info = { pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, baseX: base.x, baseY: base.y, moved: false }
        dragInfo.current = info
        const onMove = (ev) => {
          if (dragInfo.current !== info || ev.pointerId !== info.pointerId) return
          const dx = ev.clientX - info.startX
          const dy = ev.clientY - info.startY
          if (!info.moved && Math.abs(dx) + Math.abs(dy) < 4) return
          if (!info.moved) {
            info.moved = true
            try { document.body.style.userSelect = 'none' } catch (err2) { /* ignore */ }
          }
          const pos = clampPos({ x: info.baseX + dx, y: info.baseY + dy })
          dragPosRef.current = pos
          setDragPos(pos)
        }
        const onEnd = (ev) => {
          if (dragInfo.current !== info || ev.pointerId !== info.pointerId) return
          dragInfo.current = null
          window.removeEventListener('pointermove', onMove)
          window.removeEventListener('pointerup', onEnd)
          window.removeEventListener('pointercancel', onEnd)
          try { document.body.style.userSelect = '' } catch (err2) { /* ignore */ }
          if (info.moved) {
            const pos = dragPosRef.current || null
            dragPosRef.current = null
            setDragPos(null)
            if (pos) mutate((d) => { d.settings.drag = pos })
          } else {
            const now = Date.now()
            if (lastTapRef.current && now - lastTapRef.current < 350) {
              lastTapRef.current = 0
              resetDrag()
            } else {
              lastTapRef.current = now
            }
          }
        }
        window.addEventListener('pointermove', onMove)
        window.addEventListener('pointerup', onEnd)
        window.addEventListener('pointercancel', onEnd)
      }

      const scoped = scopedSnippets(data)
      const visible = scoped.slice(0, settings.maxVisible)
      const overflow = scoped.slice(settings.maxVisible)
      const compact = settings.density === 'compact'
      const barClass = 'dqs-bar' + (compact ? ' dqs-bar-compact dqs-compact' : '')

      const batchBlock = []
      if (myRun) {
        const runName = runBatch ? runBatch.name : t('batches')
        const status = myRun.status === 'running' ? t('running') : myRun.status === 'paused' ? t('paused') : myRun.status === 'error' ? t('error') : t('done')
        const scopeHint = myRun.sessionId !== sessionId ? t('runInOther') + ' · ' : ''
        batchBlock.push(h('span', { key: 'status', className: 'dqs-run-status' }, scopeHint + runName + ' · ' + status + (myRun.total > 0 ? ' ' + myRun.index + '/' + myRun.total : '')))
        if (myRun.status === 'running') {
          batchBlock.push(h(Btn, { key: 'pause', icon: true, title: t('pause'), onClick: () => pauseRun() }, h(Ico, { name: 'pause' })))
        }
        if (myRun.status === 'paused' || myRun.status === 'error') {
          batchBlock.push(h(Btn, { key: 'resume', icon: true, title: t('resume'), onClick: () => resumeRun() }, h(Ico, { name: 'play' })))
          if (myRun.index < myRun.total) {
            batchBlock.push(h(Btn, { key: 'skip', icon: true, title: t('skip'), onClick: () => skipRun() }, h(Ico, { name: 'skip' })))
          }
        }
        batchBlock.push(h(Btn, { key: 'stop', icon: true, title: t('stop'), onClick: () => stopRun() }, h(Ico, { name: 'x' })))
        if (myRun.status === 'error' && myRun.error) {
          batchBlock.push(h('span', { key: 'runerr', className: 'dqs-error', title: myRun.error }, myRun.error))
        }
      } else if (activeBatch) {
        const key = 'batch:' + activeBatch.id
        const isArmed = armed === key
        batchBlock.push(h(Btn, {
          key: 'start',
          title: t('startHint'),
          armed: isArmed,
          onClick: () => {
            if (activeBatch.items.length === 0) { flashErr(t('errEmptyBatch')); return }
            if (isArmed) { clearArmed(); startRun(sessionId, activeBatch.id) } else armKey(key)
          },
        }, h(Ico, { name: 'play' }), h('span', { className: 'dqs-label' }, isArmed ? t('armedStart') : activeBatch.name), h('span', { className: 'dqs-badge' }, String(activeBatch.items.length))))
        if (data.batches.length > 1) {
          batchBlock.push(h('span', { key: 'switch', ref: batchRef, style: { display: 'inline-flex' } },
            h(Btn, { icon: true, title: t('batches'), pressed: menu === 'batch', onClick: () => setMenu(menu === 'batch' ? null : 'batch') }, h(Ico, { name: 'down' }))))
        }
      }

      const moreOpen = menu === 'more'
      const hasMain = visible.length > 0 || overflow.length > 0 || batchBlock.length > 0
      const floating = !!(dragPos || settings.drag)
      const pos = dragPos || settings.drag
      const barStyle = floating && pos ? { position: 'fixed', left: pos.x, top: pos.y, zIndex: 2147481500, alignSelf: 'auto' } : undefined
      const barCls = barClass + (floating ? ' dqs-bar-floating' : '')
      const gripBtn = h('button', {
        type: 'button', className: 'dqs-grip', title: t('drag'), 'aria-label': t('drag'),
        onPointerDown: startDrag,
      }, h(Ico, { name: 'grip', strokeWidth: 2.4 }))

      let barNode
      if (settings.collapsed) {
        const runDot = myRun
          ? (myRun.status === 'error' ? 'dqs-dot dqs-dot-err' : myRun.status === 'paused' ? 'dqs-dot dqs-dot-warn' : myRun.status === 'running' ? 'dqs-dot' : null)
          : null
        barNode = h('div', { className: barCls + ' dqs-collapsed', ref: barRef, style: barStyle },
          gripBtn,
          h(Btn, { ghost: true, title: t('expand'), onClick: () => mutate((d) => { d.settings.collapsed = false }) },
            h(Ico, { name: 'bolt' }),
            runDot ? h('span', { className: runDot }) : null,
            h(Ico, { name: 'chevRight', size: 12 })))
      } else {
        barNode = h('div', { className: barCls, ref: barRef, style: barStyle },
          gripBtn,
          h('div', { className: 'dqs-bar-main' },
            visible.map((s) => {
              const key = 'snip:' + s.id
              const isArmed = armed === key
              const ok = okKey === key
              const title = s.label + (s.action === 'fill' ? ' · ' + t('fill') : '') + (isArmed ? ' · ' + t('confirmSend') : '') + '\n' + s.content.slice(0, 160)
              return h(Btn, { key: s.id, className: 'dqs-chip' + (ok ? ' dqs-chip-ok' : ''), title, armed: isArmed, onClick: () => { setMenu(null); trigger(s) } },
                ok ? h('span', { className: 'dqs-chip-ico' }, h(Ico, { name: 'check' })) : (s.icon ? h('span', { className: 'dqs-chip-ico' }, s.icon) : null),
                (settings.showLabels || !s.icon) ? h('span', { className: 'dqs-label' }, isArmed ? t('confirmSend') : s.label) : null)
            }),
            overflow.length > 0 ? h('span', { ref: moreRef, style: { display: 'inline-flex' } },
              h(Btn, { icon: true, title: t('more'), pressed: moreOpen, onClick: () => setMenu(moreOpen ? null : 'more') }, h(Ico, { name: 'dots' }))) : null,
            batchBlock.length > 0 ? h('span', { key: 'sep-batch', className: 'dqs-vsep' }) : null,
            batchBlock),
          hasMain ? h('span', { key: 'sep-side', className: 'dqs-vsep' }) : null,
          h('div', { className: 'dqs-bar-side' },
            err ? h('span', { className: 'dqs-error', title: err }, err) : null,
            h(Btn, { ghost: true, title: t('manage'), onClick: () => { setMenu(null); openModal('snippets') } },
              h(Ico, { name: 'gear' }),
              settings.showLabels ? h('span', { className: 'dqs-label' }, t('manage')) : null),
            h(Btn, {
              ghost: true, icon: true, title: t('collapse'),
              onClick: () => { setMenu(null); mutate((d) => { d.settings.collapsed = true }) },
            }, h(Ico, { name: 'chevLeft' }))))
      }

      return h(React.Fragment, null,
        floating ? h(Portal, null, barNode) : barNode,
        moreOpen ? h(FloatingMenu, { Portal, anchor: moreRef, onClose: () => setMenu(null), width: 280 },
          overflow.length > 0 ? overflow.map((s) => {
            const isArmed = armed === 'snip:' + s.id
            return h('button', { key: s.id, type: 'button', className: 'dqs-menu-item', onClick: () => { setMenu(null); trigger(s) } },
              h('span', { className: 'dqs-chip-ico' }, s.icon || s.label.slice(0, 1)),
              h('span', { style: { flex: '1 1 auto', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, isArmed ? t('confirmSend') : s.label),
              h('span', { className: 'dqs-menu-text' }, s.action === 'fill' ? t('fill') : t('send')))
          }) : null,
          overflow.length > 0 ? h('div', { className: 'dqs-menu-sep' }) : null,
          h('button', { type: 'button', className: 'dqs-menu-item', onClick: () => { setMenu(null); openModal('snippets') } },
            h(Ico, { name: 'gear' }), h('span', null, t('manage')))) : null,
        menu === 'batch' && data.batches.length > 1 ? h(FloatingMenu, { Portal, anchor: batchRef, onClose: () => setMenu(null), width: 260 },
          data.batches.map((b) => h('button', {
            key: b.id, type: 'button', className: 'dqs-menu-item',
            onClick: () => { mutate((d) => { d.settings.activeBatchId = b.id }); setMenu(null) },
          },
            b.id === settings.activeBatchId ? h(Ico, { name: 'check' }) : h('span', { style: { width: 14 } }),
            h('span', { style: { flex: '1 1 auto', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, b.name),
            h('span', { className: 'dqs-menu-text' }, String(b.items.length))))) : null,
        modal ? h(Portal, { onKeyDown: (e) => { if (e.key === 'Escape') closeModal() } },
          h(ManagerModal, { qctx, sessionId, t })) : null)
    }

    /* ------------------------------------------------------- bar (right side) */

    function QuickSendCompact(props) {
      const qctx = props.qctx
      const t = qctx.t
      const placement = props.placement
      const sessionId = props.sessionId
      const inputActions = props.inputActions
      const Portal = props.useDocumentPortal()
      const loaded = useApp((s) => s.loaded)
      const data = useApp((s) => s.data)
      const run = useApp((s) => s.run)
      const modal = useApp((s) => s.modal)
      const [open, setOpen] = useState(false)
      const [armed, armKey, clearArmed] = useArmed(3000)
      const anchorRef = useRef(null)
      const settings = data ? data.settings : null
      if (!loaded || !data || !settings || settings.placement !== placement) return null

      const myRun = run
      const activeBatch = data.batches.find((b) => b.id === settings.activeBatchId) || data.batches[0] || null
      const runBatch = myRun ? (data.batches.find((b) => b.id === myRun.batchId) || null) : null

      function close() { setOpen(false); clearArmed() }

      function clickSnippet(s) {
        if (s.action === 'fill') {
          try { inputActions.setDraft(s.content) } catch (e) { notifyError(sessionId, t('errFill')) }
          close()
          return
        }
        const needConfirm = settings.confirmSend === true || s.confirm === true
        const key = 'snip:' + s.id
        if (needConfirm && armed !== key) { armKey(key); return }
        const mode = s.mode === 'queue' || s.mode === 'steer' ? s.mode : settings.sendMode
        clearArmed()
        setOpen(false)
        sendText(sessionId, s.content, mode).then((result) => {
          if (!result.ok) notifyError(sessionId, t('errSend') + (result.error ? ': ' + result.error : ''))
        })
      }

      function clickBatch(batch) {
        const key = 'batch:' + batch.id
        if (armed !== key) { armKey(key); return }
        clearArmed()
        setOpen(false)
        startRun(sessionId, batch.id)
      }

      const rows = scopedSnippets(data).map((s) => {
        const isArmed = armed === 'snip:' + s.id
        return h('button', { key: s.id, type: 'button', className: 'dqs-menu-item', onClick: () => clickSnippet(s) },
          h('span', { className: 'dqs-chip-ico' }, s.icon || s.label.slice(0, 1)),
          h('span', { style: { flex: '1 1 auto', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, isArmed ? t('confirmSend') : s.label),
          h('span', { className: 'dqs-menu-text' }, s.action === 'fill' ? t('fill') : t('send')))
      })

      const batchRows = []
      if (myRun) {
        const runName = runBatch ? runBatch.name : t('batches')
        const status = myRun.status === 'running' ? t('running') : myRun.status === 'paused' ? t('paused') : myRun.status === 'error' ? t('error') : t('done')
        const scopeHint = myRun.sessionId !== sessionId ? t('runInOther') + ' · ' : ''
        batchRows.push(h('div', { key: 'status', className: 'dqs-run-row', style: { padding: '4px 8px' } },
          h('span', { className: 'dqs-run-status' }, scopeHint + runName + ' · ' + status + (myRun.total > 0 ? ' ' + myRun.index + '/' + myRun.total : ''))))
        if (myRun.status === 'running') {
          batchRows.push(h('button', { key: 'pause', type: 'button', className: 'dqs-menu-item', onClick: () => pauseRun() }, h(Ico, { name: 'pause' }), h('span', null, t('pause'))))
        }
        if (myRun.status === 'paused' || myRun.status === 'error') {
          batchRows.push(h('button', { key: 'resume', type: 'button', className: 'dqs-menu-item', onClick: () => resumeRun() }, h(Ico, { name: 'play' }), h('span', null, t('resume'))))
          if (myRun.index < myRun.total) {
            batchRows.push(h('button', { key: 'skip', type: 'button', className: 'dqs-menu-item', onClick: () => skipRun() }, h(Ico, { name: 'skip' }), h('span', null, t('skip'))))
          }
        }
        batchRows.push(h('button', { key: 'stop', type: 'button', className: 'dqs-menu-item', onClick: () => { close(); stopRun() } }, h(Ico, { name: 'stop' }), h('span', null, t('stop'))))
        if (myRun.status === 'error' && myRun.error) {
          batchRows.push(h('div', { key: 'err', className: 'dqs-run-row', style: { padding: '2px 8px' } }, h('span', { className: 'dqs-error', title: myRun.error }, myRun.error)))
        }
      } else if (activeBatch) {
        const key = 'batch:' + activeBatch.id
        batchRows.push(h('button', {
          key: 'start', type: 'button', className: 'dqs-menu-item', disabled: activeBatch.items.length === 0,
          onClick: () => clickBatch(activeBatch),
        },
          h(Ico, { name: 'play' }),
          h('span', { style: { flex: '1 1 auto', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, armed === key ? t('armedStart') : t('startBatch') + ' · ' + activeBatch.name),
          h('span', { className: 'dqs-menu-text' }, String(activeBatch.items.length))))
      }

      return h(React.Fragment, null,
        h('span', { ref: anchorRef, style: { display: 'inline-flex' } },
          h(Btn, { icon: true, ghost: true, title: t('title'), pressed: open, onClick: () => { if (open) close(); else setOpen(true) } }, h(Ico, { name: 'bolt' }))),
        open ? h(FloatingMenu, { Portal, anchor: anchorRef, onClose: close, width: 300 },
          rows.length > 0 ? rows : h('div', { className: 'dqs-hint', style: { padding: '8px' } }, t('emptySnippets')),
          batchRows.length > 0 ? h('div', { className: 'dqs-menu-sep' }) : null,
          batchRows,
          h('div', { className: 'dqs-menu-sep' }),
          h('button', { type: 'button', className: 'dqs-menu-item', onClick: () => { close(); openModal('snippets') } }, h(Ico, { name: 'gear' }), h('span', null, t('manage')))) : null,
        modal ? h(Portal, { onKeyDown: (e) => { if (e.key === 'Escape') closeModal() } },
          h(ManagerModal, { qctx, sessionId, t })) : null)
    }

    /* ---------------------------------------------------------------- modal */

    function ManagerModal(props) {
      const qctx = props.qctx
      const t = qctx.t
      const sessionId = props.sessionId
      const data = useApp((s) => s.data)
      const saving = useApp((s) => s.saving)
      const savedAt = useApp((s) => s.savedAt)
      const error = useApp((s) => s.error)
      const modal = useApp((s) => s.modal)
      const [tab, setTab] = useState((modal && modal.tab) || 'snippets')
      const [armed, armKey, clearArmed] = useArmed(3000)
      const modalRef = useRef(null)
      useEffect(() => {
        const el = modalRef.current
        if (!el) return
        try {
          const first = el.querySelector('input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled])')
          if (first) first.focus()
          else el.focus()
        } catch (e) { /* ignore */ }
        function onKey(e) {
          if (e.key === 'Escape') { e.preventDefault(); closeModal(); return }
          if (e.key !== 'Tab') return
          const nodes = el.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
          const list = Array.prototype.filter.call(nodes, (n) => n.offsetParent !== null)
          if (list.length === 0) { e.preventDefault(); return }
          const firstEl = list[0]
          const lastEl = list[list.length - 1]
          const active = document.activeElement
          if (e.shiftKey && (active === firstEl || !el.contains(active))) { e.preventDefault(); lastEl.focus() }
          else if (!e.shiftKey && (active === lastEl || !el.contains(active))) { e.preventDefault(); firstEl.focus() }
        }
        document.addEventListener('keydown', onKey, true)
        return () => document.removeEventListener('keydown', onKey, true)
      }, [])
      if (!data) return null
      const tabs = [['snippets', t('snippets')], ['batches', t('batches')], ['settings', t('settings')]]
      return h('div', { className: 'dqs-overlay', onMouseDown: (e) => { if (e.target === e.currentTarget) closeModal() } },
        h('div', { className: 'dqs-modal', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dqs-modal-title', tabIndex: -1, ref: modalRef },
          h('div', { className: 'dqs-modal-head' },
            h('div', { className: 'dqs-modal-title' }, h(Ico, { name: 'bolt', size: 18 }), h('span', { id: 'dqs-modal-title' }, t('modalTitle'))),
            h('div', { className: 'dqs-tabs', role: 'tablist' },
              tabs.map(([id, label]) => h('button', {
                key: id, type: 'button', className: 'dqs-tab' + (tab === id ? ' dqs-tab-active' : ''),
                role: 'tab', 'aria-selected': tab === id ? 'true' : 'false',
                onClick: () => { setTab(id); clearArmed() },
              }, label))),
            h(Btn, { icon: true, ghost: true, title: t('close'), onClick: closeModal }, h(Ico, { name: 'x' }))),
          h('div', { className: 'dqs-modal-body', role: 'tabpanel' },
            tab === 'snippets' ? h(SnippetsTab, { t, data, mutate, armed, armKey, clearArmed }) : null,
            tab === 'batches' ? h(BatchesTab, { t, data, mutate, sessionId, armed, armKey, clearArmed }) : null,
            tab === 'settings' ? h(SettingsTab, { t, data, mutate }) : null),
          h('div', { className: 'dqs-modal-foot' },
            h('span', { className: 'dqs-save-state' + (error ? ' dqs-save-err' : '') },
              error ? t('error') + ': ' + error : saving ? t('saving') : savedAt ? t('saved') : t('autoSaved')),
            h('span', { className: 'dqs-hint' }, t('footerHint')))))
    }

    function SnippetsTab(props) {
      const t = props.t
      const data = props.data
      const mutate = props.mutate
      const armed = props.armed
      const armKey = props.armKey
      const clearArmed = props.clearArmed
      const [editing, setEditing] = useState(null)
      const [formError, setFormError] = useState(null)
      const list = data.snippets

      function startNew() {
        setFormError(null)
        setEditing({ id: null, label: '', icon: '', group: '', content: '', action: 'send', confirm: false, mode: 'auto' })
      }
      function startEdit(s) {
        setFormError(null)
        setEditing({ id: s.id, label: s.label, icon: s.icon, group: s.group, content: s.content, action: s.action, confirm: s.confirm, mode: s.mode })
      }
      function patch(p) { setEditing(Object.assign({}, editing, p)) }
      function save() {
        if (!editing.label.trim() || !editing.content.trim()) { setFormError(t('errRequired')); return }
        const clean = {
          id: editing.id || uid('s'),
          label: editing.label.trim(),
          icon: (editing.icon || '').trim().slice(0, 4),
          group: (editing.group || '').trim(),
          content: editing.content,
          action: editing.action === 'fill' ? 'fill' : 'send',
          confirm: editing.confirm === true,
          mode: editing.mode === 'queue' || editing.mode === 'steer' ? editing.mode : 'auto',
        }
        mutate((d) => {
          if (editing.id) {
            const i = d.snippets.findIndex((s) => s.id === editing.id)
            if (i >= 0) d.snippets[i] = clean
            else d.snippets.push(clean)
          } else {
            d.snippets.push(clean)
          }
        })
        setEditing(null)
        setFormError(null)
      }
      function move(index, dir) {
        const j = index + dir
        if (j < 0 || j >= list.length) return
        mutate((d) => {
          const arr = d.snippets
          const tmp = arr[index]
          arr[index] = arr[j]
          arr[j] = tmp
        })
      }
      function remove(id) {
        mutate((d) => { d.snippets = d.snippets.filter((s) => s.id !== id) })
      }

      if (editing) {
        return h('div', { className: 'dqs-tabpane' },
          h('div', { className: 'dqs-editor-title' }, editing.id ? t('editSnippet') : t('newSnippet')),
          h('div', { className: 'dqs-form-grid' },
            h(Field, { label: t('label') }, h('input', { className: 'dqs-input', value: editing.label, placeholder: t('phLabel'), maxLength: 60, onChange: (e) => patch({ label: e.target.value }) })),
            h(Field, { label: t('icon') }, h('input', { className: 'dqs-input', value: editing.icon, placeholder: t('phIcon'), maxLength: 4, onChange: (e) => patch({ icon: e.target.value }) })),
            h(Field, { label: t('group') }, h('input', { className: 'dqs-input', value: editing.group, placeholder: t('phGroup'), maxLength: 40, onChange: (e) => patch({ group: e.target.value }) })),
            h(Field, { label: t('action') }, h('select', { className: 'dqs-select', value: editing.action, onChange: (e) => patch({ action: e.target.value }) },
              h('option', { value: 'send' }, t('actionSend')),
              h('option', { value: 'fill' }, t('actionFill'))))),
          h(Field, { label: t('content') }, h('textarea', { className: 'dqs-textarea', value: editing.content, placeholder: t('phContent'), rows: 6, onChange: (e) => patch({ content: e.target.value }) })),
          h('div', { className: 'dqs-checks' },
            h(Check, { label: t('confirm'), checked: editing.confirm, onChange: (v) => patch({ confirm: v }) }),
            h('label', { className: 'dqs-field-inline' }, h('span', null, t('mode')),
              h('select', { className: 'dqs-select dqs-select-inline', value: editing.mode, disabled: editing.action === 'fill', onChange: (e) => patch({ mode: e.target.value }) },
                h('option', { value: 'auto' }, t('modeAuto')),
                h('option', { value: 'queue' }, t('modeQueue')),
                h('option', { value: 'steer' }, t('modeSteer'))))),
          h('div', { className: 'dqs-hint' }, t('modeHint') + ' ' + t('fillHint')),
          formError ? h('div', { className: 'dqs-error' }, formError) : null,
          h('div', { className: 'dqs-btn-row' },
            h(Btn, { primary: true, onClick: save }, t('save')),
            h(Btn, { onClick: () => { setEditing(null); setFormError(null) } }, t('cancel'))))
      }

      return h('div', { className: 'dqs-tabpane' },
        h('div', { className: 'dqs-pane-head' },
          h('div', { className: 'dqs-hint' }, t('snippetsHint')),
          h(Btn, { primary: true, onClick: startNew }, h(Ico, { name: 'plus' }), h('span', null, t('newSnippet')))),
        list.length === 0
          ? h('div', { className: 'dqs-empty' }, t('emptySnippets'))
          : h('div', { className: 'dqs-list' }, list.map((s, i) => {
              const delKey = 'del:' + s.id
              const delArmed = armed === delKey
              return h('div', { key: s.id, className: 'dqs-row' },
                h('div', { className: 'dqs-row-ico' }, s.icon || s.label.slice(0, 1)),
                h('div', { className: 'dqs-row-main' },
                  h('div', { className: 'dqs-row-title' },
                    h('span', null, s.label),
                    s.group ? h('span', { className: 'dqs-badge' }, s.group) : null,
                    h('span', { className: 'dqs-badge' }, s.action === 'fill' ? t('fill') : t('send')),
                    s.confirm ? h('span', { className: 'dqs-badge' }, t('confirm')) : null,
                    s.mode !== 'auto' ? h('span', { className: 'dqs-badge' }, s.mode === 'steer' ? t('modeSteer') : t('modeQueue')) : null),
                  h('div', { className: 'dqs-row-sub' }, s.content.length > 120 ? s.content.slice(0, 120) + '…' : s.content)),
                h('div', { className: 'dqs-row-actions' },
                  h(Btn, { icon: true, ghost: true, title: t('up'), disabled: i === 0, onClick: () => move(i, -1) }, h(Ico, { name: 'up' })),
                  h(Btn, { icon: true, ghost: true, title: t('down'), disabled: i === list.length - 1, onClick: () => move(i, 1) }, h(Ico, { name: 'down' })),
                  h(Btn, { icon: true, ghost: true, title: t('edit'), onClick: () => startEdit(s) }, h(Ico, { name: 'edit' })),
                  h(Btn, {
                    icon: true, ghost: true, danger: true, armed: delArmed,
                    title: delArmed ? t('confirmDelete') : t('delete'),
                    onClick: () => { if (delArmed) { clearArmed(); remove(s.id) } else armKey(delKey) },
                  }, h(Ico, { name: delArmed ? 'check' : 'trash' }))))
            })))
    }

    function BatchesTab(props) {
      const t = props.t
      const data = props.data
      const mutate = props.mutate
      const sessionId = props.sessionId
      const armed = props.armed
      const armKey = props.armKey
      const clearArmed = props.clearArmed
      const run = useApp((s) => s.run)
      const batchList = data.batches
      const [selectedId, setSelectedId] = useState(() => {
        const st = store.get().data
        if (!st) return null
        const active = st.settings.activeBatchId
        const found = st.batches.find((b) => b.id === active) || st.batches[0]
        return found ? found.id : null
      })
      const [newItem, setNewItem] = useState('')
      const [editingItem, setEditingItem] = useState(null)
      const [fromSnippet, setFromSnippet] = useState('')

      const batch = batchList.find((b) => b.id === selectedId) || batchList[0] || null
      const batchRun = run && batch && run.batchId === batch.id ? run : null

      function createBatch() {
        const id = uid('b')
        const n = batchList.length + 1
        mutate((d) => {
          d.batches.push({ id, name: t('newBatchDefault') + ' ' + n, items: [] })
          d.settings.activeBatchId = id
        })
        setSelectedId(id)
        setEditingItem(null)
        clearArmed()
      }
      function selectBatch(id) {
        setSelectedId(id)
        setEditingItem(null)
        clearArmed()
        mutate((d) => { d.settings.activeBatchId = id })
      }
      function renameBatch(id, name) {
        mutate((d) => { const b = d.batches.find((x) => x.id === id); if (b) b.name = name })
      }
      function removeBatch(id) {
        mutate((d) => {
          d.batches = d.batches.filter((b) => b.id !== id)
          if (d.settings.activeBatchId === id) d.settings.activeBatchId = d.batches[0] ? d.batches[0].id : null
        })
        clearArmed()
        setEditingItem(null)
      }
      function addItem() {
        const text = newItem.trim()
        if (!text || !batch) return
        mutate((d) => { const b = d.batches.find((x) => x.id === batch.id); if (b) b.items.push({ id: uid('i'), text }) })
        setNewItem('')
      }
      function addFromSnippet(id) {
        const sn = data.snippets.find((s) => s.id === id)
        if (!sn || !batch) return
        mutate((d) => { const b = d.batches.find((x) => x.id === batch.id); if (b) b.items.push({ id: uid('i'), text: sn.content }) })
        setFromSnippet('')
      }
      function moveItem(index, dir) {
        if (!batch) return
        const j = index + dir
        if (j < 0 || j >= batch.items.length) return
        mutate((d) => {
          const b = d.batches.find((x) => x.id === batch.id)
          if (!b) return
          const tmp = b.items[index]
          b.items[index] = b.items[j]
          b.items[j] = tmp
        })
      }
      function removeItem(itemId) {
        if (!batch) return
        mutate((d) => { const b = d.batches.find((x) => x.id === batch.id); if (b) b.items = b.items.filter((it) => it.id !== itemId) })
        clearArmed()
      }
      function saveItemEdit() {
        if (!editingItem || !batch) return
        const text = editingItem.text.trim()
        if (!text) return
        mutate((d) => {
          const b = d.batches.find((x) => x.id === batch.id)
          const it = b && b.items.find((x) => x.id === editingItem.id)
          if (it) it.text = text
        })
        setEditingItem(null)
      }

      const startKey = batch ? 'batch:' + batch.id : ''
      const delBatchKey = batch ? 'delb:' + batch.id : ''

      return h('div', { className: 'dqs-tabpane', style: { flexDirection: 'column' } },
        batchList.length === 0
          ? h(React.Fragment, null,
              h('div', { className: 'dqs-pane-head' },
                h('div', { className: 'dqs-hint' }, t('emptyBatches')),
                h(Btn, { primary: true, onClick: createBatch }, h(Ico, { name: 'plus' }), h('span', null, t('newBatch')))),
              h('div', { className: 'dqs-hint' }, t('startHint')))
          : h(React.Fragment, null,
              h('div', { className: 'dqs-pane-head' },
                h('div', { className: 'dqs-hint' }, t('startHint')),
                h(Btn, { primary: true, onClick: createBatch }, h(Ico, { name: 'plus' }), h('span', null, t('newBatch')))),
              h('div', { className: 'dqs-batches' },
                h('div', { className: 'dqs-batch-list' },
                  batchList.map((b) => h('button', {
                    key: b.id, type: 'button',
                    className: 'dqs-batch-nav' + (batch && b.id === batch.id ? ' dqs-batch-nav-active' : ''),
                    onClick: () => selectBatch(b.id),
                  },
                    h('span', { className: 'dqs-batch-nav-name' }, b.name),
                    h('span', { className: 'dqs-batch-nav-count' }, String(b.items.length))))),
                batch ? h('div', { className: 'dqs-batch-detail' },
                  h('div', { className: 'dqs-batch-head' },
                    h('input', { className: 'dqs-input', value: batch.name, placeholder: t('phBatchName'), maxLength: 60, onChange: (e) => renameBatch(batch.id, e.target.value) }),
                    h(Btn, {
                      icon: true, ghost: true, danger: true, armed: armed === delBatchKey,
                      title: armed === delBatchKey ? t('confirmDelete') : t('deleteBatch'),
                      onClick: () => { if (armed === delBatchKey) { clearArmed(); removeBatch(batch.id) } else armKey(delBatchKey) },
                    }, h(Ico, { name: armed === delBatchKey ? 'check' : 'trash' }))),
                  batch.items.length === 0
                    ? h('div', { className: 'dqs-empty' }, t('emptyItems'))
                    : h('div', { className: 'dqs-items' }, batch.items.map((it, i) => {
                        const editingThis = editingItem && editingItem.id === it.id
                        const delKey = 'deli:' + it.id
                        const delArmed = armed === delKey
                        if (editingThis) {
                          return h('div', { key: it.id, className: 'dqs-item' },
                            h('div', { className: 'dqs-item-index' }, String(i + 1)),
                            h('textarea', {
                              className: 'dqs-textarea', style: { minHeight: 54, flex: '1 1 auto' }, value: editingItem.text, rows: 3,
                              onChange: (e) => setEditingItem({ id: it.id, text: e.target.value }),
                            }),
                            h('div', { className: 'dqs-row-actions' },
                              h(Btn, { icon: true, primary: true, title: t('save'), onClick: saveItemEdit }, h(Ico, { name: 'check' })),
                              h(Btn, { icon: true, ghost: true, title: t('cancel'), onClick: () => setEditingItem(null) }, h(Ico, { name: 'x' }))))
                        }
                        return h('div', { key: it.id, className: 'dqs-item' },
                          h('div', { className: 'dqs-item-index' }, String(i + 1)),
                          h('div', { className: 'dqs-item-text' }, it.text),
                          h('div', { className: 'dqs-row-actions' },
                            h(Btn, { icon: true, ghost: true, title: t('up'), disabled: i === 0, onClick: () => moveItem(i, -1) }, h(Ico, { name: 'up' })),
                            h(Btn, { icon: true, ghost: true, title: t('down'), disabled: i === batch.items.length - 1, onClick: () => moveItem(i, 1) }, h(Ico, { name: 'down' })),
                            h(Btn, { icon: true, ghost: true, title: t('edit'), onClick: () => setEditingItem({ id: it.id, text: it.text }) }, h(Ico, { name: 'edit' })),
                            h(Btn, {
                              icon: true, ghost: true, danger: true, armed: delArmed,
                              title: delArmed ? t('confirmDelete') : t('delete'),
                              onClick: () => { if (delArmed) { clearArmed(); removeItem(it.id) } else armKey(delKey) },
                            }, h(Ico, { name: delArmed ? 'check' : 'trash' }))))
                      })),
                  h('div', { className: 'dqs-add-row' },
                    h('textarea', {
                      className: 'dqs-textarea', value: newItem, placeholder: t('phItem'), rows: 2,
                      onChange: (e) => setNewItem(e.target.value),
                      onKeyDown: (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') addItem() },
                    }),
                    h(Btn, { primary: true, disabled: !newItem.trim(), onClick: addItem }, h(Ico, { name: 'plus' }), h('span', null, t('addItem')))),
                  data.snippets.length > 0 ? h('select', { className: 'dqs-select', value: fromSnippet, onChange: (e) => { const v = e.target.value; setFromSnippet(v); if (v) addFromSnippet(v) } },
                    h('option', { value: '' }, t('addFromSnippet')),
                    data.snippets.map((s) => h('option', { key: s.id, value: s.id }, s.label))) : null,
                  h('div', { className: 'dqs-sep' }),
                  batchRun
                    ? h('div', { className: 'dqs-run-row' },
                        h('span', { className: 'dqs-run-status' },
                          (batch.name || t('batches')) + ' · ' + (batchRun.status === 'running' ? t('running') : batchRun.status === 'paused' ? t('paused') : batchRun.status === 'error' ? t('error') : t('done')) + ' ' + batchRun.index + '/' + batchRun.total),
                        batchRun.status === 'running' ? h(Btn, { icon: true, title: t('pause'), onClick: () => pauseRun() }, h(Ico, { name: 'pause' })) : null,
                        (batchRun.status === 'paused' || batchRun.status === 'error') ? h(Btn, { icon: true, title: t('resume'), onClick: () => resumeRun() }, h(Ico, { name: 'play' })) : null,
                        (batchRun.status === 'paused' || batchRun.status === 'error') && batchRun.index < batchRun.total ? h(Btn, { icon: true, title: t('skip'), onClick: () => skipRun() }, h(Ico, { name: 'skip' })) : null,
                        h(Btn, { icon: true, title: t('stop'), onClick: () => stopRun() }, h(Ico, { name: 'x' })),
                        batchRun.status === 'error' && batchRun.error ? h('span', { className: 'dqs-error', title: batchRun.error }, batchRun.error) : null)
                    : h('div', { className: 'dqs-run-row' },
                        h(Btn, {
                          primary: true, armed: armed === startKey, disabled: batch.items.length === 0,
                          title: t('startHint'),
                          onClick: () => { if (armed === startKey) { clearArmed(); startRun(sessionId, batch.id) } else armKey(startKey) },
                        }, h(Ico, { name: 'play' }), h('span', null, armed === startKey ? t('armedStart') : t('startBatch'))))
                  ) : null)),
        h('div', { className: 'dqs-sep' }),
        h('div', { className: 'dqs-hint' }, t('modeHint') + ' ' + t('fillHint')))
    }

    function SettingsTab(props) {
      const t = props.t
      const data = props.data
      const mutate = props.mutate
      const s = data.settings
      const groups = []
      for (const sn of data.snippets) { if (sn.group && groups.indexOf(sn.group) < 0) groups.push(sn.group) }
      const curFilter = s.groupFilter !== 'all' && groups.indexOf(s.groupFilter) >= 0 ? s.groupFilter : 'all'
      function set(key, value) { mutate((d) => { d.settings[key] = value }) }
      return h('div', { className: 'dqs-tabpane' },
        h('div', { className: 'dqs-settings-grid' },
          h(Field, { label: t('placement') }, h('select', { className: 'dqs-select', value: s.placement, onChange: (e) => set('placement', e.target.value) },
            h('option', { value: 'dock' }, t('placementDock')),
            h('option', { value: 'bottom' }, t('placementBottom')),
            h('option', { value: 'right' }, t('placementRight')))),
          h(Field, { label: t('groupFilter') }, h('select', { className: 'dqs-select', value: curFilter, onChange: (e) => set('groupFilter', e.target.value) },
            h('option', { value: 'all' }, t('allGroups')),
            groups.map((g) => h('option', { key: g, value: g }, g)))),
          h(Field, { label: t('density') }, h('select', { className: 'dqs-select', value: s.density, onChange: (e) => set('density', e.target.value) },
            h('option', { value: 'comfy' }, t('densityComfy')),
            h('option', { value: 'compact' }, t('densityCompact')))),
          h(Field, { label: t('maxVisible') }, h('input', {
            className: 'dqs-input', type: 'number', min: 1, max: 30, value: s.maxVisible,
            onChange: (e) => {
              const n = parseInt(e.target.value, 10)
              if (Number.isFinite(n)) set('maxVisible', Math.min(30, Math.max(1, n)))
            },
          })),
          h(Field, { label: t('sendMode') }, h('select', { className: 'dqs-select', value: s.sendMode, onChange: (e) => set('sendMode', e.target.value) },
            h('option', { value: 'queue' }, t('modeQueue')),
            h('option', { value: 'steer' }, t('modeSteer'))))),
        h('div', { className: 'dqs-check-row' },
          h(Check, { label: t('showLabels'), checked: s.showLabels, onChange: (v) => set('showLabels', v) }),
          h(Check, { label: t('confirmGlobal'), checked: s.confirmSend, onChange: (v) => set('confirmSend', v) })),
        s.drag ? h('div', { className: 'dqs-btn-row' }, h(Btn, { onClick: () => set('drag', null) }, t('resetPosition'))) : null,
        h('div', { className: 'dqs-hint' }, t('placementHint')),
        h('div', { className: 'dqs-hint' }, t('modeHint')),
        h('div', { className: 'dqs-hint' }, t('dragHint')),
        h('div', { className: 'dqs-hint' }, t('collapseHint')),
        h('div', { className: 'dqs-hint' }, t('dataHint')))
    }

    /* ----------------------------------------------------------------- apply */

    return {
      inject: ['slots', 'sessions', 'locale'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        qctx = { ctx, t }
        ctx.effect(() => ctx.locale.register(NS, { zh, en }))
        ctx.effect(() => {
          const el = document.createElement('style')
          el.setAttribute('data-dsh-quick-queue', '')
          el.textContent = CSS
          document.head.appendChild(el)
          return () => { try { el.remove() } catch (e) { /* ignore */ } }
        })
        if (!loadStarted) {
          loadStarted = true
          loadData()
          initSync()
        }
        const placements = [
          ['conversation.input.dock', 'dock', 150],
          ['conversation.composer.dock', 'bottom', 30],
          ['conversation.input.right', 'right', 30],
        ]
        for (const entry of placements) {
          const slot = entry[0]
          const placement = entry[1]
          const Component = (props) => {
            const merged = Object.assign({}, props, { qctx, placement })
            return placement === 'right' ? h(QuickSendCompact, merged) : h(QuickSendFull, merged)
          }
          ctx.slots.inject(slot, () => ctx.slots.register({ name: slot, id: 'quick-send', order: entry[2] }, Component))
        }
      },
    }
  },
})
