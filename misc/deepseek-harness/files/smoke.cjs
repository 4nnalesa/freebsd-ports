// Offline smoke tests against the staged deployment, not the build workspace.
const assert = require('node:assert/strict');
const { execFileSync, spawn, spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const { once } = require('node:events');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const { tmpdir } = require('node:os');
const { dirname, resolve, join } = require('node:path');
const { test } = require('node:test');
const load = createRequire(resolve('package.json'));
const home = fs.mkdtempSync(join(tmpdir(), 'dsh-test-'));
process.env.HOME = process.env.DSH_HOME = home;
process.env.DSH_TELEMETRY_DISABLED = '1';
process.on('exit', () => fs.rmSync(home, { recursive: true, force: true }));

test('CLI version', () => {
  const version = execFileSync(process.argv[3], ['--version']);
  assert.equal(version.toString().trim(), load('./package.json').version);
});

test('official bundles see a released CLI, not a workspace checkout', () => {
  const { dependencies, devDependencies, version } = load('./package.json');
  for (const group of [dependencies, devDependencies ?? {}]) {
    for (const [name, spec] of Object.entries(group))
      assert.doesNotMatch(spec, /^(workspace|file|link):/, name);
  }
  assert.equal(dependencies['@deepseek-ai/dsh-hmr'], version);
  assert.equal(dependencies['@deepseek-ai/cordis'],
    '~' + load('./node_modules/@deepseek-ai/cordis/package.json').version);
});

test('shipped optional bundles compose without installing profile packages', () => {
  const { initProfile, loadProfileDirectory, composeEntries } = load('@deepseek-ai/dsh-app-boot');
  const { OPTIONAL_BUNDLES, PROFILE_TEMPLATES } = load('@deepseek-ai/dsh-official-bundles');
  const dir = join(home, 'profiles', 'optional');
  initProfile(dir, [...PROFILE_TEMPLATES.web.bundles, ...OPTIONAL_BUNDLES]);
  const profile = loadProfileDirectory('dsh', dir, resolve('package.json'));
  assert.deepEqual(profile.skippedBundles, []);
  const entries = composeEntries(profile.layers.map(layer => layer.patches));
  for (const name of OPTIONAL_BUNDLES)
    assert.ok(Object.hasOwn(load('./package.json').dependencies, name), name);
  for (const id of ['subagent-codex', 'subagent-claude-code']) {
    assert.ok(OPTIONAL_BUNDLES.includes('@deepseek-ai/dsh-' + id));
    assert.ok(entries.some(row => row.id === id));
    assert.ok(entries.some(row => row.id === 'tool-' + id));
  }
  assert.ok(fs.existsSync('docs/upgrade-guide/README.md'));

  // Chat must not inherit tools registered by newly enabled plugins (rc.3).
  const chat = entries.find(row => row.id === 'preset-chat');
  const registry = chat.config.plugins.find(row => row.id === 'tool-registry-native');
  let root;
  load(registry.name).apply({ tools: { setRoot(r) { root = r; } } }, registry.config);
  for (const name of ['web_fetch', 'web_search', 'extra']) {
    root.register({ name, description: name, parameters: { type: 'object' }, execute() {},
      output: { schema: { type: 'object' }, render() {} } });
  }
  assert.deepEqual(root.getAll().map(t => t.name).sort(), ['web_fetch', 'web_search']);
  assert.equal(root.get('extra'), undefined);
});

for (const [name, command] of [['codex', 'codex'], ['claude-code', 'claude']]) {
  test(`${name} delegates to the native CLI`, async () => {
    // Stop at the managed spawn boundary: no installed CLI or credentials needed.
    let provider, argv;
    load('@deepseek-ai/dsh-subagent-' + name).apply({
      subagents: { registerProvider(p) { provider = p; } },
      subprocess: { spawn(spec) { argv = spec.argv; throw new Error('offline probe'); } },
      logger: { warn() {} },
    }, { env: {}, disposeGraceMs: 3000 });
    await assert.rejects(provider.start({
      cwd: home, signal: AbortSignal.timeout(5000), prompt: [{ type: 'text', text: 'test' }],
    }));
    assert.equal(argv[0], join(dirname(process.argv[2]), command));
    if (name === 'codex') assert.deepEqual(argv.slice(1), ['app-server', '--stdio']);
    else assert.equal(argv[argv.indexOf('--permission-mode') + 1], 'dontAsk');
  });
}

test('schema export collects preset and Computer Use declarations without activation', () => {
  const { Ajv2020 } = load('ajv/dist/2020.js');
  const { parseEntryYaml } = load('@deepseek-ai/cordis-plugin-include');
  for (const profile of ['web', 'sdk-preset', 'cua-mcp']) {
    const args = ['lib/bin.js', '--profile', profile];
    const options = { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024, timeout: 120000 };
    const dump = spawnSync(process.execPath, [...args, '--dump-config-schema'], options);
    assert.ifError(dump.error);
    const schema = JSON.parse(dump.stdout);
    const { entries, diagnostics, complete } = schema['x-cordis'];
    assert.deepEqual(diagnostics.filter(d => d.level === 'error'), [], dump.stderr);
    // Partial projections (e.g. transform callbacks) legitimately exit 1.
    assert.equal(dump.status, complete ? 0 : 1);
    const presets = entries.filter(e => e.tree === 'preset');
    assert.equal(presets.length, profile === 'cua-mcp' ? 1 : 5);
    if (profile !== 'cua-mcp') {
      for (const preset of presets)
        assert.ok(entries.some(e => e.path.startsWith(preset.path + '/config/plugins/')), preset.id);
    }
    if (profile === 'web') {
      const group = entries.find(e => e.id === 'cua-runtime');
      assert.equal(group.configRef, '#/$defs/entryList');
      for (const id of ['cua-macos', 'cua-windows'])
        assert.ok(entries.some(e => e.id === id && e.path.startsWith(group.path + '/config/')), id);
      const validate = new Ajv2020({ strict: false, validateFormats: false }).compile(schema);
      const config = parseEntryYaml(execFileSync(process.execPath, [...args, '--dump-config'], options));
      assert.ok(validate(config), JSON.stringify(validate.errors));
      const preset = config.find(row => row.id === 'preset-standard');
      const persona = preset.config.plugins.find(row => row.id === 'persona');
      persona.config.prefix = 42;
      assert.equal(validate([preset]), false);
    }
  }
});

test('native profile resolution without --expose-internals', () => {
  const { getBindingInfo, requireBuiltin } = load('node-addon-require-builtin');
  assert.equal(getBindingInfo().bindingSource, 'local-build');
  assert.equal(getBindingInfo().platformPackageSuffix, `freebsd-${process.arch}`);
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

test('Bash executes without a description but still asks the model for one', async t => {
  const { Context } = load('@deepseek-ai/cordis');
  const ctx = new Context();
  const subprocess = await ctx.plugin(load('@deepseek-ai/dsh-subprocess-local').default);
  const shell = await ctx.plugin(load('@deepseek-ai/dsh-bash-local').default, { cwd: home });
  t.after(async () => { await shell.dispose(); await subprocess.dispose(); });
  let tool;
  load('@deepseek-ai/dsh-tool-bash').apply({
    shell: ctx.shell, shellEnv: { collect: () => ({}) }, inject() {},
    systemPrompt: { getSectionOrder: () => 1, section() {} },
    tools: { register(def) { tool = def; } },
  }, { enableRunInBackground: false });
  assert.ok(tool.parameters.required.includes('description'));
  const exec = { signal: AbortSignal.timeout(15000) };
  const result = await tool.execute({ command: 'printf ok' }, exec);
  assert.equal(result.exitCode, 0);
  assert.equal(result.stdout.text, 'ok');
  await assert.rejects(tool.execute({ command: 'true', description: ' ' }, exec), /invalid description/);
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
