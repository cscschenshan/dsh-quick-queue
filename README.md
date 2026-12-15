# dsh-quick-queue — 快捷发送 + 任务队列

在输入框旁加一排可点击的**快捷短语按钮**和一个**按顺序执行的任务队列**。
点一下按钮就把内容发出去；点「播放」则把队列里的任务逐条发出去，每条都等上一次回答结束再发下一条。

## 用法

- 快捷条出现在会话输入框上方（默认 `dock` 位置）。左侧六点手柄可**拖动**：按住拖动后快捷条变成浮在窗口上的浮动条（`position:fixed`，经宿主 Portal 渲染），松手自动保存位置并限制在窗口内；**双击手柄**回到输入框旁原位。
- 最右侧 **‹** 按钮可**折叠**：折叠后只剩一个小胶囊（[手柄][⚡ ›]），点 ⚡ 重新展开；队列运行/暂停/出错时折叠胶囊里会显示状态圆点。折叠状态与浮动位置都会持久化到 `state.json`。
- 其余按钮：**管理**（打开弹窗）、**再点一次确认**（全局确认发送）、**停止队列**。
- 点击短语按钮：
  - `发送` 类短语：直接发送（全局/单项开启确认时，第一次点击只是「预备」，3 秒内再点一次才发出）。
  - `填草稿` 类短语：把内容填进输入框，不发送。
- 弹窗里三个标签页：
  - **短语**：增删改短语（内容、标签、图标、分组、动作、确认、发送模式 queue/steer）。
  - **队列**：管理多个批次，每批可放多条任务（字符串或 `{id,text}` 明细）；点「播放」后由插件驱动逐条执行，可暂停/继续/停止；每条都等上一轮回答结束、会话空闲再发；超时 30 分钟。
  - **设置**：显示位置（`dock` 输入框上方 / `bottom` 输入框下方 / `right` 输入框右侧小工具区）、密度（舒适/紧凑）、是否显示文字标签、最多显示数量、全局确认、默认发送模式；浮动过的话还有**重置位置**按钮。
- 数据保存在 `%DSH_HOME%\dsh-quick-queue\state.json`（`DSH_HOME` 未设时 `~/.dsh` 下）；Host 半通过 `GET/POST /dsh-quick-queue/state` 提供读写（同一页面 fetch 自动带认证）。

## 安装

从 GitHub 源码安装：

```bash
dsh plugin --profile desktop add github:cscschenshan/dsh-quick-queue
```

或从本机目录安装（开发用，把路径换成实际目录）：

```bash
dsh plugin --profile desktop add D:\dsh默认工作区\dsh-quick-queue
```

装完刷新页面或重启 DSH 即可看到按钮；卸载用 `dsh plugin --profile desktop remove dsh-quick-queue`。

## 文件

- `package.json` / `cordis.patch.yml` — bundle 声明（`dsh.bundle.patch`、`dsh.client`）。
- `index.js` — Host 半：注册 `/dsh-quick-queue` 路由并读写 `state.json`（原子写：临时文件 + rename）。
- `client.js` — Client 半：`window.__ModuleLoader__.load({id:'dsh-quick-queue', factory})`，inject `slots` / `sessions` / `locale`，注册 3 个 slot 条目与一套样式、中英文 locale。
- `locale/*.json`、`icon.svg`、`docs/DETAIL.md`、`docs/preview.svg` — 插件详情页素材。

## 说明

- 队列是插件侧驱动的（不是把多条任务一次性塞进宿主队列）：每次只发一条，等回答完成再发下一条；暂停/继续通过令牌控制进行中的等待；停止会让当前等待失效并清空运行态。
- 队列运行期间会 `sessions.retain(sessionId, {source:'dsh-quick-queue'})` 保留会话，切走页面也会继续跑；结束或停止后释放。
- 发送走 `session.beginSubmission({mode, text, attachments: []})` + `session.prompt([...], mode, undefined, submission.requestId)`；失败会 `abandon()`。

## 许可

MIT，见 [LICENSE](LICENSE)。
