--- dsh/node_modules/@deepseek-ai/dsh-ssh/src/index.ts.orig	1971-12-10 00:00:00 UTC
+++ dsh/node_modules/@deepseek-ai/dsh-ssh/src/index.ts
@@ -87,7 +87,7 @@ export class SshConnection extends Service {
 
   constructor(ctx: Context, config: Config) {
     super(ctx, 'ssh')
-    if (process.platform !== 'linux' && process.platform !== 'darwin') throw new Error('SSH runtime requires a POSIX client')
+    if (process.platform !== 'linux' && process.platform !== 'darwin' && process.platform !== 'freebsd') throw new Error('SSH runtime requires a POSIX client')
     this.config = z.object({
       host: z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9_.@-]*$/),
       launch: z.discriminatedUnion('kind', [
