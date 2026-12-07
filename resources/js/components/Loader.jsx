import { useEffect } from 'react';
import { lockScroll } from '../lib/scroll';

const KEY = 'sm:intro-seen';
const EASE = 'cubic-bezier(.16,1,.3,1)';
const CURTAIN = 'cubic-bezier(.76,0,.24,1)';
const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789</>_#*';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const fade = (els, duration = 300) => els.forEach((el) => el?.animate([{ opacity: 1 }, { opacity: 0 }], { duration, fill: 'forwards' }));

/**
 * Once per session, and never for reduced motion. Decided by the inline script in app.blade.php
 * before first paint (it sets html[data-intro]), so the server-rendered first frame and this agree.
 */
export function shouldPlayIntro() {
    return 'intro' in document.documentElement.dataset;
}

function decode(el, text, duration, alive) {
    const start = performance.now();
    return new Promise((done) => {
        const frame = (now) => {
            if (!alive()) return done();
            const p = Math.min(1, (now - start) / duration);
            el.innerHTML = [...text]
                .map((c, i) => {
                    if (c === ' ' || p >= 0.25 + (i / text.length) * 0.75) return c;
                    return `<span class="text-acid">${GLYPHS[(Math.random() * GLYPHS.length) | 0]}</span>`;
                })
                .join('');
            p < 1 ? requestAnimationFrame(frame) : done();
        };
        requestAnimationFrame(frame);
    });
}

async function type(el, text, cps, alive) {
    for (let i = 1; i <= text.length; i++) {
        if (!alive()) return;
        el.textContent = text.slice(0, i);
        await sleep(1000 / cps);
    }
}

/**
 * "Lens" boot: the Shades Dev powers on (headphone LEDs, lens glints, a scan line), the name
 * decodes, then he glides into his spot in the hero while the page builds around him.
 *
 * Renders nothing itself: the markup (resources/views/partials/boot.blade.php) arrives with the
 * HTML so its first frame paints before this bundle loads. This drives it, then removes it.
 */
export default function Loader({ play, name, role, onReveal }) {
    useEffect(() => {
        const r = document.getElementById('boot');
        if (!play || !r) {
            r?.remove();
            onReveal();
            return;
        }

        window.__introStarted = true; // stops the failsafe in app.blade.php
        const html = document.documentElement;
        const q = (s) => r.querySelector(s);
        const qa = (s) => [...r.querySelectorAll(s)];
        let dead = false;
        let revealed = false;
        const alive = () => !dead;

        html.dataset.boot = 'on'; // hides the hero figure until he lands in it
        lockScroll(true);

        const reveal = () => {
            if (revealed) return;
            revealed = true;
            onReveal();
        };
        const finish = () => {
            delete html.dataset.boot;
            lockScroll(false);
            try {
                sessionStorage.setItem(KEY, '1');
            } catch {}
            r.remove();
        };
        const skip = async () => {
            if (dead) return;
            dead = true;
            r.inert = true;
            reveal();
            delete html.dataset.boot;
            await r.animate([{ opacity: getComputedStyle(r).opacity }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished.catch(() => {});
            finish();
        };
        const skipButton = q('[data-skip]');
        skipButton.addEventListener('click', skip);
        const onKey = (e) => {
            if (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Tab') return;
            skip();
        };
        window.addEventListener('keydown', onKey);

        (async () => {
            const fig = q('[data-fig]');
            const img = q('[data-img]');
            const st = q('[data-status]');
            const leds = qa('[data-led]');
            const glints = qa('[data-glint]');
            await img.decode().catch(() => {});

            await sleep(80);
            if (!alive()) return;
            st.textContent = 'power';
            leds.forEach((l, i) => l.animate({ opacity: [0, 1, 0, 1, 0.2, 1] }, { duration: 450, delay: i * 80, easing: 'steps(1)', fill: 'forwards' }));

            await sleep(320);
            if (!alive()) return;
            st.textContent = 'optics';
            glints.forEach((g, i) => g.animate({ opacity: [0, 1, 0.1, 0.9, 0.3, 1] }, { duration: 400, delay: i * 60, easing: 'steps(1)', fill: 'forwards' }));

            await sleep(360);
            if (!alive()) return;
            st.textContent = 'scanning';
            const scanEase = 'cubic-bezier(.65,0,.35,1)';
            img.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], { duration: 650, easing: scanEase, fill: 'forwards' });
            // Moved with transform, not `top`, so the sweep is composited instead of re-laid out every frame.
            const h = fig.offsetHeight;
            q('[data-scan]').animate(
                [{ transform: 'translateY(0)', opacity: 1 }, { transform: `translateY(${h * 0.96}px)`, opacity: 1, offset: 0.92 }, { transform: `translateY(${h}px)`, opacity: 0 }],
                { duration: 650, easing: scanEase, fill: 'forwards' },
            );
            leds.concat(glints).forEach((g) => g.animate([{ opacity: 1 }, { opacity: 0.35 }], { duration: 450, delay: 400, fill: 'forwards' }));

            await sleep(700);
            if (!alive()) return;
            // The highlight is 22% of the lens wide and starts at -40%; 773% of its own width carries it to 130%. Transform, so no layout.
            q('[data-shine] i').animate([{ transform: 'translateX(0) skewX(-24deg)' }, { transform: 'translateX(773%) skewX(-24deg)' }], { duration: 750, easing: 'cubic-bezier(.6,0,.3,1)' });
            st.innerHTML = '<span class="text-acid">code mode on</span>';
            type(q('[data-role]'), role, 40, alive);
            await decode(q('[data-name]'), name.toUpperCase(), 850, alive);

            await sleep(650);
            if (!alive()) return;

            // Hand-off: fly into the hero figure's exact box. If it's off screen (small phones), just fade.
            r.inert = true; // on its way out: no longer focusable or clickable, and out of the accessibility tree
            fade([q('[data-txt]'), q('[data-hud]'), q('[data-skip]')]);
            fade(leds.concat(glints));
            const target = document.querySelector('[data-hero-figure]')?.getBoundingClientRect();
            const from = fig.getBoundingClientRect();
            const landable = target && target.width > 0 && target.top < window.innerHeight * 0.8 && target.bottom > 0;

            await sleep(160);
            if (!alive()) return;
            reveal();
            const bg = getComputedStyle(r).backgroundColor;
            r.animate([{ backgroundColor: bg }, { backgroundColor: 'transparent' }], { duration: 900, delay: 120, easing: 'ease-out', fill: 'forwards' });

            if (landable) {
                fig.style.transformOrigin = '0 0';
                await fig
                    .animate(
                        [{ transform: 'none' }, { transform: `translate(${target.left - from.left}px, ${target.top - from.top}px) scale(${target.width / from.width})` }],
                        { duration: 1050, easing: CURTAIN, fill: 'forwards' },
                    )
                    .finished.catch(() => {});
            } else {
                await fig
                    .animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(1.04)' }], { duration: 700, easing: EASE, fill: 'forwards' })
                    .finished.catch(() => {});
            }
            if (alive()) finish();
        })();

        return () => {
            dead = true;
            window.removeEventListener('keydown', onKey);
            skipButton.removeEventListener('click', skip);
        };
    }, []);


    return null;
}
