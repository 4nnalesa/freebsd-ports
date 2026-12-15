Offer the port's native subagent adapters switched off by default.

--- dsh/node_modules/@deepseek-ai/dsh-official-bundles/src/bundles.ts.orig	1971-12-10 00:00:00 UTC
+++ dsh/node_modules/@deepseek-ai/dsh-official-bundles/src/bundles.ts
@@ -84,4 +84,6 @@
   '@deepseek-ai/dsh-session-auto-resume',
   '@deepseek-ai/dsh-client-ui-connectors',
   '@deepseek-ai/dsh-client-ui-exec-host',
+  '@deepseek-ai/dsh-subagent-claude-code',
+  '@deepseek-ai/dsh-subagent-codex',
 ]
