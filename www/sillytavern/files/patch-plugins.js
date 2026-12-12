--- plugins.js.orig	2026-11-19 22:08:08 UTC
+++ plugins.js
@@ -6,15 +6,14 @@ import process from 'node:process';
 import fs from 'node:fs';
 import path from 'node:path';
 import process from 'node:process';
-import { fileURLToPath } from 'node:url';
+import { CommandLineParser } from './src/command-line.js';
 
 import { default as git, CheckRepoActions } from 'simple-git';
 import { createGitClient } from './src/git/client.js';
 import { color } from './src/util.js';
 
-const __dirname = import.meta.dirname ?? path.dirname(fileURLToPath(import.meta.url));
-process.chdir(__dirname);
-const pluginsPath = './plugins';
+const dataRoot = process.env.SILLYTAVERN_DATAROOT || new CommandLineParser().getDefaultConfig(true).dataRoot;
+const pluginsPath = path.resolve(dataRoot, '_plugins');
 const gitBackend = process.env.SILLYTAVERN_GIT_BACKEND || 'auto';
 
 const command = process.argv[2];
@@ -27,6 +26,8 @@ if (!command) {
     process.exit(1);
 }
 
+fs.mkdirSync(pluginsPath, { recursive: true, mode: 0o700 });
+
 if (command === 'update') {
     console.log(color.magenta('Updating all plugins'));
     updatePlugins();
@@ -44,7 +45,7 @@ async function updatePlugins() {
         .filter(dirent => !dirent.name.startsWith('.'))
         .map(dirent => dirent.name);
 
-    console.log(`Found ${color.cyan(directories.length)} directories in ./plugins`);
+    console.log(`Found ${color.cyan(directories.length)} directories in ${pluginsPath}`);
 
     for (const directory of directories) {
         try {
