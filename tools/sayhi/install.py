#!/usr/bin/env python3
"""只安装在本机指定的 SayHi AI 主仓库，已有的其他钩子保持原样。"""

import os
import shutil
import subprocess
import sys
from pathlib import Path

src = Path(__file__).resolve().parent
repo = Path(sys.argv[1]).resolve()
git = repo / ".git"
hook = git / "hooks/reference-transaction"
local = git / "sayhi-site"
os.umask(0o077)


def config(key):
    result = subprocess.run(["git", "-C", str(repo), "config", "--get", key],
                            text=True, capture_output=True, check=False)
    if result.returncode not in (0, 1):
        sys.exit("读取 Git 设置失败")
    return result.stdout.strip()


if not git.is_dir() or config("remote.origin.url") != "git@github.com:lwh6a/sayhi-ai.git":
    sys.exit("目标不是本机 SayHi AI 主仓库")
if config("core.hooksPath") or hook.is_symlink() or hook.parent.is_symlink() or local.is_symlink():
    sys.exit("存在自定义 Git 钩子路径，已保留原配置")
if hook.exists() and (hook.read_bytes() != (src / hook.name).read_bytes() or not local.is_dir()):
    sys.exit("已保留现有 reference-transaction 钩子")
if local.exists() and not (local / "installed").is_file():
    sys.exit("目标目录并非本发布器管理，已保留")
local.mkdir(mode=0o700, exist_ok=True)
(local / "installed").touch()
for name in ("workbench.py", "repository.py", "tutorial.py", "snapshot.py", "publish.py"):
    tmp = local / (name + ".new")
    shutil.copyfile(src / name, tmp)
    tmp.replace(local / name)
hook.parent.mkdir(mode=0o700, exist_ok=True)
if not hook.exists():
    with hook.open("xb") as output:
        output.write((src / hook.name).read_bytes())
hook.chmod(0o700)
print("已接入本仓库 origin/main 的引用更新。")
