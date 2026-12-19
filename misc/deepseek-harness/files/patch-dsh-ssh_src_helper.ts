--- dsh/node_modules/@deepseek-ai/dsh-ssh/src/helper.ts.orig	1971-12-10 00:00:00 UTC
+++ dsh/node_modules/@deepseek-ai/dsh-ssh/src/helper.ts
@@ -18,4 +18,4 @@
 import { SshRpcPeer, RemoteOperationError, SSH_MAX_PROCESS_HANDLES, SSH_MAX_TEXT_STREAMS, SSH_PROTOCOL_VERSION } from './protocol.ts'
 import { RemoteProcesses } from './helper-processes.ts'
 import { MAX_BYTE_WRITE_BYTES, hunkSchema, moveOptionsSchema, versionGuardSchema, editSchema, environmentSchema, intentSchema, policySchema, processIdSchema, remotePath, targetSchema, textStreamIdSchema } from './schemas.ts'
-import type { SshTextStreamId } from './schemas.ts'
+import { helloSchema, type SshTextStreamId } from './schemas.ts'
@@ -56,7 +56,7 @@ export async function runSshHelper(transport: HelperTr
  * @param transport - private process streams, entry identity, and cancellation.
  */
 export async function runSshHelper(transport: HelperTransport): Promise<void> {
-  if (process.platform !== 'linux' && process.platform !== 'darwin') throw new Error('SSH helper requires a POSIX host')
+  if (!helloSchema.shape.platform.safeParse(process.platform).success) throw new Error('SSH helper requires a POSIX host')
   transport.signal.throwIfAborted()
   const runtime = await services()
   const { ctx } = runtime
