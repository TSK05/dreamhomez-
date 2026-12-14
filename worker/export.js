import template from './template.json' with {type:'json'};
const encoder=new TextEncoder();
const crcTable=Array.from({length:256},(_,v)=>{for(let n=0;n<8;n++)v=(v>>>1)^((v&1)?0xedb88320:0);return v});
function zip(files){
 const parts=[],headers=[];let offset=0;
 const u16=n=>[n&255,n>>>8&255],u32=n=>[...u16(n),...u16(n>>>16)];
 for(const [name,xml] of Object.entries(files)){
  const path=encoder.encode(name), bytes=encoder.encode(xml);
  let crc=-1;for(const b of bytes)crc=crcTable[(crc^b)&255]^(crc>>>8);
  const fields=[20,0,0,0,0,0,0,0,33,0,...u32(~crc),...u32(bytes.length),...u32(bytes.length),...u16(path.length),0,0];
  const header=new Uint8Array([80,75,3,4,...fields,...path]);
  parts.push(header,bytes);headers.push(new Uint8Array([80,75,1,2,20,0,...fields,...Array(10).fill(0),...u32(offset),...path]));
  offset+=header.length+bytes.length;
 }
 const count=u16(headers.length);
 return new Blob([...parts,...headers,new Uint8Array([80,75,5,6,0,0,0,0,...count,...count,...u32(headers.reduce((s,v)=>s+v.length,0)),...u32(offset),0,0])]);
}
function escape(text){return text.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replace(/_x([a-f0-9]{4})_/gi,'_x005F_x$1_').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
export function workbook(data){
 const rows=data.map((row,i)=>'<row r="'+(i+2)+'">'+row.map((v,j)=>'<c r="'+String.fromCharCode(65+j)+(i+2)+'" s="'+(2+i%2)+'" t="inlineStr"><is><t xml:space="preserve">'+escape(v)+'</t></is></c>').join('')+'</row>').join('');
 const key='xl/worksheets/sheet1.xml';
 return zip({...template,[key]:template[key].replace(/A1:J[13]/g,'A1:J'+(data.length+1)).replace('ROWS',()=>rows)});
}
