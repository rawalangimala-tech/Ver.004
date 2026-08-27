const Tesseract=require("tesseract.js");
const sharp=require("sharp");
module.exports=async(req,res)=>{
 if(req.method!=="POST")return res.status(405).json({error:"Method not allowed"});
 try{
  const body=req.body||{},data=body.image?.replace(/^data:image\/[^;]+;base64,/,"");
  if(!data)throw new Error("Image payload tidak ditemukan.");
  const src=Buffer.from(data,"base64"),meta=await sharp(src).metadata(),w=meta.width||1000,h=meta.height||1000;
  const crops=[[0,1],[.08,.90],[.18,1],[.35,1],[.52,1],[.64,1]],vars=[];
  for(const [a,b] of crops){
   const top=Math.floor(h*a),ch=Math.max(1,Math.floor(h*(b-a))),nw=Math.min(2600,Math.max(1600,Math.round(w*2.6)));
   const base=sharp(src).extract({left:0,top,width:w,height:ch}).resize({width:nw});
   vars.push(await base.png().toBuffer());
   vars.push(await base.clone().grayscale().normalize().sharpen().png().toBuffer());
   vars.push(await base.clone().grayscale().normalize().threshold(140).png().toBuffer());
   vars.push(await base.clone().grayscale().normalize().threshold(175).png().toBuffer());
  }
  const worker=await Tesseract.createWorker("eng"),texts=[];
  try{
   await worker.setParameters({preserve_interword_spaces:"1",user_defined_dpi:"300"});
   for(const img of vars){for(const psm of ["6","11"]){await worker.setParameters({tessedit_pageseg_mode:psm});const r=await worker.recognize(img);if(r?.data?.text?.trim())texts.push(r.data.text)}}
  }finally{await worker.terminate()}
  const raw=texts.join("\n--- OCR PASS ---\n");
  res.status(200).json({metrics:{d:parseD(raw),t:parseT(raw),p:parseP(raw),h:parseH(raw)},raw});
 }catch(e){console.error(e);res.status(500).json({error:e.message||"OCR failed"})}
};
function norm(s){return(s||"").toUpperCase().replace(/\s+/g," ").trim()}
function fix(s){return norm(s).replace(/O(?=\d)/g,"0").replace(/(?<=\d)O/g,"0").replace(/I(?=\d)/g,"1").replace(/L(?=\d)/g,"1").replace(/S(?=\d)/g,"5")}
function toHM(h,m,s){const n=(+h||0)*3600+(+m||0)*60+(+s||0);return `${Math.floor(n/3600)}:${String(Math.floor(n%3600/60)).padStart(2,"0")}`}
function parseT(text){
 const ls=(text||"").split(/\n+/).map(fix).filter(Boolean),yes=["MOVING TIME","MOVING","MOVE TIME","ACTIVE TIME","ACTIVE MINUTES","ACTIVITY TIME","ACTIVITY MINUTES","ACTIVITY DURATION","DURATION","DURASI","DURASI AKTIVITAS","ELAPSED TIME","TOTAL TIME","WAKTU AKTIVITAS","WAKTU BERGERAK","WAKTU GERAK","MENIT AKTIVITAS","MENIT BERGERAK","WAKTU TOTAL","WAKTU AKTIF"],no=["PACE","AVG PACE","AVERAGE PACE","MIN/KM","/KM","PER KM","SPEED"],c=[];
 const val=l=>{let m=l.match(/\b(\d{1,3})\s*[:.]\s*(\d{1,2})\s*[:.]\s*(\d{1,2})\b/);if(m&&+m[2]<60&&+m[3]<60)return toHM(m[1],m[2],m[3]);m=l.match(/\b(\d{1,3})\s*(?:H|JAM|HOUR|HOURS)\s*(?:(\d{1,2})\s*(?:M|MIN|MENIT|MINUTE|MINUTES))?/);if(m)return toHM(m[1],m[2]||0,0);m=l.match(/\b(\d{1,3})\s*[:.]\s*(\d{1,2})\b/);return m&&+m[2]<60?`${+m[1]}:${String(+m[2]).padStart(2,"0")}`:""};
 for(let i=0;i<ls.length;i++){const l=ls[i],g=yes.some(k=>l.includes(k)),b=no.some(k=>l.includes(k));if(!g||b)continue;let v=val(l);if(v)c.push({v,s:140});if(i&&!no.some(k=>ls[i-1].includes(k))){v=val(ls[i-1]);if(v)c.push({v,s:170})}if(i+1<ls.length&&!no.some(k=>ls[i+1].includes(k))){v=val(ls[i+1]);if(v)c.push({v,s:170})}}c.sort((a,b)=>b.s-a.s);return c[0]?.v||"";
}
function parseD(t){const x=fix(t),m=x.match(/(?:JARAK|DISTANCE|DIST)[^0-9]{0,45}(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:KM|KILOMETER|KILOMETRE)\b/)||x.match(/\b(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:KM|KILOMETER|KILOMETRE)\b/);if(!m)return"";return String(+m[1].replace(",","." )).replace(/\.0$/,"")+" KM"}
function parseP(t){const x=fix(t),rs=[/(?:AVG PACE|AVERAGE PACE|PACE|PACE RATA|RITME|KECEPATAN)[^0-9]{0,40}(\d{1,2})\s*[:'.]\s*([0-5]\d)/, /(\d{1,2})\s*[:'.]\s*([0-5]\d)\s*(?:["”])?\s*(?:\/\s*KM|MIN\s*\/\s*KM|PER\s*KM)/];for(const r of rs){const m=x.match(r);if(m)return `${String(+m[1]).padStart(2,"0")}:${m[2]}`}return""}
function parseH(t){const x=fix(t),m=x.match(/(?:AVG HEART RATE|AVERAGE HEART RATE|HEART RATE|AVG HR|AVERAGE HR|HR|DENYUT JANTUNG|DETAK JANTUNG)[^0-9]{0,45}((?:7\d|8\d|9\d|1\d{2}|20\d|21\d))\s*(?:BPM)?\b/);return m?m[1]:""}
