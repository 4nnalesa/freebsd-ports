--- dsh/node_modules/@deepseek-ai/dsh-ssh/src/schemas.ts.orig	1971-12-10 00:00:00 UTC
+++ dsh/node_modules/@deepseek-ai/dsh-ssh/src/schemas.ts
@@ -90,7 +90,7 @@ export const helloSchema = z.object({
 /** Connection handshake binds sockets and workspace to one helper process. */
 export const helloSchema = z.object({
   protocol: z.literal(SSH_PROTOCOL_VERSION), hash: z.string().regex(/^[0-9a-f]{64}$/),
-  kind: z.enum(['node-script', 'executable']), platform: z.enum(['linux', 'darwin']),
+  kind: z.enum(['node-script', 'executable']), platform: z.enum(['linux', 'darwin', 'freebsd']),
   nodeVersion: z.string(), executable: remotePath, root: remotePath, workspace: remotePath,
   bootstrapHash: z.string().regex(/^[0-9a-f]{64}$/).optional(),
 }).strict()
