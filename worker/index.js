import {enquiries} from './enquiries.js';
export default {
 async fetch(request,env,ctx){
  const path=new URL(request.url).pathname;
  if(path==='/api/enquiries'||path==='/api/enquiries.xlsx'||path==='/api/admin'||path==='/api/admin/data'){
   try{return await enquiries(request,env,ctx)}
   catch{return new Response('Enquiry service unavailable',{status:503,headers:{'Cache-Control':'no-store'}})}
  }
  return env.ASSETS.fetch(request)
 }
}
