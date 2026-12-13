--- packages/boot/app-boot/src/profile-resolution/resolver.ts.orig	2026-12-12 10:18:00 UTC
+++ packages/boot/app-boot/src/profile-resolution/resolver.ts
@@ -761,7 +761,9 @@ function internalModules(): InternalModules {
 
 function internalModules(): InternalModules {
   const require = createRequire(import.meta.url)
-  const addon = require('node-addon-require-builtin') as { requireBuiltin(moduleId: string): unknown }
+  const addon = process.execArgv.includes('--expose-internals')
+    ? { requireBuiltin: require }
+    : require('node-addon-require-builtin') as { requireBuiltin(moduleId: string): unknown }
   const esmModule = addon.requireBuiltin('internal/modules/esm/loader') as {
     getOrInitializeCascadedLoader(): ModuleLoaderV1 | ModuleLoaderV2
   }
