PORTNAME=	sillytavern
DISTVERSION=	1.19.1
PORTREVISION=	1
CATEGORIES=	www

MAINTAINER=	4nnalesa@gmail.com
COMMENT=	Web frontend for chatting with LLM APIs
WWW=		https://github.com/SillyTavern/SillyTavern

LICENSE=	AGPLv3
LICENSE_FILE=	${WRKSRC}/LICENSE

USES=		nodejs:24,run npm:npm,fetch
USE_GITHUB=	yes
GH_ACCOUNT=	SillyTavern
GH_PROJECT=	SillyTavern
USE_RC_SUBR=	${PORTNAME}

NPM_FETCH_FLAGS+=	--omit=dev

NO_ARCH=	yes
NO_BUILD=	yes

USERS=		${PORTNAME}
GROUPS=		${PORTNAME}

DBDIR=		/var/db/${PORTNAME}
SUB_FILES=	pkg-message ${PORTNAME}-wrapper
SUB_LIST=	DBDIR=${DBDIR} \
		GROUPS=${GROUPS} \
		USERS=${USERS}
PLIST_SUB:=	${SUB_LIST}

post-patch:
	@${REINPLACE_CMD} -e '/^browserLaunch:/,/^[^[:space:]]/ s/^  enabled: true/  enabled: false/' \
		${WRKSRC}/default/config.yaml

pre-install:
	@${RM} -r ${WRKSRC}/src/electron \
		${WRKSRC}/public/scripts/extensions/third-party
	@${FIND} ${WRKSRC}/node_modules -type d \
		\( -name .bin -o -name coverage -o -name test -o -name tests \) \
		-prune -exec ${RM} -r {} +

do-install:
	@${MKDIR} ${STAGEDIR}${WWWDIR} ${STAGEDIR}${ETCDIR} \
		${STAGEDIR}${DBDIR} ${STAGEDIR}/var/run/${PORTNAME}
	cd ${WRKSRC} && ${COPYTREE_SHARE} \
		"default node_modules public src package.json plugins.js recover.js server.js webpack.config.js" \
		${STAGEDIR}${WWWDIR} "! -regex .*[.](bak|orig) ! -name .gitkeep"
	${INSTALL_SCRIPT} ${WRKDIR}/${PORTNAME}-wrapper \
		${STAGEDIR}${PREFIX}/bin/${PORTNAME}
	${RLN} ${STAGEDIR}${PREFIX}/bin/${PORTNAME} \
		${STAGEDIR}${PREFIX}/bin/sillytarven
	${INSTALL_DATA} ${WRKSRC}/default/config.yaml \
		${STAGEDIR}${ETCDIR}/config.yaml.sample

.include <bsd.port.mk>
