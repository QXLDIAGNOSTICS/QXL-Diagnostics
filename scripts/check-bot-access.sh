#!/usr/bin/env bash
# Checks that search engines and AI crawlers receive real pages from qxldiagnostics.com:
# HTTP 200 and readable text in the HTML (not an empty JavaScript shell).
# A 403 / 429 / 503, or a challenge page, means a firewall or bot-protection rule blocks that crawler.
#
# Usage:  bash scripts/check-bot-access.sh [https://qxldiagnostics.com]
# Notes:  user-agent strings are representative; firewalls match the bot token (GPTBot, ClaudeBot ...).
#         Some crawlers are also verified by IP, so check Vercel > Firewall logs for blocks as well.
set -u

BASE="${1:-https://qxldiagnostics.com}"

PATHS=(
  "/"
  "/robots.txt"
  "/llms.txt"
  "/packages"
  "/centers"
  "/locations/kengeri-main-lab"
  "/tests/hba1c-test-bangalore"
)

AGENTS=(
  "Googlebot|Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"
  "Bingbot|Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)"
  "OAI-SearchBot|Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; OAI-SearchBot/1.3; +https://openai.com/searchbot"
  "ChatGPT-User|Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot"
  "GPTBot|Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.3; +https://openai.com/gptbot"
  "PerplexityBot|Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)"
  "Perplexity-User|Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Perplexity-User/1.0; +https://perplexity.ai/perplexity-user)"
  "Claude-SearchBot|Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-SearchBot/1.0; +https://www.anthropic.com)"
  "Claude-User|Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Claude-User/1.0; +https://www.anthropic.com)"
  "ClaudeBot|Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)"
  "Meta-ExternalAgent|meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)"
  "DuckAssistBot|DuckAssistBot/1.2; (+http://duckduckgo.com/duckassistbot.html)"
  "Applebot|Mozilla/5.0 (compatible; Applebot/0.1; +http://www.apple.com/go/applebot)"
  "Chrome (baseline)|Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)

TMP="$(mktemp)"
trap 'rm -f "$TMP"' EXIT

printf '%-18s %-30s %-5s %-9s %s\n' "AGENT" "PATH" "HTTP" "BYTES" "NOTE"
status=0

for entry in "${AGENTS[@]}"; do
  name="${entry%%|*}"
  ua="${entry#*|}"
  for path in "${PATHS[@]}"; do
    code=$(curl -s -L --max-time 20 -A "$ua" -o "$TMP" -w '%{http_code}' "$BASE$path" 2>/dev/null) || code="000"
    bytes=$(wc -c < "$TMP" | tr -d ' ')
    note=""
    case "$path" in
      *.txt) ;;
      *)
        grep -qi '<h1' "$TMP" || note="no <h1> in server HTML;"
        if grep -qiE 'name="robots"[^>]*noindex|noindex[^>]*name="robots"' "$TMP"; then note="$note NOINDEX;"; fi
        if grep -qiE 'cf-chl|challenge-platform|captcha|Vercel Security Checkpoint' "$TMP"; then note="$note bot challenge page;"; fi
        ;;
    esac
    if [ "$code" != "200" ]; then
      note="BLOCKED/ERROR; $note"
      status=1
    fi
    printf '%-18s %-30s %-5s %-9s %s\n' "$name" "$path" "$code" "$bytes" "$note"
  done
done

header=$(curl -sI --max-time 20 "$BASE/" | grep -i '^x-robots-tag' || true)
if [ -n "$header" ]; then
  echo "Homepage sends header: $header"
fi

exit "$status"
