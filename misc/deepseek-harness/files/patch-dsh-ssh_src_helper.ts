--- dsh/node_modules/@deepseek-ai/dsh-ssh/src/helper.ts.orig	1971-12-10 00:00:00 UTC
+++ dsh/node_modules/@deepseek-ai/dsh-ssh/src/helper.ts
@@ -56,7 +56,7 @@ export async function runSshHelper(transport: HelperTr
  * @param transport - private process streams, entry identity, and cancellation.
  */
 export async function runSshHelper(transport: HelperTransport): Promise<void> {
-  if (process.platform !== 'linux' && process.platform !== 'darwin') throw new Error('SSH helper requires a POSIX host')
+  if (process.platform !== 'linux' && process.platform !== 'darwin' && process.platform !== 'freebsd') throw new Error('SSH helper requires a POSIX host')
   transport.signal.throwIfAborted()
   const runtime = await services()
   const { ctx } = runtime
