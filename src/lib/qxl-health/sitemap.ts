import {published,pathFor,SITE} from './config';
export const resultSitemapEntries=()=>published().filter(g=>g.kind==='result').map(g=>({url:SITE+pathFor(g),lastModified:g.review!.date}));
