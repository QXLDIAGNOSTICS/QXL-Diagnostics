import { fitTitle } from "@/lib/seo/title";
import { fitDescription } from "@/lib/seo/description";
import { DEFAULT_OG_IMAGE } from "@/lib/seo/ogImage";
import type { Metadata } from 'next';
import type { Guide } from './content';
import { SITE, REVIEWER, approved, pathFor } from './config';
export function guideMetadata(g:Guide, existing:Metadata={}, newPage=false):Metadata {
 if (!approved(g)) return newPage ? {title:g.title, robots:{index:false,follow:false}} : existing;
 const url=SITE+pathFor(g), title=fitTitle(g.title), description=fitDescription(g.description);
 return {...existing,title:{absolute:title},description,alternates:{...existing.alternates,canonical:url},openGraph:{images:[DEFAULT_OG_IMAGE],...existing.openGraph,title,description,url},twitter:{...existing.twitter,title,description}, ...(newPage?{robots:{index:true,follow:true}}:{})};
}
// Use existing global entity IDs if they differ. Merge by @id, do not duplicate existing FAQ/breadcrumb nodes.
export function guideSchema(g:Guide, interactive=false) {
 if (!approved(g)) return null;
 const url=SITE+pathFor(g), org=SITE+'/#organization', person=SITE+REVIEWER.path+'#person';
 const graph:Record<string,unknown>[]=[
 {'@type':['MedicalWebPage','FAQPage'],'@id':url+'#webpage',url,name:g.name,description:g.description,inLanguage:'en-IN',publisher:{'@id':org},reviewedBy:{'@id':person},lastReviewed:g.review!.date,breadcrumb:{'@id':url+'#breadcrumb'},citation:g.references.map(r=>({'@type':'CreativeWork',name:r.name,url:r.url})),mainEntity:g.faqs.map(f=>({'@type':'Question',name:f.q,acceptedAnswer:{'@type':'Answer',text:f.a}}))},
 {'@type':'BreadcrumbList','@id':url+'#breadcrumb',itemListElement:[{name:'Home',item:SITE},{name:'Health Tools',item:SITE+'/health-tools'},...(g.kind==='result'?[{name:'Understand your lab report',item:SITE+'/health-tools#lab-results'}]:[]),{name:g.name,item:url}].map((x,i)=>({'@type':'ListItem',position:i+1,...x}))}
 ];
 if(interactive && g.kind==='tool') graph.push({'@type':'WebApplication','@id':url+'#application',name:g.name,url,description:g.description,applicationCategory:'HealthApplication',operatingSystem:'Any',isAccessibleForFree:true,offers:{'@type':'Offer',price:0,priceCurrency:'INR'},publisher:{'@id':org},mainEntityOfPage:{'@id':url+'#webpage'}});
 return {'@context':'https://schema.org','@graph':graph};
}
export function reviewerSchema(){return {'@context':'https://schema.org','@type':'Person','@id':SITE+REVIEWER.path+'#person',name:REVIEWER.name,url:SITE+REVIEWER.path,jobTitle:REVIEWER.role,worksFor:{'@id':SITE+'/#organization'},hasCredential:{'@type':'EducationalOccupationalCredential',name:REVIEWER.degree}};}
