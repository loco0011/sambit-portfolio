<?php

namespace App\Http\Controllers;

use App\Support\PortfolioContent;
use Illuminate\Http\Response;
use Illuminate\Support\Carbon;

/**
 * sitemap.xml (home page plus every case study), generated so every URL follows APP_URL.
 */
class SeoController extends Controller
{
    public function sitemap(): Response
    {
        // When the content was last really changed: the admin override if there is one, else the config file.
        // Never now(): a lastmod that changes on every fetch teaches crawlers to ignore it.
        $updated = (PortfolioContent::override()?->updated_at
            ?? Carbon::createFromTimestamp(filemtime(config_path('portfolio.php'))))->toAtomString();

        $xml = '<?xml version="1.0" encoding="UTF-8"?>'."\n"
            .'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'."\n"
            .'  <url><loc>'.e(url('/')).'</loc><lastmod>'.$updated.'</lastmod><changefreq>monthly</changefreq><priority>1.0</priority></url>'."\n"
            .collect(PortfolioContent::caseStudies())->keys()
                ->map(fn ($slug) => '  <url><loc>'.e(route('work.show', $slug)).'</loc><lastmod>'.$updated.'</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>'."\n")
                ->implode('')
            .collect(PortfolioContent::get()['side_projects'] ?? [])->pluck('slug')
                ->map(fn ($slug) => '  <url><loc>'.e(route('apps.show', $slug)).'</loc><lastmod>'.$updated.'</lastmod><changefreq>monthly</changefreq><priority>0.7</priority></url>'."\n")
                ->implode('')
            .'</urlset>'."\n";

        return response($xml)->header('Content-Type', 'application/xml; charset=UTF-8');
    }

    /**
     * llms.txt (llmstxt.org): a plain Markdown summary for AI answer engines (ChatGPT, Perplexity, Claude,
     * Gemini), so they can quote accurate facts without running the React app. Built from the same content as the page.
     */
    public function llms(): Response
    {
        $c = PortfolioContent::get();
        $p = $c['profile'];
        $lines = [
            '# '.$p['name'],
            '',
            '> '.$p['name'].' is a '.$p['role'].' based in '.$p['location'].'. '.$p['headline'],
            '',
            '- Website: '.url('/'),
            '- Email: '.$p['email'],
            '- Availability: '.$p['availability'],
            '- Résumé (PDF): '.route('resume'),
            ...array_map(fn ($l) => '- '.$l['label'].': '.$l['url'], $p['links']),
            '',
            '## About',
            '',
            $c['manifesto'],
            '',
            '## Experience',
            '',
        ];
        foreach ($c['experience'] as $job) {
            $lines[] = '### '.$job['role'].', '.$job['company'].' ('.$job['period'].')';
            $lines[] = '';
            foreach ($job['points'] as $pt) {
                $lines[] = '- '.$pt;
            }
            $lines[] = '';
        }
        $lines[] = '## Case studies';
        $lines[] = '';
        foreach (PortfolioContent::caseStudies($c) as $slug => $project) {
            $lines[] = '- ['.$project['name'].']('.route('work.show', $slug).'): '.$project['kind'].'. '.$project['blurb']
                .(empty($project['stack']) ? '' : ' Built with '.implode(', ', $project['stack']).'.');
        }
        if (! empty($c['side_projects'])) {
            $lines[] = '';
            $lines[] = '## Side projects';
            $lines[] = '';
            foreach ($c['side_projects'] as $app) {
                $lines[] = '- ['.$app['name'].']('.route('apps.show', $app['slug']).'): '.$app['tag'].'. '.$app['kind'];
            }
        }
        $lines[] = '';
        $lines[] = '## Skills';
        $lines[] = '';
        foreach ($c['skills'] as $group) {
            $lines[] = '- '.$group['group'].': '.collect($group['items'])->map(fn ($i) => ltrim(explode('|', $i)[0], '*'))->implode(', ');
        }
        $lines[] = '';
        $lines[] = '## Education';
        $lines[] = '';
        $lines[] = $c['education']['degree'].', '.$c['education']['school'].' ('.$c['education']['period'].')';

        return response(implode("\n", $lines)."\n")->header('Content-Type', 'text/markdown; charset=UTF-8');
    }
}
