/** Lists what each CMS package still needs before /packages/<slug> goes live. Usage: npm run packages:check */
import { serverApi } from '../src/lib/serverApi';
import { packageBlockers, packagePath } from '../src/lib/qxl/packagePages';

async function main() {
  const packages = await serverApi.packages.list();
  if (!packages.length) throw new Error('No packages returned by the API.');
  let live = 0;
  for (const p of packages) {
    const blockers = packageBlockers(p);
    if (!blockers.length) live++;
    console.log(`${blockers.length ? 'blocked' : 'LIVE   '} ${packagePath(p.slug)}${blockers.length ? `: ${blockers.join('; ')}` : ''}`);
  }
  console.log(`\n${live} of ${packages.length} packages have a page.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
