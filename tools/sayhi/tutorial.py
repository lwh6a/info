"""生成公开版本教程。文案来自固定目录，新增模块只使用已登记的操作步骤。"""

import re

# 章节编号沿用基础手册。计划中的步骤描述核对办法，不预设验收结果。
LESSONS = {
    "SH-01": ("用量", "执行用量与调度用量", "一次调用只计一次，区分真实上报、零用量和缺失回执。",
              "打开一张已有主单，在用量区分别看模型执行和 Codex 调度。点选修订单核对本单明细，再回主单核对总额。",
              "选一条有缓存的回执，检查输入是否已经包含缓存。未上报条数应独立显示，不要把它换算成费用。"),
    "SH-02": ("协作", "主单与修订归组", "沿着同一条需求查看各次修订与审批。",
              "在收件箱按需求查看，打开有子单的主单。切到逐张查看，再从修订单返回它所属的需求。",
              "逐一核对主单、修订次数和待处理版本。子单有历史记录时，无需再次提交主单。"),
    "SH-03": ("队列", "长任务队列与依赖", "按依赖顺序分派任务。",
              "按第 17 章只创建草稿，分别填写基线、交付范围和优先级。让第二张任务依赖第一张的合入结果。",
              "先查看队列和阻塞原因。只有在确认预算、模型与依赖后再启用领取，避免为演示触发真实开销。"),
    "SH-04": ("恢复", "中断后安全接续", "按回执区分可接续任务和状态未知的请求。",
              "从异常工单进入恢复信息，先对照工单、客户端尝试和已保存回执。按第 18 章执行只读状态查询。",
              "有原生结果时先核对它。缺少回执或仍在执行时不要重发，避免重复计费。"),
    "SH-05": ("审批", "预算检查与审批提醒", "先核对可用额度，再定位等待决定的补丁。",
              "在任务预算中分别设置总软上限和独立复核预留，确认是否包含调度用量。用收件箱待审批标记打开原单。",
              "核对剩余额度与已记录回执，再比对审批区和复核区的补丁摘要。提醒本身不会提交决定。"),
    "SH-06": ("进度", "进度、版本与交接", "核对正在执行的角色、版本和交接结果。",
              "在已有长任务中选执行泳道，点最近一次交接。打开复核记录，切换到前一个补丁，再回到当前版本。",
              "查看历史时保留阅读位置。返回最新进展后，对照版本摘要和对应复核回执，按主单与修订单拆开看用量。"),
    "SH-07": ("复核", "退回、修订和复核的版本关联", "按补丁追踪每一次退回和复核。",
              "选择曾退回的工单，按补丁摘要核对旧决定、修订文件和新回执。按第 19 章检查当前版本。",
              "更换补丁后检查新版本是否拥有独立回执。旧版本的同意记录不能替代新版本的决定。"),
    "SH-08": ("合入", "审批后的合入条件", "核对基线和工作区，识别会影响合入的改动。",
              "在目标仓库执行 `git status --short` 和 `git rev-parse HEAD`。从已同意的版本核对基线及文件清单。",
              "如有冲突或无关修改，保留双方代码，先确认处理范围。切勿直接覆盖现有工作区。"),
    "SH-09": ("交付", "发布进度和 PR 跟踪", "通过远端提交区分审批、推送和合入。",
              "从工单找到关联仓库，核对 PR 目标分支和公开提交。执行 `git fetch origin main` 后查询远端历史。",
              "以主分支实际包含的改动为准。推送候选分支或关闭 PR 本身不能证明代码已经合入。"),
    "SH-10": ("飞书", "从飞书打开工单", "检查飞书消息与目标工单的关联。",
              "按第 7 章把机器人绑定到目标项目，用获准账号从群消息打开工单，逐项核对项目、工单和补丁版本。",
              "遇到旧消息先回到工作台查看最新补丁。避免把消息中的旧摘要当成当前审批版本。"),
    "SH-11": ("运维", "备份和恢复核对", "核对备份中的决定、会话和用量。",
              "按第 20 章暂停写入并备份，选择独立目录恢复。保持模型调度关闭，先核对恢复环境与原环境的路径。",
              "比较工单数、会话数、审批记录和已知用量，确认查看历史不会重发调用。"),
    "SH-12": ("平台", "多项目托管与隔离", "按项目核对可见范围、授权和独立运行能力。",
              "按第 9 章分别配置两个项目标识和私有数据目录，在独立浏览器会话中使用授权范围不同的账号。",
              "核对每个账号的可见项目和权限，同时检查独立运行的 Hub 是否仍可处理本项目请求。"),
}

# 固定公开名称和使用入口，未知路径、文件内容、配置值不参与文案拼接。
MODULES = {
    "sayhi-agent-web": ("Web 工作台", "按第 11 章打开本机工作台，刷新页面后在原工单核对视图和数据。"),
    "sayhi-agent-hub": ("Hub", "按第 2 章构建。确认没有执行中的任务，再用原项目标识和数据目录启动新版本。"),
    "sayhi-agent-cli": ("CLI", "沿用第 11 章的 CLI 路径，在项目根目录先执行 `node \"$CLI\" --help` 核对命令。"),
    "sayhi-agent-bot": ("Bot", "按第 7 章检查机器人、群绑定和授权范围，在联调群验证收发。"),
    "sayhi-agent-platform": ("Platform", "按第 9 章检查服务发现、项目绑定与访问权限。"),
    "sayhi-agent-worker": ("Worker", "按第 4 章检查各角色的运行环境、模型可用性和工作目录。"),
    "sayhi-agent-tools": ("工具", "按第 10 章确认工具的可访问文件和操作权限。"),
    "sayhi-agent-api": ("API", "按第 6 章核对接入方请求和响应字段，先用已有记录验证。"),
    "sayhi-agent-spring-boot-starter": ("Spring Boot 接入", "按第 2 章重新编译并确认接入模块版本一致。"),
    "sayhi-agents": ("角色", "按第 3 章检查角色目录，确认各角色职责与可调用的工具。"),
    "deploy": ("部署", "按第 20 章备份私有目录，再按本版本部署说明核对环境。"),
    "docs": ("文档", "打开下方代码变更，对照本版本文档核对命令及适用环境。"),
    "README.md": ("项目手册", "打开此版本的项目手册，核对运行命令和所需环境。"),
}
SETTINGS = {
    "SAYHI_HUB_PORT": "确认监听端口空闲，浏览器和 CLI 使用同一个端口。",
    "SAYHI_SOURCE_DIR": "指定目标仓库的根目录。",
    "SAYHI_PROJECT_ID": "核对项目标识，避免误接入其他项目。",
    "SAYHI_DEFINITIONS_DIR": "指定可读取的角色定义目录。",
    "SAYHI_EXTERNAL_DIR": "使用仓库外的私有工单目录。",
    "SAYHI_DATA_DIR": "使用已有项目对应的数据目录，迁移前先备份。",
    "SAYHI_RUN_TOKEN_LIMIT": "按本轮预算设置上限并核对统计范围。",
    "SAYHI_MODEL": "先核对运行环境实际可选的模型。",
    "SAYHI_COLLAB_PARALLELISM": "按可用并发和套餐额度设定并行数。",
}


def modules(files):
    touched = {name.split("/")[0] for name, *_ in files}
    return [m for m in MODULES if m in touched]


def describe(code, files):
    names = "、".join(MODULES[m][0] for m in modules(files)) or "项目源码"
    if code in LESSONS:
        return LESSONS[code][:3]
    return "交付", names + "更新", f"本次更新涉及{names}。逐项核对版本说明、改动范围和本单用量。"


def chapter(number, group, files, diff):
    code, sha = group["id"], group["commit"]
    url = "https://github.com/lwh6a/sayhi-ai"
    additions = b"\n".join(line for line in diff.splitlines()
                           if line.startswith(b"+") and not line.startswith(b"+++"))
    changed = set(re.findall(rb"\bSAYHI_[A-Z_]+\b", additions))
    steps = [f"- {line}" for line in LESSONS.get(code, ())[3:]]
    for module in modules(files):
        name, tip = MODULES[module]
        steps.append(f"- {name}。{tip}")
    if not steps:
        steps.append("- 先查看本版本文件差异，在隔离目录按第 2 章准备环境，核对配置后再启动。")
    for key, description in SETTINGS.items():
        if key.encode() in changed:
            steps.append(f"- 差异涉及 `{key}`。{description}")
    main = group["items"][0]
    count, add, remove = main["diff"]
    docs = {path for path, *_ in files}
    references = [f"[查看这个版本的项目手册]({url}/blob/{sha}/README.md)"]
    for module, (name, _) in MODULES.items():
        path = module + "/README.md"
        if path in docs:
            references.append(f"[查看本次更新的 {name} 说明]({url}/blob/{sha}/{path})")
    return "\n".join([
        f"## {number:02} {code} · {group['title']}", "",
        group["impact"], "", "### 使用与核对", "", *steps, "",
        "### 版本依据", "",
        f"{group['release']} · `{sha[:7]}` · {count} 个文件，新增 {add:,} 行，删除 {remove:,} 行。",
        "", f"[查看 {code} 的公开改动]({url}/commit/{sha})",
        *references, ""
    ])
