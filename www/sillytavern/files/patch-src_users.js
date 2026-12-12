--- src/users.js.orig	2026-11-19 22:08:08 UTC
+++ src/users.js
@@ -111,6 +111,9 @@ export async function ensurePublicDirectoriesExist() {
  * @returns {Promise<import('./users.js').UserDirectoryList[]>} - The list of user directories
  */
 export async function ensurePublicDirectoriesExist() {
+    // Keep writable content outside the package-managed application tree.
+    PUBLIC_DIRECTORIES.backups = path.resolve(globalThis.DATA_ROOT, '_backups');
+    PUBLIC_DIRECTORIES.globalExtensions = path.resolve(globalThis.DATA_ROOT, '_extensions');
     for (const dir of Object.values(PUBLIC_DIRECTORIES)) {
         if (!fs.existsSync(dir)) {
             fs.mkdirSync(dir, { recursive: true });
@@ -379,7 +382,7 @@ export async function migrateUserData() {
     ];
 
     const currentDate = new Date().toISOString().split('T')[0];
-    const backupDirectory = path.join(process.cwd(), PUBLIC_DIRECTORIES.backups, '_migration', currentDate);
+    const backupDirectory = path.join(PUBLIC_DIRECTORIES.backups, '_migration', currentDate);
 
     if (!fs.existsSync(backupDirectory)) {
         fs.mkdirSync(backupDirectory, { recursive: true });
