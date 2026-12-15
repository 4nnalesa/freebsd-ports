--- dsh/node_modules/@deepseek-ai/dsh-app-boot/src/config-schema/document.ts.orig	1971-12-10 00:00:00 UTC
+++ dsh/node_modules/@deepseek-ai/dsh-app-boot/src/config-schema/document.ts
@@ -78,13 +78,17 @@
   for (const entry of collected) {
     const { native, ...output } = entry
-    if (entry.tree) output.configRef = entry.tree === 'group' ? '#/$defs/entryList' : '#/$defs/includeConfig'
+    if (entry.tree === 'group') output.configRef = '#/$defs/entryList'
+    else if (entry.tree === 'include') output.configRef = '#/$defs/includeConfig'
     else if (native) {
       let projection = projections.get(native)
       if (projection === undefined) {
         const name = `config${projections.size}`
         try {
           const result = project(native, name)
-          definitions[name] = result.schema
+          // Preserve the preset's own Config and constrain its otherwise opaque plugins array.
+          definitions[name] = entry.tree === 'preset'
+            ? { type: 'object', properties: { plugins: ref('entryList') }, allOf: [result.schema] }
+            : result.schema
           Object.assign(definitions, result.definitions)
           projection = { reference: `#/$defs/${name}`, required: result.acceptsMissing === false, limitations: result.limitations }
           projections.set(native, projection)
