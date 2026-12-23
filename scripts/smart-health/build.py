from pathlib import Path
import json, html, csv, shutil, os
from datetime import date
from xml.sax.saxutils import escape as xe
ROOT=Path(__file__).parent; OUT=Path(os.getenv('QXL_OUT',str(ROOT/'public'))).resolve(); DIR=OUT/'health-tools'; AS=DIR/'assets'; AS.mkdir(parents=True,exist_ok=True)
BASE=os.getenv('QXL_BASE_URL','https://qxldiagnostics.com').rstrip('/')
LIVE=os.getenv('QXL_CLINICAL_RELEASE')=='1'
REVIEW=os.getenv('QXL_REVIEW_DATE','')
if LIVE:
 try: date.fromisoformat(REVIEW)
 except ValueError: raise SystemExit('Set a real YYYY-MM-DD QXL_REVIEW_DATE only after documented clinical review.')
E=html.escape
REF={
'harrison':("Harrison’s Principles of Internal Medicine, 22nd ed. (2025), textbook background (general reference; no specific chapter or page citation)",'https://www.ncbi.nlm.nih.gov/nlmcatalog/136621'),
 'tietz':('Tietz Textbook of Laboratory Medicine, 7th ed., Nader Rifai, textbook background (general reference; no specific chapter or page citation)','https://shop.elsevier.com/books/tietz-textbook-of-laboratory-medicine/rifai/978-0-323-77572-4'),
'bmi':('WHO BMI classification and Asian population considerations','https://pubmed.ncbi.nlm.nih.gov/14726171/'),
'mifflin':('Mifflin et al. 1990. Predictive equation for resting energy expenditure','https://pubmed.ncbi.nlm.nih.gov/2305711/'),
'nin':('ICMR–NIN Dietary Guidelines for Indians 2024','https://www.nin.res.in/dietaryguidelines.html'),
'hydration':('ICMR–NIN Dietary Guidelines for Indians 2024','https://www.nin.res.in/dietaryguidelines.html'),
'deurenberg':('Deurenberg et al. 1991. BMI and prediction of body fatness','https://pubmed.ncbi.nlm.nih.gov/2043597/'),
'sleep':('CDC: About sleep','https://www.cdc.gov/sleep/about/'),
'osa':('American Thoracic Society: STOP and STOP-Bang background (not reproduced)','https://site.thoracic.org/assemblies/srn/sleep-related-questionnaires/stop-bang'),
'metabolic':('Alberti et al. Harmonizing the metabolic syndrome, 2009','https://pubmed.ncbi.nlm.nih.gov/19805654/'),
'prevention':('ADA Standards of Care 2026: screening and diagnosis; Indian programme guidance also applies','https://doi.org/10.2337/dc26-S002'),
'lipid':('ACC/AHA 2026 dyslipidemia guideline','https://doi.org/10.1016/j.jacc.2025.11.016'),
'lpa':('National Lipid Association 2024 focused Lp(a) update','https://www.lipid.org/resource/a-focused-update-to-the-2019-nla-scientific-statement-on-use-of-lipoproteina-in-clinical-practice/'),
'homa':('Matthews et al. Homeostasis model assessment, 1985','https://pubmed.ncbi.nlm.nih.gov/3899825/'),
'bp':('American Heart Association: hypertensive crisis and emergency symptoms','https://www.heart.org/en/health-topics/high-blood-pressure/understanding-blood-pressure-readings/hypertensive-crisis-when-you-should-call-911'),
'ada':('ADA Standards of Care in Diabetes 2026','https://diabetesjournals.org/care/issue/49/Supplement_1'),
'glp1':('ADA Standards of Care 2026: pharmacologic and weight management guidance; check the individual drug label','https://diabetesjournals.org/care/issue/49/Supplement_1'),
'acog':('ACOG: patient education and pregnancy dating guidance','https://www.acog.org/womens-health'),
'nhm':('National Health Mission India: maternal health programme guidance','https://nhm.gov.in/'),
'hmb':('NICE NG88: Heavy menstrual bleeding','https://www.nice.org.uk/guidance/ng88'),
'cervical':('National Health Mission India: medical officer NCD training module 2025–26','https://nhm.gov.in/New-Update-2025-26/Whats-new/NCD-Medical-Officers.pdf'),
'bone':('USPSTF 2025 osteoporosis screening','https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/osteoporosis-screening'),
'stone':('European Association of Urology: urolithiasis guideline','https://uroweb.org/guidelines/urolithiasis'),
'kdigo':('KDIGO 2024 CKD evaluation and management guideline','https://kdigo.org/guidelines/ckd-evaluation-and-management/'),
'liver':('AASLD: MASLD clinical resources','https://www.aasld.org/'),
'b12':('NICE NG239: Vitamin B12 deficiency','https://www.nice.org.uk/guidance/ng239'),
'vitd':('Endocrine Society 2024: Vitamin D for prevention of disease','https://www.endocrine.org/clinical-practice-guidelines/vitamin-d-for-prevention-of-disease'),
'gi':('Evidence-based clinical guidelines for chronic diarrhoea 2023','https://pmc.ncbi.nlm.nih.gov/articles/PMC11633876/'),
'coeliac':('British Society of Gastroenterology 2026 adult coeliac disease guidelines','https://gut.bmj.com/content/early/2026/07/09/gutjnl-2025-337747'),
'general':('Harrison’s 22nd ed.; clinical assessment background; general reference','https://www.ncbi.nlm.nih.gov/nlmcatalog/136621'),
'crc':('USPSTF colorectal cancer screening','https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/colorectal-cancer-screening'),
'psa':('American Cancer Society 2026 guideline for early detection of prostate cancer','https://pubmed.ncbi.nlm.nih.gov/43018083/'),
'uspstfpsa':('USPSTF PSA shared decision-making recommendation','https://www.uspreventiveservicestaskforce.org/uspstf/recommendation/prostate-cancer-screening')}
GROUP={'A':'General health, fitness and lifestyle','B':'Cardiac and metabolic health','C':'Women’s health and fertility','D':'Kidney, liver, gastrointestinal and nutritional health','E':'Preventive and speciality health'}
KN=['ಆರೋಗ್ಯಕರ ತೂಕದ ಅಂದಾಜು','ಮೂಲ ಚಯಾಪಚಯ ದರ','ದೈನಂದಿನ ಕ್ಯಾಲೊರಿ ಅಗತ್ಯ','ಪ್ರೋಟೀನ್ ಅಗತ್ಯ','ನೀರಿನ ಸೇವನೆಯ ಮಾರ್ಗದರ್ಶಿ','ದೇಹದ ಕೊಬ್ಬಿನ ಅಂದಾಜು','ನಿದ್ರೆಯ ಅವಧಿ','ನಿದ್ರೆಯಲ್ಲಿ ಉಸಿರಾಟದ ತೊಂದರೆ','ಚಯಾಪಚಯ ಸಿಂಡ್ರೋಮ್','ಮುನ್ನೆಚ್ಚರಿಕೆ ಆರೋಗ್ಯ ಪರೀಕ್ಷೆ','ನಾನ್ ಎಚ್‌ಡಿಎಲ್ ಕೊಲೆಸ್ಟ್ರಾಲ್','ಅಪೋಬಿ ಅಪೋಎ1 ಅನುಪಾತ','ಲಿಪೋಪ್ರೋಟೀನ್ ಎ','ಇನ್ಸುಲಿನ್ ಪ್ರತಿರೋಧದ ಅಂದಾಜು','ನಾಡಿ ಒತ್ತಡ','ಸರಾಸರಿ ಧಮನಿಯ ಒತ್ತಡ','ಪೂರ್ವ ಮಧುಮೇಹ','ಮಧುಮೇಹ ಮೇಲ್ವಿಚಾರಣೆ','ಜಿಎಲ್‌ಪಿ-1 ಚಿಕಿತ್ಸೆ ಮೇಲ್ವಿಚಾರಣೆ','ಟ್ರೈಗ್ಲಿಸರೈಡ್ ಎಚ್‌ಡಿಎಲ್ ಅನುಪಾತ','ಋತುಚಕ್ರ','ಅಂಡೋತ್ಪತ್ತಿ ಅಂದಾಜು','ಹೆರಿಗೆಯ ನಿರೀಕ್ಷಿತ ದಿನಾಂಕ','ಗರ್ಭಾವಸ್ಥೆಯ ವಾರ','ಗರ್ಭಾವಸ್ಥೆಯ ಪರೀಕ್ಷೆಗಳು','ಅಧಿಕ ಋತುಸ್ರಾವ','ಗರ್ಭಧಾರಣೆಗೆ ಪೂರ್ವ ಸಿದ್ಧತೆ','ಗರ್ಭಾವಸ್ಥೆಯ ಮಧುಮೇಹ','ಗರ್ಭಕಂಠದ ಕ್ಯಾನ್ಸರ್ ತಪಾಸಣೆ','ಋತುಬಂಧದ ನಂತರ ಮೂಳೆ ಆರೋಗ್ಯ','ಮೂತ್ರಪಿಂಡದ ಕಲ್ಲು','ಮೂತ್ರ ಅಲ್ಬುಮಿನ್ ಕ್ರಿಯಾಟಿನಿನ್ ಅನುಪಾತ','ದೀರ್ಘಕಾಲದ ಮೂತ್ರಪಿಂಡ ಕಾಯಿಲೆ','ಎಎಸ್‌ಟಿ ಎಎಲ್‌ಟಿ ಅನುಪಾತ','ಕೊಬ್ಬಿನ ಯಕೃತ್ತು','ವಿಟಮಿನ್ ಬಿ12 ಕೊರತೆ','ವಿಟಮಿನ್ ಡಿ ಕೊರತೆ','ಹೊಟ್ಟೆ ಉಬ್ಬರ','ದೀರ್ಘಕಾಲದ ಅತಿಸಾರ','ಸೀಲಿಯಾಕ್ ಕಾಯಿಲೆ','ಕೂದಲು ಉದುರುವಿಕೆ','ಸಂಧಿ ನೋವು','ದೊಡ್ಡ ಕರುಳಿನ ಕ್ಯಾನ್ಸರ್ ತಪಾಸಣೆ','ಪ್ರಾಸ್ಟೇಟ್ ಆರೋಗ್ಯ','ಓಟಗಾರರ ಆರೋಗ್ಯ']
FORMULAS={16:'Reference weight = BMI boundary × height in metres squared.',17:'REE = 10 × weight (kg) + 6.25 × height (cm) − 5 × age (years) + 5 for the male coefficient or −161 for the female coefficient.',18:'Estimated daily energy = Mifflin–St Jeor REE × approximate activity factor (1.2, 1.375, 1.55 or 1.725).',19:'Reference protein = 0.83 × appropriate reference body weight (kg), grams/day.',21:'Estimated body fat % = 1.2 × BMI + 0.23 × age − 10.8 × sex coefficient − 5.4, with male = 1 and female = 0.',22:'Compare actual sleep with CDC adult bands: 18–60 at least 7 h; 61–64 7–9 h; 65+ 7–8 h.',24:'Count waist ≥90 cm male or ≥80 cm female; fasting TG ≥150; HDL <40 male or <50 female; BP ≥130 systolic or ≥85 diastolic; fasting glucose ≥100 mg/dL. Applicable treatment counts for each non-waist component.',26:'Non-HDL (mg/dL) = total cholesterol − HDL cholesterol.',27:'ApoB/ApoA1 = ApoB ÷ ApoA1 in identical mass units.',28:'NLA categories: <30, 30 to <50, ≥50 mg/dL; or <75, 75 to <125, ≥125 nmol/L.',29:'HOMA1-IR = fasting glucose (mg/dL) × fasting insulin (µIU/mL) ÷ 405.',30:'Pulse pressure = systolic BP − diastolic BP.',31:'Estimated MAP = (systolic BP + 2 × diastolic BP) ÷ 3.',32:'ADA thresholds: HbA1c 5.7–6.4% / ≥6.5%; fasting plasma glucose 100–125 / ≥126 mg/dL; two-hour OGTT 140–199 / ≥200 mg/dL (prediabetes / diabetes range).',35:'TG/HDL = triglycerides ÷ HDL, both mg/dL.',36:'Next expected period = first day of last period + usual cycle length.',37:'Estimated ovulation = next expected period −14 days; displayed interval from five days before to one day after that estimate.',38:'Estimated delivery date = first day of reliable last menstrual period + 280 days.',39:'Gestational age = completed days since LMP ÷ 7, with remaining days.',47:'ACR (mg/g) = urine albumin (mg/L) ÷ urine creatinine (g/L). Categories A1 <30, A2 30–300, A3 >300 mg/g.',48:'KDIGO GFR categories: G1 ≥90, G2 60–89, G3a 45–59, G3b 30–44, G4 15–29, G5 <15 mL/min/1.73m². ACR categories as above.',49:'AST/ALT = AST (U/L) ÷ ALT (U/L).'}
TOOLS=[]
for line in (ROOT/'tools.tsv').read_text().splitlines():
 id,title,slug,group,hook,description,fields,ref,tests,limits=line.split('|'); fs=[]
 for spec in fields.split(';'):
  k,label,t,*a=spec.split('~'); f=dict(key=k,label=label,type=t)
  if t=='n':f.update(min=float(a[0]),max=float(a[1]))
  if t=='s':f['options']=[dict(label=x.rsplit(':',1)[0],value=x.rsplit(':',1)[1]) for x in a[0].split(',')]
  fs.append(f)
 TOOLS.append(dict(id=int(id),title=title,slug=slug,group=group,hook=hook,description=description,fields=fs,ref=ref,tests=tests,limits=limits,kn=KN[int(id)-16]))
assert [t['id'] for t in TOOLS]==list(range(16,61)); assert len({t['slug'] for t in TOOLS})==45
for name in ['engine.mjs','client.mjs','style.css','woman.svg']:shutil.copyfile(ROOT/name,AS/name)
if (ROOT/'assets-src'/'woman.png').exists():shutil.copyfile(ROOT/'assets-src'/'woman.png',AS/'woman.png')
# Raster social preview generated locally from original SVG if CairoSVG available.
try:
 import cairosvg
 cairosvg.svg2png(url=str(ROOT/'woman.svg'),write_to=str(AS/'woman.png'),output_width=1200,output_height=750)
except ImportError: pass
(AS/'tools.json').write_text(json.dumps(TOOLS,ensure_ascii=False,indent=2))
(ROOT/'tools.json').write_text(json.dumps(TOOLS,ensure_ascii=False,indent=2))
status='index, follow' if LIVE else 'noindex, follow'
reviewer='Dr Shantakumar Muruda, MD (Medical Biochemistry), Senior Consultant Biochemist and Founder & CEO, QXL Diagnostics Super Speciality Lab, Bengaluru'
reviewtext=f'Medically reviewed by {reviewer}. Review date: {REVIEW}.' if LIVE else f'Proposed medical reviewer and project sponsor: {reviewer}. Implementation pending signed clinical validation.'
logo='QXL Diagnostics · Smart Health'
# Search snippets under ~70 characters get rewritten by search engines; short tool summaries get the standard context line.
def meta_desc(d): return d if len(d)>=110 else d+' Free educational tool from QXL Diagnostics, Bengaluru. Not a diagnosis.'
def shell(title,desc,path,body,schema=None,script=''):
 url=BASE+path; sd=f'<script type="application/ld+json">{json.dumps(schema,ensure_ascii=False).replace("<","\\u003c")}</script>' if schema else ''
 image=f'<meta property="og:image" content="{BASE}/health-tools/assets/woman.png"><meta name="twitter:card" content="summary_large_image">' if (AS/'woman.png').exists() else '<meta name="twitter:card" content="summary">'
 return f'''<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{E(title)} | QXL Diagnostics</title><meta name="description" content="{E(desc,quote=True)}"><meta name="robots" content="{status}"><link rel="canonical" href="{E(url)}"><meta property="og:title" content="{E(title)} | QXL Diagnostics"><meta property="og:description" content="{E(desc,quote=True)}"><meta property="og:url" content="{E(url)}"><meta property="og:type" content="website">{image}<link rel="stylesheet" href="/health-tools/assets/style.css">{sd}</head><body><header><nav><a href="/">{logo}</a><a href="/health-tools">All tools</a><a href="/packages">Health packages</a></nav></header><main>{body}</main><footer>QXL Diagnostics Super Speciality Lab · Bengaluru · <a href="https://wa.me/919964639639">Contact QXL</a><p>Educational health information. Not a diagnosis or prescription. No health responses are transmitted by these calculators.</p></footer>{script}</body></html>'''
def field(f):
 key=E(f['key']); label=E(f['label']); t=f['type']; attr=f'id="{key}" name="{key}" required'
 if t=='n': inp=f'<input {attr} type="number" inputmode="decimal" step="any" min="{f["min"]}" max="{f["max"]}">'
 elif t=='d': inp=f'<input {attr} type="date">'
 else:
  opts=f['options'] if t=='s' else [{'label':'Yes','value':'yes'},{'label':'No','value':'no'}]
  inp=f'<select {attr}><option value="">Choose an answer</option>'+''.join(f'<option value="{E(o["value"])}">{E(o["label"])}</option>' for o in opts)+'</select>'
 return f'<div><label for="{key}">{label}</label>{inp}</div>'
for t in TOOLS:
 p=f'/health-tools/{t["slug"]}'; dest=DIR/t['slug'];dest.mkdir(exist_ok=True); refs=list(dict.fromkeys([t['ref'],'harrison','tietz']+(['uspstfpsa'] if t['id']==59 else [])))
 refhtml=''.join(f'<li><a href="{E(REF[r][1])}" rel="noopener noreferrer">{E(REF[r][0])}</a></li>' for r in refs)
 related=[x for x in TOOLS if x['group']==t['group'] and x['id']!=t['id']][:4]
 rel=''.join(f'<li><a href="/health-tools/{x["slug"]}">{E(x["title"])}</a></li>' for x in related)
 schema={'@context':'https://schema.org','@graph':[{'@type':'MedicalWebPage','@id':BASE+p+'#page','url':BASE+p,'name':t['title'],'description':t['description'],'inLanguage':'en-IN','publisher':{'@type':'Organization','name':'QXL Diagnostics Super Speciality Lab','url':BASE},'mainEntity':{'@id':BASE+p+'#tool'},'citation':[REF[r][1] for r in refs],**({'reviewedBy':{'@type':'Person','name':'Dr Shantakumar Muruda','jobTitle':'Senior Consultant Biochemist and Founder & CEO','honorificSuffix':'MD (Medical Biochemistry)','worksFor':{'@type':'Organization','name':'QXL Diagnostics Super Speciality Lab','url':BASE}},'lastReviewed':REVIEW} if LIVE else {})},{'@type':'WebApplication','@id':BASE+p+'#tool','name':t['title'],'url':BASE+p,'applicationCategory':'HealthApplication','operatingSystem':'Any modern web browser','offers':{'@type':'Offer','price':'0','priceCurrency':'INR'}},{'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'QXL Diagnostics','item':BASE+'/'},{'@type':'ListItem','position':2,'name':'Health Tools','item':BASE+'/health-tools'},{'@type':'ListItem','position':3,'name':t['title'],'item':BASE+p}]}]}
 conf=json.dumps(t,ensure_ascii=False).replace('<','\\u003c')
 body=f'''<a href="/health-tools">← All health tools</a><section class="hero"><div><span class="pill">{E(GROUP[t['group']])}</span><h1>{E(t['title'])}</h1><p lang="kn">{E(t['kn'])}</p><p>{E(t['description'])}</p></div>{'<img src="/health-tools/assets/woman.svg" width="480" height="300" alt="Original illustration of a South Indian woman reviewing health information on a phone">' if t['group'] in ['A','C'] else ''}</section><p class="note">Free educational tool · No login · Results calculated locally on your device.</p><p class="warning">{E(t['limits'])}</p><form id="calculator" method="dialog" autocomplete="off"><h2>Enter your information</h2><div class="fields">{''.join(field(f) for f in t['fields'])}</div><p><label><input style="width:auto" type="checkbox" required id="applicability"> I have read the limitations and this tool is appropriate for my circumstances.</label></p><button type="submit" disabled id="calculate">Calculate / check</button><button type="reset">Clear</button><noscript>JavaScript is required for the interactive calculator. You can still read the explanation below.</noscript></form><section id="result" hidden tabindex="-1" aria-live="polite"><h2></h2><p></p></section><section class="card" id="context" hidden><h2>Tests to discuss only if clinically indicated</h2><p>{E(t['tests'])}</p><p>Confirm the indication with a healthcare professional before using the QXL test catalogue.</p></section><section class="card"><h2>How this tool works</h2><p>{E(t['description'])}</p><p>{E(FORMULAS.get(t['id'],'This is a rule-based educational checklist; no validated probability or diagnostic score is claimed.'))}</p><h2>What should I do with the result?</h2><p>{E(t['limits'])} A healthcare professional can interpret the result in the context of your history and examination. No result should delay emergency care.</p><h2>What investigations might be relevant?</h2><p>{E(t['tests'])} Do not book an investigation solely because it is mentioned here.</p><h2>Clinical references</h2><p class="note">{E(reviewtext)}</p><ul>{refhtml}</ul></section><section class="card"><h2>Related QXL health tools</h2><ul>{rel}</ul></section><script type="application/json" id="tool-config">{conf}</script>'''
 (dest/'index.html').write_text(shell(t['title'],meta_desc(t['description']),p,body,schema,'<script type="module" src="/health-tools/assets/client.mjs"></script>'))
body='<section class="hero"><div><span class="pill">QXL Smart Health</span><h1>Free interactive health tools</h1><p>Know your numbers. Know your health. Explore 45 calculators, result explainers and educational assessments for adults in Bengaluru.</p></div><img src="/health-tools/assets/woman.svg" width="480" height="300" alt="Illustration of a South Indian woman using digital health information"></section><p class="warning">Educational tools only. Do not use them for diagnosis or delay urgent care.</p>'
if LIVE: body+=f'<p class="note">{E(reviewtext)}</p>'
for g,title in GROUP.items():
 body+=f'<h2>{E(title)}</h2><div class="cards">'+''.join(f'<article class="card"><a href="/health-tools/{t["slug"]}">{E(t["title"])}</a><p lang="kn">{E(t["kn"])}</p><p>{E(t["description"])}</p></article>' for t in TOOLS if t['group']==g)+'</div>'
ORDER=[t for g in GROUP for t in TOOLS if t['group']==g]
HUB={'@context':'https://schema.org','@graph':[{'@type':'CollectionPage','@id':BASE+'/health-tools#page','url':BASE+'/health-tools','name':'Free Health Calculators and Assessments','description':'45 free interactive health calculators, screening guides and result explainers from QXL Diagnostics Bengaluru.','inLanguage':'en-IN','mainEntity':{'@type':'ItemList','numberOfItems':len(ORDER),'itemListElement':[{'@type':'ListItem','position':i+1,'name':t['title'],'url':f"{BASE}/health-tools/{t['slug']}"} for i,t in enumerate(ORDER)]}},{'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'QXL Diagnostics','item':BASE+'/'},{'@type':'ListItem','position':2,'name':'Health Tools','item':BASE+'/health-tools'}]}]}
(DIR/'index.html').write_text(shell('Free Health Calculators and Assessments','45 free interactive health calculators, screening guides and result explainers from QXL Diagnostics Bengaluru.','/health-tools',body,HUB))
# Stage sitemap outside public unless release explicitly approved.
urls=[BASE+'/health-tools']+[BASE+'/health-tools/'+t['slug'] for t in TOOLS]
sitemap='<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+xe(u)+'</loc></url>' for u in urls)+'</urlset>'
(ROOT/'sitemap-health-tools.xml').write_text(sitemap)
if LIVE:(OUT/'sitemap-health-tools.xml').write_text(sitemap)
else:(OUT/'sitemap-health-tools.xml').unlink(missing_ok=True)
with (ROOT/'social-campaigns.csv').open('w',newline='',encoding='utf-8-sig') as f:
 w=csv.writer(f);w.writerow(['ID','Tool','Kannada search label','Video opening 0–3s','Explain 3–10s','Demo 10–22s','CTA 22–30s','Caption','URL','Visual direction','Alt text'])
 for t in TOOLS:
  url=BASE+'/health-tools/'+t['slug']
  w.writerow([t['id'],t['title'],t['kn'],t['hook'],t['description'],'Show the tool with fictional demonstration inputs, then explain its limitations: '+t['limits'],'Try the free educational tool on QXL Diagnostics: '+url,t['hook']+' '+t['description']+' Educational only; not a diagnosis. '+url+' #QXLDiagnostics #BengaluruHealth #HealthTools',url,'Original illustration or consented South Indian adult female presenter where clinically appropriate; otherwise neutral diagrams or screen recording.','Illustration or demo of '+t['title']+' on QXL Smart Health'])
print(f'Built {len(TOOLS)} interactive pages and hub. Mode: {status}.')
