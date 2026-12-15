--- dsh/node_modules/@deepseek-ai/dsh-app-boot/src/config-schema/types.ts.orig	1971-12-10 00:00:00 UTC
+++ dsh/node_modules/@deepseek-ai/dsh-app-boot/src/config-schema/types.ts
@@ -41,6 +41,6 @@
   name?: string
   status: 'schema' | 'partial' | 'absent' | 'unsupported' | 'error'
   configRef?: string
-  /** Native Loader carrier, whose config is not interpolated as an ordinary plugin config. */
-  tree?: 'group' | 'include'
+  /** Loader carrier with a statically known child layout. */
+  tree?: 'group' | 'include' | 'preset'
 }
