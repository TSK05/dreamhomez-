import {enquiries} from './enquiries.js';
export default {
 async fetch(request,env){
  const path=new URL(request.url).pathname;
  if(path==='/api/enquiries'||path==='/api/enquiries.xlsx'){
   try{return await enquiries(request,env)}
   catch{return new Response('Enquiry service unavailable',{status:503,headers:{'Cache-Control':'no-store'}})}
  }
  return env.ASSETS.fetch(request)
 }
}
