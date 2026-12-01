import { guides, type Guide } from './content';
export const SITE = 'https://qxldiagnostics.com';
export const REVIEWER = { name:'Dr. Shantakumar Muruda', degree:'MBBS, MD (Medical Biochemistry)', role:'Founder & CEO, Consultant Clinical Biochemist, NABL Lead Assessor', path:'/dr-shantakumar-muruda' };
// Check every path against the actual canonical production route before launch.
// Null links remain unlinked until verified; /tests is the catalogue fallback.
export const tests: Record<string,{name:string;path:string|null}> = {
 'fasting-glucose':{name:'Fasting plasma glucose',path:null},
 'fasting-insulin':{name:'Fasting insulin',path:null},
 hba1c:{name:'HbA1c',path:'/hba1c-test-bangalore'},
 'lipid-profile':{name:'Lipid profile',path:'/lipid-profile-test'},
 apob:{name:'ApoB',path:'/apob-test'},
 apoa1:{name:'ApoA1',path:null},
 lpa:{name:'Lipoprotein(a)',path:'/lipoprotein-a'},
 'urine-acr':{name:'Urine albumin-creatinine ratio',path:'/urine-albumin-creatinine-ratio'},
 creatinine:{name:'Creatinine / eGFR',path:'/creatinine-test'},
 lft:{name:'Liver function tests',path:'/liver-function-test'},
 tsh:{name:'TSH',path:'/tsh-test'},
 'vitamin-d':{name:'Vitamin D',path:'/vitamin-d-test'},
 'vitamin-b12':{name:'Vitamin B12',path:'/vitamin-b12-test'},
 ferritin:{name:'Ferritin',path:'/ferritin-test'},
 cbc:{name:'Complete blood count',path:'/cbc-test-bangalore'}
};
export const pathFor = (g:Guide) => g.kind==='result' ? `/health-tools/results/${g.slug.slice(7)}` : `/health-tools/${g.slug}`;
export const approved = (g:Guide) => Boolean(g.review && g.review.version===g.version && g.review.name===REVIEWER.name && /^\d{4}-\d{2}-\d{2}$/.test(g.review.date) && !Number.isNaN(Date.parse(g.review.date)));
export const published = () => Object.values(guides).filter(approved);
// Enable only on access-controlled, noindex staging, NEVER on production.
export const preview = () => process.env.QXL_CONTENT_PREVIEW==='true' && process.env.QXL_PROTECTED_STAGING==='true';
export const visible = (g:Guide) => approved(g)||preview();
