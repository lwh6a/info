const catalog = {
  "callPoints": {
    "input": "前端输入",
    "bridge": "预加载桥",
    "main": "主进程",
    "create": "创建 Agent",
    "prompt": "Agent.prompt",
    "args": "runAgentLoop",
    "while": "内层 while"
  },
  "firstParts": [
    "看全程",
    "从界面到循环",
    "最小循环",
    "请求模型",
    "分派调用",
    "执行搜索",
    "回填再问",
    "停止与回复"
  ],
  "units": [
    {
      "id": 1,
      "title": "最小闭环",
      "need": "点一次发送，Agent 怎么查到第 87 行并把回复送回界面？",
      "priority": 0,
      "group": "A"
    },
    {
      "id": 2,
      "title": "状态、消息与上下文",
      "need": "模型下一轮到底能看见什么？",
      "priority": 0,
      "group": "A"
    },
    {
      "id": 3,
      "title": "模型通信与流式响应",
      "need": "换模型要改循环吗？流出来的半段参数能执行吗？",
      "priority": 0,
      "group": "A"
    },
    {
      "id": 4,
      "title": "工具调用与结果回填",
      "need": "模型写出一个工具名后，哪一行代码让本机真正动手？",
      "priority": 0,
      "group": "A"
    },
    {
      "id": 5,
      "title": "循环控制与事件",
      "need": "已经显示回答，为什么还可能继续？怎样真正停止？",
      "priority": 0,
      "group": "A"
    },
    {
      "id": 6,
      "title": "设计自己的 Tool",
      "need": "哪一个日常动作值得做成工具？",
      "priority": 0,
      "group": "B"
    },
    {
      "id": 7,
      "title": "Rules 与强制边界",
      "need": "哪些规范写给模型看，哪些限制必须由程序执行？",
      "priority": 0,
      "group": "B"
    },
    {
      "id": 8,
      "title": "把工作方法写成 Skill",
      "need": "怎样让 Agent 只在需要时读你的排查方法？",
      "priority": 0,
      "group": "B"
    },
    {
      "id": 9,
      "title": "会话、历史与分支",
      "need": "关闭再打开，为什么可以沿着原来的问题继续？",
      "priority": 0,
      "group": "B"
    },
    {
      "id": 10,
      "title": "上下文预算与压缩",
      "need": "一万行搜索结果怎样放进下一轮？",
      "priority": 0,
      "group": "B"
    },
    {
      "id": 11,
      "title": "用中间件组合能力",
      "need": "已经有循环，怎样加能力又不把所有逻辑写进循环里？",
      "priority": 1,
      "group": "C"
    },
    {
      "id": 12,
      "title": "文件工作区与证据检索",
      "need": "大段结果放在哪里，下一轮如何少读也能查准？",
      "priority": 1,
      "group": "C"
    },
    {
      "id": 13,
      "title": "计划、待办与人工中断",
      "need": "如何把“定位到了”与“已经完成”分开？",
      "priority": 1,
      "group": "C"
    },
    {
      "id": 14,
      "title": "跨会话知识与长期记忆",
      "need": "哪些信息值得让下一个会话继承？",
      "priority": 1,
      "group": "C"
    },
    {
      "id": 15,
      "title": "从精简配置读插件架构",
      "need": "让循环、工具、存储都可替换，运行时到底怎样装配？",
      "priority": 1,
      "group": "D"
    },
    {
      "id": 16,
      "title": "MCP 与外部工具",
      "need": "本机已经能执行搜索，何时值得接一台外部服务？",
      "priority": 1,
      "group": "D"
    },
    {
      "id": 17,
      "title": "审批、隔离与可回退变更",
      "need": "模型想改文件，谁有权批准？批准后文件变了怎么办？",
      "priority": 0,
      "group": "D"
    },
    {
      "id": 18,
      "title": "结果验收与回归评估",
      "need": "模型说完成了，有什么独立证据？",
      "priority": 0,
      "group": "E"
    },
    {
      "id": 19,
      "title": "模型接入管理与运行追踪",
      "need": "目前继续使用 CC Switch，学到本课再实现自研模型网关。",
      "topics": [
        "供应商管理",
        "协议适配",
        "Agent 适配",
        "模型治理"
      ],
      "keywords": "Model Gateway 大模型接入管理 成本与模型选择 模型路由 兼容性 用量 预算",
      "priority": 0,
      "group": "E"
    },
    {
      "id": 20,
      "title": "单机 Runtime 与失败恢复",
      "need": "桌面关掉以后谁接着做？进程崩溃后哪一步可以重试？",
      "priority": 0,
      "group": "E"
    },
    {
      "id": 21,
      "title": "事件、调度与取消",
      "need": "人没有发消息，什么事件值得唤醒 Agent？",
      "priority": 1,
      "group": "E"
    },
    {
      "id": 22,
      "title": "分布式 Runtime 与接管",
      "need": "Pro 掉线后 Air 能接管吗？旧结果会不会覆盖新结果？",
      "priority": 2,
      "group": "E"
    },
    {
      "id": 23,
      "title": "子任务、编排与独立复核",
      "need": "什么时候一个 Agent 不够用？",
      "priority": 2,
      "group": "F"
    },
    {
      "id": 24,
      "title": "常驻团队与平台治理",
      "need": "多个项目想复用一位专家，什么可以共享，什么要隔离？",
      "priority": 2,
      "group": "F"
    }
  ],
  "groups": [
    {
      "id": "A",
      "name": "单体内核",
      "scope": "Pi Agent Core + Pi AI"
    },
    {
      "id": "B",
      "name": "个人能力",
      "scope": "Pi Coding Agent"
    },
    {
      "id": "C",
      "name": "单体长任务",
      "scope": "Deep Agents"
    },
    {
      "id": "D",
      "name": "插件与执行边界",
      "scope": "DeepSeek Harness"
    },
    {
      "id": "E",
      "name": "验收与运行时",
      "scope": "跨框架 · Agent Runtime"
    },
    {
      "id": "F",
      "name": "协作与平台",
      "scope": "按规模选学"
    }
  ],
  "labs": [
    {
      "id": 1,
      "name": "Agent Loop",
      "need": "输入一条需求，为什么模型会被问两次？"
    },
    {
      "id": 2,
      "name": "工具调用",
      "need": "模型提到搜索，本机何时才真的动手？"
    },
    {
      "id": 3,
      "name": "工具、MCP 与 Skill",
      "need": "自己的检索能用了，何时需要外部工具或团队方法？"
    },
    {
      "id": 4,
      "name": "自研 Agent Core",
      "need": "想自己控制循环，模型通信还要重写吗？"
    },
    {
      "id": 5,
      "name": "上下文工程",
      "need": "历史和工具输出塞满窗口怎么办？"
    },
    {
      "id": 6,
      "name": "长期记忆",
      "need": "新会话如何记住项目约定，又避免带错？"
    },
    {
      "id": 7,
      "name": "任务规划与进度",
      "need": "多文件改动如何分解，找到代码算完成吗？"
    },
    {
      "id": 8,
      "name": "审查、审批与验收",
      "need": "两个模型都说可以，谁决定能否改文件？"
    },
    {
      "id": 9,
      "name": "多 Agent 编排",
      "need": "何时值得把需求拆给不同角色？"
    },
    {
      "id": 10,
      "name": "常驻团队与讨论",
      "need": "如何让产品、开发、复核保留各自身份并接受插话？"
    },
    {
      "id": 11,
      "name": "事件驱动与值守",
      "need": "没有人发消息时，谁发现新增待办？"
    },
    {
      "id": 12,
      "name": "单机 Agent Runtime",
      "need": "退出桌面后，任务由谁继续？"
    },
    {
      "id": 13,
      "name": "分布式 Runtime",
      "need": "Pro 暂停后，Air 能接哪一步？"
    }
  ],
  "tracks": [
    {
      "id": "loop",
      "label": "一问两轮",
      "name": "为什么问一次，模型却收到了两次请求？"
    },
    {
      "id": "entry",
      "label": "启动与上下文",
      "name": "prompt() 之前，Pi 手里已经有什么？"
    },
    {
      "id": "ai",
      "label": "模型通信",
      "name": "哪一层把工具变成模型能读懂的请求？"
    },
    {
      "id": "tool",
      "label": "工具分派",
      "name": "谁把字符串 search_source 变成 execute()？"
    },
    {
      "id": "events",
      "label": "流式事件",
      "name": "为什么屏幕出现文字时，消息还没写进历史？"
    },
    {
      "id": "stop",
      "label": "继续与停止",
      "name": "这一轮结束以后，Pi 为什么还在工作？"
    },
    {
      "id": "rpc",
      "label": "平台与 RPC",
      "name": "Java Worker 如何通过 RPC 驱动另一个进程里的 Pi？"
    },
    {
      "id": "direct",
      "label": "直接回答",
      "name": "如果第一轮就能回答，还要再发一次吗？"
    },
    {
      "id": "session",
      "label": "会话与压缩",
      "name": "Pi 如何保留会话记录，又缩短下一次模型输入？"
    },
    {
      "id": "runtime",
      "label": "后台调度",
      "name": "Pi 怎样让可以执行的任务继续推进？"
    }
  ]
};
