"""Static views of the published edition. No user weights or changes to source data."""
from html import escape as esc
from statistics import median
from pathlib import Path
from shutil import copyfile
import csv
import re
from urllib.parse import urlsplit

YRI = 'https://mycroftroark.github.io/youth-rights-index/'
NAMES = dict(global_score='Global Liberty Index', youth_score='Youth Rights Index',
             economic_score='Economic freedom', personal_score='Personal freedom',
             other_score='Other liberties', expression_score='Freedom of expression and information',
             legal_score='Youth legal autonomy', core_score='Youth core score',
             immigration_score='Immigration and travel', firearms_score='Firearm rights',
             fiscal_health_100='Fiscal health (interest proxy)', safety_security='Safety and security',
             association_civil_society='Association and civil society', movement='Freedom of movement',
             religion='Freedom of religion', majority_score='Age of majority', consent_score='Age of consent',
             driving_score='Driving age', purchase_score='Alcohol purchase', school_years_score='Compulsory school years',
             employment_score='Employment autonomy', homeschooling_score='Home education', voting_score='Voting autonomy',
             firearms_legal_score='Legal access to firearms', firearms_holdings_score='Civilian holdings score',
             immigration_ordinary_legal_baseline='Ordinary immigration baseline', immigration_legal_score='Legal immigration access')
NOTES = dict(global_score='The published weights are 45% economic freedom, 35% personal freedom and 20% other liberties.',
             youth_score='Legal autonomy accounts for 70% of the score. The remaining 30% comes from the core measures.',
             legal_score='This score combines 24 facets. Supervision at home and independent daytime movement share one facet. Missing evidence reduces coverage.',
             core_score='The core combines employment, schooling, civil capacity and voting. Age thresholds are converted to scores.',
             personal_score='This combines rule of law, safety, movement, religion, association, expression and conscription.',
             economic_score='This is a weighted average of the available economic inputs, rescaled from 100 points to 10.',
             other_score='The default weights are 50% youth rights, 25% firearm rights and 25% immigration and travel.',
             immigration_score='The default score combines legal access (80%) with migrant stock (20%).',
             expression_score='Eight measures cover peaceful expression, from criticism of government to access to information.',
             civil_capacity_score='The four inputs are the age of majority, the age of consent, driving age and access to alcohol purchases.',
             schooling_score='Compulsory school years account for 85% of this score and home education for 15%.',
             firearms_score='The index gives legal access 80% of the weight and civilian holdings 20%.')

# Show the edition's underlying input next to the derived points.
YEARS = dict(employment_score='employment_age', voting_score='voting_age',
             school_years_score='school_years', majority_score='majority_age',
             driving_score='driving_age', consent_score='consent_age')
TOPICS = dict(expression_score='Freedom of speech and access to information',
              homeschooling_score='Homeschooling laws and home education',
              voting_score='Voting age', employment_score='Employment age benchmarks',
              school_years_score='Years of compulsory education',
              earnings_control_score='Control of earnings by minors',
              bank_payments_score='Bank accounts and payments for minors',
              residential_lease_score='Residential leases for minors')
def build(out, base, data, meta, legal, expression, edition, year, home):
    countries = sorted(data.values(), key=lambda c:c['country'].casefold())
    n = len(countries)
    groups = {
        'Index scores':'global_score youth_score economic_score personal_score other_score expression_score immigration_score firearms_score'.split(),
        'Economic inputs':[k for k in countries[0] if k.endswith('_100') and k!='civilian_firearms_per_100'],
        'Personal freedom':'rule_of_law safety_security movement religion association_civil_society conscription_score'.split(),
        'Expression and information':expression,
        'Immigration and firearm rights':'immigration_legal_score immigration_ordinary_legal_baseline visitor_access_score foreign_hiring_score migrant_stock_score firearms_legal_score firearms_holdings_score'.split(),
        'Youth rights':'legal_score core_score employment_score schooling_score civil_capacity_score voting_score school_years_score homeschooling_score majority_score consent_score driving_score purchase_score'.split(),
        'Youth legal indicators':legal}
    keys = [k for g in groups.values() for k in g]
    young = set(groups['Youth rights']+legal+['youth_score'])
    labels = {k:NAMES.get(k) or (meta[k][0] if k in meta else re.sub('_(100|score)$','',k).replace('_',' ').capitalize()) for k in keys}
    slugs = {k:re.sub('_(100|score)$','',k).replace('_','-') for k in keys}
    assert len(set(slugs.values()))==len(keys)
    def country(c): return 'countries/'+c['iso3'].lower()+'/'
    def indicator(k): return 'indicators/'+slugs[k]+'/'
    def limit(k): return 100 if k.endswith('_100') else 10
    def fmt(v): return '—' if v is None else f'{v:.3f}'
    def coverage(c): return f'{c["weighted_legal_coverage"]:.1%}'
    def rank(c,k): return ranks[k][c['iso3']]
    ranks, stats = {}, {}
    for k in keys:
        field = k.removesuffix('_score')+'_rank'
        values = [c[k] for c in countries if c[k] is not None]
        assert values and min(values)>=0 and max(values)<=limit(k), k
        stats[k] = (len(values),median(values))
        ranks[k] = {c['iso3']:c[field] if field in c else None if c[k] is None else
                    1+sum(v>c[k]+1e-10 for v in values) for c in countries}
    copyfile(Path(__file__).with_name('explore.css'),out/'explore.css')
    copyfile(Path(__file__).with_name('lookup.js'),out/'lookup.js')
    assert set(home)==set(data)
    categories = {'Freely permitted':10,'Regulated':5,'Exceptional':2,'Prohibited':0,'Unknown':None}
    for iso,h in home.items():
        assert categories[h['homeschooling_category']]==h['homeschooling_score']==data[iso]['homeschooling_score']
    paths = ['', 'youth.html', 'weight-map.html']
    def link(path, text):
        return f'<a href="{base}{path}">{esc(text)}</a>'
    def yn(k): return 'youth' if k in young else 'global'
    def anchor(k): return 'youth' if k=='legal_score' else slugs[k]
    def page(path, title, desc, body):
        paths.append(path)
        dest = out/path/'index.html'
        dest.parent.mkdir(exist_ok=True, parents=True)
        url = base+path
        head = f'<title>{esc(title)} | {year}</title><link rel="canonical" href="{url}"><meta name="description" content="{esc(desc)}">'
        head += f'<meta property="og:title" content="{esc(title)}"><meta property="og:url" content="{url}"><meta property="og:description" content="{esc(desc)}"><meta property="og:type" content="website">'
        dest.write_text(f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
{head}<link rel="icon" href="{base}mark.svg"><link rel="stylesheet" href="{base}explore.css"></head>
<body><a class="skip" href="#main">Skip to content</a>
<header><a class="brand" href="{base}"><img src="{base}mark.svg" width="34" height="34" alt="">Global Liberty Index</a>
<nav>{link('countries/','Countries')}{link('indicators/','Indicators')}<a href="{YRI}">Youth Rights Index ↗</a></nav></header>
<main id="main"><div class="kicker">Published scores &nbsp; / &nbsp; {edition}</div>{body}</main>
<footer>{link('data/METHODOLOGY.md','Methodology')}{link('#data','Data and citation')}<a href="{YRI}#data">Youth Rights data</a>{link('data/RIGHTS.md','Sources and rights')}</footer></body></html>
""",encoding='utf8',newline='\n')
    def bar(v,k):
        if v is None: return '—'
        return f'<span class="bar"><i style="width:{100*v/limit(k):.4f}%"></i></span>{fmt(v)}'
    def table(headers,rows):
        return '<table><thead><tr>'+''.join(f'<th scope="col">{h}</th>' for h in headers)+'</tr></thead><tbody>'+''.join(rows)+'</tbody></table>'
    def lookup(with_categories=False):
        choices = ''
        if with_categories:
            options = ''.join(f'<option>{cat}</option>' for cat in categories)
            choices = f'<label>Home education<select id="category"><option value="">All categories</option>{options}</select></label>'
        return (f'<div id="lookup" hidden><label>Find a jurisdiction<input id="find" type="search" placeholder="Name or country code" autocomplete="off"></label>'
                f'{choices}<button type="button" id="reset">Clear</button><output id="matches" aria-live="polite"></output></div>'
                f'<script defer src="{base}lookup.js"></script>')
    def place(c,href):
        iso=c['iso3']
        return (f'<tr id="{iso}"><th scope="row">{link(href,c["country"])} '
                f'<a class="code" href="#{iso}" aria-label="Link to {esc(c["country"])} in this table" title="Link to this row">{iso}</a></th>')
    def classification(iso):
        h=home[iso]
        category=h['homeschooling_category']
        note=h['source_note']
        if not note or note=='Unknown':
            note=h['review_finding'] or 'Insufficient evidence to classify.'
        sources=[]
        note=esc(note)
        for u in (h['source_urls'] or '').split(' | '):
            if not u:
                continue
            uri=urlsplit(u)
            if uri.scheme in ('http','https') and uri.hostname:
                source=f'<a href="{esc(u)}">{esc(uri.hostname.removeprefix("www."))}</a>'
                if esc(u) in note:
                    note=note.replace(esc(u),source)
                else:
                    sources.append(source)
        if iso=='CAN':
            return (f'<td class="classification"><details><summary>{esc(category)}</summary>'
                    'Procedures vary by province and territory. Manitoba requires notification and progress reports. '
                    'New Brunswick requires an annual exemption application. '
                    f'<a href="{YRI}homeschooling-canada.html">Compare all 13 procedures and government sources</a>'
                    '</details></td>')
        detail=note+'<br><small>'+esc(h['evidence_status'])+'</small>'
        if sources:
            detail+='<br>'+' · '.join(sources)
        return f'<td class="classification"><details><summary>{esc(category)}</summary>{detail}</details></td>'
    def export(k,ordered):
        path=indicator(k)+slugs[k]+'.csv'
        (out/indicator(k)).mkdir(exist_ok=True,parents=True)
        with (out/path).open('w',encoding='utf-8-sig',newline='') as f:
            w=csv.writer(f)
            extra=['homeschooling_category'] if k=='homeschooling_score' else [YEARS[k]] if k in YEARS else []
            w.writerow(['edition','iso3','country','rank',k,'scale_max']+extra)
            for c in ordered:
                iso=c['iso3']
                w.writerow([edition,iso,c['country'],rank(c,k),c[k],limit(k)]+[(home[iso] if k=='homeschooling_score' else c)[col] for col in extra])
        return f'<a href="{base}{path}" download>All rankings (CSV)</a>'
    def note(): return '<p class="note">Higher scores indicate more freedom under the published weights. A dash means no score. Ties share a rank. Ranks use the stored values before display rounding.</p>'
    def pair(c):
        return ''.join(f'<a href="{base}{indicator(k)}">{labels[k]}<strong>{fmt(c[k])}<small> / 10</small></strong>Rank {rank(c,k)} of {stats[k][0]}</a>' for k in keys[:2])
    def row(c,k):
        return f'<tr id="m-{slugs[k]}"><th scope="row">{link(indicator(k)+"#"+c["iso3"],labels[k])}</th><td>{bar(c[k],k)}</td><td>{fmt(stats[k][1])}</td><td>{rank(c,k) or "—"} / {stats[k][0]}</td></tr>'
    def heading(group,ks):
        return f'<h2 id="{anchor(ks[0])}">{group}</h2>'
    def countryrow(c):
        return place(c,country(c))+f'<td>{fmt(c["global_score"])}</td><td>{fmt(c["youth_score"])}</td><td>{coverage(c)}</td></tr>'
    desc = f'Compare the Global Liberty Index and Youth Rights Index for {n} countries and jurisdictions. Explore scores, ranks and evidence coverage.'
    page('countries/', 'Country profiles · Global Liberty Index and Youth Rights Index',desc,
         f'<h1>Country profiles</h1><p>{desc} Both scores are out of 10. Coverage is the share of youth legal weight backed by evidence.</p>'+
         lookup()+table(['Jurisdiction','Global liberty','Youth rights','Coverage'], map(countryrow,countries)))
    desc = f'Compare {len(keys)} measures across {n} jurisdictions in the Global Liberty Index and Youth Rights Index.'
    page('indicators/', 'Indicators · Global Liberty Index and Youth Rights Index',desc,
         f'<h1>Indicators</h1><p>{desc} Each table shows the median and the number of jurisdictions scored.</p>'+
         ''.join(heading(g,ks)+'<ul>'+''.join('<li>'+link(indicator(k),labels[k])+'</li>' for k in ks)+'</ul>' for g,ks in groups.items()))
    for c in countries:
        iso, name = c['iso3'], c['country']
        desc = f'{name} ranks {c["global_rank"]} of {n} in the Global Liberty Index and {c["youth_rank"]} of {n} in the Youth Rights Index. Compare scores and legal coverage.'
        body = f'<h1><img src="{base}flags/{iso}.svg" alt="">{esc(name)}</h1><p>{esc(c["region"])} · {iso}</p><div class="pair">{pair(c)}</div>'
        body += f'<nav>{link("#country/"+iso+"/global","Adjust weights and view evidence")}<a href="#youth">Youth rights ↓</a>{link("data/GLI_Global_Liberty_"+year+".csv","Global scores (CSV)")}</nav>'+note()
        for g,ks in groups.items():
            body += heading(g,ks)
            if g=='Youth rights':
                body += f'<p>{c["legal_facets_scored"]} of 24 legal facets scored · {coverage(c)} weighted coverage. <a href="{YRI}#{iso}">Open in the Youth Rights Index ↗</a></p>'
            if g=='Youth legal indicators':
                body += '<p>Supervision at home and independent daytime movement share one facet.</p>'
            body += table(['Measure',f'Score / {limit(ks[0])}','Median','Rank / scored'],(row(c,k) for k in ks))
        page(country(c),name+' · Global Liberty Index and Youth Rights Index',desc,body)
    for g,ks in groups.items():
        for k in ks:
            label, high = labels[k], limit(k)
            count, mid = stats[k]
            index = 'Youth Rights Index' if k in young else 'Global Liberty Index'
            desc = f'{label} scores and ranks for {count} jurisdictions in the {year} {index}. The median score is {fmt(mid)} out of {high}.'
            topic = TOPICS.get(k,label)
            if k in YEARS:
                desc = f'Compare {topic.lower()} by country. See the input in years alongside the {year} Youth Rights Index score and rank for {count} jurisdictions.'
            if k=='homeschooling_score':
                desc = f'Compare homeschooling laws by country. Filter {count} classifications by home education rules, read country notes and check sources for the {year} Youth Rights Index.'
            if k=='expression_score':
                desc = f'Compare freedom of speech and access to information in {count} jurisdictions. Explore eight measures, from criticism of government to media freedom.'
            rule = NOTES.get(k) or (meta[k][2] if k in legal else '')
            body = f'<h1>{esc(label)}</h1><p>{esc(g)} · {index}</p>'
            if rule: body += '<p>'+esc(rule)+'</p>'
            body += f'<div class="pair"><div>Jurisdictions scored<strong>{count}<small> / {n}</small></strong></div><div>Median score<strong>{fmt(mid)}<small> / {high}</small></strong></div></div>'
            file = 'Youth_Rights' if k in young else 'Expression' if k in expression else 'Global_Liberty'
            if k in {'school_years_score','majority_score','consent_score','driving_score','purchase_score'}: file = 'Youth_Core'
            ordered = sorted(countries,key=lambda c:rank(c,k) or n+1)
            is_home = k=='homeschooling_score'
            if is_home:
                file='Homeschooling'
            body += '<nav>'+link('#'+yn(k)+'/'+k,'Interactive map and weights')+export(k,ordered)+link('data/GLI_'+file+'_'+year+'.csv','Source table (CSV)')+link('indicators/#'+anchor(ks[0]),'Related measures')+'</nav>'+note()
            if is_home:
                body+='<p>Can families choose home education? Regulated routes have conditions that vary by jurisdiction. Exceptional routes require special circumstances. National classifications can mask regional differences. See <a href="'+YRI+'homeschooling-canada.html">homeschooling in Canada by province and territory</a>. The classification for Papua New Guinea is provisional.</p><p class="note">Select a category in the table to read the evidence from this edition. Unknown means there was insufficient evidence to classify.</p>'
            elif k in YEARS:
                body+='<p>The years column shows the input used in this edition. Decimal values can combine different local rules. The rank follows the score. Check local sources for exceptions and changes.</p>'
                if k=='employment_score':
                    body+='<p>A zero is a scoring benchmark. Restrictions on hours, tasks and approval may still apply. See '+link(indicator('work_entry_score'),'entry into work')+' and '+link(indicator('working_hours_score'),'working hours')+'.</p>'
            elif k in young:
                body+='<p class="note">These are index scores. Age and duration thresholds have been converted to points.</p>'
            if k in ('light_work_score','restricted_work_score','employment_score','work_entry_score'):
                body+=f'<p><a href="{YRI}work-ages.html">Compare minimum ages for light and hazardous work in 107 jurisdictions</a></p>'
            if k in legal or k=='youth_score':
                body+=f'<p><a href="{YRI}#evidence">Find the source records behind each score</a></p>'
            if k in legal or k in ('youth_score','homeschooling_score'):
                gallery = f'{YRI}maps.html#{slugs[k]}'
                body += (f'<details><summary style="cursor:pointer;color:#1645af;font-weight:600">World map · {esc(label)}</summary>'
                         f'<a href="{gallery}"><img loading="lazy" width="2000" height="1370" style="width:100%;height:auto" '
                         f'src="{YRI}maps/{slugs[k]}.png" alt="{esc(label)} world map. See the table for individual scores."></a>'
                         f'<p><a href="{gallery}">Download or embed this map</a> · <a href="{YRI}maps.html">All youth rights maps</a></p></details>')
            def result(c):
                start=place(c,country(c)+'#m-'+slugs[k])
                detail=classification(c['iso3']) if is_home else ''
                if k in YEARS:
                    years=c[YEARS[k]]
                    detail=f'<td class="years">{years if years is not None else "—"}</td>'
                return start+detail+f'<td>{rank(c,k) or "—"}</td><td>{bar(c[k],k)}</td></tr>'
            headers=['Jurisdiction']+(['Category'] if is_home else ['Years'] if k in YEARS else [])+['Rank',f'Score / {high}']
            body += lookup(is_home)+table(headers,map(result,ordered))
            if k in young:
                body+=f'<nav><a href="{YRI}topics.html">Youth rights by topic</a><a href="{YRI}compare.html">Compare countries on shared evidence</a></nav>'
            if k=='expression_score':
                body+='<h2>Eight measures of freedom of expression</h2><ul>'+''.join('<li>'+link(indicator(m),labels[m])+'</li>' for m in expression)+'</ul>'
            title=topic+' by country' if k in TOPICS or k in YEARS else label+' rankings'
            page(indicator(k),title+' · '+index,desc,body)
    assert len(set(paths))==len(paths)
    (out/'sitemap.txt').write_text(''.join(base+p+'\n' for p in paths),encoding='utf8',newline='\n')
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{base}{p}</loc></url>\n' for p in paths)+'</urlset>\n'
    (out/'sitemap.xml').write_text(xml,encoding='utf8',newline='\n')
