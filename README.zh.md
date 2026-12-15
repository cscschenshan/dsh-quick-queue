# dsh-quick-queue — 快捷发送 + 任务队列

一个 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 插件：在会话输入框旁加一排可点击的
**快捷短语按钮**和一个**按顺序执行的任务队列**。点一下按钮就把内容发出去；点「播放」则把队列里的任务逐条发出去，
每条都等上一次回答结束后再发下一条。

![输入框上方的快捷栏](docs/screenshots/bar.png)

![队列运行演示](docs/screenshots/demo.gif)

## 功能

- **点击发送的快捷短语** —— 点一下直接发送，或「填草稿」把内容填进输入框不发送。每条短语可单独设置标签、图标、
  分组、动作、是否确认发送、发送方式（排队=等当前轮结束；打断=立即插入当前轮）。
- **按顺序执行的任务队列** —— 多个批次管理任务，由插件驱动逐条发送：发送 → 等回答结束 → 发下一条。
  可暂停、继续、跳过当前步骤、停止。运行器在客户端，切走会话或标签页也会继续跑。
- **可拖动、可折叠** —— 按住左侧六点手柄可把快捷条拖到窗口任意位置（自动限制在窗口内并记住位置，双击手柄复位）；
  点 ‹ 折叠成一个小 ⚡ 胶囊，队列运行/暂停/出错时胶囊上显示状态圆点。
- **三种显示位置** —— 输入框上方（默认 `dock`）、输入框下方、或输入框右侧的精简按钮区，可在设置中切换。
- **设置项** —— 密度、是否显示文字标签、最多显示数量、全局发送确认、默认发送方式、分组筛选、重置拖动位置。
- **多标签页同步** —— 配置与队列状态保存在插件宿主路由提供的 `state.json`；另一个标签页保存后，本标签页会
  经 BroadcastChannel（以及切回页面时）自动刷新。
- **无障碍弹窗** —— 焦点陷阱、Esc 关闭、ARIA dialog/tab 角色。
- **默认安全** —— 会话有进行中的提交或 inbox 待处理项时绝不发送；每次等待上限 30 分钟，停止/暂停会立即使等待失效。
- 中英文界面（跟随 DSH 语言设置）。

## 截图

| 队列管理 | 设置 |
| --- | --- |
| ![队列管理](docs/screenshots/queue.png) | ![设置](docs/screenshots/settings.png) |

## 安装

从 GitHub 安装：

```bash
dsh plugin --profile desktop add github:cscschenshan/dsh-quick-queue
```

从预构建的 Release 包安装（见 [Releases](https://github.com/cscschenshan/dsh-quick-queue/releases)）：

```bash
dsh plugin --profile desktop add https://github.com/cscschenshan/dsh-quick-queue/releases/latest/download/dsh-quick-queue.tgz
```

从本机目录安装（开发用）：

```bash
dsh plugin --profile desktop add D:\dsh默认工作区\dsh-quick-queue
```

装完刷新页面或重启 DSH 即可看到按钮；卸载用 `dsh plugin --profile desktop remove dsh-quick-queue`。

## 数据与路由

- 数据保存在 `%DSH_HOME%\dsh-quick-queue\state.json`（`DSH_HOME` 未设时 `~/.dsh` 下），写入为原子写（临时文件 + rename）。
- 宿主半提供 `GET`/`POST /dsh-quick-queue/state`；同页面的客户端 `fetch` 会自动带上 DSH 会话认证。

## 队列怎么跑

- 队列由插件驱动，而不是把多条任务一次性塞进宿主队列：每次只发一条（`session.beginSubmission(...)` +
  `session.prompt(..., 'queue', ..., requestId)`），等会话空闲后再发下一条。
- 暂停/继续/停止用运行令牌控制：暂停让当前等待立即失效并记录位置；继续从该位置启动新运行器；跳过直接略过待发项。
- 队列运行期间用 `sessions.retain(sessionId, { source: 'dsh-quick-queue' })` 保留会话，切走对话不会中断运行器。

## 文件

- `package.json` / `cordis.patch.yml` — bundle 声明（`dsh.bundle.patch`、`dsh.client`）。
- `index.js` — Host 半：注册 `/dsh-quick-queue` 路由并读写 `state.json`。
- `client.js` — Client 半：`window.__ModuleLoader__.load({ id: 'dsh-quick-queue', factory })`，inject `slots` / `sessions` / `locale`，注册 3 个 slot 条目、样式与中英文 locale。
- `locale/*.json`、`icon.svg`、`icon.png`、`docs/DETAIL.md`、`docs/preview.svg` — 市场素材。
- `screenshots.json` — 声明给插件市场的截图列表。
- `test/smoke.cjs` — 离线冒烟测试（零依赖，纯 Node 运行）。

## 开发

```bash
node --check client.js
node --check index.js
node test/smoke.cjs
```

冒烟测试在小 VM 沙箱里加载 `client.js`（桩 React/slots/session/document），覆盖 slot 注册、locale、状态加载、
分组筛选、点击发送、队列执行与暂停/跳过/继续、折叠持久化及弹窗行为。

## 许可

MIT，见 [LICENSE](LICENSE)。
