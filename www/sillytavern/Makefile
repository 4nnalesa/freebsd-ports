PORTNAME=	sillytavern
DISTVERSION=	1.19.1
PORTREVISION=	1
CATEGORIES=	www

MAINTAINER=	4nnalesa@gmail.com
COMMENT=	Web frontend for chatting with LLM APIs
WWW=		https://github.com/SillyTavern/SillyTavern

LICENSE=	AGPLv3
LICENSE_FILE=	${WRKSRC}/LICENSE

FETCH_DEPENDS=	jq:textproc/jq \
		${LOCALBASE}/share/certs/ca-root-nss.crt:security/ca_root_nss

USES=		nodejs:24,run npm:npm,fetch shebangfix
USE_RC_SUBR=	${PORTNAME}

SHEBANG_LANG=	node
SHEBANG_FILES=	src/server-global.js

NO_ARCH=	yes
NO_BUILD=	yes
WRKSRC_SUBDIR=	node_modules/${PORTNAME}

USERS=		${PORTNAME}
GROUPS=		${PORTNAME}

APPDIR=		${PREFIX}/lib/node_modules/${PORTNAME}
DBDIR=		/var/db/${PORTNAME}
SUB_FILES=	pkg-message
SUB_LIST=	APPDIR=${APPDIR} \
		DBDIR=${DBDIR} \
		GROUPS=${GROUPS} \
		USERS=${USERS}
PLIST_SUB:=	${SUB_LIST}

FETCH_SCRIPT=	${PORTSDIR}/Tools/scripts/npmjs-fetch-with-dependencies.sh

do-fetch:
	@if ! [ -f ${DISTDIR}/${DISTNAME}${EXTRACT_SUFX} ]; then \
		${SETENV} TMPDIR=${WRKDIR} LOCALBASE=${LOCALBASE} ${FETCH_SCRIPT} \
			${PORTNAME} ${DISTVERSION} \
			${FILESDIR}/package-lock.json \
			${DISTDIR}/${DISTNAME}${EXTRACT_SUFX}; \
	fi

pre-install:
	@${RM} -r ${WRKSRC}/src/electron \
		${WRKSRC}/public/scripts/extensions/third-party
	@${FIND} ${WRKSRC}/node_modules -type d \
		\( -name .bin -o -name coverage -o -name test -o -name tests \) \
		-prune -exec ${RM} -r {} +

do-install:
	@${MKDIR} ${STAGEDIR}${APPDIR}/backups ${STAGEDIR}${ETCDIR} \
		${STAGEDIR}${DBDIR} ${STAGEDIR}/var/run/${PORTNAME}
	cd ${WRKSRC} && ${COPYTREE_SHARE} \
		"default node_modules public src package.json plugins.js recover.js server.js webpack.config.js" \
		${STAGEDIR}${APPDIR} "! -regex .*[.]orig ! -name .gitkeep ! -path ${SHEBANG_FILES}"
	${INSTALL_SCRIPT} ${WRKSRC}/${SHEBANG_FILES} ${STAGEDIR}${APPDIR}/src
	${RLN} ${STAGEDIR}${APPDIR}/${SHEBANG_FILES} ${STAGEDIR}${PREFIX}/bin/${PORTNAME}
# Only the system service needs a headless default.
	${SED} -e '/^browserLaunch:/,/^[^[:space:]]/ s/^  enabled: true/  enabled: false/' \
		${WRKSRC}/default/config.yaml > ${STAGEDIR}${ETCDIR}/config.yaml.sample

post-install:
	@${FIND} -s ${STAGEDIR}${APPDIR} -not -type d | \
		${SED} -e 's|^${STAGEDIR}${PREFIX}/||' >> ${TMPPLIST}

.include <bsd.port.mk>
