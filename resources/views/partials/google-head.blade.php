{{-- GTM + GA4, production only.
     The data layer and the page-load timestamp are set up immediately, so nothing is lost, but the
     two scripts (~150 KB of JS) are fetched only on the first interaction, or shortly after the page
     has finished loading, so they never compete with the first screen for the network or CPU. --}}
@php($google = config('services.google'))
@if (app()->isProduction() && ($google['gtm'] || $google['ga4']))
    <script>
        window.dataLayer = window.dataLayer || [];
        function gtag() { dataLayer.push(arguments); }
        @if ($google['gtm'])
            dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
        @endif
        @if ($google['ga4'])
            gtag('js', new Date());
            gtag('config', @json($google['ga4']));
        @endif
        (function () {
            var urls = [
                @if ($google['gtm']) 'https://www.googletagmanager.com/gtm.js?id=' + @json($google['gtm']), @endif
                @if ($google['ga4']) 'https://www.googletagmanager.com/gtag/js?id=' + @json($google['ga4']), @endif
            ];
            var events = ['pointerdown', 'pointermove', 'keydown', 'touchstart', 'scroll', 'wheel'];
            var done = false;
            function load() {
                if (done) return;
                done = true;
                events.forEach(function (e) { removeEventListener(e, load, true); });
                urls.forEach(function (src) {
                    var s = document.createElement('script');
                    s.async = true;
                    s.src = src;
                    document.head.appendChild(s);
                });
            }
            events.forEach(function (e) { addEventListener(e, load, { capture: true, passive: true, once: true }); });
            addEventListener('load', function () { setTimeout(load, 6000); });
        })();
    </script>
@endif
