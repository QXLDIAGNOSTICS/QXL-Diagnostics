/**
 * middleware.ts  (project root)   Next.js 16+: rename the file to proxy.ts and the function to proxy.
 *
 * Logs every visit from a search or AI crawler so you can PROVE OAI-SearchBot, ClaudeBot,
 * PerplexityBot, Bingbot etc. reach the site (ChatGPT, Claude, Perplexity, Copilot tickets).
 * Read in Vercel -> Logs, filter "[ai-bot]". Also check Vercel Firewall / Bot protection is not
 * challenging these agents: a 403 or a JS challenge makes robots.txt "Allow" meaningless.
 * Merge with any existing middleware; never block or rewrite here.
 */
import { NextResponse, type NextRequest } from "next/server";

const BOTS: [string, RegExp][] = [
  ["OAI-SearchBot", /OAI-SearchBot/i], ["ChatGPT-User", /ChatGPT-User/i], ["GPTBot", /GPTBot/i],
  ["ClaudeBot", /ClaudeBot/i], ["Claude-SearchBot", /Claude-SearchBot/i], ["Claude-User", /Claude-User/i],
  ["PerplexityBot", /PerplexityBot/i], ["Perplexity-User", /Perplexity-User/i],
  ["Googlebot", /Googlebot/i], ["Google-Extended", /Google-Extended/i],
  ["Bingbot", /bingbot/i], ["DuckDuckBot", /DuckDuckBot/i], ["Applebot", /Applebot/i],
  ["Meta-ExternalAgent", /meta-externalagent/i], ["FacebookBot", /facebookexternalhit|FacebookBot/i],
  ["xAI/Grok", /GrokBot|xAI/i], ["Bytespider", /Bytespider/i], ["CCBot", /CCBot/i],
];

export function middleware(req: NextRequest) {
  const ua = req.headers.get("user-agent") ?? "";
  const hit = BOTS.find(([, re]) => re.test(ua));
  if (hit) {
    console.log(JSON.stringify({ tag: "[ai-bot]", bot: hit[0], path: req.nextUrl.pathname, ua, at: new Date().toISOString() }));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|webp|avif|svg|ico|css|js|woff2?)$).*)"],
};
