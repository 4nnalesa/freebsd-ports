PORTNAME=	deepseek-harness
DISTVERSIONPREFIX=	dsh-v
DISTVERSION=	0.3.0-rc.2
CATEGORIES=	misc
MASTER_SITES=	# prefetched via USES=npm

MAINTAINER=	4nnalesa@gmail.com
COMMENT=	Open-source agent harness built on Cordis plugin architecture
WWW=		https://github.com/deepseek-ai/deepseek-harness

LICENSE=	MIT
LICENSE_FILE=	${WRKSRC}/LICENSE

ONLY_FOR_ARCHS=	amd64
ONLY_FOR_ARCHS_REASON=	Rolldown, oxc-resolver and lightningcss only ship FreeBSD x64 build tools

BUILD_DEPENDS=	npm${NODEJS_SUFFIX}>0:www/npm${NODEJS_SUFFIX}
LIB_DEPENDS=	libvips-cpp.so:graphics/vips
RUN_DEPENDS=	bash:shells/bash \
		rg:textproc/ripgrep

USES=		cmake:indirect gmake gnome nodejs:24,run npm:pnpm,build \
		pkgconfig python:build
USE_GITHUB=	yes
GH_ACCOUNT=	deepseek-ai
# The 0.1.10 npm loader has no FreeBSD binary. Build its N-API v9 backend
# from the last public source release (0.1.9) with its own API headers.
GH_TUPLE=	deepseek-ai:dsh-node-addon-require-builtin:a58d3599a2e551d7d706d1ff796c9fd4bbaff63c:narb/native/require-builtin \
		nodejs:node-addon-api:v8.9.0:napi/native/require-builtin/node_modules/node-addon-api
USE_GNOME=	glib20
USE_RC_SUBR=	dsh_web

# Do not derive the client dirty flag from the enclosing ports checkout.
MAKE_ENV+=	DSH_BUILD_CLIENT_PROFILE=local \
		DSH_CLIENT_COMMIT_HASH=3c8592f \
		GIT_CEILING_DIRECTORIES=${WRKDIR} \
		NODE_OPTIONS="--max-old-space-size=8192"

NPM_PREFETCH_ARCHS=	amd64
# Restore upstream patch names in the temporary pnpm fetch workspace.
NPM_CACHE_SETUP_CMD=	${SH} -c 'for f in patches/*__AT__*; do \
				${MV} "$$f" "$$(printf "%s" "$$f" | ${SED} "s/__AT__/@/g")" || exit 1; \
			done'

SUB_FILES=	dsh pkg-message
SUB_LIST=	PNPM_VERSION=${NPM_VER}

PLIST_FILES=	bin/dsh

OPTIONS_DEFINE=	CLAUDE CODEX

CLAUDE_DESC=	Install Claude Code for the optional Claude Code subagent
CODEX_DESC=	Install Codex for the optional Codex subagent

CLAUDE_RUN_DEPENDS=	${LOCALBASE}/bin/claude:misc/claude-code
CODEX_RUN_DEPENDS=	${LOCALBASE}/bin/codex:misc/codex

_APP_DIR=	${PREFIX}/lib/node_modules/${PORTNAME}
_DEPLOY=	${WRKDIR}/deploy
_MODULES=	${_DEPLOY}/node_modules
_NARB_SRC=	${WRKSRC}/native/require-builtin/packages/native
_NARB_DEST=	${_MODULES}/node-addon-require-builtin/build/napi/napi-v9-freebsd-x64
_NODE_GYP=	${LOCALBASE}/lib/node_modules/npm/node_modules/node-gyp/bin/node-gyp.js
_GYP_REBUILD=	${SETENV} -u MAKEFLAGS ${MAKE_ENV} CC="${CC}" CXX="${CXX}" \
		CFLAGS="${CFLAGS}" CXXFLAGS="${CXXFLAGS}" MAKE="${GMAKE}" \
		PYTHON="${PYTHON_CMD}" npm_config_offline=true \
		node ${_NODE_GYP} rebuild --nodedir=${LOCALBASE} --jobs=${MAKE_JOBS_NUMBER}

post-patch:
	@${SED} -i '' -e 's|%%LOCALBASE%%|${LOCALBASE}|g' \
		${WRKSRC}/packages/util/ripgrep/src/index.ts \
		${WRKSRC}/packages/terminal/terminal-bash/src/config.ts \
		${WRKSRC}/packages/subagent/subagent-claude-code/src/run.ts \
		${WRKSRC}/packages/subagent/subagent-codex/src/run.ts

do-build:
# The deployment-only dependency changes must not trigger another pnpm install.
	cd ${WRKSRC} && ${SETENV} ${MAKE_ENV} \
		pnpm --config.verify-deps-before-run=false run build:artifacts --stage-dsh-docs
	@${RM} -r ${_DEPLOY}
	cd ${WRKSRC} && ${SETENV} ${MAKE_ENV} \
		pnpm --filter @deepseek-ai/dsh --prod deploy \
			--offline --ignore-scripts --trust-lockfile \
			--config.inject-workspace-packages=true \
			--config.node-linker=hoisted \
			--store-dir ${WRKDIR}/node-modules-cache/${NPM_MODULE_CACHE} \
			${_DEPLOY}
# Use the published CLI manifest: deploy writes absolute file: references,
# while workspace: dependencies make the plugin manager expect a source checkout.
	cd ${WRKSRC}/apps/cli && ${SETENV} ${MAKE_ENV} pnpm pack --out ${WRKDIR}/cli.tgz
	@${TAR} -xOf ${WRKDIR}/cli.tgz package/package.json > ${_DEPLOY}/package.json
	@${CP} ${WRKSRC}/LICENSE ${_DEPLOY}/
# Schema dumps import disabled providers too. Ship their JS definitions, not native helpers.
.for provider in cua-macos cua-windows
	@${MKDIR} ${_MODULES}/@deepseek-ai/dsh-${provider}/lib
	@cd ${WRKSRC}/packages/computer-use/${provider} && \
		${COPYTREE_SHARE} "package.json lib/index.js locale" ${_MODULES}/@deepseek-ai/dsh-${provider}
.endfor
	@${PYTHON_CMD} ${FILESDIR}/complete-deploy.py ${WRKSRC} ${_DEPLOY}
	@${RM} -r ${_DEPLOY}/pnpm-*.yaml ${_MODULES}/.modules.yaml ${_MODULES}/.pnpm*
	@${FIND} ${_DEPLOY} -type f \( -name '*.tsbuildinfo' -o -name '*.map' \) -delete
	@${FIND} ${_MODULES} -type d -name prebuilds -prune -exec ${RM} -r {} +
	@${RM} -r ${_MODULES}/node-pty/third_party ${_MODULES}/@koromix/koffi-freebsd-x64 \
		${_MODULES}/@mixmark-io/domino/test
# Rolldown includes the absolute CSS module IDs in devtools region comments.
	@${SED} -i '' -e 's|${WRKSRC}/||g' \
		${_MODULES}/@deepseek-ai/dsh-experimental-inspector/lib/devtools/chunks/*.js
# Upstream's host-only build skips FreeBSD. Build its POSIX flock addon directly.
	@${MKDIR} ${_MODULES}/@deepseek-ai/node-addon-system/bin
	${CC} ${CFLAGS} -std=c11 -fPIC -fvisibility=hidden -DNAPI_VERSION=8 \
		-I${LOCALBASE}/include/node -shared ${LDFLAGS} \
		-o ${_MODULES}/@deepseek-ai/node-addon-system/bin/system.node \
		${WRKSRC}/native/system/packages/entry/src/flock.c
# Use the loader's local-build layout rather than publishing a platform package.
	cd ${_NARB_SRC} && ${_GYP_REBUILD} --narb_product=require-builtin --narb_backend=napi
	@${MKDIR} ${_NARB_DEST}
	@${CP} ${_NARB_SRC}/build/Release/require_builtin.node ${_NARB_DEST}
	@${PATCH} -s -d ${_MODULES}/node-pty -p0 < ${FILESDIR}/extra-patch-node-pty
.for dir in node-pty sharp/src
	cd ${_MODULES}/${dir} && ${_GYP_REBUILD}
	@cd ${_MODULES}/${dir} && ${MV} build build-tmp && \
		${MKDIR} build/Release && ${MV} build-tmp/Release/*.node build/Release && \
		${RM} -r build-tmp
.endfor
# Remove native build inputs, not the JS loaders or the source shipped by dsh.
	@cd ${_MODULES} && ${RM} -r node-pty/binding.gyp node-pty/src \
		sharp/src/binding.gyp sharp/src/*.cc sharp/src/*.h
# Use Koffi's own builder, without --prebuild or the x86-64-v2 baseline.
	@${REINPLACE_CMD} -e '/-march=x86-64-v2/d' ${_MODULES}/koffi/cnoke.cjs
	cd ${_MODULES}/koffi && ${SETENV} ${MAKE_ENV} \
		CC="${CC}" CXX="${CXX}" CFLAGS="${CFLAGS}" CXXFLAGS="${CXXFLAGS}" \
		CMAKE_BUILD_PARALLEL_LEVEL=${MAKE_JOBS_NUMBER} \
		node cnoke.cjs -P . -D src/koffi --release
	@cd ${_MODULES}/koffi && ${RM} -r build/koffi/freebsd_x64/v* \
		cnoke.cjs cnoke.cjs.bak lib/native src/koffi/CMakeLists.txt \
		src/koffi/src/abi src/koffi/src/*.cc src/koffi/src/*.hh \
		src/koffi/src/*.inc src/koffi/src/*.def src/koffi/src/trampolines.cjs \
		vendor
	cd ${_DEPLOY} && ${SETENV} ${MAKE_ENV} node -e \
		"require('sharp'); require('koffi'); require('node-pty'); \
		require('./node_modules/@deepseek-ai/node-addon-system/bin/system.node'); \
		require('node-addon-require-builtin').requireBuiltin('internal/modules/esm/loader')"

do-install:
	@${MKDIR} ${STAGEDIR}${_APP_DIR}
	@cd ${_DEPLOY} && ${COPYTREE_SHARE} . ${STAGEDIR}${_APP_DIR}
	${INSTALL_SCRIPT} ${WRKDIR}/dsh ${STAGEDIR}${PREFIX}/bin/dsh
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
		${LOCALBASE}/bin/bash

.include <bsd.port.mk>
