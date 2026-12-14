Offer the port's native subagent adapters switched off by default.

--- packages/util/official-bundles/src/bundles.ts.orig	2026-12-14 07:17:45 UTC
+++ packages/util/official-bundles/src/bundles.ts
@@ -84,4 +84,6 @@
   '@deepseek-ai/dsh-session-auto-resume',
   '@deepseek-ai/dsh-client-ui-connectors',
   '@deepseek-ai/dsh-client-ui-exec-host',
+  '@deepseek-ai/dsh-subagent-claude-code',
+  '@deepseek-ai/dsh-subagent-codex',
 ]
