"""只读本机 8206。离开本模块的工单数据限于编号、日期、计数和核验所需的补丁。"""

import hashlib
import http.client
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

BEIJING = timezone(timedelta(hours=8))
APPROVED = "已同意"
STATES = {"waiting": "等待记录", "completed": "讨论完成", "failed": "执行失败",
          "returned": "复核退回"}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def numeric(value):
    require(type(value) is int and 0 <= value < 2**53, "计数不合法")
    return value


def digest(value, length=64):
    require(re.fullmatch("[0-9a-f]{%s}" % length, value), "摘要格式有误")
    return value


def read_json(path):
    return json.loads(path.read_bytes())


def query(project, path):
    # 禁用系统代理和重定向。只 GET 环回地址，不接受工单提供的主机名。
    con = http.client.HTTPConnection("127.0.0.1", 8206, timeout=35)
    try:
        con.request("GET", "/api/external/" + path, headers={
            "X-SayHi-Project": project + "~cli-local", "Cache-Control": "no-cache"
        })
        res = con.getresponse()
        require(res.status == 200, "工作台读取失败")
        return json.load(res)
    finally:
        con.close()


def run_id(row):
    value = row["runId"]
    require(re.fullmatch(r"[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}", value), "工单标识无效")
    return value


def belongs(data, row):
    return data["projectId"] == row["projectId"] and data["runId"] == row["runId"]


def detail(row):
    rid = run_id(row)
    project = row["projectId"]
    result = query(project, "projects/" + project + "/runs/" + rid)
    run = result["run"]
    require(belongs(run, row) and run["state"] == row["state"]
            and (run.get("parentRunId") or "") == (row.get("parentRunId") or ""), "工单已变化")
    return result


def item(row, response, code, label, state):
    ledger = response["usage"]["ledger"]
    require(ledger["scope"] == "TASK" and ledger["runCount"] == 1, "缺少本单用量")
    created = datetime.fromisoformat(row["createdAt"].replace("Z", "+00:00"))
    entry = dict(id=code, text=label, date=created.astimezone(BEIJING).date().isoformat(),
                 state=state, work=numeric(ledger["execution"]["totalTokens"]))
    if ledger["scheduling"]["status"] not in ("NONE", "UNKNOWN"):
        entry["dispatch"] = numeric(ledger["scheduling"]["totalTokens"])
    if numeric(ledger["unknownCount"]):
        entry["unknown"] = ledger["unknownCount"]
    if ledger["execution"]["status"] in ("NONE", "UNKNOWN") and entry["work"] == 0:
        entry["unmeasured"] = True
    return entry


def artifact(folder, manifest, kind, sha, extension):
    name = sha + extension
    require(any(a["kind"] == kind and a["sha256"] == sha and a["file"] == name
                for a in manifest["artifacts"]), "工单未登记该文件")
    path = folder / "artifacts" / name
    require(path.resolve().parent == folder / "artifacts", "文件路径异常")
    content = path.read_bytes()
    require(hashlib.sha256(content).hexdigest() == sha, "工单文件与审批版本不一致")
    return content


class Workbench:
    def __init__(self, repo):
        config = read_json(repo / ".local/workbench-8206.json")
        self.data = Path(config["sharedDirectory"]).resolve()
        self.source = Path(config["source"]).resolve()
        self.project = config["projectId"]
        require(config["hubPort"] == 8206 and re.fullmatch(r"sayhi-ai(?:-[a-z0-9-]+)?", self.project)
                and self.data.is_relative_to(repo / ".local"), "工作台或项目与本机授权范围不符")
        self.rows = [r for r in query(self.project, "inbox")["items"] if r["projectId"] == self.project]

    def approved(self):
        for row in self.rows:
            if row.get("parentRunId") or row["archived"]:
                continue
            if row["state"] == row["approvalState"] == "approved":
                yield row

    def verify(self, row):
        rid = run_id(row)
        patch = digest(row["patchSha256"])
        review = digest(row["reviewSha256"])
        require(row["reviewVerdict"] == "PASS" and row["reviewBlocking"] == 0, "复核未通过")
        response = detail(row)
        gate = response["gate"]

        def matches(record):
            return record["patchSha256"] == patch and record["reviewSha256"] == review

        require(gate["ready"] is True and gate["blocked"] is False and not gate["problems"]
                and matches(gate), "审批版本已变化")
        valid = [d for d in response["decisions"] if d["valid"] is True and matches(d)]
        require(len(valid) == 1 and valid[0]["decision"] == "approve", "没有唯一有效的同意记录")
        identifier = digest(valid[0]["decisionId"])
        saved = read_json(self.data / "decisions" / self.project / rid / (identifier + ".json"))
        require(belongs(saved, row) and saved["namespace"] == "external"
                and saved["decisionId"] == identifier and saved["decision"] == "approve"
                and matches(saved), "本机审批凭据不一致")

        folder = self.data / "projects" / self.project / "runs" / rid
        manifest = read_json(folder / "manifest.json")
        require(belongs(manifest, row) and manifest["namespace"] == "external"
                and not manifest.get("parentRunId"), "非同一主单")
        receipt = json.loads(artifact(folder, manifest, "receipt", review, ".json"))
        require(belongs(receipt, row) and receipt["namespace"] == "external"
                and receipt["patchSha256"] == patch and receipt["status"] == "SUCCESS"
                and receipt["verdict"] == "PASS" and receipt["blocking"] == 0, "独立复核回执不匹配")
        workspace = read_json(folder / "autonomy-worktree.json")
        require(Path(workspace["projectRoot"]).resolve() == self.source, "源项目不匹配")
        base = digest(workspace["baseRevision"], 40)
        return base, artifact(folder, manifest, "patch", patch, ".diff"), response

    def items(self, row, response, code, label):
        primary = item(row, response, code, label, APPROVED)
        primary["patch"] = digest(row["patchSha256"])[:12]
        primary["diff"] = [numeric(row[k]) for k in ("changedFileCount", "linesAdded", "linesDeleted")]
        result = [primary]
        # 子单只保留编号、状态和本单用量，不把正文或未获批的改动带到网站。
        children = [r for r in self.rows if r.get("parentRunId") == row["runId"]
                    and not r["archived"] and r["approvalState"] == "none"
                    and not r.get("patchSha256") and r["state"] in STATES]
        for index, child in enumerate(sorted(children, key=lambda r: r["createdAt"]), 1):
            result.append(item(child, detail(child), f"{code}.{index:02}", f"关联修订记录 {index}",
                               STATES[child["state"]]))
        return result
