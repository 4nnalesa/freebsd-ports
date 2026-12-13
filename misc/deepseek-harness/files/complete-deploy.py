"""Supply workspace peers omitted by pnpm's hoisted production deploy."""

import json
import shutil
import sys
from pathlib import Path


def manifest(directory):
    return json.loads((directory / "package.json").read_text(encoding="utf-8"))


def workspace_packages(root):
    # Only index package roots, not fixtures or pnpm's virtual store.
    for pattern in ("apps/*", "native/system/packages/*", "packages/*/*",
                    "vendor/*", "vendor/im/*"):
        for path in root.glob(pattern + "/package.json"):
            yield manifest(path.parent)["name"], path.parent


def required_packages(directory, deploy):
    # These optional POSIX SSH providers are built but not CLI dependencies.
    # The node-script helper is part of dsh-ssh, not the standalone SEA.
    if directory == deploy:
        for suffix in ("ssh", "fs-ssh", "subprocess-ssh", "sandbox-ssh"):
            yield "@deepseek-ai/dsh-" + suffix
    data = manifest(directory)
    yield from data.get("dependencies", {})
    meta = data.get("peerDependenciesMeta", {})
    for name in data.get("peerDependencies", {}):
        if not meta.get(name, {}).get("optional"):
            yield name


def complete(root, deploy):
    workspace = dict(workspace_packages(root))
    modules = deploy / "node_modules"
    pending = [deploy]
    for pattern in ("*/package.json", "@*/*/package.json"):
        pending.extend(path.parent for path in modules.glob(pattern))

    ignore = shutil.ignore_patterns("node_modules", "test", "tests", "*.orig",
                                    "*.bak", "*.tsbuildinfo", "tsconfig*.json",
                                    "tsdown.config.ts", "vitest.config.ts")
    while pending:
        directory = pending.pop()
        for name in required_packages(directory, deploy):
            target = modules / name
            if (target / "package.json").is_file():
                continue
            if (directory / "node_modules" / name / "package.json").is_file():
                continue
            if name not in workspace:
                sys.exit(f"Missing dependency of {directory.name}: {name}")
            shutil.copytree(workspace[name], target, symlinks=True, ignore=ignore)
            pending.append(target)


if __name__ == "__main__":
    complete(Path(sys.argv[1]), Path(sys.argv[2]))
