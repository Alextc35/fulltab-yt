(() => {

    // La API del reproductor mantiene sincronizados el volumen y el silencio
    // de YouTube. Solo el tramo superior al 100 % necesita Web Audio.

    const AREA = '.ytp-volume-area';
    const PANEL = '.ytp-volume-panel';
    const MAX_VOLUME = 400;
    const STEP = 5;
    const tracks = new WeakMap();

    let context = null;
    let panel = null;
    let video = null;
    let drag = null;
    let limit = 100;
    let unit = 44;
    let hideTimer = 0;
    const sizeObserver = new ResizeObserver(() => {
        if (panel?.isConnected && !drag) {
            measure();
            render();
        }
    });

    const badge = document.createElement('div');
    badge.className = 'ft-volume-value';
    badge.setAttribute('aria-hidden', 'true');

    function getPlayer() {
        if (location.pathname !== '/watch' && !location.pathname.startsWith('/live/')) {
            return null;
        }

        const player = document.getElementById('movie_player');

        if (typeof player?.setVolume === 'function' && typeof player.getVolume === 'function') {
            return player;
        }

        return null;
    }

    function connectAudio() {
        const existing = tracks.get(video);
        if (existing && context.state === 'running') return existing;

        if (!video.videoWidth || video.mediaKeys || video.srcObject) {
            return null;
        }

        // Una fuente externa sin CORS quedaría silenciada al conectarla.
        const url = new URL(video.currentSrc, location.href);
        if (url.origin !== location.origin && !video.crossOrigin) {
            return null;
        }

        context ??= new AudioContext();

        if (context.state === 'suspended') {
            context.resume().catch(() => showValue('Audio no disponible'));
        }

        if (existing) return existing;

        const gain = context.createGain();
        const source = context.createMediaElementSource(video);
        source.connect(gain).connect(context.destination);
        const track = { gain, level: 100 };
        tracks.set(video, track);
        return track;
    }

    function setGain(track, level) {
        if (!track || track.level === level) return;

        track.level = level;
        const gain = track.gain.gain;
        const now = context.currentTime;

        gain.cancelScheduledValues(now);
        gain.setTargetAtTime(level / 100, now, 0.012);
    }

    function resetBoost() {
        setGain(tracks.get(video), 100);
        if (drag && panel?.hasPointerCapture(drag.id)) {
            panel.releasePointerCapture(drag.id);
        }
        panel?.classList.remove('ft-dragging');
        drag = null;
        clearTimeout(hideTimer);
        badge.remove();
        render();
    }

    function currentVolume() {
        if (video.muted) return 0;
        return Math.round(video.volume * (tracks.get(video)?.level || 100));
    }

    function render() {
        if (!panel?.isConnected || !video) return;

        const level = currentVolume();
        // La posición de cada marca se conserva mientras crece la barra.
        limit = Math.min(MAX_VOLUME, 100 * (1 + Math.floor(level / 100)));

        panel.style.setProperty('--ft-width', (unit * limit / 100 + 12) + 'px');
        panel.style.setProperty('--ft-level', (unit * level / 100) + 'px');
        panel.style.setProperty('--ft-unit', unit + 'px');
        panel.setAttribute('aria-valuemax', String(limit));
        panel.setAttribute('aria-valuenow', String(level));
        panel.setAttribute('aria-valuetext', level + ' %');
        panel.classList.add('ft-volume');
    }

    function measure() {
        const left = panel.closest('.ytp-left-controls');
        if (!left) return;

        const bar = left.closest('.ytp-chrome-bottom');
        const width = left.clientWidth;
        const compact = width < 310;

        // En ventanas estrechas se oculta temporalmente el contador.
        bar?.classList.toggle('ft-compact-volume', compact);
        bar?.classList.toggle('ft-small-volume', width < 218);
        const available = width - (compact ? 126 : 246);
        unit = Math.max(22, Math.min(44, Math.floor(available / 4)));
    }

    function prepare(player) {
        const nextPanel = player?.querySelector(PANEL);
        const nextVideo = player?.querySelector('video.html5-main-video');

        if (!nextPanel || !nextVideo) return false;

        if (video !== nextVideo || panel !== nextPanel) {
            if (video !== nextVideo) resetBoost();
            sizeObserver.disconnect();
            sizeObserver.observe(player);
            panel = nextPanel;
            video = nextVideo;
            panel.closest(AREA)?.addEventListener('wheel', onWheel, {
                capture: true, passive: false
            });
            measure();
        }

        render();
        return true;
    }

    function showValue(message) {
        const player = getPlayer();
        if (!player || !panel?.isConnected) return;

        badge.textContent = message || 'Volumen ' + currentVolume() + ' %';
        if (badge.parentNode !== player) player.append(badge);

        const box = panel.getBoundingClientRect();
        const bounds = player.getBoundingClientRect();
        badge.style.left = Math.max(48, box.left - bounds.left + 6 +
            unit * currentVolume() / 100) + 'px';
        badge.style.bottom = bounds.bottom - box.top + 22 + 'px';

        clearTimeout(hideTimer);
        if (!drag && !panel.matches(':hover')) {
            hideTimer = setTimeout(() => badge.remove(), 1000);
        }
    }

    function adjust(value) {
        const player = getPlayer();
        if (!player || !video) return;

        let level = Math.min(MAX_VOLUME, Math.max(0, Math.round(value)));
        let track = tracks.get(video);
        let message = '';

        if (level > 100) {
            try {
                track = connectAudio();
            } catch (error) {
                console.warn('[FullTab]', error);
                track = null;
            }

            if (!track) {
                level = 100;
                message = 'Amplificación no disponible';
            }
        }

        setGain(track, Math.max(100, level));

        const nativeLevel = Math.min(level, 100);
        if (player.getVolume() !== nativeLevel) player.setVolume(nativeLevel);
        if (level && video.muted) player.unMute();
        if (!level && !video.muted) player.mute();

        render();
        showValue(message);
    }

    // Los controles pueden cambiar al navegar entre vídeos o al ampliar la vista.

    function onVolumeHover(event) {
        if (!event.target.closest?.(AREA)) return;

        if (prepare(getPlayer()) && event.target.closest(PANEL)) {
            showValue();
        }
    }

    document.addEventListener('pointerover', onVolumeHover, true);
    document.addEventListener('pointerout', event => {
        if (!drag && panel?.contains(event.target) && !panel.contains(event.relatedTarget)) {
            badge.remove();
        }
    }, true);
    document.addEventListener('focusin', onVolumeHover, true);

    document.addEventListener('volumechange', event => {
        if (event.target !== video) return;
        if (video.volume < 1) setGain(tracks.get(video), 100);
        render();
        if (badge.isConnected) showValue();
    }, true);

    for (const name of ['emptied', 'loadstart']) {
        document.addEventListener(name, event => {
            if (event.target === video) resetBoost();
        }, true);
    }

    window.addEventListener('yt-navigate-start', () => {
        resetBoost();
        sizeObserver.disconnect();
        panel = null;
        video = null;
    }, true);

    // Capturar el puntero permite seguir arrastrando al abrir el siguiente tramo.

    window.addEventListener('pointerdown', event => {
        if (event.button !== 0 || !event.target.closest?.(PANEL) || !prepare(getPlayer())) return;

        event.preventDefault();
        event.stopImmediatePropagation();

        panel.setPointerCapture(event.pointerId);
        panel.classList.add('ft-dragging');

        drag = {
            id: event.pointerId,
            start: panel.getBoundingClientRect().left + 6
        };

        adjust(Math.min(limit, (event.clientX - drag.start) * 100 / unit));
    }, true);

    window.addEventListener('pointermove', event => {
        if (drag?.id !== event.pointerId) return;

        event.stopImmediatePropagation();
        const next = Math.min(limit, Math.max(0, Math.round((event.clientX - drag.start) * 100 / unit)));
        if (next !== currentVolume()) adjust(next);
    }, true);

    function finishDrag(event) {
        if (drag?.id !== event.pointerId) return;

        drag = null;
        panel.classList.remove('ft-dragging');
        if (!panel.matches(':hover')) badge.remove();
    }

    window.addEventListener('lostpointercapture', finishDrag, true);
    window.addEventListener('pointerup', finishDrag, true);
    window.addEventListener('pointercancel', finishDrag, true);

    window.addEventListener('click', event => {
        if (event.target.closest?.('.ft-volume')) event.stopImmediatePropagation();
    }, true);

    function onWheel(event) {
        if (!event.deltaY || event.ctrlKey || event.metaKey) return;
        if (!prepare(getPlayer())) return;

        event.preventDefault();
        event.stopImmediatePropagation();
        adjust(currentVolume() - Math.sign(event.deltaY) * STEP);
    }

    window.addEventListener('keydown', event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

        const vertical = event.key === 'ArrowUp' || event.key === 'ArrowDown';
        if (!vertical && !event.target.closest?.(PANEL)) return;

        const player = getPlayer();
        if (!player || !player.contains(event.target) ||
            event.target.closest('input,textarea,select,[contenteditable="true"],[role="menu"]')) return;

        const delta = { ArrowUp: STEP, ArrowRight: STEP, ArrowDown: -STEP, ArrowLeft: -STEP };
        if (!Object.hasOwn(delta, event.key) || !prepare(player)) return;
        if (vertical && currentVolume() < 100 && !event.target.closest(PANEL)) return;

        event.preventDefault();
        event.stopImmediatePropagation();
        adjust(currentVolume() + delta[event.key]);
    }, true);
})();
