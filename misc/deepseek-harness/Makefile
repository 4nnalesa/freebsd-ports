PORTNAME=	deepseek-harness
DISTVERSIONPREFIX=	dsh-v
DISTVERSION=	0.3.0-rc.1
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

USES=		cmake:indirect gmake gnome nodejs:24,env npm:pnpm,build,run \
		pkgconfig python:build
USE_GITHUB=	yes
GH_ACCOUNT=	deepseek-ai
USE_GNOME=	glib20
USE_RC_SUBR=	dsh_web

MAKE_ENV+=	DSH_BUILD_CLIENT_PROFILE=local \
		DSH_CLIENT_COMMIT_HASH=bb6cdc3 \
		NODE_OPTIONS="--max-old-space-size=8192"

NPM_PREFETCH_ARCHS=	amd64
# Restore upstream patch names in the temporary pnpm fetch workspace.
NPM_CACHE_SETUP_CMD=	${SH} -c 'for f in patches/*__AT__*; do \
				${MV} "$$f" "$$(printf "%s" "$$f" | ${SED} "s/__AT__/@/g")" || exit 1; \
			done'

SUB_FILES=	dsh pkg-message

PLIST_FILES=	bin/dsh

_APP_DIR=	${PREFIX}/lib/node_modules/${PORTNAME}
_DEPLOY=	${WRKDIR}/deploy
_MODULES=	${_DEPLOY}/node_modules
_NODE_GYP=	${LOCALBASE}/lib/node_modules/npm/node_modules/node-gyp/bin/node-gyp.js

post-patch:
	@${REINPLACE_CMD} -e 's|%%LOCALBASE%%|${LOCALBASE}|g' \
		${WRKSRC}/packages/util/ripgrep/src/index.ts \
		${WRKSRC}/packages/terminal/terminal-bash/src/config.ts
	@${RM} ${WRKSRC}/packages/util/ripgrep/src/index.ts.bak \
		${WRKSRC}/packages/terminal/terminal-bash/src/config.ts.bak

do-build:
	cd ${WRKSRC} && ${SETENV} ${MAKE_ENV} pnpm run build:artifacts
	@${RM} -r ${_DEPLOY}
	cd ${WRKSRC} && ${SETENV} ${MAKE_ENV} \
		pnpm --filter @deepseek-ai/dsh --prod deploy \
			--offline --ignore-scripts --trust-lockfile \
			--config.inject-workspace-packages=true \
			--config.node-linker=hoisted \
			--store-dir ${WRKDIR}/node-modules-cache/${NPM_MODULE_CACHE} \
			${_DEPLOY}
# Deploy writes absolute file: references into the CLI manifest and pnpm state.
	@${CP} ${WRKSRC}/apps/cli/package.json ${_DEPLOY}/package.json
	@${PYTHON_CMD} ${FILESDIR}/complete-deploy.py ${WRKSRC} ${_DEPLOY}
	@${RM} -r ${_DEPLOY}/pnpm-*.yaml ${_MODULES}/.modules.yaml ${_MODULES}/.pnpm*
	@${FIND} ${_MODULES} -name '*.tsbuildinfo' -delete
	@${FIND} ${_MODULES} -type d -name prebuilds -prune -exec ${RM} -r {} +
	@${RM} -r ${_MODULES}/node-pty/third_party ${_MODULES}/@koromix/koffi-freebsd-x64
# Rolldown includes the absolute CSS module IDs in devtools region comments.
	@${SED} -i '' -e 's|${WRKSRC}/||g' \
		${_MODULES}/@deepseek-ai/dsh-experimental-inspector/lib/devtools/chunks/*.js
# Upstream's host-only build skips FreeBSD. Build its POSIX flock addon directly.
	@${MKDIR} ${_MODULES}/@deepseek-ai/node-addon-system/bin
	${CC} ${CFLAGS} -std=c11 -fPIC -fvisibility=hidden -DNAPI_VERSION=8 \
		-I${LOCALBASE}/include/node -shared ${LDFLAGS} \
		-o ${_MODULES}/@deepseek-ai/node-addon-system/bin/system.node \
		${WRKSRC}/native/system/packages/entry/src/flock.c
	@${PATCH} -s -d ${_MODULES}/node-pty -p0 < ${FILESDIR}/extra-patch-node-pty
.for dir in node-pty sharp/src
	cd ${_MODULES}/${dir} && ${SETENV} ${MAKE_ENV} \
		CC="${CC}" CXX="${CXX}" CFLAGS="${CFLAGS}" CXXFLAGS="${CXXFLAGS}" \
		MAKE="${GMAKE}" PYTHON="${PYTHON_CMD}" npm_config_offline=true \
		node ${_NODE_GYP} rebuild --nodedir=${LOCALBASE} --jobs=${MAKE_JOBS_NUMBER}
	@cd ${_MODULES}/${dir} && ${MV} build build-tmp && \
		${MKDIR} build/Release && ${MV} build-tmp/Release/*.node build/Release && \
		${RM} -r build-tmp
.endfor
	@${RM} ${_MODULES}/node-pty/src/unix/pty.cc.orig
# Use Koffi's own builder, without --prebuild or the x86-64-v2 baseline.
	@${REINPLACE_CMD} -e '/-march=x86-64-v2/d' ${_MODULES}/koffi/cnoke.cjs
	cd ${_MODULES}/koffi && ${SETENV} ${MAKE_ENV} \
		CC="${CC}" CXX="${CXX}" CFLAGS="${CFLAGS}" CXXFLAGS="${CXXFLAGS}" \
		CMAKE_BUILD_PARALLEL_LEVEL=${MAKE_JOBS_NUMBER} \
		node cnoke.cjs -P . -D src/koffi --release
	@${RM} -r ${_MODULES}/koffi/build/koffi/freebsd_x64/v* ${_MODULES}/koffi/cnoke.cjs.bak
	cd ${_DEPLOY} && ${SETENV} ${MAKE_ENV} node -e \
		"require('sharp'); require('koffi'); require('node-pty'); \
		require('./node_modules/@deepseek-ai/node-addon-system/bin/system.node')"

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

.include <bsd.port.mk>
