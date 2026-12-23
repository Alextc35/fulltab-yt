(() => {

    // ==================================================
    // CONFIGURACIÓN Y CONSTANTES
    // ==================================================

    const SELECTORS = {
        PLAYER: '#movie_player',
        VIDEO: 'video.html5-main-video',
        CONTROLS: '.ytp-right-controls',
        LAYOUT: 'ytd-watch-flexy, ytd-watch-grid',
        CINEMA_BUTTON: '.ytp-size-button, button[aria-keyshortcuts="t" i], button[aria-label$="(t)" i]',
        FULLSCREEN_BUTTON: '.ytp-fullscreen-button',
        MINIPLAYER_BUTTON: '.ytp-miniplayer-button',
        EDITABLE_ELEMENTS: 'input, textarea, select, [role="textbox"]'
    };

    const CONFIG = {
        SVG_NAMESPACE: 'http://www.w3.org/2000/svg',
        ANIMATION_DURATION: 210,
        ANIMATION_EASING: 'cubic-bezier(.2,.8,.25,1)',
        TOOLTIP_DURATION: 2200,
        TOOLTIP_MARGIN: 8,
        TOOLTIP_OFFSET: 22,
        CINEMA_TIMEOUT: 1500,
        STABLE_FRAMES: 3
    };


    // ==================================================
    // ESTADO DE LA EXTENSIÓN
    // ==================================================

    let activePlayer = null;
    let animation = null;
    let fullTabBeforeFullscreen = false;

    let syncFrameId = 0;
    let pendingFrameId = 0;

    let tooltipOwner = null;
    let tooltipHideTimer = null;


    // ==================================================
    // UTILIDADES DEL REPRODUCTOR
    // ==================================================

    function isWatchPage() {
        return location.pathname === '/watch' ||
            location.pathname.startsWith('/live/');
    }

    function getPlayer() {
        return document.querySelector(SELECTORS.PLAYER);
    }

    function getPlayerLayout(player) {
        return player.closest(SELECTORS.LAYOUT);
    }

    function getVideo() {
        return getPlayer()?.querySelector(SELECTORS.VIDEO);
    }

    function isCinemaMode(player) {
        return Boolean(
            player && getPlayerLayout(player)?.hasAttribute('theater')
        );
    }

    function isFullscreen() {
        return Boolean(
            document.fullscreenElement ||
            getPlayer()?.classList.contains('ytp-fullscreen')
        );
    }


    // ==================================================
    // CREACIÓN DE CONTROLES PERSONALIZADOS
    // ==================================================

    function createControlButton(className, keyboardShortcut) {
        const button = document.createElement('button');

        button.className = `ytp-button ${className}`;
        button.type = 'button';

        button.setAttribute(
            'aria-keyshortcuts',
            keyboardShortcut
        );

        const svg = document.createElementNS(
            CONFIG.SVG_NAMESPACE,
            'svg'
        );

        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');

        const path = document.createElementNS(
            CONFIG.SVG_NAMESPACE,
            'path'
        );

        svg.append(path);
        button.append(svg);

        return { button, svg, path };
    }

    const fullTabControl = createControlButton(
        'ft-toggle',
        'Shift+T'
    );

    const pipControl = createControlButton(
        'ft-pip',
        'P'
    );

    const fullTabButton = fullTabControl.button;
    const fullTabPath = fullTabControl.path;

    const pipButton = pipControl.button;
    const pipPath = pipControl.path;

    const pipIndicator = document.createElementNS(
        CONFIG.SVG_NAMESPACE,
        'rect'
    );

    pipIndicator.setAttribute('x', '1');
    pipIndicator.setAttribute('y', '3');
    pipIndicator.setAttribute('width', '8');
    pipIndicator.setAttribute('height', '6');
    pipIndicator.setAttribute('rx', '1');

    pipIndicator.style.fill = 'white';
    pipIndicator.style.stroke = 'none';

    pipPath.after(pipIndicator);


    // ==================================================
    // CREACIÓN DEL TOOLTIP
    // ==================================================

    const tooltip = document.createElement('div');

    tooltip.className = 'ft-tip ytp-tooltip ytp-bottom';
    tooltip.setAttribute('aria-hidden', 'true');

    const tooltipWrapper = document.createElement('div');

    tooltipWrapper.className = 'ytp-tooltip-text-wrapper';

    const tooltipBubble = document.createElement('div');

    tooltipBubble.className = 'ytp-tooltip-bottom-text';

    const tooltipCaption = document.createElement('span');

    tooltipCaption.className = 'ytp-tooltip-text';

    const tooltipShortcut = document.createElement('div');

    tooltipShortcut.className = 'ytp-tooltip-keyboard-shortcut';

    tooltipBubble.append(
        tooltipCaption,
        tooltipShortcut
    );

    tooltipWrapper.append(tooltipBubble);
    tooltip.append(tooltipWrapper);


    // ==================================================
    // GESTIÓN DE TOOLTIPS
    // ==================================================

    function showTooltip(control, message) {
        const player = control?.closest(SELECTORS.PLAYER);

        if (!player) {
            return;
        }

        clearTimeout(tooltipHideTimer);

        tooltipOwner = control;

        tooltipShortcut.textContent = message
            ? ''
            : (
                control.getAttribute('aria-keyshortcuts') || ''
            ).replace('+', ' + ');

        tooltipCaption.textContent = message ||
            control.getAttribute('aria-label') ||
            '';

        if (tooltip.parentNode !== player) {
            player.append(tooltip);
        }

        const playerRect = player.getBoundingClientRect();
        const buttonRect = control.getBoundingClientRect();

        if (!playerRect.width || !playerRect.height) {
            hideTooltip();
            return;
        }

        const scaleX = player.offsetWidth / playerRect.width;
        const scaleY = player.offsetHeight / playerRect.height;

        const center = (
            buttonRect.left +
            buttonRect.width / 2 -
            playerRect.left
        ) * scaleX;

        const margin =
            tooltip.offsetWidth / 2 +
            CONFIG.TOOLTIP_MARGIN;

        tooltip.style.left = Math.max(
            margin,
            Math.min(center, player.offsetWidth - margin)
        ) + 'px';

        tooltip.style.bottom = (
            (playerRect.bottom - buttonRect.top) * scaleY +
            CONFIG.TOOLTIP_OFFSET
        ) + 'px';
    }

    function hideTooltip() {
        clearTimeout(tooltipHideTimer);

        tooltipHideTimer = null;
        tooltipOwner = null;

        tooltip.remove();
    }

    function registerTooltipEvents(control) {
        control.addEventListener('mouseenter', () => {
            showTooltip(control);
        });

        control.addEventListener('focus', () => {
            if (control.matches(':focus-visible')) {
                showTooltip(control);
            }
        });

        function handleLeave() {
            if (tooltipOwner === control) {
                hideTooltip();
            }
        }

        control.addEventListener('mouseleave', handleLeave);
        control.addEventListener('blur', handleLeave);
    }

    registerTooltipEvents(fullTabButton);
    registerTooltipEvents(pipButton);


    // ==================================================
    // ACTUALIZACIÓN VISUAL DE LOS CONTROLES
    // ==================================================

    function updateFullTabButton() {
        hideTooltip();

        const expanded = Boolean(activePlayer);

        fullTabButton.setAttribute(
            'aria-label',
            expanded ? 'Vista predeterminada' : 'Modo FullTab'
        );

        fullTabButton.setAttribute(
            'aria-pressed',
            String(expanded)
        );

        const outline =
            'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2Z';

        const arrows = expanded
            ? 'M6 11h4V8M18 13h-4v3'
            : 'M10 8H6v3m8 5h4v-3';

        fullTabPath.setAttribute('d', outline + arrows);
    }

    function updatePipButton() {
        const floating = Boolean(
            document.pictureInPictureElement
        );

        pipButton.setAttribute(
            'aria-label',
            floating
                ? 'Salir de Imagen en Imagen'
                : 'Modo Imagen en Imagen'
        );

        pipButton.setAttribute(
            'aria-pressed',
            String(floating)
        );

        pipIndicator.style.display = floating
            ? ''
            : 'none';

        pipPath.setAttribute(
            'd',
            floating
                ? 'M12 4h9q1 0 1 1v14q0 1-1 1H3q-1 0-1-1v-7M17 16l-5-5m0 4v-4h4'
                : 'M3 4h18q1 0 1 1v14q0 1-1 1H3q-1 0-1-1V5q0-1 1-1ZM12 12h7v5h-7Z'
        );

        if (tooltipOwner === pipButton) {
            hideTooltip();
        }
    }


    // ==================================================
    // OBSERVADORES DEL DOM
    // ==================================================

    const cinemaObserver = new MutationObserver(() => {
        if (activePlayer && isCinemaMode(activePlayer)) {
            exitFullTab(false);
        }
    });

    // Al cambiar de distribución, YouTube puede mover el reproductor
    // y cerrar el popover sin emitir un evento toggle.

    const playerResizeObserver = new ResizeObserver(() => {
        if (activePlayer && !activePlayer.matches(':popover-open')) {
            scheduleSync();
        }
    });

    const controlsObserver = new MutationObserver(records => {

        // Ignorar las modificaciones del tooltip propio.

        const controlsChanged = records.some(record => {
            const changedNodes = [
                ...record.addedNodes,
                ...record.removedNodes
            ];

            return changedNodes.some(node => node !== tooltip);
        });

        if (controlsChanged) {
            scheduleSync();
        }
    });


    // ==================================================
    // GESTIÓN DEL MODO IMAGEN EN IMAGEN
    // ==================================================

    async function togglePip() {
        hideTooltip();

        try {
            if (document.pictureInPictureElement) {
                await document.exitPictureInPicture();
                return;
            }

            if (!document.pictureInPictureEnabled) {
                throw new Error(
                    'Imagen en Imagen no está disponible.'
                );
            }

            const video = getVideo();

            if (!video?.videoWidth) {
                throw new Error(
                    'No hay ningún vídeo disponible.'
                );
            }

            if (video.disablePictureInPicture) {
                throw new Error(
                    'El vídeo no permite Imagen en Imagen.'
                );
            }

            await video.requestPictureInPicture();

        } catch (error) {
            console.warn('[FullTab]', error);

            showTooltip(
                pipButton,
                'Ventana flotante no disponible'
            );

            tooltipHideTimer = setTimeout(
                hideTooltip,
                CONFIG.TOOLTIP_DURATION
            );
        }
    }


    // ==================================================
    // ANIMACIONES DEL REPRODUCTOR
    // ==================================================

    function cancelPlayerAnimation() {
        animation?.cancel();
        animation = null;
    }

    function animatePlayer(player, previousRect) {
        if (!previousRect) {
            return;
        }

        const currentRect = player.getBoundingClientRect();

        if (
            !previousRect.width ||
            !previousRect.height ||
            !currentRect.width ||
            !currentRect.height
        ) {
            return;
        }

        const translateX = previousRect.x - currentRect.x;
        const translateY = previousRect.y - currentRect.y;

        const scaleX = previousRect.width / currentRect.width;
        const scaleY = previousRect.height / currentRect.height;

        animation = player.animate(
            [
                {
                    transformOrigin: '0 0',
                    transform: `translate(${translateX}px, ${translateY}px) scale(${scaleX}, ${scaleY})`
                },
                {
                    transformOrigin: '0 0',
                    transform: 'none'
                }
            ],
            {
                duration: CONFIG.ANIMATION_DURATION,
                easing: CONFIG.ANIMATION_EASING
            }
        );

        animation.onfinish = event => {
            if (animation === event.target) {
                animation = null;
            }
        };
    }


    // ==================================================
    // GESTIÓN DEL MODO FULLTAB
    // ==================================================

    function setFullTabMode(player, expanded, smooth = true) {
        if (expanded) {
            fullTabBeforeFullscreen = false;
        }

        const reducedMotion = matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches;

        const previousRect = smooth && !reducedMotion
            ? player.getBoundingClientRect()
            : null;

        cancelPlayerAnimation();

        if (expanded) {
            activePlayer = player;

            player.setAttribute('popover', 'manual');
            player.classList.add('ft-view');

            player.showPopover();
            playerResizeObserver.observe(player);

            const layout = getPlayerLayout(player);

            if (layout) {
                cinemaObserver.observe(layout, {
                    attributeFilter: ['theater']
                });
            }

            player.focus({
                preventScroll: true
            });

        } else {
            cinemaObserver.disconnect();
            playerResizeObserver.disconnect();

            activePlayer = null;

            if (player.matches(':popover-open')) {
                player.hidePopover();
            }

            player.removeAttribute('popover');
            player.classList.remove('ft-view');
        }

        document.documentElement.classList.toggle(
            'ft-lock',
            expanded
        );

        updateFullTabButton();

        window.dispatchEvent(new Event('resize'));

        animatePlayer(player, previousRect);
    }

    function enterFullTab() {
        const player = getPlayer();

        if (
            activePlayer ||
            !isWatchPage() ||
            !player?.offsetWidth ||
            player.hasAttribute('popover') ||
            isFullscreen()
        ) {
            return false;
        }

        if (isCinemaMode(player)) {

            // Esperar a que YouTube restaure el modo normal.

            const deadline =
                performance.now() + CONFIG.CINEMA_TIMEOUT;

            let stableFrames = 0;

            function waitForCinemaExit() {
                pendingFrameId = 0;

                if (
                    !isWatchPage() ||
                    activePlayer ||
                    performance.now() > deadline ||
                    isFullscreen()
                ) {
                    return;
                }

                const currentPlayer = getPlayer();

                const layout = currentPlayer &&
                    getPlayerLayout(currentPlayer);

                if (
                    layout &&
                    !layout.hasAttribute('theater') &&
                    currentPlayer.offsetWidth
                ) {
                    stableFrames++;

                    if (stableFrames >= CONFIG.STABLE_FRAMES) {
                        enterFullTab();
                        return;
                    }

                } else {
                    stableFrames = 0;
                }

                pendingFrameId = requestAnimationFrame(
                    waitForCinemaExit
                );
            }

            player.querySelector(
                SELECTORS.CINEMA_BUTTON
            )?.click();

            pendingFrameId = requestAnimationFrame(
                waitForCinemaExit
            );

        } else {
            setFullTabMode(player, true);
        }

        return true;
    }

    function exitFullTab(smooth = true) {
        cancelAnimationFrame(pendingFrameId);

        pendingFrameId = 0;

        if (activePlayer) {
            setFullTabMode(activePlayer, false, smooth);
        }
    }

    function toggleFullTab() {
        if (!activePlayer && !pendingFrameId) {
            return enterFullTab();
        }

        exitFullTab();

        return true;
    }


    // ==================================================
    // SALIDA DE PANTALLA COMPLETA
    // ==================================================

    function restoreFullTabAfterFullscreen(player) {
        if (!player || activePlayer || pendingFrameId) {
            return;
        }

        const deadline = performance.now() + CONFIG.CINEMA_TIMEOUT;
        let stableFrames = 0;

        function waitForFullscreenExit() {
            pendingFrameId = 0;

            if (
                player !== getPlayer() ||
                !isWatchPage() ||
                performance.now() > deadline
            ) {
                return;
            }

            stableFrames = isFullscreen() ? 0 : stableFrames + 1;

            if (stableFrames >= CONFIG.STABLE_FRAMES) {
                enterFullTab();
                return;
            }

            pendingFrameId = requestAnimationFrame(waitForFullscreenExit);
        }

        pendingFrameId = requestAnimationFrame(waitForFullscreenExit);
    }

    async function leaveFullscreenForShortcut(pipKey) {
        const player = getPlayer();
        const nativeFullscreen = Boolean(document.fullscreenElement);
        const restoreFullTab = !pipKey || fullTabBeforeFullscreen;

        try {
            // Solicitar Imagen en Imagen durante la pulsación original.
            // Chromium puede salir de pantalla completa al abrir la ventana.

            if (pipKey && !document.pictureInPictureElement) {
                await togglePip();

                if (!document.pictureInPictureElement) {
                    return;
                }
            }

            if (document.fullscreenElement) {
                await document.exitFullscreen();
            } else if (!nativeFullscreen && isFullscreen()) {
                player?.querySelector(SELECTORS.FULLSCREEN_BUTTON)?.click();
            }

            // YouTube restaura por sí mismo la vista normal o el modo cine.

            if (restoreFullTab) {
                restoreFullTabAfterFullscreen(player);
            }

        } catch (error) {
            console.warn('[FullTab]', error);
        }
    }


    // ==================================================
    // SINCRONIZACIÓN DE CONTROLES CON YOUTUBE
    // ==================================================

    function scheduleSync() {
        if (!syncFrameId) {
            syncFrameId = requestAnimationFrame(syncControls);
        }
    }

    function syncControls() {
        syncFrameId = 0;

        controlsObserver.disconnect();

        const player = isWatchPage()
            ? getPlayer()
            : null;

        if (activePlayer && activePlayer !== player) {
            exitFullTab(false);
        } else if (activePlayer && !activePlayer.matches(':popover-open')) {
            if (isFullscreen() || isCinemaMode(player)) {
                exitFullTab(false);
            } else {
                // Recuperar la capa sin reiniciar el vídeo ni la animación.
                activePlayer.showPopover();
                window.dispatchEvent(new Event('resize'));
            }
        }

        if (!player) {
            hideTooltip();

            fullTabButton.remove();
            pipButton.remove();

            return;
        }

        const controlsBar = player.querySelector(
            SELECTORS.CONTROLS
        );

        const anchor = controlsBar?.querySelector(
            SELECTORS.CINEMA_BUTTON
        ) || controlsBar?.querySelector(
            SELECTORS.FULLSCREEN_BUTTON
        );

        if (
            anchor &&
            anchor.previousElementSibling !== fullTabButton
        ) {
            anchor.before(fullTabButton);
        }

        if (
            document.pictureInPictureEnabled &&
            fullTabButton.isConnected &&
            fullTabButton.previousElementSibling !== pipButton
        ) {
            fullTabButton.before(pipButton);
        }

        if (!document.pictureInPictureEnabled) {
            pipButton.remove();
        }

        // Observar únicamente las zonas relevantes del reproductor.

        controlsObserver.observe(controlsBar || player, {
            childList: true,
            subtree: !controlsBar || !anchor
        });

        if (controlsBar) {
            if (controlsBar.parentNode) {
                controlsObserver.observe(
                    controlsBar.parentNode,
                    { childList: true }
                );
            }

            if (anchor?.parentNode) {
                controlsObserver.observe(
                    anchor.parentNode,
                    { childList: true }
                );
            }

            controlsObserver.observe(player, {
                childList: true
            });
        }
    }


    // ==================================================
    // EVENTOS DE LOS BOTONES
    // ==================================================

    fullTabButton.addEventListener('click', event => {
        event.stopPropagation();

        toggleFullTab();
    });

    pipButton.addEventListener('click', event => {
        event.stopPropagation();

        togglePip();
    });


    // ==================================================
    // ATAJOS DE TECLADO
    // ==================================================

    window.addEventListener('keydown', event => {
        if (
            event.ctrlKey ||
            event.altKey ||
            event.metaKey ||
            event.isComposing
        ) {
            return;
        }

        const key = event.key.toLowerCase();

        const fullTabKey = event.shiftKey && key === 't';

        const pipKey =
            !event.shiftKey &&
            key === 'p' &&
            document.pictureInPictureEnabled &&
            (pipButton.isConnected || isFullscreen());

        const escapeKey = key === 'escape';

        if (
            (!fullTabKey && !pipKey && !escapeKey) ||
            !isWatchPage()
        ) {
            return;
        }

        // No interceptar la escritura en campos editables.

        const isEditing = event.composedPath().some(element =>
            element.isContentEditable ||
            element.matches?.(SELECTORS.EDITABLE_ELEMENTS)
        );

        if (isEditing) {
            return;
        }

        if ((fullTabKey || pipKey) && isFullscreen()) {
            if (!event.repeat && !pendingFrameId) {
                leaveFullscreenForShortcut(pipKey);
            }

        } else if (pipKey) {
            if (!event.repeat) {
                togglePip();
            }

        } else if (fullTabKey) {
            if (!event.repeat && !toggleFullTab()) {
                return;
            }

        } else if (!document.fullscreenElement) {
            const player = getPlayer();
            const cinemaMode = isCinemaMode(player);

            if (
                !activePlayer &&
                !pendingFrameId &&
                !cinemaMode
            ) {
                return;
            }

            if (!event.repeat) {
                exitFullTab();

                if (cinemaMode) {
                    player.querySelector(
                        SELECTORS.CINEMA_BUTTON
                    )?.click();
                }
            }

        } else {
            return;
        }

        event.preventDefault();
        event.stopImmediatePropagation();

    }, true);


    // ==================================================
    // COMPATIBILIDAD CON LOS CONTROLES DE YOUTUBE
    // ==================================================

    window.addEventListener('click', event => {
        const nativeControls = [
            SELECTORS.CINEMA_BUTTON,
            SELECTORS.FULLSCREEN_BUTTON,
            SELECTORS.MINIPLAYER_BUTTON
        ].join(',');

        // Liberar la capa superior antes de cambiar de modo.

        if (
            activePlayer &&
            event.target.closest?.(nativeControls)
        ) {
            fullTabBeforeFullscreen = Boolean(
                event.target.closest(SELECTORS.FULLSCREEN_BUTTON)
            );

            exitFullTab(false);
        }

    }, true);


    // ==================================================
    // EVENTOS DEL NAVEGADOR Y NAVEGACIÓN DE YOUTUBE
    // ==================================================

    window.addEventListener('fullscreenchange', () => {
        if (document.fullscreenElement) {
            fullTabBeforeFullscreen ||= Boolean(activePlayer);
            exitFullTab(false);
        } else if (fullTabBeforeFullscreen) {
            fullTabBeforeFullscreen = false;
            restoreFullTabAfterFullscreen(getPlayer());
        }
    }, true);

    const exitEvents = [
        'yt-navigate-start',
        'pagehide'
    ];

    for (const eventName of exitEvents) {
        window.addEventListener(
            eventName,
            () => {
                fullTabBeforeFullscreen = false;
                exitFullTab(false);
            },
            true
        );
    }

    const syncEvents = [
        'yt-navigate-finish',
        'yt-player-updated',
        'pageshow',
        'DOMContentLoaded'
    ];

    for (const eventName of syncEvents) {
        window.addEventListener(
            eventName,
            scheduleSync,
            true
        );
    }

    document.addEventListener(
        'loadedmetadata',
        scheduleSync,
        true
    );

    document.addEventListener(
        'enterpictureinpicture',
        updatePipButton,
        true
    );

    document.addEventListener(
        'leavepictureinpicture',
        updatePipButton,
        true
    );

    window.addEventListener('resize', () => {
        if (tooltip.isConnected && tooltipOwner) {
            showTooltip(tooltipOwner);
        }
    });


    // ==================================================
    // INICIALIZACIÓN DE LA EXTENSIÓN
    // ==================================================

    updateFullTabButton();
    updatePipButton();

    scheduleSync();
})();
