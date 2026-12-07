{{-- First frame of the boot intro ("Lens"), in the HTML so it paints before any JavaScript has loaded:
     the Shades Dev as a dim standby silhouette. Loader.jsx takes this markup over and plays the rest
     (LEDs, glints, the scan that lights him up, the name decode), then removes it.
     Shown only when the inline script in <head> sets html[data-intro]: first visit of the session,
     JavaScript on, no reduced-motion preference. --}}
@php($leds = [[31.3, 36.1], [68.4, 44.4]])
@php($glints = [[47.2, 29.4, 4.4], [58.4, 32.1, 5.6]])
<div id="boot" class="boot fixed inset-0 z-[100] place-items-center overflow-hidden bg-ink" role="status" aria-label="Loading {{ $name }}'s portfolio">
    <div data-hud class="eyebrow pointer-events-none absolute inset-5 grid grid-cols-2 content-between gap-3 md:inset-10">
        <span>Operator</span>
        <span class="text-right">{{ request()->getHost() }}</span>
        <span>22.57°N 88.36°E · Kolkata</span>
        <span class="text-right">Status <b data-status class="font-normal text-fg">standby</b></span>
    </div>

    {{-- Full width, so the decoding name (its width changes every frame) re-centres only its own text, never the layout --}}
    <div class="flex w-full flex-col items-center" aria-hidden="true">
        <div data-fig class="boot-fig relative will-change-transform">
            <img data-dim src="/images/hero/dev-1.webp" alt="" width="932" height="936" fetchpriority="high" class="hero-mask boot-dim absolute inset-0 h-full w-full object-contain">
            <img data-img src="/images/hero/dev-1.webp" alt="" width="932" height="936" class="hero-mask absolute inset-0 h-full w-full object-contain" style="clip-path: inset(0 0 100% 0)">
            @foreach ($leds as [$x, $y])
                <i data-led class="boot-led" style="left: {{ $x }}%; top: {{ $y }}%"></i>
            @endforeach
            @foreach ($glints as [$x, $y, $w])
                <i data-glint class="boot-glint" style="left: {{ $x }}%; top: {{ $y }}%; width: {{ $w }}%"></i>
            @endforeach
            <div data-scan class="boot-scan"></div>
            <div data-shine class="boot-shine"><i></i></div>
        </div>
        <div data-txt class="relative -mt-[clamp(16px,3vh,40px)] w-full text-center">
            <div data-name class="display min-h-[1em] whitespace-pre text-[clamp(2rem,min(7vw,9vh),5rem)]"></div>
            <div data-role class="boot-role eyebrow mt-3.5 min-h-[1.4em]"></div>
        </div>
    </div>

    <button type="button" data-skip class="eyebrow absolute bottom-16 left-1/2 -translate-x-1/2 transition-colors hover:text-fg md:bottom-10">
        Skip intro
    </button>
</div>
