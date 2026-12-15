--- dsh/node_modules/@deepseek-ai/dsh-subprocess-local/src/process-inspector.ts.orig	1971-12-10 00:00:00 UTC
+++ dsh/node_modules/@deepseek-ai/dsh-subprocess-local/src/process-inspector.ts
@@ -515,7 +515,7 @@ function macProcessTable(internals: ProcessInspectorIn
   return { rows, complete }
 }
 
-class MacProcessInspector extends PosixProcessInspector {
+abstract class BsdProcessInspector extends PosixProcessInspector {
   foregroundPgid(shellPid: number): number | undefined {
     try {
       const value = Number(this.internals.exec('/bin/ps', ['-o', 'tpgid=', '-p', String(shellPid)]).trim())
@@ -529,7 +529,46 @@ class MacProcessInspector extends PosixProcessInspecto
     return false
   }
 
+}
+
+class FreeBSDProcessInspector extends BsdProcessInspector {
+  // FreeBSD ps treats everything after '=' as a header, including commas.
+  private inspect(selection: string[]): ProcessSnapshot {
+    const output = this.internals.exec('/bin/ps', [
+      ...selection, '-o', 'pid=', '-o', 'ppid=', '-o', 'sid=', '-o', 'state=', '-o', 'lstart=',
+    ])
+    const rows: ProcessRow[] = []
+    let complete = true
+    for (const line of output.split('\n')) {
+      if (!line.trim()) continue
+      const match = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(\S)\S*\s+(.+?)\s*$/.exec(line)
+      if (!match?.[5]) {
+        complete = false
+        continue
+      }
+      rows.push({
+        pid: Number(match[1]), parentPid: Number(match[2]), session: Number(match[3]),
+        state: match[4], started: match[5],
+      })
+    }
+    return new PosixProcessSnapshot(rows, complete)
+  }
+
+  snapshot(): ProcessSnapshot {
+    return this.inspect(['-ax'])
+  }
+
   isAlive(identity: ProcessIdentity): boolean {
+    try {
+      return this.inspect(['-p', String(identity.pid)]).alive(identity)
+    } catch (_missingProcess) {
+      return false
+    }
+  }
+}
+
+class MacProcessInspector extends BsdProcessInspector {
+  isAlive(identity: ProcessIdentity): boolean {
     return macProcessTable(this.internals).rows
       .some(entry => entry.pid === identity.pid && entry.started === identity.started)
   }
@@ -554,6 +593,7 @@ export function createProcessInspector(
   internals: ProcessInspectorInternals = DEFAULT_INTERNALS,
 ): ProcessInspector {
   if (platform === 'linux') return new LinuxProcessInspector(arch, internals)
+  if (platform === 'freebsd') return new FreeBSDProcessInspector(internals)
   if (platform === 'darwin') return new MacProcessInspector(internals)
   if (platform === 'win32') return createWindowsProcessInspector()
   throw new Error(`subprocess-local: terminal inspection is unsupported on platform ${platform}`)
