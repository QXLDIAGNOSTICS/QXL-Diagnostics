#!/usr/bin/env bash
# audit-checks.sh — 2-minute health check after each deploy. Needs curl and node.
#   bash audit-checks.sh            (PSI_KEY=... for PageSpeed field data)
set -uo pipefail
SITE="qxldiagnostics.com"

echo "== Redirects (each should be ONE hop to https://$SITE/...) =="
for u in "http://$SITE/" "http://www.$SITE/" "https://www.$SITE/" "https://qxldiagnostics.in/" "https://www.qxldiagnostics.in/" "https://$SITE/hematology/" "https://$SITE/tests/hba1c-test-bangalore"; do
  printf '%-50s ' "$u"
  curl -s -o /dev/null -w '%{http_code} -> %{redirect_url}\n' "$u"
done

echo; echo "== Hops from www (expect a single 301/308 then 200) =="
curl -sIL "https://www.$SITE/" | grep -iE '^(HTTP/|location:)'

echo; echo "== Soft 404 check (expect 404) =="
curl -s -o /dev/null -w 'random URL -> %{http_code}\n' "https://$SITE/this-page-should-not-exist-$RANDOM"

echo; echo "== Security headers =="
curl -sI "https://$SITE/" | grep -iE 'strict-transport|x-content-type|referrer-policy|permissions-policy|x-frame' || echo "none found"

echo; echo "== /book noindex =="
curl -sI "https://$SITE/book" | grep -i 'x-robots-tag' || echo "MISSING X-Robots-Tag on /book"

echo; echo "== AI crawler access (status codes as each bot) =="
for ua in "OAI-SearchBot/1.0; +https://openai.com/searchbot" "ClaudeBot/1.0; +claudebot@anthropic.com" "PerplexityBot/1.0" "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)" "meta-externalagent/1.1"; do
  printf '%-75s ' "$ua"
  curl -s -o /dev/null -w '%{http_code}\n' -A "$ua" "https://$SITE/vitamin-d-test"
done

echo; echo "== robots.txt Host line (should be gone) and /book rule =="
curl -s "https://$SITE/robots.txt" | grep -inE '^host:|/book' || echo "ok"

echo; echo "== llms.txt =="
curl -s -o /dev/null -w 'llms.txt -> %{http_code}\n' "https://$SITE/llms.txt"

echo; echo "== Retired facts on key pages (should print nothing) =="
for p in / /centers /diagnostic-lab-bangalore /about /llms.txt; do
  curl -s "https://$SITE$p" | grep -oE 'MC-6849|L Square|RMZ Galleria|qxldiagnostics@gmail\.com' | sort | uniq -c | sed "s|^|$p: |"
done

echo; echo "== JSON-LD types on homepage =="
curl -s "https://$SITE/" | node -e '
let h="";process.stdin.on("data",d=>h+=d).on("end",()=>{
  const re=/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;let m,n=0,types=new Set();
  while((m=re.exec(h))){n++;try{const j=JSON.parse(m[1]);(j["@graph"]||[j]).forEach(x=>[].concat(x["@type"]||[]).forEach(t=>types.add(t)))}catch(e){console.log("INVALID JSON-LD:",e.message)}}
  console.log("blocks:",n,"types:",[...types].join(", "));
  console.log("H1 count:",(h.match(/<h1[\s>]/gi)||[]).length);
});'

if [ -n "${PSI_KEY:-}" ]; then
  echo; echo "== PageSpeed (mobile) =="
  curl -s "https://www.googleapis.com/pagespeedonline/v5/runPagespeed?url=https://$SITE/&strategy=mobile&key=$PSI_KEY" | node -e '
  let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const j=JSON.parse(s);const a=j.lighthouseResult.audits;
  const f=(j.loadingExperience&&j.loadingExperience.metrics)||{};
  console.log("Lab perf:",Math.round(j.lighthouseResult.categories.performance.score*100),"| LCP",a["largest-contentful-paint"].displayValue,"| TBT",a["total-blocking-time"].displayValue,"| CLS",a["cumulative-layout-shift"].displayValue);
  console.log("Field p75: LCP",f.LARGEST_CONTENTFUL_PAINT_MS?.percentile,"ms | INP",f.INTERACTION_TO_NEXT_PAINT?.percentile,"ms | CLS",(f.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile??"")/100);});'
fi
