--- native/system/packages/entry/src/flock.ts.orig	2026-12-12 10:18:00 UTC
+++ native/system/packages/entry/src/flock.ts
@@ -12,6 +12,10 @@ function loadBinding(): FlockBinding {
 function loadBinding(): FlockBinding {
   if (binding) return binding
   const { platform, arch } = process
+  if (platform === 'freebsd') {
+    binding = createRequire(import.meta.url)('../bin/system.node') as FlockBinding
+    return binding
+  }
   if (platform !== 'linux' && platform !== 'darwin') {
     throw Object.assign(new Error(`flock is not supported on ${platform}-${arch}`), {
       code: 'ERR_FLOCK_UNSUPPORTED_PLATFORM',
