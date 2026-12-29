"""生成网站工单、CSV 和 Markdown。只从固定模板和审核过的字段构造新增内容。"""

import csv
import io
import json
import re
import subprocess
from pathlib import Path

from tutorial import MODULES, chapter, describe, modules
from workbench import digest, require

PREFIX = "export const archive = "
CSV_HEADER = ["工单编号", "组别", "创建日期（北京时间）", "工作内容", "原单状态", "已归档",
              "本单执行 Token", "本单调度 Token", "未上报条数", "已同意补丁短摘要", "文件数",
              "新增行", "删除行", "所在组相关公开提交", "公开详情"]


def ticket_csv(groups):
    output = io.StringIO()
    writer = csv.writer(output, lineterminator="\n")
    writer.writerow(CSV_HEADER)
    for group in groups:
        commit = "https://github.com/lwh6a/sayhi-ai/commit/" + group["commit"] if group.get("commit") else ""
        for it in group["items"]:
            fields = [it["id"], group["title"], it["date"], it["text"], it["state"],
                      "是" if it.get("archived") else "否", "" if it.get("unmeasured") else it["work"], it.get("dispatch", ""),
                      it.get("unknown", 0), it.get("patch", ""), *it.get("diff", ["", "", ""]),
                      commit, "https://lwh6a.com/sayhi-ai/#tickets/" + it["id"]]
            require(not any(str(v).lstrip().startswith(("=", "-", "+", "@")) for v in fields), "CSV 字段异常")
            writer.writerow(fields)
    return output.getvalue().encode("utf-8-sig")


def public_files(files, groups):
    # 只复用在站点公开过的路径。新增文件保留模块、类型和行数，其余信息留在 GitHub。
    names = {path for g in groups for path, *_ in g.get("files", []) if "/" in path}
    names.update(["README.md", "pom.xml", "package.json", "package-lock.json", "start.command"])
    types = {".java": "Java", ".md": "文档", ".mts": "TypeScript", ".js": "JavaScript",
             ".html": "页面", ".css": "样式", ".yml": "配置", ".xml": "配置"}
    result = []
    for i, (path, add, remove) in enumerate(files, 1):
        if path in names and re.fullmatch("[A-Za-z0-9_./-]+", path) and ".." not in path:
            result.append([path, add, remove])
        else:
            module = MODULES.get(path.split("/")[0], ("项目",))[0]
            label = types.get(Path(path).suffix, "文件")
            result.append([f"{module} · {label} {i}", add, remove, "summary"])
    return result


def collect(workbench, source, groups):
    known = {it["patch"]: g for g in groups for it in g["items"] if "patch" in it}
    found = []
    waiting = 0
    for row in workbench.approved():
        old = known.get(digest(row["patchSha256"])[:12])
        if old and (old.get("release") or old["id"].startswith("H-")):
            continue
        try:
            base, patch, response = workbench.verify(row)
            sha = source.match(base, patch)
        except (ValueError, FileNotFoundError, subprocess.CalledProcessError):
            # 某个旧补丁缺少基线或回执时，只暂缓该单。后续同步仍会核对它。
            waiting += 1
            continue
        if not sha:
            waiting += 1
            continue
        code = source.public_id(sha)
        # 部分提交说明没有编号。只允许从已验证的主单提取标准数字编号。
        match = re.match(r"^(SH-[0-9]{2,5})(?![0-9])", row["title"])
        if code.startswith("GH-") and match:
            code = match[1]
        if not old and any(g["id"] == code for g in groups):
            code = "GH-" + sha[:10].upper()
        files = source.changed(sha)
        tag, title, impact = describe(code, files)
        items = workbench.items(row, response, code, title)
        summary = items[0]["diff"]
        if summary != [len(files), sum(f[1] or 0 for f in files), sum(f[2] or 0 for f in files)]:
            waiting += 1
            continue
        if old:
            require(old["id"] == code and old["commit"] == sha and len(old["items"]) == len(items),
                    "历史工单与远端版本不符")
            for existing, current in zip(old["items"], items):
                current["text"] = existing["text"]
                require(existing == current, "历史用量与当前记录不一致")
            group = old
        else:
            require(not any(g.get("commit") == sha for g in groups), "同一提交已存在")
            areas = "、".join(MODULES[m][0] for m in modules(files)) or "项目代码"
            change = f"涉及{areas}，共 {len(files)} 个文件。公开提交与审批版本逐文件一致。"
            group = dict(id=code, title=title, tag=tag, impact=impact, change=change, guide="site",
                         items=items, commit=sha, files=public_files(files, groups))
            groups.append(group)
        group["release"] = source.date(sha)
        found.append((group, files, patch))
        known[items[0]["patch"]] = group
    found.sort(key=lambda x: source.commits.index(x[0]["commit"]))
    return found, waiting


def build(current, workbench, source):
    text = current["archive.js"].decode()
    groups = json.loads(text.split(PREFIX, 1)[1])
    require(ticket_csv(groups) == current["tickets.csv"], "工单与下载文件不一致")
    found, waiting = collect(workbench, source, groups)
    if not found:
        return current, 0, waiting
    guide = current["guide.md"].decode()
    number = len(re.findall("^## ", guide, re.M))
    for group, files, patch in found:
        number += 1
        guide = guide.rstrip() + "\n\n" + chapter(number, group, files, patch)
    released = [g for g in groups if g.get("release")]
    released.sort(key=lambda g: source.commits.index(g["commit"]), reverse=True)
    groups = released + [g for g in groups if not g.get("release")]
    ids = [it["id"] for group in groups for it in group["items"]]
    require(len(ids) == len(set(ids)), "工单编号重复")
    data = "// 已核验的公开交付与历史档案 · 日期均为北京时间。\n" + PREFIX
    data += json.dumps(groups, ensure_ascii=False, indent=2) + "\n"
    return {"archive.js": data.encode(), "tickets.csv": ticket_csv(groups),
            "guide.md": guide.encode()}, len(found), waiting
