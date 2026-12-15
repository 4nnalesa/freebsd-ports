--- dsh/node_modules/@deepseek-ai/dsh-app-boot/src/config-schema/collect.ts.orig	1971-12-10 00:00:00 UTC
+++ dsh/node_modules/@deepseek-ai/dsh-app-boot/src/config-schema/collect.ts
@@ -95,10 +95,13 @@ export async function collectConfigSchemas(
     if (loader === undefined) throw new Error('config schema dump requires the Node module loader used by profile resolution')
     const builtins: Record<string, unknown> = { group: Group, include: Include }
     const nativeCarriers = new Map<string, Promise<{ group: unknown; include: unknown }>>()
-    const carrier = async (plugin: unknown, baseUrl: string): Promise<'group' | 'include' | undefined> => {
+    const carrier = async (plugin: unknown, baseUrl: string, name: string): Promise<CollectedConfigEntry['tree']> => {
       if (plugin === Group) return 'group'
       if (plugin === Include) return 'include'
       if (!objectLike(plugin) || !Reflect.get(plugin, EntryGroup.key)) return undefined
+      // Only these shipped carriers have a known literal child layout.
+      if (name === '@deepseek-ai/dsh-cua/runtime-group') return 'group'
+      if (name === '@deepseek-ai/dsh-agent-preset') return 'preset'
       let resolved = nativeCarriers.get(baseUrl)
       if (resolved === undefined) {
         // Include may be bundled into app-boot; compare against the native packages resolved for this tree as well.
@@ -222,13 +225,16 @@ export async function collectConfigSchemas(
           report(path, error)
         }
         try {
-          const kind = await carrier(plugin, baseUrl)
+          const kind = await carrier(plugin, baseUrl, row.name)
           if (kind === undefined) continue
           entry.tree = kind
           // The Loader never initializes a disabled carrier unless group: true forces it, so a missing config declares no children.
           if (row.config === undefined && row.group !== true && (row.disabled === true || isJsExpr(row.disabled))) continue
           if (kind === 'group') await walk(entryList(row.config), baseUrl, `${path}/config`)
-          else await walkInclude(row.config, baseUrl, path)
+          else if (kind === 'preset') {
+            if (!record(row.config) || isJsExpr(row.config)) throw new Error('preset config must be a literal mapping')
+            await walk(entryList(row.config.plugins), baseUrl, `${path}/config/plugins`)
+          } else await walkInclude(row.config, baseUrl, path)
         } catch (error) {
           report(path, error)
         }
