The Agent SDK has no FreeBSD binary. Use the ports wrapper, which
loads the required Node.js shims, while retaining the SDK's spawn policy.

--- dsh/node_modules/@deepseek-ai/dsh-subagent-claude-code/src/run.ts.orig	1971-12-10 00:00:00 UTC
+++ dsh/node_modules/@deepseek-ai/dsh-subagent-claude-code/src/run.ts
@@ -323,6 +323,7 @@ export function claudeQueryOptions(
   captureDiagnostic: (diagnostic: string) => void,
 ): Options {
   return {
+    pathToClaudeCodeExecutable: '%%LOCALBASE%%/bin/claude',
     abortController: controller,
     cwd: spec.cwd,
     ...spec.model === undefined ? {} : { model: spec.model },
