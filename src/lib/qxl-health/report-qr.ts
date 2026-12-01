import QRCode from 'qrcode';
import {guides} from './content';
import {approved,pathFor,SITE} from './config';
// Example LIS aliases only; reconcile with actual master investigation codes.
const map:Record<string,string>={HBA1C:'hba1c',TSH:'tsh',VITD:'vitamin-d',VITB12:'vitamin-b12',FERRITIN:'ferritin',LIPID:'lipid-profile',CBC:'cbc',LFT:'liver-function',CREAT:'creatinine-egfr'};
export async function reportQR(testCode:string){const g=guides['result-'+map[testCode]];const url=new URL(g&&approved(g)?pathFor(g):'/health-tools',SITE);url.searchParams.set('utm_source','lab_report');url.searchParams.set('utm_medium','qr');url.searchParams.set('utm_campaign','qxl_smart_health');return QRCode.toDataURL(url.toString(),{width:300,margin:4,errorCorrectionLevel:'M'});}
