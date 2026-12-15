PORTNAME=	deepseek-harness
DISTVERSION=	0.3.0-rc.2
PORTREVISION=	1
CATEGORIES=	misc
MASTER_SITES=	https://registry.npmjs.org/@deepseek-ai/dsh-cua-macos/-/:macos \
		https://registry.npmjs.org/@deepseek-ai/dsh-cua-windows/-/:windows
DISTFILES=	dsh-cua-macos-${DISTVERSION}.tgz:macos \
		dsh-cua-windows-${DISTVERSION}.tgz:windows
EXTRACT_ONLY=	${_DISTFILES:Ndsh-cua-*}

MAINTAINER=	4nnalesa@gmail.com
COMMENT=	Open-source agent harness built on Cordis plugin architecture
WWW=		https://github.com/deepseek-ai/deepseek-harness

LICENSE=	MIT
LICENSE_FILE=	${_DEPLOY}/LICENSE

ONLY_FOR_ARCHS=	aarch64 amd64
ONLY_FOR_ARCHS_REASON=	require-builtin needs an architecture-specific V8 backend

# sharp 0.35.5 ignores older libvips and looks for a bundled copy instead.
BUILD_DEPENDS=	esbuild:devel/esbuild \
		vips>=8.18.7:graphics/vips
LIB_DEPENDS=	libvips-cpp.so:graphics/vips
RUN_DEPENDS=	bash:shells/bash \
		rg:textproc/ripgrep

USES=		cmake:indirect gmake gnome nodejs:24,run npm:npm,build \
		pkgconfig python:build shebangfix
USE_GITHUB=	nodefault
# The 0.1.10 npm loader has no FreeBSD binary. Build its N-API v9 backend
# from the last public source release (0.1.9) with its own API headers.
GH_TUPLE=	deepseek-ai:dsh-node-addon-require-builtin:a58d3599a2e551d7d706d1ff796c9fd4bbaff63c:narb/native/require-builtin \
		nodejs:node-addon-api:v8.9.0:napi/native/require-builtin/node_modules/node-addon-api
USE_GNOME=	glib20
USE_RC_SUBR=	dsh_web

SHEBANG_LANG=	node
SHEBANG_FILES=	dsh/lib/bin.js

# Keep the CLI, subagents and SSH providers in files/packagejsons at DISTVERSION.
# Refresh the lock with npm install --package-lock-only --ignore-scripts.
# Omit Koffi's CPU-specific binaries and sharp's WASM fallback. Both addons
# are built below, so a single npm archive works on both architectures.
NPM_FETCH_FLAGS=	--omit=dev --omit=optional --no-bin-links

SUB_FILES=	pkg-message
SUB_LIST=	PNPM_VERSION=11.28.5

PLIST_FILES=	bin/dsh

_APP_DIR=	${PREFIX}/lib/node_modules/@deepseek-ai/dsh
_DEPLOY=	${WRKSRC}/dsh
_MODULES=	${_DEPLOY}/node_modules
_SCOPE=		${_MODULES}/@deepseek-ai
_NARB_SRC=	${WRKSRC}/native/require-builtin/packages/native
_NARB_DEST=	${_MODULES}/node-addon-require-builtin/build/napi/napi-v9-freebsd-${NPM_NODEJS_ARCH}
_NODE_GYP=	${LOCALBASE}/lib/node_modules/npm/node_modules/node-gyp/bin/node-gyp.js
_GYP_REBUILD=	${SETENV} -u MAKEFLAGS ${MAKE_ENV} MAKE=${GMAKE} \
		PYTHON=${PYTHON_CMD} npm_config_offline=true \
		node ${_NODE_GYP} rebuild --nodedir=${LOCALBASE} --jobs=${MAKE_JOBS_NUMBER}
_ESBUILD=	esbuild --bundle --platform=node --format=esm --target=node24 \
		--packages=external --outdir=lib

post-extract:
# Keep npm's hoisted peers private to the CLI, as in a global npm install.
	@${MV} ${WRKSRC}/node_modules/@deepseek-ai/dsh ${_DEPLOY}
	@${MV} ${WRKSRC}/node_modules ${_DEPLOY}/
	@${RM} ${_MODULES}/.package-lock.json
# npm skips these OS-specific packages. Schema dumps need their JS, not helpers.
.for provider in cua-macos cua-windows
	@${MKDIR} ${_SCOPE}/dsh-${provider}
	@${TAR} -xf ${DISTDIR}/dsh-${provider}-${DISTVERSION}.tgz \
		-C ${_SCOPE}/dsh-${provider} --strip-components 1 \
		package/package.json package/lib/index.js package/locale
.endfor

post-patch:
	@${SED} -i '' -e 's|%%LOCALBASE%%|${LOCALBASE}|g' \
		${_SCOPE}/dsh-util-ripgrep/src/index.ts \
		${_SCOPE}/dsh-terminal-bash/src/config.ts \
		${_SCOPE}/dsh-subagent-claude-code/src/run.ts \
		${_SCOPE}/dsh-subagent-codex/src/run.ts
# Do not raise the amd64 baseline to x86-64-v2.
	@${SED} -i '' -e '/-march=x86-64-v2/d' ${_MODULES}/koffi/cnoke.cjs

pre-build:
	@cd ${WRKSRC} && node -e 'for (const v of Object.values(require("./package.json").dependencies)) \
		if (v !== "${DISTVERSION}") throw Error("Update files/packagejsons")'
# Register the patched subagents as installation-owned bundles. Use misc/codex
# rather than the npm launcher, which has no FreeBSD backend.
	cd ${_DEPLOY} && ${SETENV} ${MAKE_ENV} npm pkg set --offline \
		dependencies.@deepseek-ai/dsh-subagent-claude-code=${DISTVERSION} \
		dependencies.@deepseek-ai/dsh-subagent-codex=${DISTVERSION}
	cd ${_SCOPE}/dsh-subagent-codex && ${SETENV} ${MAKE_ENV} npm pkg delete --offline \
		dependencies.@openai/codex
	@${RM} -r ${_MODULES}/@openai/codex

do-build:
# Rebundle only patched TypeScript sources. Leave the published web UI intact.
.for module in app-boot official-bundles subagent-claude-code subagent-codex terminal-bash util-ripgrep
	cd ${_SCOPE}/dsh-${module} && ${_ESBUILD} src/index.ts
.endfor
	@${RM} ${_SCOPE}/dsh-subprocess-local/lib/*.js ${_SCOPE}/dsh-ssh/lib/*.js
	cd ${_SCOPE}/dsh-subprocess-local && ${_ESBUILD} --splitting \
		src/index.ts src/output.ts runner=src/bin.ts
	cd ${_SCOPE}/dsh-ssh && ${_ESBUILD} --splitting \
		src/index.ts src/protocol.ts src/schemas.ts helper=src/helper-entry.ts
	@${FIND} ${_DEPLOY} -type f \( -name '*.orig' -o -name '*.map' \
		-o -name '*.tsbuildinfo' \) -delete
	@${FIND} ${_MODULES} -type d -name prebuilds -prune -exec ${RM} -r {} +
	@cd ${_MODULES} && ${RM} -r node-pty/third_party @mixmark-io/domino/test
# Upstream's host-only build skips FreeBSD. Build its POSIX flock addon directly.
	@${MKDIR} ${_SCOPE}/node-addon-system/bin
	${CC} ${CFLAGS} -std=c11 -fPIC -fvisibility=hidden -DNAPI_VERSION=8 \
		-I${LOCALBASE}/include/node -shared ${LDFLAGS} \
		-o ${_SCOPE}/node-addon-system/bin/system.node \
		${_SCOPE}/node-addon-system/src/flock.c
# Use the loader's local-build layout rather than publishing a platform package.
	cd ${_NARB_SRC} && ${_GYP_REBUILD} --narb_product=require-builtin --narb_backend=napi
	@${MKDIR} ${_NARB_DEST}
	@${CP} ${_NARB_SRC}/build/Release/require_builtin.node ${_NARB_DEST}
.for dir in node-pty sharp/src
	cd ${_MODULES}/${dir} && ${_GYP_REBUILD}
	@cd ${_MODULES}/${dir} && ${MV} build build-tmp && \
		${MKDIR} build/Release && ${MV} build-tmp/Release/*.node build/Release && \
		${RM} -r build-tmp
.endfor
# Remove native build inputs, not the JS loaders or the source shipped by dsh.
	@cd ${_MODULES} && ${RM} -r node-pty/binding.gyp node-pty/src \
		sharp/src/binding.gyp sharp/src/*.cc sharp/src/*.h
# Use Koffi's own builder without --prebuild.
	cd ${_MODULES}/koffi && ${SETENV} ${MAKE_ENV} \
		CMAKE_BUILD_PARALLEL_LEVEL=${MAKE_JOBS_NUMBER} \
		node cnoke.cjs -P . -D src/koffi --release
	@cd ${_MODULES}/koffi && ${RM} -r build/koffi/freebsd_${NPM_NODEJS_ARCH}/v* \
		cnoke.cjs lib/native src/koffi/CMakeLists.txt \
		src/koffi/src/abi src/koffi/src/*.cc src/koffi/src/*.hh \
		src/koffi/src/*.inc src/koffi/src/*.def src/koffi/src/trampolines.cjs \
		vendor

post-build:
	cd ${_DEPLOY} && ${SETENV} ${MAKE_ENV} node -e \
		"require('sharp'); require('koffi'); require('node-pty'); \
		require('./node_modules/@deepseek-ai/node-addon-system/bin/system.node'); \
		require('node-addon-require-builtin').requireBuiltin('internal/modules/esm/loader')"

do-install:
	@${MKDIR} ${STAGEDIR}${_APP_DIR}
	@cd ${_DEPLOY} && ${COPYTREE_SHARE} . ${STAGEDIR}${_APP_DIR} "! -path ./lib/bin.js"
	${INSTALL_SCRIPT} ${_DEPLOY}/lib/bin.js ${STAGEDIR}${_APP_DIR}/lib
	${RLN} ${STAGEDIR}${_APP_DIR}/lib/bin.js ${STAGEDIR}${PREFIX}/bin/dsh
# Give native addons executable mode so stage-qa checks their ELF dependencies.
	@${FIND} ${STAGEDIR}${_APP_DIR} -type f -name '*.node' \
		-exec ${STRIP_CMD} {} + -exec ${CHMOD} ${BINMODE} {} +

post-install:
	@${FIND} -s ${STAGEDIR}${_APP_DIR} -not -type d | \
		${SED} -e 's|^${STAGEDIR}${PREFIX}/||' >> ${TMPPLIST}
	@${FIND} -s ${STAGEDIR}${_APP_DIR} -type d -empty | \
		${SED} -e 's|^${STAGEDIR}${PREFIX}/|@dir |' >> ${TMPPLIST}

do-test:
	cd ${STAGEDIR}${_APP_DIR} && ${SETENV} ${TEST_ENV} \
		${LOCALBASE}/bin/node ${FILESDIR}/smoke.cjs \
		${LOCALBASE}/bin/bash ${STAGEDIR}${PREFIX}/bin/dsh

.include <bsd.port.mk>
