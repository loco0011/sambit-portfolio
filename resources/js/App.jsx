import { startTransition, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { initSmoothScroll } from './lib/scroll';
import Loader, { shouldPlayIntro } from './components/Loader';
import Cursor from './components/Cursor';
import Nav from './components/Nav';
import CommandPalette from './components/CommandPalette';
import Hero from './components/Hero';
import Marquee from './components/Marquee';
import About from './components/About';
import Experience from './components/Experience';
import Work from './components/Work';
import AfterHours from './components/AfterHours';
import Capabilities from './components/Capabilities';
import Principles from './components/Principles';
import Contact from './components/Contact';
import Footer from './components/Footer';
import ThemeToggle from './ui/ThemeToggle';
import SocialRail from './components/SocialRail';
import ViewSwitch from './components/ViewSwitch';

/**
 * Below-the-fold sections mount one at a time after the first screen is up, each as a
 * low-priority transition React can interrupt, instead of in one long blocking render. A visit
 * that lands on a #section link mounts everything at once so the anchor exists to scroll to.
 */
function useStagedMount(total) {
    const [count, setCount] = useState(() => (window.location.hash.length > 1 ? total : 0));

    useEffect(() => {
        if (count >= total) return;
        const next = () => startTransition(() => setCount((c) => c + 1));
        if ('requestIdleCallback' in window) {
            const id = requestIdleCallback(next, { timeout: 400 });
            return () => cancelIdleCallback(id);
        }
        const id = setTimeout(next, 30);
        return () => clearTimeout(id);
    }, [count, total]);

    return count;
}

export default function App({ data }) {
    const [ready, setReady] = useState(false);
    const [intro] = useState(shouldPlayIntro);
    const [palette, setPalette] = useState(false);

    const sections = [
        () => <Marquee items={data.stack} />,
        () => <About manifesto={data.manifesto} stats={data.stats} />,
        () => <Experience items={data.experience} />,
        () => <Work projects={data.projects} archive={data.archive ?? []} total={data.projects_total} />,
        () => <AfterHours items={data.side_projects ?? []} />,
        () => <Capabilities skills={data.skills} />,
        () => <Principles principles={data.principles} education={data.education} />,
        () => <Contact profile={data.profile} />,
        () => <Footer profile={data.profile} />,
    ];
    const mounted = useStagedMount(sections.length);
    const complete = mounted >= sections.length;

    useEffect(() => initSmoothScroll(), []);

    // Landing on /#work etc.: everything mounted in the first render, so jump there once laid out.
    useEffect(() => {
        const hash = window.location.hash;
        if (hash.length > 1 && !intro) requestAnimationFrame(() => document.querySelector(hash)?.scrollIntoView());
    }, []);

    useEffect(() => {
        const onKey = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setPalette((v) => !v);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    return (
        <MotionConfig reducedMotion="user">
            <Loader play={intro} name={data.profile.name} role={data.profile.role} onReveal={() => setReady(true)} />
            <Cursor />
            <div className="grain" aria-hidden />

            <Nav profile={data.profile} onPalette={() => setPalette(true)} sectionsReady={complete} />
            <CommandPalette open={palette} onClose={() => setPalette(false)} profile={data.profile} />

            <main>
                <Hero profile={{ ...data.profile, projectsTotal: data.projects_total }} ready={ready} handoff={intro} />
                {sections.slice(0, Math.min(mounted, sections.length - 1)).map((render, i) => (
                    <div key={i} className="cv">
                        {render()}
                    </div>
                ))}
            </main>
            {complete && <div className="cv">{sections[sections.length - 1]()}</div>}
            <SocialRail profile={data.profile} ready={ready} />
            <ViewSwitch ready={ready} />
            <ThemeToggle />
        </MotionConfig>
    );
}
