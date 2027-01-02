# SayHi AI 配置手册

第 1 至 21 章是基础手册。后续章节按已发布的工单追加，包含使用步骤、核对方法和对应版本。示例命令从 SayHi AI 仓库根目录执行，示例地址仅供本机使用。

## 01 跑起第一个 Hub

用自带的笔记项目开始。先跑通一轮小评审，再接入自己的源码。

### 准备本机环境

准备 Git、JDK 21、Maven 3.9、Node.js 22.19 或更高版本以及 npm。下面的启动脚本使用 zsh。先确认终端和 IDE 都用 JDK 21。

```bash
git clone https://github.com/lwh6a/sayhi-ai.git
cd sayhi-ai
java -version
mvn -v
node -v
```

### 登录 Pi，选择可用模型

执行登录脚本后，在 Pi 中依次输入 `/login`、`/model` 和 `/quit`。凭据只在本机受信任的登录页面或终端中输入。已有 Pi 默认模型时可直接启动服务。

```bash
./pi-login.command
```

### 启动独立工作台

```bash
./start.command
```

打开 `http://127.0.0.1:8098/`，点击「填入『只看收藏』示例」。先查看需求和笔记源码，再发送群聊评审。真实发送会消耗所选模型的额度。

> 看到三位角色的发言、产品汇总和本轮报告，就跑通了第一次协作。用 Ctrl+C 停止本机服务。公开站点不运行这些命令。

[项目快速开始](https://github.com/lwh6a/sayhi-ai/blob/main/README.md)

## 02 编译与 IDEA 启动

需要断点调试或不用启动脚本时，从项目根目录构建 Hub。Web、Bot、Tools 和 Worker 随同一个进程启动。

### 手动构建

```bash
npm ci --ignore-scripts --no-audit --no-fund
mvn -B -ntp -DskipTests package
java -jar sayhi-agent-hub/target/sayhi-agent-hub.jar
```

如需手动登录，在 npm 安装完成后运行 `./node_modules/.bin/pi --no-session`。构建命令编译测试源码，跳过测试执行。

### 在 IntelliJ IDEA 中运行

用根目录的 `pom.xml` 打开项目，选择 JDK 21，刷新 Maven。运行 `AgentHubApplication`，模块选 `sayhi-agent-hub`，工作目录设为 `$PROJECT_DIR$`。切换启动方式前，先停掉占用同一端口的旧实例。

### 保持一个固定入口

默认独立 Hub 监听本机 8098。若只想通过 8206 访问，先检查旧服务，确认端口没有占用再改。已在使用的工作台无需重新启动。

```bash
SAYHI_HUB_PORT=8206 ./start.command
```

> 端口只决定从哪里访问。项目标识、环境和数据目录决定能看到哪批记录。需要外部工单时继续看第 11 章。

[运行配置与部署](https://github.com/lwh6a/sayhi-ai/blob/main/deploy/README.md)

## 03 接入自己的源码和角色

准备两个已提交的 Git 仓库。一个放 Java 源码，另一个放项目约定、业务知识和角色定义。

### 按职责组织角色资料

源码仓库根目录保留 `AGENTS.md`。角色资料仓库参考下面的结构。产品负责范围与验收，后端负责代码依据，QA 负责边界和回归风险。

```text
PROJECT.md
KNOWLEDGE.md
CONVENTIONS.md
agents/product-manager/AGENTS.md
agents/backend-engineer/AGENTS.md
agents/qa-engineer/AGENTS.md
```

### 绑定项目与存储目录

先把以下源码和角色路径改为自己的仓库。选择独立、持久的私有数据目录，避免与其他项目混用。

```bash
export SAYHI_PROJECT_ID=my-notes
export SAYHI_SOURCE_DIR="$HOME/projects/my-notes"
export SAYHI_DEFINITIONS_DIR="$HOME/projects/my-notes-agents"
export SAYHI_DATA_DIR="$HOME/.sayhi/my-notes"
./start.command
```

普通外部项目在启动时读取两个仓库的 Git HEAD，未提交内容不会进入这份快照。提交新版本后重启以更新快照。

### 评审 SayHi AI 自己

在另一个干净的终端，从 SayHi AI 根目录执行 `./start.command --self`。自评模式按清单准备只读快照，可能包含符合范围的未提交文件。先确认资料可以发给所选模型。

> `AGENTS.md` 描述角色如何工作。Hub 组织任务和话题，Worker 调起 Pi，模型借助获准的工具查看代码。三者各有自己的配置。

[角色目录示例](https://github.com/lwh6a/sayhi-ai/tree/main/sayhi-agents)

## 04 给角色选模型

先区分两种协作。项目内部有产品、后端、QA 三个角色。外部开发则按设计、实施和独立复核选择客户端与模型。

### 在 Pi 里确认可用的模型标识

用 `/model` 查看实际允许的 `provider/model`。可为三人设置不同的模型。以下值是需要替换的占位符，不能直接当作模型名称。

```bash
export SAYHI_PM_MODEL="provider/product-model"
export SAYHI_BACKEND_MODEL="provider/backend-model"
export SAYHI_QA_MODEL="provider/qa-model"
./start.command
```

单个角色配置优先，其次为 `SAYHI_MODEL`，都不填时使用 Pi 默认选择。若希望从同一套餐扣量，分别核对各角色对应的供应商、接入地址和模型回执。

### 客户端、模型和额度分别核对

Claude Code 是运行客户端，可通过已配置的渠道调用模型。Antigravity 对应 `agy`，MiniMax Code 对应 `mcode`。Kun 的设计交接走项目的交接流程。外部 CLI 的几个客户端选项不能直接填入 Pi 的角色模型字段。

开发与独立复核可以使用不同模型，甚至使用同一模型的独立会话。先核对客户端实际返回的模型，再核对供应商用量。缓存、已知输入输出和套餐折算的口径可能不同。

> 一台机器上的客户端可能各自保存登录。若 Pi 显示没有可用模型，先检查启动 Hub 的用户、Pi 可执行文件、登录目录以及所选渠道。不要把另一客户端的订阅令牌复制进项目。

[Hub 的角色配置](https://github.com/lwh6a/sayhi-ai/blob/main/sayhi-agent-hub/src/main/resources/application.yml)

## 05 群聊、上传 PRD 和续聊

用同一个话题持续讨论一项需求，保留附件、问题、答复与每轮用量。

### 选择协作方式

- `DISCUSS` 群聊评审。三人先各发言一次，允许用 `ask_peer` 定向提问，最后由产品汇总。默认最多 6 次额外答疑。
- `COLLAB` 自主协作。产品拆任务，角色按依赖执行或请求协助，需要决定时暂停等待补答。
- `REVIEW` 顺序评审。按产品、后端、QA 的顺序各发言一次。
- `ASK` 单角色。选择 `pm`、`backend` 或 `qa` 继续追问。

### 上传并继续讨论

在工作页拖入 `examples/notes-prd.md`，先预览提取的文字，再提问「开启只看收藏时，已归档的笔记能否出现？」。点后端或 QA 的「追问」，沿用当前话题。不同需求再新建话题。

支持 DOCX、文字型 PDF、UTF-8 的 Markdown、TXT 和 CSV。每轮最多 5 个文件，单个最多 10 MB，总计最多 20 MB。扫描图片需要先转成文字。

### 看讨论依据与成本

点击「查看答复」追到对应发言。「本轮报告」展示输入、工具及用量，「下载整段对话」保留各轮问答。需要收尾时用「提前汇总」。

> 需要并行处理相互独立的任务，可在自评模式使用 `SAYHI_COLLAB_PARALLELISM=2 ./start.command --self`。设置了本轮或项目用量限制时，协作仍按串行执行。

[群聊机制和话题](https://github.com/lwh6a/sayhi-ai/blob/main/docs/modules.md)

## 06 从 HTTP 或 Java 提交

一个项目的多个业务实例可以共用一个 Hub。用请求号防重复，用话题号串联对话，按运行号查询本轮进度。

### 从本机发起群聊

以下命令向默认的本机 Hub 提交示例，成功受理返回 HTTP 202。第一次提交会使用模型。

```bash
curl -sS -H 'Content-Type: application/json' \
  --data-binary @examples/discuss.json \
  http://127.0.0.1:8098/api/v1/runs
```

用返回的 `statusUrl` 查询进度。原样重交相同 `requestId` 会回到原任务。继续同一个话题时保留 `threadId`，给新消息新的 `requestId`。上传附件时使用 multipart，将 JSON 放入 `request`，可重复传入 `files`。

### 接入 Spring Boot

在本机安装 SayHi AI 项目依赖后，从业务应用引入 `dev.sayhi:sayhi-agent-spring-boot-starter:0.1.0-SNAPSHOT`。本机独立模式可用如下配置。

```yaml
sayhi:
  agent:
    enabled: true
    endpoint: http://127.0.0.1:8098
```

注入 `ProjectAgentClient` 后提交，使用返回的编号跟踪异步结果。下面的 `eventId` 和 `requirement` 由业务系统提供。

```java
var request = new SubmitRunRequest(eventId, null, RunType.DISCUSS, null, requirement);
RunAccepted accepted = client.submit(request);
RunDetail current = client.getRun(accepted.runId());
```

> Java 线程与模型会话分开管理。轮到角色发言才启动 Pi，执行完释放进程。两个 Java 类能否继续同一段讨论，取决于它们提供的话题标识。

[Spring Boot 接入示例](https://github.com/lwh6a/sayhi-ai/blob/main/README.md)

## 07 飞书机器人直连 Hub

一个项目使用一个自建应用。机器人把获准的群消息交给 Hub，回复会在该群内可见。

### 在飞书开放平台准备应用

创建企业自建应用，添加机器人能力。为接收群里 @ 机器人的消息和以机器人身份回复，申请 `im:message.group_at_msg:readonly` 和 `im:message:send_as_bot`。只在受信任的本机终端输入应用凭据。

### 先建立长连接

```bash
./start.command --feishu
```

首次输入应用信息，询问群和用户 ID 时先留空。看到长连接已建立后，在「事件与回调」选择使用长连接，添加接收消息事件 `im.message.receive_v1`。发布应用到允许的范围，再把机器人加入内部群。

### 获取绑定信息并重启

在群里用 @ 选择器选中机器人，发送 `/绑定信息`。从本机终端取得当前群和本应用的用户标识，停止后再次运行启动命令，按提示填入允许的群和用户。确认工作台显示「已连接」。

```text
@项目助手 /帮助
@项目助手 /新话题 收藏列表应该包含已归档的笔记吗？
@项目助手 /后端 现有查询在哪里排除了归档数据？
@项目助手 /QA 请列出验收场景
@项目助手 /状态
```

启用本机开发配置后，使用 `/开发帮助` 查看命令，再用 `/开发进度 任务短号`、`/开发讨论 任务短号` 和 `/跟踪PR 任务短号` 查对应项目任务。

> 同一应用只保留一个长连接实例。长连接由本机主动发起，无需把本机工作台暴露给互联网。示例说明项目内置的飞书流程，外部收件箱的跨工单直达能力见 SH-10 计划。

[飞书接入与排错](https://github.com/lwh6a/sayhi-ai/blob/main/docs/feishu.md)

## 08 长期记忆、心跳和事件

从一条已确认的项目约定开始，让 Hub 只在明确的时刻或条件下发起任务。

### 保存一条可核对的记忆

打开「Hub 设置 → 长期记忆」，选择全部角色或目标角色。例如「收藏筛选只能缩小当前搜索范围，不能恢复归档笔记」。先校对结论再保存，避免把临时讨论当作业务规则。

### 选择触发方式

- `HEARTBEAT` 按间隔巡检，可通过 `SAYHI_HEARTBEAT_FROM` 和 `SAYHI_HEARTBEAT_UNTIL` 限制时段。空清单或项目繁忙时跳过。
- `CRON` 固定时刻运行。`0 0 9 * * MON-FRI` 表示工作日 09:00，默认时区 Asia/Shanghai。
- `EVENT` 由本机适配器发送脱敏事件。规则预先确定负责人和指令，触发者只提交事件编号与正文。

### 例子：构建失败时请后端定位

在「自主任务」创建 `build-failure`，选择外部事件和后端角色，先保存为停用。为 Hub 和本地调用方配置同一个独立的 `SAYHI_EVENT_TOKEN`，至少 32 个字符。只从私有环境注入，不与服务令牌复用。

启用规则后，在已设置该环境变量的终端发出下方请求。实际触发会用到模型。用同一事件编号核对任务记录。

```bash
printf 'Authorization: Bearer %s\n' "$SAYHI_EVENT_TOKEN" | \
  curl -sS --header @- -H 'Content-Type: application/json' \
  --data-binary '{"eventId":"ci-123","content":"收藏列表归档过滤失败，预期 3 条，实际 4 条。"}' \
  http://127.0.0.1:8098/api/v1/events/build-failure
```

> 在规则详情查看最近触发、投递结果与用量。演练结束后停用不再需要的规则，重启 Hub 会保留已启用的规则。

[自主任务与事件](https://github.com/lwh6a/sayhi-ai/blob/main/docs/autonomy.md)

## 09 独立部署与多项目托管

一个项目先运行 Hub，需要统一管理多个项目、成员和权限时再引入 Platform。

### 选择部署方式

独立模式只启动 `./start.command`。托管演练前先停止占用相同端口的服务，保留项目标识、环境与数据目录，再执行下面的命令。

```bash
./start-platform.command --with-hub
```

使用 `http://127.0.0.1:8099/` 打开平台，查看项目、连接状态与授权范围。Hub 默认运行在本机 8098。

### 检查请求经过哪里

Platform 维护项目发现、成员授权、审批策略与审计。客户端先取得短期项目访问凭据，再与对应 Hub 交换任务和对话。飞书机器人直接连接 Hub，托管时要先绑定外部身份。

### 已有项目迁移

旧 Runner 配置使用 `sayhi.runner`，当前使用 `sayhi.hub`。检查 `SAYHI_HUB_PORT`、服务令牌、项目 ID 和数据目录的一致性。不同项目分开目录与端口。

> 本页后面的外部自主调度示例使用单机 standalone。想试这种模式时，请先结束托管演练。

[Platform 管理指南](https://github.com/lwh6a/sayhi-ai/blob/main/docs/platform.md)

## 10 为开发工作台限定改动范围

只做讨论时保持默认只读。从一个只允许改 README 的小需求开始，先观察角色讨论，再决定是否推进开发。

### 建立项目内的开发配置

先确认本机已安装并登录所需客户端。下面展示 `.local/development.json` 的内容。已有文件先核对，避免覆盖。具体预算按可用额度选择。

```json
{
  "sources": ["README.md"],
  "files": ["README.md"],
  "implementation": "只修改 README.md，补充历史对话的查看方法。",
  "title": "Document conversation history",
  "externalTokenLimit": 1500000
}
```

`sources` 控制交接材料，`files` 控制能导入的改动，`implementation` 规定实施范围。实施会话仍可能读到副本内的资料，快照里只放可以提供给模型的内容。

### 启动并观察

```bash
export SAYHI_DEV_PROFILE="$PWD/.local/development.json"
./start.command --self
```

进入「开发工作台 → 提开发需求」，核对允许修改的文件。从三角色讨论到设计、独立复核和候选补丁，各阶段保留各自的回执。发起会消耗额度，软上限在下一次调用前检查。

> 这是 Hub 内置的开发流程。想看 Codex 调用其他工具开发 SayHi AI 的过程，继续配置下一章的外部收件箱。

[项目开发工作台](https://github.com/lwh6a/sayhi-ai/blob/main/docs/workbench.md)

## 11 固定 8206 与外部工单入口

把 CLI 和本机 Hub 指向同一份私有记录。已经运行的工作台先核对目录与项目，不要为了找回记录创建新目录。

### 只读检查现有服务

```bash
curl -fsS http://127.0.0.1:8206/api/external/enabled
```

若已返回启用状态，直接在本机打开 `http://127.0.0.1:8206/external.html`。想接着已有项目工作时，沿用原来的 `SAYHI_EXTERNAL_DIR` 和项目 ID。以下例子只供新环境使用。

### 在新环境登记一个项目

在一个干净的 SayHi AI Git 仓库根目录执行。把外部记录放在仓库之外，目录仅本机本人可用。之后新开终端也要设置相同的环境变量。

```bash
umask 077
export SAYHI_EXTERNAL_DIR="$HOME/.sayhi/external"
export SAYHI_HUB_PORT=8206
export SAYHI_HUB_BASE="http://127.0.0.1:8206"
export CLI="$PWD/sayhi-agent-cli/cli.mts"
export P=sayhi-demo
export SAYHI_PROJECT_ID="$P"
node "$CLI" project add --id "$P" --root "$PWD" --name "SayHi Demo"
```

### 启动与查看

完成第 2 章构建后，在上述环境中执行以下命令。在另一终端保留相同的目录与项目配置，打开本机的 `/external.html`。默认不启用自动开发。

```bash
java -jar sayhi-agent-hub/target/sayhi-agent-hub.jar
```

> 需要查看旧项目时，在启动前通过 `SAYHI_EXTERNAL_EXTRA_PROJECTS` 逐个列出已获准的项目 ID，多个用英文逗号隔开。浏览公开站点或打开本机收件箱都不会自动创建工单。

[外部 CLI 与统一收件箱](https://github.com/lwh6a/sayhi-ai/blob/main/sayhi-agent-cli/README.md)

## 12 绑定 Codex Hooks

把一次外部协作绑定到明确的项目、工单和窗口。先确认第 11 章的 CLI 变量与项目已经准备好。

### 建立一张空工单

创建时只登记可公开的简报。`R` 是新的运行编号，后续不要为同一个任务反复生成。若用已有工单，直接将 `R` 设为它的完整运行编号。

```bash
export R="$(node -p 'crypto.randomUUID()')"
node "$CLI" run create --project "$P" --run "$R" \
  --title "补充历史记录说明" --brief-file - <<'BRIEF'
只改 README，说明如何找到一次评审的对话和用量。
BRIEF
node "$CLI" url --project "$P" --run "$R"
```

### 预览，再绑定

```bash
node "$CLI" hooks template
```

确认生成的命令、目标目录和权限后，在当前 Codex 会话中操作。`CODEX_THREAD_ID` 必须来自要绑定的会话。`WORKSPACE` 指向包含项目的准确工作目录，不要使用整个用户目录。只在可信工作区安装。

```bash
: "${CODEX_THREAD_ID:?需要在目标 Codex 会话中执行}"
: "${WORKSPACE:?先设置准确的工作区绝对路径}"
node "$CLI" hooks install --project "$P" --run "$R" \
  --session "$CODEX_THREAD_ID" --cwd "$WORKSPACE"
node "$CLI" hooks doctor --project "$P" --cwd "$WORKSPACE"
```

### 检查与解除

```bash
node "$CLI" run status --project "$P" --run "$R"
node "$CLI" run events --project "$P" --run "$R" --jsonl
```

结束时用 `node "$CLI" hooks unbind --session "$CODEX_THREAD_ID"` 解除会话绑定，移除该目录的项目 Hook 使用 `node "$CLI" hooks uninstall --project "$P" --cwd "$WORKSPACE"`。

> 安装后依照本机 Codex 的信任提示和加载时机操作。只有实际发出的 Hook 事件、通过 CLI 调用或显式导入的回执会出现在工单里。未接入的历史聊天不会被自动补齐。

[Hooks 安装、检查与撤销](https://github.com/lwh6a/sayhi-ai/blob/main/sayhi-agent-cli/README.md)

## 13 从设计交接到独立复核

需要手工安排各个客户端时，把设计、实施和复核登记到同一张外部工单。已有 Hub 自主任务时，不要并行再发一遍手工命令。

### 先设计，再实施

下面是手动调度示例。先在第 11 章登记独立工作副本，第 12 章建立记录。核对 `CLI`、`P` 和 `R` 以及本机登录。下面两个请求分别消耗各自渠道的额度，分开执行。

```bash
node "$CLI" run start --project "$P" --run "$R" \
  --stage design --client claude --bin "$(command -v claude)" \
  --prompt-file - <<'PROMPT'
只给出设计，不修改文件。怎样在 README 解释查看对话和用量的步骤？
PROMPT
```

在工作台看完设计，核对实施范围，将必要的设计结论带入下一步。示例使用 MiniMax Code，本机模型由已授权的客户端配置决定。

```bash
node "$CLI" run start --project "$P" --run "$R" \
  --stage develop --client mcode --bin "$(command -v mcode)" \
  --prompt-file - <<'PROMPT'
只改 README.md，说明在项目工作页下载整段对话，以及在本轮报告查看用量。不要提交或推送。
PROMPT
```

### 登记补丁与复核

在对应的隔离副本检查 `git status --short` 和 `git diff`。只把本次完整变更登记为 `patch` 产物，包含新增文件。复核需要使用与该版本匹配的真实材料。

```bash
: "${PATCH:?先设置核对过的完整补丁绝对路径}"
node "$CLI" artifact add --project "$P" --run "$R" \
  --kind patch --stage develop --file "$PATCH" --label "README 改动"
```

由独立新会话使用 `--stage review --client agy` 或文档支持的 Claude Code 复核方式。复核输出必须对应登记的补丁摘要。补丁有变化就需要重新复核。

> 设计交接也可以走项目的 Kun 交接流程。手动命令、项目内置的候选工作树和 Hub 自主调度分别管理各自的任务，先确定本次走哪条路径。

[外部客户端完整调用示例](https://github.com/lwh6a/sayhi-ai/blob/main/sayhi-agent-cli/README.md)

## 14 用 Hub 自主调度开发

从一张新工单开始，让 Hub 接续设计、隔离开发和独立复核，最后停在人工审批。

### 检查授权和执行环境

本机 standalone 模式才支持这条路线。确认已完成第 2、11 章，`SAYHI_EXTERNAL_DIR` 是仓库外的私有目录，`P` 对应登记的干净 Git 仓库，`CLI` 是绝对路径。检查本机已安装并登录的 `agy`，先结束占用该端口的旧进程。

以下是全 Neon 示例。该配置使用独立的 Antigravity 会话，要求本机支持项目所配置的模型。启用后 Hub 会处理该项目已有的有效调度请求，请确认目录中没有不应执行的待办。

```bash
java -jar sayhi-agent-hub/target/sayhi-agent-hub.jar \
  --sayhi.hub.mode=standalone \
  --sayhi.hub.project-id="$P" \
  --sayhi.hub.autonomy.enabled=true \
  --sayhi.hub.autonomy.project-id="$P" \
  --sayhi.hub.autonomy.node-bin="$(command -v node)" \
  --sayhi.hub.autonomy.cli="$CLI" \
  --sayhi.hub.autonomy.git-bin="$(command -v git)" \
  --sayhi.hub.autonomy.agy-bin="$(command -v agy)" \
  --sayhi.hub.autonomy.neon-only=true
```

### 指定一次新需求

在另一终端设置同一组环境变量。确认下方需求可以发送给模型后，只提交一次。保存返回的工单号，以后查看同一张。

```bash
node "$CLI" autonomy submit --project "$P" \
  --title "补充本轮报告入口" --brief-file - <<'BRIEF'
只修改 README.md，说明如何从工作页查看本轮报告。
保留已有命令和链接，交付补丁和核对结果。不得提交或推送。
BRIEF
```

### 使用混合路线

本版本的默认自主路线以 Neon 设计，Claude Code 使用 Kimi 实施、GLM 独立复核。改用默认路线时，去掉上面的全 Neon 选项，加上 `--sayhi.hub.autonomy.claude-bin="$(command -v claude)"`，确认两个客户端均已登录、对应模型可用。模型 ID 以版本文档和实际供应商开通情况为准。

> 只有可信的五小时额度错误才走对应的备用路线。普通网络断线、权限提示或描述中的“限额”字样不会直接触发切换。未取到可靠结果时先检查记录。

[自主调度启动参数](https://github.com/lwh6a/sayhi-ai/blob/main/sayhi-agent-cli/README.md)

## 15 主单、运行图和历史回放

公开页侧重结果和关键节点。需要完整对话、工具、历史版本与本机审批时，打开原来的 8206 工作台。

### 从统一收件箱找到正确版本

打开本机 `http://127.0.0.1:8206/external.html`，选择对应项目与工单。主单聚合本项目显式关联的子单。先看最近进展、等待原因和下一步，再展开工具细节。

### 按问题选择视图

- 执行泳道适合看谁先开始、哪些阶段并行、哪一步在等待。
- 协作架构适合追踪谁提出问题、谁回应、何时换客户端。
- 八图总览适合查看整轮执行的关键环节，找出卡点。
- 历史回放可以定位某一时刻，再对照当时出现的补丁、回复与用量。

### 用编号对照公开档案

本站的 SH 编号保留里程碑名称，H 编号为早期工单的公开索引，小数点后的序号对应组内记录。已确认的补丁展示短摘要，方便与本机核对。公开编号不能替代 CLI 的完整运行编号。

「工单档案」可以切换两个来源。「外部工单」按需求归组，主单和修订单分开计数。页面显示最新数量。「早期 Hub 运行」用 R 编号列出 71 次内部运行，其中有 18 份关联开发作业。两边的用量覆盖不同执行阶段，各自查看，不要直接相加。每个来源都提供独立的 CSV 下载。

> “等待记录”是原单在发布时的状态，多数是独立记录修订过程的子单。它不表示当前有一次人工审批。个人决定仍以本机所选补丁为准。

[工作台与运行图说明](https://github.com/lwh6a/sayhi-ai/blob/main/sayhi-agent-cli/README.md)

## 16 设置预算和解释 Token

先明确统计对象。一个阶段可以有多次尝试，一段发言也可能包含多次模型调用。

### 读懂用量

- 执行用量包括设计、实施、修订和复核等实际执行步骤。调度用量单列，便于看清谁承担了上下文开销。
- 缓存读取若已计入输入，不能再次相加。上下文很长时，高缓存数字不能直接折算成相同数量的新增输入费用。
- 没有调用、客户端回报零、没有取得回执是三种状态。缺失的部分保留为未知。
- 角色评审、外部工单、供应商套餐各有口径。使用同一个客户端也可能连接不同的模型渠道。

### 设定软上限

内部评审可使用 `SAYHI_RUN_TOKEN_LIMIT=250000 ./start.command`。外部任务可以从本机工单设软上限、复核预留以及是否计入调度或关联修订。先用真实的项目和工单编号查询预算。

```bash
node "$CLI" autonomy budget --project "$P" --run "$R" --json
```

需要调整时，先核对版本和范围，再在本机工作台保存。并发更新必须使用最新版本。新开发前扣除复核预留，余额不足则暂停。

### 以 SH-06 为例

执行侧记录了设计 31,723、开发 3,791,244、修订 410,221 和独立复核 846,890，共 5,080,078 Token。调度侧另记 36,446,019 Token。全组汇总不能再叠加主单数字。

> 软上限在下一次调用前检查，单次请求可以越过上限。提高本地上限不能解除供应商限额。实际费用请查供应商账单。

[预算参数与用量口径](https://github.com/lwh6a/sayhi-ai/blob/main/sayhi-agent-cli/README.md)

## 17 建立有依赖的任务队列

先写草稿，确认后再入队。任务 A 必须合入才能开始任务 B 时，用明确的依赖关系约束领取。

### 保存草稿

进入已登记的目标仓库，核对当前分支和提交。`P` 必须是允许调度的主项目。仅保存草稿不会发起模型请求。

```bash
node "$CLI" queue draft --project "$P" --id guide-a \
  --title "补充历史对话入口" --goal "让读者找到本轮报告" \
  --scope "只改 README.md" --deliverables "文档补丁与复核说明" \
  --priority normal --base-branch "$(git branch --show-current)" \
  --base-commit "$(git rev-parse HEAD)"
node "$CLI" queue show --project "$P" --id guide-a
```

### 确认后提交和领取

下列命令可能触发真实调用。`queue enable` 会影响项目队列中所有符合条件的任务。先核对列表与预算，再启用。

```bash
node "$CLI" queue list --project "$P"
node "$CLI" queue submit --project "$P" --id guide-a
node "$CLI" queue enable --project "$P"
```

### 暂停与依赖

任务 B 需要等 A 合入时，在 B 的草稿参数加入 `--depends-on guide-a:MERGED`。暂停后续领取用 `node "$CLI" queue pause --project "$P" --reason "等待核对"`。恢复前检查在途任务、待合入的前置单和基线。只有确认真实合入提交后，再按文档使用 `mark-merged`。

> 审批通过和代码合入分别核对。暂停领取不会撤销已经发出的模型请求，也不阻止另行显式提交的单张自主工单。

[队列与依赖示例](https://github.com/lwh6a/sayhi-ai/blob/main/sayhi-agent-cli/README.md)

## 18 处理断线、进程退出和限额

先辨别“没有发出”“还在执行”“已有结果”和“结果未知”，再决定是否需要重试。

### 只读核对

使用当前本机项目和工单编号。查看停止的阶段、原生会话、尝试编号与最后的有效回执。以下命令不发起新模型调用。

```bash
node "$CLI" autonomy probe --project "$P" --run "$R" --json
node "$CLI" run status --project "$P" --run "$R"
```

只有设计读取被拒这一类问题，才需要继续核对相关的原生证据。

```bash
node "$CLI" autonomy inspect-design --project "$P" --run "$R" --json
```

### 根据证据处理

- 进程仍在运行时先等结果。浏览器断线不会证明模型任务已停止。
- 有可信终态但本机缺少交接记录时，按工作台提示补读原回执。
- 证据不足时保留原单，不凭超时或退出码猜测能否免费重试。
- 明确失败并符合重试条件时，仅确认对应的失败阶段。新请求可能再次计费。
- 供应商触发限额时，先核对恢复时间及可用路线，避免向同一受限渠道重复发送。

### 如何判断重启后有无重复调用

比较重启前后的原生会话、发起次数、终态回执与用量。设计首次出现可核实的只读拒绝时，Hub 可保留原记录并受控接续一次。新接续本身是一次新请求，不能把它和单纯回查混为一谈。

> 已解决的异常可以归档，恢复时仍保留原工单状态。不要用人为“同意”代替归档，也不要清空发起记录来强制重发。

[中断与恢复操作](https://github.com/lwh6a/sayhi-ai/blob/main/sayhi-agent-cli/README.md)

## 19 审批、合入和跟踪 PR

把自动复核、人工同意、代码合入和发布分别核对。在外部工单中，每次决定只对应所选补丁。

### 先查补丁，再作决定

从蓝点或待审批入口进入原工单。核对项目名、工单、文件清单、完整差异和补丁摘要。确认独立复核对应当前版本，结论为 PASS 且没有阻断项，再由本人决定是否同意。

如果需要修改，记录原因。新补丁需要匹配新回执，不能继承上一版本的人工同意。公开页面仅呈现历史决定，没有审批按钮。

### 合入前核对 Git

在受审的隔离副本核对分支、基线和改动范围。检查有无其他人的未提交文件、密钥、私有地址、附件或原始对话。以下命令用于只读检查，不推送代码。

```bash
git status --short --branch
git diff --stat
git diff --cached --stat
git log -1 --oneline
```

### 跟踪交付

外部 CLI 只把审批写成决定记录。合入和推送需在授权范围内另行执行。使用项目内置开发工作台时，可在「交付与 PR」分别确认推送候选分支、创建或关联 PR。检查目标仓库、分支、候选提交和最终合入提交。

> 在工单档案中选择“查看代码”可跳到公开提交。没有公开交付依据的历史记录只展示当时的结果。

[候选分支与本地合并](https://github.com/lwh6a/sayhi-ai/blob/main/docs/development.md)
[开发工作台与 GitHub PR](https://github.com/lwh6a/sayhi-ai/blob/main/docs/automation.md)

## 20 本机记录、迁移和同步

换电脑、调整路径或重新部署前，先区分哪些是可重新拉取的源码，哪些是只存在本机的运行记录。

### 哪些记录需要保留

- Hub 数据目录由 `SAYHI_DATA_DIR` 指定。默认使用文件型 H2，`db/` 中包含话题、任务、附件元数据、投递和记忆等记录。
- `sessions/` 保存角色会话，`workspaces/` 保存版本快照。每次运行可保留报告、对话、用量和工具记录。
- 外部工单、事件、补丁和人工决定在 `SAYHI_EXTERNAL_DIR`。它与内部 Hub 数据目录分开管理。

### 两台电脑如何分工

源码可以用 Git 或只同步项目文件的方式维护。使用 Mutagen 时先明确同步根、排除项与冲突处理，保留手动启动选择。不要对运行中的数据库、隔离副本、会话库和登录目录做双向覆盖。每台机器独立配置并登录模型客户端。

### 恢复前后如何核对

先停止写入，备份完整私有数据目录。恢复时选择单独的目录，核对项目、环境、工单总数、决定和用量，再恢复原来需要运行的服务。准备切换到 MySQL 时，按部署文档提供独立数据库与私有环境配置。

> 这里描述的是手动备份与核对。工作台级别的备份与恢复演练列在 SH-11 计划中。本页下载的 CSV 只有公开摘要，不能恢复原始会话。

[存储、备份与升级](https://github.com/lwh6a/sayhi-ai/blob/main/deploy/README.md)

## 21 维护这个公开入口

当前公开入口是 `https://lwh6a.com/sayhi-ai/`，站点与 SayHi AI 源码分开维护。公开页面保留本次配置手册、阶段回放、工单摘要与后续计划。

### 找到正确的仓库

- `lwh6a/sayhi-ai` 的 main 分支维护项目源代码、角色模板和部署说明。
- `lwh6a/info` 的 master 分支维护个人站点。首页入口在 `docs/README.md`，本专题在 `docs/.vuepress/public/sayhi-ai/`。
- 站点使用 Cloudflare Worker `info` 提供静态资源。发布前核对目标域名和构建来源，避免误改历史站点。

### 哪些改动会自动公开

- 在 8206 同意工单对应的补丁。发布器只读取决定和复核结果，不会代替你批准、合入或推送源码。
- 将同一版本合入源码仓库并推送到 GitHub 的 `main`。维护机的 Git 检测到 `origin/main` 更新后，会读取本机工单，并在临时索引中核对每个文件的内容、路径和权限。
- 校验通过后自动更新工单、CSV、版本教程和开发进度。Cloudflare 完成构建后，项目首页的“最新交付”会显示这次变更。点提交号看代码，点工单看执行与调度用量。
- 在其他设备或网页上合并时，维护机下一次执行 `git fetch origin main` 看到远端更新后才会同步。发布器不会在公网访问本机工作台。

### 识别公开字段

网站使用公开编号、提交号、日期、变更规模、分开的 Token 计数和固定教程模板。未登记的文件名用模块及类型代替。审批备注、对话正文、私有路径、配置值、附件和登录信息不会写入站点。教程按公开变更选择操作步骤，新的参数值仍由使用者在本机配置。

### 同步中断时

先确认本机 8206 可用、GitHub 主分支已包含受审版本。维护者可在安装了发布器的源码仓库查看结果。`waiting` 表示暂时找不到相同的公开改动，`pending` 表示核验或发布中断。恢复后补发会跳过已经公开的版本。

```bash
python3 -I .git/sayhi-site/publish.py --status
python3 -I .git/sayhi-site/publish.py --sync
```

### 构建与发布

在站点项目中运行 `npm run docs:build`，检查 `docs/.vuepress/dist/sayhi-ai/`。检查仓库已有工作流的其他发布目标，再按授权发布站点。Cloudflare 构建完成后，从个人首页点入，核对教程、工单及下载链接。

> 公开网站不提供工作台登录或审批。手册和 CSV 只用于阅读与核对，不能用于恢复私有会话。

[站点源码](https://github.com/lwh6a/info/tree/master/docs/.vuepress/public/sayhi-ai)
[同步程序与维护说明](https://github.com/lwh6a/info/tree/master/tools/sayhi)
[SayHi AI 源码](https://github.com/lwh6a/sayhi-ai)

## 22 SH-01 · 分清执行、调度和缓存用量

单独看模型执行与 Codex 调度，也能切换当前工单和整个需求。已计入输入的缓存不会再次相加。

### 使用与核对

- 打开一张已有主单，在用量区分别看模型执行和 Codex 调度。点选修订单核对本单明细，再回主单核对总额。
- 选一条有缓存的回执，检查输入是否已经包含缓存。未上报条数应独立显示，不要把它换算成费用。
- Web 工作台。按第 11 章打开本机工作台，刷新页面后在原工单核对视图和数据。
- Hub。按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。
- CLI。沿用第 11 章的 CLI 路径，在项目根目录先执行 `node "$CLI" --help` 核对命令。

### 版本依据

2026-12-29 · `d567975` · 8 个文件，新增 2,894 行，删除 321 行。

[查看 SH-01 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/d567975aace0f11dbe6c6cb0a0a6b37637c3fcb2)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/d567975aace0f11dbe6c6cb0a0a6b37637c3fcb2/README.md)
[查看本次更新的 CLI 说明](https://github.com/lwh6a/sayhi-ai/blob/d567975aace0f11dbe6c6cb0a0a6b37637c3fcb2/sayhi-agent-cli/README.md)

## 23 SH-02 · 把需求和每次修订放在一起

从一条需求展开就能查到它的修订与审查。需要人工决定时，打开具体的补丁，避免在另一张工单上误操作。

### 使用与核对

- 在收件箱按需求查看，打开有子单的主单。切到逐张查看，再从修订单返回它所属的需求。
- 逐一核对主单、修订次数和待处理版本。子单有历史记录时，无需再次提交主单。
- Web 工作台。按第 11 章打开本机工作台，刷新页面后在原工单核对视图和数据。
- Hub。按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。
- CLI。沿用第 11 章的 CLI 路径，在项目根目录先执行 `node "$CLI" --help` 核对命令。

### 版本依据

2026-12-29 · `9d83d71` · 6 个文件，新增 2,611 行，删除 195 行。

[查看 SH-02 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/9d83d71e0374102fec773f86222142b49c7479d4)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/9d83d71e0374102fec773f86222142b49c7479d4/README.md)
[查看本次更新的 CLI 说明](https://github.com/lwh6a/sayhi-ai/blob/9d83d71e0374102fec773f86222142b49c7479d4/sayhi-agent-cli/README.md)

## 24 SH-03 · 让 Hub 顺序领取长任务

任务先写草稿，确认后入队。Hub 按依赖、优先级和入队时间领取，前置任务需要合入时必须有提交证据。

### 使用与核对

- 按第 17 章只创建草稿，分别填写基线、交付范围和优先级。让第二张任务依赖第一张的合入结果。
- 先查看队列和阻塞原因。只有在确认预算、模型与依赖后再启用领取，避免为演示触发真实开销。
- Web 工作台。按第 11 章打开本机工作台，刷新页面后在原工单核对视图和数据。
- Hub。按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。
- CLI。沿用第 11 章的 CLI 路径，在项目根目录先执行 `node "$CLI" --help` 核对命令。
- 差异涉及 `SAYHI_EXTERNAL_DIR`。使用仓库外的私有工单目录。

### 版本依据

2026-12-29 · `1605423` · 15 个文件，新增 4,944 行，删除 0 行。

[查看 SH-03 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/160542390a58c966e957122fe94eda7469ac4997)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/160542390a58c966e957122fe94eda7469ac4997/README.md)
[查看本次更新的 CLI 说明](https://github.com/lwh6a/sayhi-ai/blob/160542390a58c966e957122fe94eda7469ac4997/sayhi-agent-cli/README.md)

## 25 SH-04 · 断线与额度耗尽后的恢复

断线后先确认请求有没有发出去。已经拿到的结果可以补读，只有符合条件的失败步骤才重新发起。

### 使用与核对

- 从异常工单进入恢复信息，先对照工单、客户端尝试和已保存回执。按第 18 章执行只读状态查询。
- 有原生结果时先核对它。缺少回执或仍在执行时不要重发，避免重复计费。
- Web 工作台。按第 11 章打开本机工作台，刷新页面后在原工单核对视图和数据。
- Hub。按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。
- CLI。沿用第 11 章的 CLI 路径，在项目根目录先执行 `node "$CLI" --help` 核对命令。
- 差异涉及 `SAYHI_PROJECT_ID`。核对项目标识，避免误接入其他项目。
- 差异涉及 `SAYHI_EXTERNAL_DIR`。使用仓库外的私有工单目录。

### 版本依据

2026-12-29 · `9d241de` · 14 个文件，新增 3,874 行，删除 52 行。

[查看 SH-04 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/9d241de301229abfe6c6ffea8384bd3bb814c0f7)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/9d241de301229abfe6c6ffea8384bd3bb814c0f7/README.md)
[查看本次更新的 CLI 说明](https://github.com/lwh6a/sayhi-ai/blob/9d241de301229abfe6c6ffea8384bd3bb814c0f7/sayhi-agent-cli/README.md)

## 26 SH-05 · 预算检查与审批提醒

下一次请求发出前先核算余额，给独立复核留出额度。标签页和蓝点区分执行中、预算暂停和待本人审批。

### 使用与核对

- 在任务预算中分别设置总软上限和独立复核预留，确认是否包含调度用量。用收件箱待审批标记打开原单。
- 核对剩余额度与已记录回执，再比对审批区和复核区的补丁摘要。提醒本身不会提交决定。
- Web 工作台。按第 11 章打开本机工作台，刷新页面后在原工单核对视图和数据。
- Hub。按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。
- CLI。沿用第 11 章的 CLI 路径，在项目根目录先执行 `node "$CLI" --help` 核对命令。
- 差异涉及 `SAYHI_EXTERNAL_DIR`。使用仓库外的私有工单目录。

### 版本依据

2026-12-29 · `89c67f8` · 18 个文件，新增 4,379 行，删除 81 行。

[查看 SH-05 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/89c67f8988291eed7d4d0183b0ef4681ba8bf537)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/89c67f8988291eed7d4d0183b0ef4681ba8bf537/README.md)
[查看本次更新的 CLI 说明](https://github.com/lwh6a/sayhi-ai/blob/89c67f8988291eed7d4d0183b0ef4681ba8bf537/sayhi-agent-cli/README.md)

## 27 SH-06 · 长任务进展与交接

一张工单持续运行时，打开首页就能看到谁在做、最近完成了什么、接下来等谁。翻看旧记录时，新增事件不会打断阅读。

### 使用与核对

- 在已有长任务中选执行泳道，点最近一次交接。打开复核记录，切换到前一个补丁，再回到当前版本。
- 查看历史时保留阅读位置。返回最新进展后，对照版本摘要和对应复核回执，按主单与修订单拆开看用量。
- Web 工作台。按第 11 章打开本机工作台，刷新页面后在原工单核对视图和数据。
- Hub。按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。

### 版本依据

2026-12-29 · `e150305` · 6 个文件，新增 3,906 行，删除 162 行。

[查看 SH-06 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/e15030573ce33a4d3204d96afd4d6a30946db014)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/e15030573ce33a4d3204d96afd4d6a30946db014/README.md)

## 28 SH-07 · 退回、修订和复核的版本关联

按补丁追踪每一次退回和复核。

### 使用与核对

- 选择曾退回的工单，按补丁摘要核对旧决定、修订文件和新回执。按第 19 章检查当前版本。
- 更换补丁后检查新版本是否拥有独立回执。旧版本的同意记录不能替代新版本的决定。
- Web 工作台。按第 11 章打开本机工作台，刷新页面后在原工单核对视图和数据。
- Hub。按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。
- CLI。沿用第 11 章的 CLI 路径，在项目根目录先执行 `node "$CLI" --help` 核对命令。

### 版本依据

2026-12-30 · `77bd613` · 9 个文件，新增 2,083 行，删除 110 行。

[查看 SH-07 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/77bd61382e5b9bce25043263e504cfda011b2023)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/77bd61382e5b9bce25043263e504cfda011b2023/README.md)

## 29 SH-13 · 开发前定位项目文件

Hub 在隔离工作区准备好后，从 Git 基线筛选相关源码路径，帮助开发 Agent 先找到文件再读取。

### 使用与核对

- 在工单中写明目标模块或文件名。开发会话会优先看到匹配的相对路径，同名文件可以按目录区分。
- 在运行图展开工具调用，核对第一次读取是否命中。用 Token 明细分别比较开发用量和缓存读取。索引只覆盖基线中的部分文件，未列出不代表不存在。
- CLI。沿用第 11 章的 CLI 路径，在项目根目录先执行 `node "$CLI" --help` 核对命令。

### 版本依据

2026-12-30 · `36f2a7a` · 3 个文件，新增 367 行，删除 1 行。

[查看 SH-13 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/36f2a7a5f84f41b390ab5b54e69633be9f9cc2a8)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/36f2a7a5f84f41b390ab5b54e69633be9f9cc2a8/README.md)

## 30 SH-08 · 审批后的合入条件

核对基线和工作区，识别会影响合入的改动。

### 使用与核对

- 在目标仓库执行 `git status --short` 和 `git rev-parse HEAD`。从已同意的版本核对基线及文件清单。
- 如有冲突或无关修改，保留双方代码，先确认处理范围。切勿直接覆盖现有工作区。
- Web 工作台。按第 11 章打开本机工作台，刷新页面后在原工单核对视图和数据。
- Hub。按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。

### 版本依据

2026-12-30 · `92a0ee7` · 7 个文件，新增 4,318 行，删除 6 行。

[查看 SH-08 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/92a0ee75d00b3b5ba8c7c295a4e916046fac613a)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/92a0ee75d00b3b5ba8c7c295a4e916046fac613a/README.md)

## 31 SH-09 · 发布进度和 PR 跟踪

通过远端提交区分审批、推送和合入。

### 使用与核对

- 从工单找到关联仓库，核对 PR 目标分支和公开提交。执行 `git fetch origin main` 后查询远端历史。
- 以主分支实际包含的改动为准。推送候选分支或关闭 PR 本身不能证明代码已经合入。
- Web 工作台。按第 11 章打开本机工作台，刷新页面后在原工单核对视图和数据。
- Hub。按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。

### 版本依据

2026-12-30 · `6e29df4` · 6 个文件，新增 4,623 行，删除 7 行。

[查看 SH-09 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/6e29df47d7edc9fd2b196f88104ee60e7f1141bc)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/6e29df47d7edc9fd2b196f88104ee60e7f1141bc/README.md)

## 32 SH-16 · Hub、CLI、文档更新

本次更新涉及Hub、CLI、文档。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- Hub。按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。
- CLI。沿用第 11 章的 CLI 路径，在项目根目录先执行 `node "$CLI" --help` 核对命令。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。
- 差异涉及 `SAYHI_EXTERNAL_DIR`。使用仓库外的私有工单目录。

### 版本依据

2026-12-31 · `4fa8896` · 7 个文件，新增 538 行，删除 83 行。

[查看 SH-16 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/4fa889626ffef240fc3fcc8e986b0897d85d3fe6)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/4fa889626ffef240fc3fcc8e986b0897d85d3fe6/README.md)

## 33 SH-17 · Hub、CLI、文档更新

本次更新涉及Hub、CLI、文档。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- Hub。按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。
- CLI。沿用第 11 章的 CLI 路径，在项目根目录先执行 `node "$CLI" --help` 核对命令。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2026-12-31 · `0dee3e6` · 3 个文件，新增 33 行，删除 3 行。

[查看 SH-17 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/0dee3e6ff3c555eb5b8b3eb48a46b06a49ca87ce)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/0dee3e6ff3c555eb5b8b3eb48a46b06a49ca87ce/README.md)

## 34 SH-18 · CLI、文档更新

本次更新涉及CLI、文档。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- CLI。沿用第 11 章的 CLI 路径，在项目根目录先执行 `node "$CLI" --help` 核对命令。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2026-12-31 · `90a6786` · 2 个文件，新增 244 行，删除 47 行。

[查看 SH-18 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/90a6786cccf97456fe9ec23cae05341dc72df449)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/90a6786cccf97456fe9ec23cae05341dc72df449/README.md)

## 35 SH-19 · Hub、文档更新

本次更新涉及Hub、文档。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- Hub。按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2026-12-31 · `cf13cdd` · 4 个文件，新增 1,069 行，删除 0 行。

[查看 SH-19 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/cf13cddbd924d28fbed9fe6c48e946021ebe5a77)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/cf13cddbd924d28fbed9fe6c48e946021ebe5a77/README.md)

## 36 SH-20 · 项目源码更新

本次更新涉及项目源码。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- 先查看本版本文件差异，在隔离目录按第 2 章准备环境，核对配置后再启动。
- 差异涉及 `SAYHI_HUB_PORT`。确认监听端口空闲，浏览器和 CLI 使用同一个端口。

### 版本依据

2026-12-31 · `cd8e66a` · 2 个文件，新增 634 行，删除 0 行。

[查看 SH-20 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/cd8e66a5920bd1d6b422dbfcfa2f61944b46d8a2)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/cd8e66a5920bd1d6b422dbfcfa2f61944b46d8a2/README.md)

## 37 SH-21 · Hub、文档更新

本次更新涉及Hub、文档。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- Hub。按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2026-12-31 · `155f116` · 5 个文件，新增 521 行，删除 12 行。

[查看 SH-21 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/155f1164340c0ffe209396dfc83bd5d8edce05fa)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/155f1164340c0ffe209396dfc83bd5d8edce05fa/README.md)

## 38 SH-22 · Hub、CLI、文档更新

本次更新涉及Hub、CLI、文档。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- Hub。按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。
- CLI。沿用第 11 章的 CLI 路径，在项目根目录先执行 `node "$CLI" --help` 核对命令。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2027-01-01 · `1010f5b` · 5 个文件，新增 405 行，删除 42 行。

[查看 SH-22 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/1010f5b5c371433638fcf8509307794ddba6c882)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/1010f5b5c371433638fcf8509307794ddba6c882/README.md)

## 39 SH-23 · Hub、CLI、文档更新

本次更新涉及Hub、CLI、文档。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- Hub。按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。
- CLI。沿用第 11 章的 CLI 路径，在项目根目录先执行 `node "$CLI" --help` 核对命令。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2027-01-01 · `0d72ea3` · 8 个文件，新增 334 行，删除 210 行。

[查看 SH-23 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/0d72ea3bb9543131d58ad89351967861330b6263)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/0d72ea3bb9543131d58ad89351967861330b6263/README.md)

## 40 SH-24 · Web 工作台、文档更新

本次更新涉及Web 工作台、文档。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- Web 工作台。按第 11 章打开本机工作台，刷新页面后在原工单核对视图和数据。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2027-01-01 · `16016f0` · 2 个文件，新增 154 行，删除 7 行。

[查看 SH-24 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/16016f0b965450bee9004cf2185201b2365a5f4e)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/16016f0b965450bee9004cf2185201b2365a5f4e/README.md)

## 41 SH-25 · Web 工作台、文档更新

本次更新涉及Web 工作台、文档。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- Web 工作台。按第 11 章打开本机工作台，刷新页面后在原工单核对视图和数据。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2027-01-01 · `e925b43` · 3 个文件，新增 267 行，删除 0 行。

[查看 SH-25 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/e925b43931d28d55e4693c1a181ff284217d9cc8)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/e925b43931d28d55e4693c1a181ff284217d9cc8/README.md)

## 42 SH-26 · Web 工作台、文档更新

本次更新涉及Web 工作台、文档。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- Web 工作台。按第 11 章打开本机工作台，刷新页面后在原工单核对视图和数据。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2027-01-01 · `7450277` · 4 个文件，新增 359 行，删除 0 行。

[查看 SH-26 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/7450277dd2b54b26007487501bb5a8d117bc1def)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/7450277dd2b54b26007487501bb5a8d117bc1def/README.md)

## 43 SH-28 · 每次派发的模型与权限快照

在同一张工单里对比每轮自主派发的请求模型、实际回报模型、工具权限和 Git 基线。

### 使用与核对

- 打开本机工单，在「用量与阶段明细」里展开「每次派发的配置与实际模型」，对照同阶段前后两次记录。
- 历史尝试缺少快照时保留未知值。只查看配置不会发起新调用。

### 版本依据

2027-01-02 · `561c130` · 7 个文件，新增 211 行，删除 0 行。

[查看 SH-28 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/561c130d9fc2eb3b827fda9bcd1359f6da6dbfca)
[查看配置与操作说明](https://github.com/lwh6a/sayhi-ai/blob/561c130d9fc2eb3b827fda9bcd1359f6da6dbfca/docs/sh-28-agent-snapshots.md)

## 44 SH-29 · 实时事件与断线续传

本机工作台通过 SSE 接收进度通知，断线时继续增量刷新，恢复后从同一工单的游标接续。

### 使用与核对

- 打开本机工单，在「执行经过」标题旁查看连接状态。切换工单时，旧工单的连接会释放。
- 网络恢复后查看时间线和用量明细。进度通知只触发详情查询，用量按原始事件汇总一次。

### 版本依据

2027-01-02 · `e0b3580` · 5 个文件，新增 335 行，删除 11 行。

[查看 SH-29 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/e0b358073ffeb6870699a285de6b4c844346f72a)
[查看配置与操作说明](https://github.com/lwh6a/sayhi-ai/blob/e0b358073ffeb6870699a285de6b4c844346f72a/docs/sh-29-event-stream.md)

## 45 SH-30 · 单次工具调用授权

分别控制创建隔离工作区和采集差异两项操作。授权仅对当前调用有效，代码审批与发布仍需单独确认。

### 使用与核对

- 在受信任的 Hub 配置里，分别为 `sayhi.hub.autonomy.prepare-permission` 和 `sayhi.hub.autonomy.collect-permission` 选择 `allow`、`ask` 或 `deny`。默认保留 `allow`。
- 选择 `ask` 后，在本机工单「工具授权」核对目标和动作。申请过期或目标变化后，需要重新申请。授权范围不包括第三方 CLI 内部的每一次文件操作。

### 版本依据

2027-01-02 · `03b98b0` · 7 个文件，新增 540 行，删除 1 行。

[查看 SH-30 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/03b98b0ad9bfe8cb59caed974456925e31eb4146)
[查看配置与操作说明](https://github.com/lwh6a/sayhi-ai/blob/03b98b0ad9bfe8cb59caed974456925e31eb4146/docs/sh-30-tool-approval.md)

## 46 SH-31 · 工单与执行环境绑定

在派发前核对执行环境、Git 基线和隔离工作区，重启或切换模型时沿用原绑定。

### 使用与核对

- 在本机工单展开「执行环境与工单绑定」。未配置时使用本机。指定环境时，在 `sayhi.hub.autonomy.environments` 中按项目设置 `selections` 和 `profiles`。
- 环境未接入、停用或能力不符时会暂停。远程服务器、另一台 Mac 和云沙箱仅提供就绪状态说明，当前未开放远程执行。

### 版本依据

2027-01-02 · `1edee20` · 8 个文件，新增 436 行，删除 4 行。

[查看 SH-31 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/1edee20fa5135fce1c49078270ab161c11ed936d)
[查看配置与操作说明](https://github.com/lwh6a/sayhi-ai/blob/1edee20fa5135fce1c49078270ab161c11ed936d/docs/sh-31-environments.md)

## 47 SH-27 · 工单现在由谁处理

收件箱和详情显示当前执行阶段、停止原因和下一步。接手复核时，历史限额记录仍保留在时间线里。

### 使用与核对

- 打开一张有过模型切换或修订的工单，先看收件箱的状态，再进入详情核对下一步和对应的执行端。
- 「排队中」表示等待可用的执行位置。「待核对原会话」表示无法确认本次执行，先查看原生回执，再决定是否重试。

### 版本依据

2027-01-02 · `501dfe4` · 8 个文件，新增 498 行，删除 427 行。

[查看 SH-27 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/501dfe40d6a0a1cb184e8f2b5b1a3f6a7a3083fb)
[查看配置与操作说明](https://github.com/lwh6a/sayhi-ai/blob/501dfe40d6a0a1cb184e8f2b5b1a3f6a7a3083fb/docs/sh-27-run-status.md)

## 48 SH-32 · 部署、文档更新

本次更新涉及部署、文档。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- 部署。按第 20 章备份私有目录，再按本版本部署说明核对环境。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2027-01-02 · `c0dd1a7` · 3 个文件，新增 225 行，删除 0 行。

[查看 SH-32 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/c0dd1a725b3b3ecb8f4ac7b59296c96e61dbbcf1)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/c0dd1a725b3b3ecb8f4ac7b59296c96e61dbbcf1/README.md)

## 49 SH-33 · 部署、文档更新

本次更新涉及部署、文档。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- 部署。按第 20 章备份私有目录，再按本版本部署说明核对环境。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2027-01-02 · `18b662f` · 3 个文件，新增 140 行，删除 0 行。

[查看 SH-33 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/18b662f95bc2b4352dba07ff964dbb926326ae2b)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/18b662f95bc2b4352dba07ff964dbb926326ae2b/README.md)

## 50 SH-34 · 部署、文档更新

本次更新涉及部署、文档。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- 部署。按第 20 章备份私有目录，再按本版本部署说明核对环境。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2027-01-02 · `6dc7a49` · 2 个文件，新增 91 行，删除 0 行。

[查看 SH-34 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/6dc7a4974679ccef220e6041d20f4940c38ee44c)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/6dc7a4974679ccef220e6041d20f4940c38ee44c/README.md)

## 51 SH-35 · 部署、文档更新

本次更新涉及部署、文档。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- 部署。按第 20 章备份私有目录，再按本版本部署说明核对环境。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。
- 差异涉及 `SAYHI_HUB_PORT`。确认监听端口空闲，浏览器和 CLI 使用同一个端口。
- 差异涉及 `SAYHI_PROJECT_ID`。核对项目标识，避免误接入其他项目。
- 差异涉及 `SAYHI_EXTERNAL_DIR`。使用仓库外的私有工单目录。

### 版本依据

2027-01-02 · `8803245` · 3 个文件，新增 460 行，删除 0 行。

[查看 SH-35 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/8803245a370bf3ccd584b37c22b7da7bf9961bc2)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/8803245a370bf3ccd584b37c22b7da7bf9961bc2/README.md)

## 52 SH-36 · 部署、文档更新

本次更新涉及部署、文档。逐项核对版本说明、改动范围和本单用量。

### 使用与核对

- 部署。按第 20 章备份私有目录，再按本版本部署说明核对环境。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2027-01-02 · `26d47b0` · 3 个文件，新增 198 行，删除 0 行。

[查看 SH-36 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/26d47b02e5c0f0420959b264e595a06c652244e1)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/26d47b02e5c0f0420959b264e595a06c652244e1/README.md)

## 53 SH-37 · 核对云端 Hub 的实际版本

在云端工作台核对当前服务的版本、源码提交和部署包摘要。

### 使用与核对

- 用本人身份登录私有工作台，打开云端调度页面，核对 Hub 显示的源码版本、平台版本和部署时间。
- 元数据缺失时保留未知状态。不要用设备心跳代替部署凭据。
- 部署。按第 20 章备份私有目录，再按本版本部署说明核对环境。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2027-01-02 · `399f47e` · 2 个文件，新增 77 行，删除 3 行。

[查看 SH-37 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/399f47e15d730c59666191ae5c90e03d3be54948)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/399f47e15d730c59666191ae5c90e03d3be54948/README.md)

## 54 SH-38 · 按代码差异确定部署范围

区分云端、Mac 执行端、本机运行程序和数据库的更新范围。

### 使用与核对

- 在项目根目录执行 `node deploy/fleet/release-plan.mjs <旧提交> <新提交>`，两个参数均填写完整的 40 位 Git 提交号。
- 按清单逐项核对需部署的组件和需要人工确认的文件。清单本身不会发布代码。
- 部署。按第 20 章备份私有目录，再按本版本部署说明核对环境。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2027-01-02 · `044960d` · 2 个文件，新增 88 行，删除 0 行。

[查看 SH-38 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/044960d2c01dae27c8d66ef36d1bb0c17c8cb601)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/044960d2c01dae27c8d66ef36d1bb0c17c8cb601/README.md)

## 55 SH-39 · 分开查看 Hub 和 Mac 状态

分别查看云端部署、设备心跳与设备使用的源码版本。

### 使用与核对

- 先看云端 Hub 的部署记录，再核对设备区的在线状态、是否空闲和源码基线。
- 设备忙碌时先保留原工作区，任务完成后再同步源码。
- 部署。按第 20 章备份私有目录，再按本版本部署说明核对环境。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2027-01-02 · `9ce4b60` · 2 个文件，新增 54 行，删除 8 行。

[查看 SH-39 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/9ce4b60fb3f02d08ba0ceef1f8e01947967da744)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/9ce4b60fb3f02d08ba0ceef1f8e01947967da744/README.md)

## 56 SH-40 · 从云端工作台提交开发需求

派单前确认工单目标、执行范围、源码基线和设备。

### 使用与核对

- 在调度入口填写标题和目标，核对范围与版本后确认派发。保持工单编号不变。
- 若回执不明确，先按原编号查看队列，避免重复派单。
- 部署。按第 20 章备份私有目录，再按本版本部署说明核对环境。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2027-01-02 · `11d5836` · 2 个文件，新增 71 行，删除 0 行。

[查看 SH-40 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/11d5836ed04fa2e9201f260d8ba65311d2b19e9f)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/11d5836ed04fa2e9201f260d8ba65311d2b19e9f/README.md)

## 57 SH-41 · 从云端队列打开原工单

关联派单记录与实际执行工单，跟踪审批和合并进度。

### 使用与核对

- 在云端任务列表找到目标记录，从进度入口查看原工单的对话、用量和补丁。
- 无法确认设备或工单身份时，先核对同步状态。已合并的工单仍需单独核对线上版本。
- 部署。按第 20 章备份私有目录，再按本版本部署说明核对环境。
- 文档。打开下方代码变更，对照本版本文档核对命令及适用环境。

### 版本依据

2027-01-02 · `0cdd761` · 2 个文件，新增 69 行，删除 0 行。

[查看 SH-41 的公开改动](https://github.com/lwh6a/sayhi-ai/commit/0cdd76138d43582c03f2d55a04d659583f173643)
[查看这个版本的项目手册](https://github.com/lwh6a/sayhi-ai/blob/0cdd76138d43582c03f2d55a04d659583f173643/README.md)
