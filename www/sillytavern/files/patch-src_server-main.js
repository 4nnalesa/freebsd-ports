--- src/server-main.js.orig	2026-11-19 22:08:08 UTC
+++ src/server-main.js
@@ -309,7 +309,7 @@ async function preSetupTasks() {
     await settingsInit();
     await statsInit();
 
-    const pluginsDirectory = path.join(serverDirectory, 'plugins');
+    const pluginsDirectory = path.join(globalThis.DATA_ROOT, '_plugins');
     const cleanupPlugins = await loadPlugins(app, pluginsDirectory);
     const consoleTitle = process.title;
 
