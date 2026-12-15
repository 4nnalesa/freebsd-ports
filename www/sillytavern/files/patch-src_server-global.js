Protect config and chat data when launched from a user's shell.
The rc service sets these defaults separately and runs server.js directly.

--- src/server-global.js.orig	1970-01-01 00:00:00 UTC
+++ src/server-global.js
@@ -2,2 +2,4 @@
+process.umask(0o077);
+process.env.NODE_ENV = 'production';
 globalThis.FORCE_GLOBAL_MODE = true;
 await import('../server.js');
