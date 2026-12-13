// Offline smoke tests against the staged deployment, not the build workspace.
const assert = require('node:assert/strict');
const { execFileSync, spawn } = require('node:child_process');
const { createHash } = require('node:crypto');
const { once } = require('node:events');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const { tmpdir } = require('node:os');
const { resolve, join } = require('node:path');
const { test } = require('node:test');
const load = createRequire(resolve('package.json'));
const home = fs.mkdtempSync(join(tmpdir(), 'dsh-test-'));
process.env.HOME = process.env.DSH_HOME = home;
process.env.DSH_TELEMETRY_DISABLED = '1';
process.on('exit', () => fs.rmSync(home, { recursive: true, force: true }));

test('CLI version', () => {
  const version = execFileSync(process.execPath, ['lib/bin.js', '--version']);
  assert.equal(version.toString().trim(), load('./package.json').version);
});

test('native profile resolution without --expose-internals', () => {
  const { getBindingInfo, requireBuiltin } = load('node-addon-require-builtin');
  assert.equal(getBindingInfo().bindingSource, 'local-build');
  assert.equal(getBindingInfo().platformPackageSuffix, 'freebsd-x64');
  const esm = requireBuiltin('internal/modules/esm/loader').getOrInitializeCascadedLoader();
  assert.equal(typeof esm.resolveSync, 'function');
  assert.equal(typeof requireBuiltin('internal/modules/esm/resolve').defaultResolve, 'function');
  assert.ok(requireBuiltin('internal/modules/esm/utils').getDefaultConditions().includes('import'));
  assert.equal(typeof requireBuiltin('internal/modules/cjs/loader').Module._resolveFilename, 'function');
  assert.ok(requireBuiltin('internal/modules/helpers').getCjsConditions().has('require'));
});

test('native sharp and Koffi', async () => {
  const sharp = load('sharp');
  const png = await sharp({ create: { width: 4, height: 4, channels: 3, background: 'red' } })
    .resize(2, 2).png().toBuffer();
  assert.equal((await sharp(png).metadata()).width, 2);
  assert.equal(load('koffi').load(null).func('int getpid(void)')(), process.pid);
});

test('flock rejects a second writer', async t => {
  const { tryLockExclusive } = load('@deepseek-ai/node-addon-system/flock');
  const open = () => fs.openSync(join(home, 'lock'), 'a');
  const a = open(), b = open();
  t.after(() => { fs.closeSync(a); fs.closeSync(b); });
  await tryLockExclusive(a);
  await assert.rejects(tryLockExclusive(b), e => ['EAGAIN', 'EWOULDBLOCK'].includes(e.code));
});

test('Bash on a pseudo-terminal', { timeout: 10000 }, async t => {
  const child = load('node-pty').spawn(process.argv[2], ['--noprofile', '--norc', '-c', 'test -t 1']);
  t.signal.addEventListener('abort', () => child.kill());
  assert.equal((await new Promise(done => child.onExit(done))).exitCode, 0);
});

test('SSH provider and helper handshake over local pipes', async () => {
  const { SshRpcPeer, SSH_PROTOCOL_VERSION } = load('@deepseek-ai/dsh-ssh/protocol');
  const { helloSchema } = load('@deepseek-ai/dsh-ssh/schemas');
  const { z } = load('zod');
  for (const name of ['ssh', 'fs-ssh', 'subprocess-ssh', 'sandbox-ssh'])
    load('@deepseek-ai/dsh-' + name);
  const helper = load.resolve('@deepseek-ai/dsh-ssh/helper');
  const child = spawn(process.execPath, ['--disable-sigusr1', helper], {
    cwd: home, stdio: ['pipe', 'pipe', 'inherit'], timeout: 15000,
  });
  const closed = once(child, 'close');
  const peer = new SshRpcPeer(child.stdout, child.stdin, 1024 * 1024, 8);
  try {
    const hello = await peer.request('hello', {
      protocol: SSH_PROTOCOL_VERSION, workspace: home, leaseMs: 10000,
    }, helloSchema, AbortSignal.timeout(10000));
    assert.equal(hello.platform, 'freebsd');
    assert.equal(hello.hash, createHash('sha256').update(fs.readFileSync(helper)).digest('hex'));
    const terminal = await peer.request('terminal.environment', {}, z.object({ platform: z.string() }));
    assert.equal(terminal.platform, 'posix');
    await peer.request('close', {}, z.null());
  } finally {
    child.stdin.end();
    peer.close();
  }
  assert.equal((await closed)[0], 0);
});
