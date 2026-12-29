#!/usr/bin/env python3
"""发布 8206 已批准、且 GitHub main 包含相同改动的 SayHi AI 工单。"""

import argparse
import fcntl
import json
import os
import subprocess
import sys
from datetime import datetime
from pathlib import Path
from tempfile import TemporaryDirectory

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from repository import FILES, PUBLIC, SOURCE, Site, Source
from snapshot import build
from workbench import BEIJING, Workbench, require


def sync(repo, preview):
    with TemporaryDirectory(prefix="sayhi-publish-") as temp:
        source = Source(Path(temp) / "source", repo)
        site = Site(Path(temp) / "site")
        if preview:
            location = preview.resolve() / PUBLIC
            current = {key: (location / key).read_bytes() for key in FILES}
        else:
            current = site.read()
        workbench = Workbench(repo)
        for attempt in range(2):
            updated, count, waiting = build(current, workbench, source)
            if preview:
                for name in FILES:
                    if updated[name] != current[name]:
                        (location / name).write_bytes(updated[name])
                return dict(preview=True, added=count, waiting=waiting, source=source.tip)
            if not count:
                break
            require(source.remote(SOURCE, "main") == source.tip, "远端基线已改变，请重新核对")
            try:
                site.parent = site.push(updated, count)
                break
            except subprocess.CalledProcessError:
                # 站点可能刚合入另一篇文章。只在远端前进后重读、重算，绝不强推。
                previous = site.parent
                current = site.read()
                if attempt or previous == site.parent:
                    raise
        return dict(source=source.tip, site=site.parent, added=count, waiting=waiting)


def record(status, data):
    data["checked"] = datetime.now(BEIJING).isoformat(timespec="seconds")
    temporary = status.with_suffix(".tmp")
    temporary.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    temporary.replace(status)


def run():
    os.umask(0o077)
    parser = argparse.ArgumentParser()
    choice = parser.add_mutually_exclusive_group(required=True)
    choice.add_argument("--preview", type=Path, help="只更新本机站点副本")
    choice.add_argument("--sync", action="store_true", help="核对并补发，安装后可用")
    choice.add_argument("--status", action="store_true", help="只读最近一次同步状态")
    parser.add_argument("--repo", type=Path, help="预览用的源码仓库")
    args = parser.parse_args()
    if args.preview:
        require(args.repo, "预览需要 --repo")
        print(json.dumps(sync(args.repo.resolve(), args.preview)))
        return
    require(HERE.name == "sayhi-site" and HERE.parent.name == ".git", "请先安装到目标仓库")
    repo = HERE.parent.parent
    status = HERE / "status.json"
    if args.status:
        print(status.read_text() if status.exists() else "尚无发布记录")
        return
    with (HERE / "sync.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        record(status, {"state": "running"})
        try:
            result = sync(repo, None)
            result["state"] = "waiting" if result["waiting"] else "ok"
            record(status, result)
            print(f"SayHi AI · 新增 {result['added']} 组，待匹配 {result['waiting']} 组，"
                  f"站点 {result['site'][:7]}。")
        except Exception as error:
            # 不保留 Git stderr、私有路径或工作台响应。
            failure = {"state": "pending", "reason": type(error).__name__}
            if isinstance(error, subprocess.CalledProcessError):
                failure["git"] = error.cmd[1]
            record(status, failure)
            print("SayHi AI · 站点同步待补发。查看本机 .git/sayhi-site/status.json。", file=sys.stderr)
            sys.exit(1)


if __name__ == "__main__":
    run()
