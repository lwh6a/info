"""两个隔离的 Git 索引。源码只读，站点只允许快进三个公开数据文件。"""

import os
import re
import subprocess
from datetime import datetime

from workbench import BEIJING, digest, require

SOURCE = "git@github.com:lwh6a/sayhi-ai.git"
SITE = "git@github.com:lwh6a/info.git"
BASELINE = "df8c8b538fad8a5daf462096ff30bc4f01b16555"
PUBLIC = "docs/.vuepress/public/sayhi-ai/"
FILES = ("archive.js", "tickets.csv", "guide.md")


class Git:
    def __init__(self, directory):
        self.cwd = directory
        directory.mkdir()
        # 不继承调用方 Git 钩子中的工作树、索引、临时对象库或提交者身份。
        self.env = {k: os.environ[k] for k in ("HOME", "SSH_AUTH_SOCK", "PATH", "TMPDIR") if k in os.environ}
        self.env.update(LC_ALL="C", GIT_TERMINAL_PROMPT="0", GIT_NO_REPLACE_OBJECTS="1",
                        GIT_SSH_COMMAND="ssh -o BatchMode=yes -o ConnectTimeout=10",
                        GIT_CONFIG_GLOBAL=os.devnull, GIT_CONFIG_NOSYSTEM="1")
        self.git("init", "--bare", "--quiet", "--template=")

    def git(self, *args, data=None):
        return subprocess.run(["git", *args], input=data, capture_output=True, cwd=self.cwd,
                              env=self.env, check=True, timeout=60).stdout

    def line(self, *args, data=None):
        return self.git(*args, data=data).decode().strip()

    def remote(self, url, branch):
        return digest(self.line("ls-remote", "--exit-code", url, "refs/heads/" + branch).split()[0], 40)


class Source(Git):
    def __init__(self, directory, repo):
        super().__init__(directory)
        self.env["GIT_ALTERNATE_OBJECT_DIRECTORIES"] = str(repo / ".git/objects")
        self.tip = self.remote(SOURCE, "main")
        self.git("merge-base", "--is-ancestor", BASELINE, self.tip)
        self.commits = self.line("rev-list", "--reverse", "--topo-order",
                                 BASELINE + ".." + self.tip).splitlines()

    def delta(self, base, end):
        return self.git("diff-tree", "-r", "--raw", "--no-abbrev", "--no-renames",
                        "--no-commit-id", "-z", base, end)

    def match(self, base, patch):
        # 在临时索引重建受审版本。比较文件名、前后对象和权限，不搜索提交说明来猜版本。
        if base not in [BASELINE, *self.commits]:
            return None
        self.git("read-tree", base)
        self.git("apply", "--cached", "--whitespace=nowarn", "-", data=patch)
        expected = self.delta(base, self.line("write-tree"))
        require(expected, "批准的补丁没有改动")
        start = 0 if base == BASELINE else self.commits.index(base) + 1
        for sha in self.commits[start:]:
            if self.delta(sha + "^1", sha) == expected:
                return sha
        return None

    def public_id(self, sha):
        # 只取已公开的规范编号，绝不复制工单标题、提交消息或分支名。
        subject = self.line("show", "-s", "--format=%s", sha)
        codes = set(re.findall(r"\bSH-[0-9]{2,5}\b", subject))
        return codes.pop() if len(codes) == 1 else "GH-" + sha[:10].upper()

    def changed(self, sha):
        output = self.git("diff", "--numstat", "-z", "--no-renames", sha + "^1", sha)
        files = []
        for row in output.rstrip(b"\0").split(b"\0"):
            add, remove, path = row.split(b"\t", 2)
            files.append((path.decode(errors="replace"), int(add) if add.isdigit() else None,
                          int(remove) if remove.isdigit() else None))
        return files

    def date(self, sha):
        return datetime.fromtimestamp(int(self.line("show", "-s", "--format=%ct", sha)), BEIJING).date().isoformat()


class Site(Git):
    def read(self):
        self.git("fetch", "--depth=1", "--no-tags", SITE, "refs/heads/master")
        self.parent = digest(self.line("rev-parse", "FETCH_HEAD"), 40)
        return {name: self.git("show", self.parent + ":" + PUBLIC + name) for name in FILES}

    def push(self, updated, count):
        require(set(updated) == set(FILES), "仅允许同步工单、下载与教程")
        self.git("read-tree", self.parent)
        for name, contents in updated.items():
            blob = self.line("hash-object", "-w", "--stdin", data=contents)
            self.git("update-index", "--cacheinfo", "100644", blob, PUBLIC + name)
        tree = self.line("write-tree")
        changed = self.line("diff", "--name-only", self.parent, tree).splitlines()
        require(changed and set(changed) <= {PUBLIC + name for name in FILES}, "超出站点发布范围")
        for role in ("AUTHOR", "COMMITTER"):
            self.env[f"GIT_{role}_NAME"] = "lwh6a"
            self.env[f"GIT_{role}_EMAIL"] = "42969508+lwh6a@users.noreply.github.com"
        # 保留既有 Cloudflare 构建路径，避免触发另一个站点的旧部署工作流。
        message = f"Sync {count} verified SayHi AI releases\n\n\nskip-checks: true\n"
        sha = self.line("commit-tree", tree, "-p", self.parent, data=message.encode())
        self.git("push", SITE, sha + ":refs/heads/master")
        return sha
