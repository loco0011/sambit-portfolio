import { useEffect, useRef } from 'react';
import { toggleTheme, useTheme } from '../lib/theme';

/*
 * Lamp pull-cord theme switch. A beaded chain hangs from the top edge and sways slowly, as if
 * caught in a draft. Drag the handle down past the click point and let go, or click it (or press
 * Enter / Space on it) for a quick tug: either way the theme flips at the bottom of the pull.
 *
 * The motion is a small simulation run in one rAF loop and written straight to the DOM, so it
 * never re-renders React: the chain swings as a damped pendulum about its top, nudged by a slow
 * "air" force, and its length stretches on a bouncy spring.
 */

const MAX_PULL = 64; // px the cord stretches before it resists
const CLICK_AT = 34; // px of pull that flips the switch
const GRAVITY = 700; // low, so the swing is slow and floaty
const SWING_DAMP = 0.85;
const STRETCH_K = 380;
const STRETCH_DAMP = 11;

export default function ThemeToggle() {
    const light = useTheme() === 'light';
    const rootRef = useRef(null);
    const swingRef = useRef(null);
    const chainRef = useRef(null);
    const knobRef = useRef(null);
    const sim = useRef({ theta: 0, omega: 0, s: 0, vs: 0, drag: null, armed: false, tug: false });

    useEffect(() => {
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const st = sim.current;
        let raf;
        let last = performance.now();
        const t0 = last;

        const length = () => (window.innerWidth < 640 ? 78 : 96);

        const frame = (now) => {
            const dt = Math.min((now - last) / 1000, 1 / 30);
            last = now;
            const L = length();

            if (st.drag) {
                const { px, py, x, y, grab } = st.drag;
                const pull = y - py - grab;
                const s = pull <= MAX_PULL ? Math.max(0, pull) : MAX_PULL + (pull - MAX_PULL) * 0.25;
                const theta = Math.max(-1, Math.min(1, Math.atan2(x - px, L + s) * 0.9));
                st.omega = (theta - st.theta) / Math.max(dt, 1 / 120);
                st.vs = (s - st.s) / Math.max(dt, 1 / 120);
                st.theta = theta;
                st.s = s;
                if (s >= CLICK_AT !== st.armed) {
                    st.armed = s >= CLICK_AT;
                    knobRef.current?.toggleAttribute('data-armed', st.armed);
                }
            } else {
                const t = (now - t0) / 1000;
                const air = reduce ? 0 : 0.32 * Math.sin(t * 0.55) + 0.18 * Math.sin(t * 0.93 + 1.3) + 0.08 * Math.sin(t * 1.7 + 0.4);
                const alpha = -(GRAVITY / (L + st.s)) * Math.sin(st.theta) - SWING_DAMP * st.omega + air;
                st.omega += alpha * dt;
                st.theta += st.omega * dt;

                const prevVs = st.vs;
                st.vs += (-STRETCH_K * st.s - STRETCH_DAMP * st.vs) * dt;
                st.s += st.vs * dt;

                // A click/key tug flips the theme at the bottom of its pull, when the cord turns back up.
                if (st.tug && prevVs > 0 && st.vs <= 0) {
                    st.tug = false;
                    toggleTheme();
                }
            }

            swingRef.current.style.transform = `rotate(${st.theta}rad)`;
            chainRef.current.style.height = `${L + st.s}px`;
            knobRef.current.style.transform = `translate3d(-50%, ${L + st.s}px, 0)`;
            raf = requestAnimationFrame(frame);
        };

        raf = requestAnimationFrame(frame);
        return () => cancelAnimationFrame(raf);
    }, []);

    const tug = () => {
        const st = sim.current;
        if (st.drag || st.tug) return;
        st.tug = true;
        st.vs = 560;
        st.omega += (Math.random() - 0.5) * 0.6;
    };

    const onPointerDown = (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        const r = rootRef.current.getBoundingClientRect();
        const st = sim.current;
        st.drag = {
            px: r.left + r.width / 2,
            py: r.top,
            x: e.clientX,
            y: e.clientY,
            sx: e.clientX,
            sy: e.clientY,
            grab: e.clientY - r.top - st.s, // keeps the cord's current stretch under the finger
            moved: false,
        };
    };

    const onPointerMove = (e) => {
        const d = sim.current.drag;
        if (!d) return;
        d.x = e.clientX;
        d.y = e.clientY;
        if (Math.hypot(d.x - d.sx, d.y - d.sy) > 5) d.moved = true;
    };

    const onPointerUp = () => {
        const st = sim.current;
        const d = st.drag;
        if (!d) return;
        st.drag = null;
        knobRef.current?.removeAttribute('data-armed');
        st.omega = Math.max(-5, Math.min(5, st.omega));
        if (!d.moved) return tug();
        if (st.armed) toggleTheme();
        st.armed = false;
    };

    return (
        <div ref={rootRef} className="pull-cord">
            <span className="pull-cord__mount" aria-hidden />
            <div ref={swingRef} className="pull-cord__swing">
                <span ref={chainRef} className="pull-cord__chain" aria-hidden />
                <button
                    ref={knobRef}
                    type="button"
                    className="pull-cord__knob"
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                    onClick={(e) => e.detail === 0 && tug()}
                    aria-label={light ? 'Pull to switch to dark mode' : 'Pull to switch to light mode'}
                    title={light ? 'Pull for dark mode' : 'Pull for light mode'}
                    data-cursor="Pull"
                >
                    <span className="pull-cord__ring" aria-hidden />
                    <span className="pull-cord__bob" aria-hidden />
                </button>
            </div>
        </div>
    );
}
