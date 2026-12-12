--- src/server-main.js.orig	2026-11-19 22:08:08 UTC
+++ src/server-main.js
@@ -63,7 +63,7 @@ import {
     setWindowTitle,
     getConfigValue,
 } from './util.js';
-import { UPLOADS_DIRECTORY } from './constants.js';
+import { PUBLIC_DIRECTORIES, UPLOADS_DIRECTORY } from './constants.js';
 
 // Routers
 import { router as usersPublicRouter } from './endpoints/users-public.js';
@@ -90,6 +90,7 @@ const cliArgs = globalThis.COMMAND_LINE_ARGS;
 
 /** @type {import('./command-line.js').CommandLineArguments} */
 const cliArgs = globalThis.COMMAND_LINE_ARGS;
+PUBLIC_DIRECTORIES.globalExtensions = path.join(globalThis.DATA_ROOT, '_extensions');
 
 if (!cliArgs.enableIPv6 && !cliArgs.enableIPv4) {
     console.error('error: You can\'t disable all internet protocols: at least IPv6 or IPv4 must be enabled.');
@@ -309,7 +310,7 @@ async function preSetupTasks() {
     await settingsInit();
     await statsInit();
 
-    const pluginsDirectory = path.join(serverDirectory, 'plugins');
+    const pluginsDirectory = path.join(globalThis.DATA_ROOT, '_plugins');
     const cleanupPlugins = await loadPlugins(app, pluginsDirectory);
     const consoleTitle = process.title;
 
