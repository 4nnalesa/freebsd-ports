The Agent SDK has no freebsd-x64 binary. Use the ports wrapper, which
loads the required Node.js shims, while retaining the SDK's spawn policy.

--- packages/subagent/subagent-claude-code/src/run.ts.orig	2026-12-14 07:17:45 UTC
+++ packages/subagent/subagent-claude-code/src/run.ts
@@ -323,6 +323,7 @@
   captureDiagnostic: (diagnostic: string) => void,
 ): Options {
   return {
+    pathToClaudeCodeExecutable: '%%LOCALBASE%%/bin/claude',
     abortController: controller,
     cwd: spec.cwd,
     ...spec.model === undefined ? {} : { model: spec.model },
