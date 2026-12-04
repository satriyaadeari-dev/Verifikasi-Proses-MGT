const KP='vp_'+CFG.key+'_';let DB;const MULTI=!!CFG.fbs;let munsub=[],mper={},mtimer=null,mkey='';

const OPT={lokasi:CFG.locs||['MGT','BTR','AREA 2','AREA 4'],waktu:['Pra Proses','In Proses','End Proses'],periode:['Batch 1','Batch 2','Batch 3'],ver:['PPRK','KANIT','KAUR','Mandor']};
const AUTO={'MGT':['12 AS',4],'BTR':['12 DJAJA',2],'AREA 2':['12 AS',8],'AREA 4':['12 AS',4]};
const PIN=['Implementasi 10btg/15 menit','Cek setting gilingan','Cek Wiwiran/Glue Tank','Penempatan Ambri','Kebersihan Tools','Pemerataan Tbk (UH s/d UB)','Cek Area Talipan','Cek Area UH UB'];
const isNbk=l=>l==='AREA 2'||l==='AREA 4',idMax=l=>isNbk(l)?2:4,idShort=l=>isNbk(l)?'NBK':'ID';
const devId=(()=>{try{let d=localStorage.getItem(KP+'devid')||localStorage.getItem('vp_devid');if(d&&!localStorage.getItem(KP+'devid'))localStorage.setItem(KP+'devid',d);if(!d){d='d'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);localStorage.setItem(KP+'devid',d)}return d}catch(e){return 'd-lokal'}})();
let adm=false;try{adm=localStorage.getItem(KP+'adm')==='1'}catch(e){}
const isAdm=()=>adm,ADM_H='a8177f2dc11f8469028b20f57550e043391a95c719906d405120187a2cb5463b';let admAsk=false;
async function admLogin(){const v=((document.getElementById('admc')||{}).value||'').trim();try{const h=await sha(v),h2=await sha(v.toUpperCase());if(h===ADM_H||(CFG.adm&&(h===CFG.adm||h2===CFG.adm))){adm=true;try{localStorage.setItem(KP+'adm','1')}catch(e){}admAsk=false;paintSt();render(true);toast('Mode Admin aktif',2200)}else toast('Kode admin salah',2200)}catch(e){toast('Kode tidak bisa diverifikasi (butuh koneksi https)',3200)}}
function admOut(){adm=false;try{localStorage.removeItem(KP+'adm')}catch(e){}admAsk=false;paintSt();render(true);toast('Mode Admin dimatikan',2000)}
const canEdit=r=>adm||!r.owner||r.owner===devId,DENY='Data ini hanya bisa diedit atau dihapus oleh perangkat yang menginputnya';
const TMB=['Verifikasi Timbangan','Verifikasi APD'];
const LAP=['Verifikasi Proses','OS & IPQC','Premium','Durasi Ambri/Sap'],HARI=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'],DEF=['TS','PAK','KL','BTS','ATSP','ATSL','AT','UTR','Ambri Sobek','Lubang','Kotor','Bercak Minyak','Berkerut','Benda Asing','Gagang','IKM','Keropos'];
const lapOf=r=>r.laporan||'Verifikasi Proses',isVP=r=>lapOf(r)==='Verifikasi Proses',nB=s=>parseFloat(String(s||'0').replace(',','.'))||0,fB=n=>n.toFixed(2).replace('.',',');
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function nid(v){const t=String(v==null?'':v).trim();return /^\d+$/.test(t)?String(parseInt(t,10)):t}
function nr(r){if(!r)return r;if(r.idn!=null&&r.idn!=='')r.idn=nid(r.idn);if(Array.isArray(r.prem))r.prem.forEach(x=>{if(x&&x.nbk!=null)x.nbk=nid(x.nbk)});if(Array.isArray(r.ids))r.ids=r.ids.map(nid);return r}
const nidN=v=>/^\d+$/.test(String(v||''))?+v:(v||'');
const pad=x=>String(x).padStart(2,'0'),hms=d=>[d.getHours(),d.getMinutes(),d.getSeconds()].map(pad).join(':');
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const BL=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const fd=d=>{if(!d)return'-';const[a,b,c]=d.split('-');return +c+' '+BL[+b-1]+' '+a};
const durBlank=()=>Array.from({length:15},()=>['','','']),osBlank=()=>Array.from({length:10},()=>({b:'',uh:'',ub:'',v:['','','','','']})),premBlank=()=>Array.from({length:60},()=>({n:'',s:'15',a:'',p:'',q:'',d:['','','']}));
const blank=()=>({laporan:'',lokasi:CFG.loc||'',tanggal:today(),waktu:'',verifikator:'',brand:CFG.loc?AUTO[CFG.loc][0]:'',periode:'',blok:CFG.loc?String(AUTO[CFG.loc][1]):'',idn:'',sampel:'',reject:'',note:'',poin:{},os:osBlank(),prem:premBlank(),hari:'',ids:['','',''],dur:durBlank()});
let rows=[],tab='input',F=blank(),editId=null,delId=null,grp='lokasi',rgrp='lokasi',df={from:'',to:'',lokasi:'',ver:'',batch:'',lap:'',q:''},nflt='',flt={from:'',to:'',lokasi:'',q:''},col=null;
if(MULTI)tab='dash';
try{rows=JSON.parse(localStorage.getItem(KP+'cache')||'[]').map(nr)}catch(e){}
let ct;const cache=()=>{const w=()=>{if(MULTI)return;try{localStorage.setItem(KP+'cache',JSON.stringify(rows))}catch(e){}};clearTimeout(ct);if(col)ct=setTimeout(w,1500);else w()};
function toast(m,ms){const t=document.getElementById('toast');t.innerHTML='<div class="toast">'+esc(m)+'</div>';clearTimeout(toast.i);toast.i=setTimeout(()=>t.innerHTML='',ms||2800)}
let stOk=false,stTxt='Menghubungkan';
function paintSt(){const s=document.getElementById('st');if(!s)return;s.className='st'+(stOk?'':' off');s.innerHTML='<b>●</b> '+stTxt+' ('+rows.length+' Data)'+(adm?' · Admin':'')}
function status(ok,txt){stOk=ok;stTxt=txt;paintSt()}
function go(t){tab=t;window.scrollTo(0,0);render()}
function cfg(){const w=F.waktu,v=F.verifikator;
if(F.laporan==='OS & IPQC')return{ver:['PPRK','KAUR'],per:1,rok:0,pts:[],pb:['Batch 1','Batch 2']};
if(F.laporan!=='Verifikasi Proses')return{ver:[],per:0,rok:0,pts:[]};
if(w==='Pra Proses')return{ver:['Mandor','KAUR'],per:0,rok:0,pts:TMB};
if(w==='End Proses')return{ver:['KANIT','KAUR'],per:0,rok:0,pts:['Verifikasi Blok']};
if(w==='In Proses'){const c={ver:['PPRK','KAUR','Mandor'],per:1,rok:0,pts:[],pb:(v==='KAUR'||v==='PPRK')?['Batch 1','Batch 2']:OPT.periode};
if(v==='KAUR'||v==='PPRK'||v==='Mandor'){c.pts=PIN;c.rok=1;c.groups=[{n:'Proses GM',pts:PIN.slice(0,7)},{n:'Proses PC',pts:PIN.slice(7)}]}
return c}
return{ver:[],per:0,rok:0,pts:[]}}
function fix(){if(F.laporan!=='Verifikasi Proses')F.waktu='';let c=cfg();if(!c.ver.includes(F.verifikator))F.verifikator=c.ver.length===1?c.ver[0]:'';c=cfg();
const np={};c.pts.forEach(p=>{if(F.poin[p])np[p]=F.poin[p]});F.poin=np;if(!c.per||(c.pb&&!c.pb.includes(F.periode)))F.periode='';if(!c.rok){F.sampel='';F.reject=''}if(F.waktu!=='End Proses')F.note=''}
const FB=CFG.fb;
async function init(){
if(MULTI)return initMulti();
try{if(!FB.apiKey)throw 0;firebase.initializeApp(FB);const db=DB=firebase.firestore();try{db.settings({cacheSizeBytes:8*1048576})}catch(e){}
try{await db.enablePersistence({synchronizeTabs:true})}catch(e){}
col=db.collection('verifikasi');
listen()
}catch(e){status(false,'mode lokal')}
}
const nm3=v=>{const d=String(v||'').replace(/\D/g,'').slice(0,3);return d?d[0]+','+(d.slice(1)+'00').slice(0,2):''},nmT=v=>{const d=String(v||'').replace(/\D/g,'').slice(0,4);if(!d)return '';return(d.length<=2?d.padStart(2,'0'):d.length===3?'0'+d[0]:d.slice(0,2))+':'+(d.length<=2?'00':d.slice(-2))},okT=v=>/^([01]\d|2[0-3]):[0-5]\d$/.test(v);
function usedOs(){return F.os.map((r,i)=>{const b=nm3(r.b),h=CATM[r.uh]?r.uh:'',u=CATM[r.ub]?r.ub:'';return{no:i+1,berat:b,...(h?{uh:h}:{}),...(u?{ub:u}:{}),v:r.v.filter(Boolean)}}).filter(x=>x.berat||x.uh||x.ub||x.v.length)}
function usedPm(){return F.prem.map((r,i)=>({no:i+1,nbk:r.n,akt:r.a,plan:r.p,smp:r.s!==''?r.s:'15',qty:r.q,...(r.d[0]?{d1:r.d[0]}:{}),...(r.d[1]?{d2:r.d[1]}:{}),...(r.d[2]?{d3:r.d[2]}:{})})).filter(x=>x.nbk||x.akt!==''||x.plan!==''||x.qty!==''||x.d1||x.d2||x.d3)}
function usedDa(){return F.dur.map((r,i)=>({no:i+1,...(r[0]?{t1:r[0]}:{}),...(r[1]?{t2:r[1]}:{}),...(r[2]?{t3:r[2]}:{})})).filter(x=>x.t1||x.t2||x.t3)}
async function save(){if(!FB.apiKey)return toast('Firebase lokasi ini belum diisi di berkas config',4500);const L=F.laporan,c=cfg(),m=[];
if(!L)return toast('Pilih jenis Laporan terlebih dahulu');
const vp=L==='Verifikasi Proses',os=L==='OS & IPQC',pm=L==='Premium',da=L==='Durasi Ambri/Sap';
if(da)F.dur.forEach(r=>r.forEach((v,k)=>r[k]=nmT(v)));
F.idn=nid(F.idn);F.prem.forEach(r=>r.n=nid(r.n));F.ids=F.ids.map(nid);
const uo=usedOs(),up=usedPm(),ud=usedDa();
['lokasi',...(vp?['waktu']:[]),...(pm||da?[]:['verifikator']),'brand','blok'].forEach(k=>{if(!F[k])m.push(k)});
if(!pm&&!da&&(!F.idn||F.idn.length>idMax(F.lokasi)))m.push((isNbk(F.lokasi)?'No Bangku (NBK) maks 2 angka':'ID maks 4 angka'));
if(c.per&&!F.periode)m.push(os?'batch':'periode');
if(c.rok){if(F.sampel==='')m.push('sampel');if(F.reject==='')m.push('reject');else if(+F.reject>+F.sampel)m.push('reject tidak boleh melebihi sampel')}
if(vp){if(!c.pts.length)m.push('point verifikasi');
else if(c.groups){const g=c.groups[0],n=g.pts.filter(p=>F.poin[p]).length;if(n>0&&n<g.pts.length)m.push('semua point Proses GM wajib diisi ('+n+'/'+g.pts.length+')')}
else if(c.pts.some(p=>!F.poin[p]))m.push('point verifikasi')}
if(os){if(!uo.length)m.push('Berat (minimal 1 nomor)');else{const b=uo.filter(x=>!x.berat).map(x=>x.no);if(b.length)m.push('Berat no '+b.join(', ')+' belum diisi')}}
if(pm){if(!up.length)m.push('minimal 1 baris data Premium');else{
const b=up.filter(x=>!x.nbk||x.smp===''||+x.smp<=0||x.qty===''||(+x.qty>0&&!x.d1&&!x.d2&&!x.d3)).map(x=>x.no);if(b.length)m.push('baris '+b.join(', ')+' belum lengkap (NBK/ID, Sampel, Reject; Defect wajib bila Reject > 0)');
const g=up.filter(x=>x.smp&&x.qty!==''&&+x.qty>+x.smp).map(x=>x.no);if(g.length)m.push('baris '+g.join(', ')+': Reject melebihi Sampel')}}
if(da){if(!F.hari)m.push('hari');
if(!F.ids.some(Boolean))m.push('ID (minimal 1 kolom)');
else if(!ud.length)m.push('jam pengambilan');
else{const ni=[0,1,2].filter(k=>!F.ids[k]&&ud.some(x=>x['t'+(k+1)])).map(k=>'ID '+(k+1));if(ni.length)m.push('isi '+ni.join(', ')+' (kolom sudah ada jamnya)');
const bj=[];ud.forEach(x=>[1,2,3].forEach(k=>{const v=x['t'+k];if(v&&!okT(v))bj.push('ke-'+x.no+'/ID '+k)}));if(bj.length)m.push('jam tidak valid ('+bj.join(', ')+')')}}
if(pm||da){if(!/^\d{4}-\d\d-\d\d$/.test(F.tanggal||''))m.push('tanggal');else if(!adm&&F.tanggal>today())m.push('tanggal tidak boleh lebih dari hari ini')}
if(m.length)return toast('Lengkapi: '+m.join(', '),4500);
const old=rows.find(r=>r.id===editId);if(old&&!canEdit(old)){editId=null;return toast(DENY,3500)}
const id=editId||('v'+Date.now().toString(36)+Math.random().toString(36).slice(2,6));
const {os:_o,prem:_p,ids:_i,dur:_d,hari:_h,...base}=F;
const rec={...base,laporan:L,...(os?{os:uo}:{}),...(pm?{prem:up,idn:''}:{}),...(da?{hari:F.hari,ids:F.ids.slice(),dur:ud,idn:''}:{}),poin:Object.fromEntries(c.pts.filter(p=>F.poin[p]).map(p=>[p,F.poin[p]])),proses:c.groups?c.groups.filter(g=>g.pts.some(p=>F.poin[p])).map(g=>g.n.replace('Proses ','')).join('+'):'',tanggal:/^\d{4}-\d\d-\d\d$/.test(F.tanggal||'')&&(pm||da||(old&&adm))?F.tanggal:(old?old.tanggal:today()),jam:old&&old.jam?old.jam:hms(new Date()),...(old?{jamEdit:hms(new Date()),tglEdit:today()}:{}),ts:old?.ts||Date.now(),upd:Date.now(),owner:old&&old.owner?old.owner:devId};
try{if(col)col.doc(id).set(rec).catch(e=>toast('Gagal sinkron: '+(e.message||e.code)));
rows=rows.filter(r=>r.id!==id).concat([{id,...rec}]);cache();editId=null;F=blank();tab='input';window.scrollTo(0,0);render();toast('Success ✓',1200);
}catch(e){toast('Gagal menyimpan: '+(e.message||e.code))}
}
async function del(id){const r0=rows.find(x=>x.id===id);if(r0&&!canEdit(r0)){delId=null;render(true);return toast(DENY,3500)}try{if(col)col.doc(id).delete().catch(e=>toast('Gagal hapus'));rows=rows.filter(r=>r.id!==id);cache();delId=null;toast('Data dihapus');render()}catch(e){toast('Gagal menghapus')}}
function edit(id){const r=rows.find(x=>x.id===id);if(!r)return;if(!canEdit(r))return toast(DENY,3500);const o=JSON.parse(JSON.stringify(r));F={...blank(),...o};F.laporan=lapOf(r);
F.os=osBlank();(o.os||[]).forEach(x=>{if(x.no>=1&&x.no<=10){const v=(x.v||[]).slice();while(v.length<5)v.push('');F.os[x.no-1]={b:x.berat||'',uh:CN[dcat('uh',o.lokasi,x.uh)]||'',ub:CN[dcat('ub',o.lokasi,x.ub)]||'',v}}});
F.prem=premBlank();(o.prem||[]).forEach(x=>{if(x.no>=1&&x.no<=60)F.prem[x.no-1]={n:x.nbk||'',s:x.smp!=null&&x.smp!==''?String(x.smp):'15',a:x.akt!=null?String(x.akt):'',p:x.plan!=null?String(x.plan):'',q:String(pq(x)),d:[x.d1||'',x.d2||'',x.d3||'']}});
F.hari=o.hari||'';F.ids=[0,1,2].map(i=>(o.ids||[])[i]||'');F.dur=durBlank();(o.dur||[]).forEach(x=>{if(x.no>=1&&x.no<=15)F.dur[x.no-1]=[x.t1||'',x.t2||'',x.t3||'']});
editId=id;go('input')}
const fr=()=>rows.filter(r=>(!flt.from||r.tanggal>=flt.from)&&(!flt.to||r.tanggal<=flt.to)&&(!flt.lokasi||r.lokasi===flt.lokasi));
function tally(rs){let p=0,t=0,rej=0,smp=0;rs.forEach(r=>{Object.values(r.poin||{}).forEach(v=>{p++;if(v==='Tidak')t++});rej+=+r.reject||0;smp+=+r.sampel||0});return{n:rs.length,p,t,rej,smp,pct:p?t/p*100:0,pr:smp?rej/smp*100:0}}
function by(rs,fn){const m={};rs.forEach(r=>{const k=fn(r)||'-';(m[k]=m[k]||[]).push(r)});return Object.entries(m).map(([k,v])=>({k,...tally(v)})).sort((a,b)=>b.pct-a.pct||b.t-a.t)}
function byPoin(rs){const m={};rs.forEach(r=>Object.entries(r.poin||{}).forEach(([k,v])=>{const o=m[k]=m[k]||{p:0,t:0};o.p++;if(v==='Tidak')o.t++}));return Object.entries(m).map(([k,o])=>({k,n:o.p,p:o.p,t:o.t,pct:o.t/o.p*100})).sort((a,b)=>b.pct-a.pct)}
const GR={lokasi:['Lokasi',r=>r.lokasi],blok:['Blok',r=>r.lokasi+' – Blok '+r.blok],idn:['ID',r=>r.lokasi+' - '+idShort(r.lokasi)+' '+r.idn],verifikator:['Verifikator',r=>r.verifikator],brand:['Brand',r=>r.brand],waktu:['Waktu',r=>r.waktu],periode:['Batch',r=>r.periode]};
function insights(rs){const o=[];if(!rs.length)return['Belum ada data pada filter ini.'];const T=tally(rs);
o.push(`Total ${T.n} verifikasi, ${T.p} poin diperiksa, ${T.t} temuan (${T.pct.toFixed(1)}%). Kepatuhan ${(100-T.pct).toFixed(1)}%.`);
[['lokasi','Lokasi'],['blok','Blok'],['idn','ID'],['verifikator','Verifikator']].forEach(([g,l])=>{const a=by(rs,GR[g][1]).filter(x=>x.t>0);if(a[0])o.push(`${l} temuan tertinggi: ${a[0].k} (${a[0].pct.toFixed(1)}% · ${a[0].t}/${a[0].p}).`)});
const pp=byPoin(rs).filter(x=>x.t>0);if(pp[0])o.push(`Poin paling sering tidak sesuai: ${pp[0].k} (${pp[0].t} temuan, ${pp[0].pct.toFixed(0)}%). Prioritaskan perbaikan di sini.`);
if(T.smp)o.push(`Rokok display: reject ${T.rej} dari ${T.smp} sampel (${T.pr.toFixed(1)}%).`);
const rk=byRk(rs,GR.lokasi[1]);if(rk[0]&&rk[0].j>0)o.push(`Reject rokok display tertinggi: ${rk[0].k} (${rk[0].j}/${rk[0].s} = ${rk[0].pct.toFixed(2)}%).`);
o.push(T.pct<=5?'Status: terkendali.':T.pct<=15?'Status: perlu pemantauan.':'Status: kritis, perlu tindakan korektif segera.');
return o}
function chips(k,arr){return '<div class="chip-row chips">'+arr.map(v=>`<button class="chip ${F[k]===v?'on':''}" onclick="S('${k}','${v}')">${v}</button>`).join('')+'</div>'}
function S(k,v){F[k]=v;if(k==='lokasi'){F.brand=AUTO[v][0];F.blok=String(AUTO[v][1]);F.idn=F.idn.slice(0,idMax(v));F.prem.forEach(r=>r.n=r.n.slice(0,idMax(v)));F.ids=F.ids.map(x=>x.slice(0,idMax(v)))}fix();render(true)}
function P(p,v){if(F.poin[p]===v)delete F.poin[p];else F.poin[p]=v;render(true)}
function clr(i){cfg().groups[i].pts.forEach(p=>delete F.poin[p]);render(true)}
function ptRow(p,dis){return `<div class="pt${dis?' dis':''}"><span>${esc(p)}</span><div class="yn"><button ${dis?'disabled':''} class="y ${F.poin[p]==='Ya'?'on':''}" onclick="P('${p}','Ya')">√</button><button ${dis?'disabled':''} class="n ${F.poin[p]==='Tidak'?'on':''}" onclick="P('${p}','Tidak')">X</button></div></div>`}
function ptsHtml(c){if(!c.groups)return `<div class="card"><div class="lb">Point Verifikasi (√ = sesuai · X = temuan)</div>${c.pts.map(p=>ptRow(p,0)).join('')}</div>`;
const u=c.groups.map(g=>g.pts.some(p=>F.poin[p]));
return `<div class="sub" style="margin:0 4px 8px">√ = sesuai · X = temuan. Proses GM: jika diisi, semua point wajib terisi. Proses PC boleh diisi atau dikosongkan.</div>`+c.groups.map((g,i)=>{const dis=0;return `<div class="card${dis?' lock':''}"><div class="gh"><div class="lb" style="margin:0">${g.n}${i===0&&u[0]?' · '+g.pts.filter(p=>F.poin[p]).length+'/'+g.pts.length:''}</div>${u[i]?`<button class="mini-b" onclick="clr(${i})">Kosongkan</button>`:''}</div>${g.pts.map(p=>ptRow(p,dis)).join('')}</div>`}).join('')}
function num(k,v){const e=event.target,L=k==='idn'?idMax(F.lokasi):7;F[k]=v.replace(/\D/g,'').slice(0,L);if(e.value!==F[k])e.value=F[k]}
function render(keep){paintSt();document.getElementById('app').className=tab==='input'?'cmp':'';document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.t===tab));
const y=window.scrollY;document.getElementById('app').innerHTML=({input:vInput,dash:vDash,data:vData})[tab]();if(keep)window.scrollTo(0,y)}
function selH(cls,on,val){return `<select class="${cls}" onchange="${on}"><option value="">–</option>${DEF.map(d=>`<option${d===val?' selected':''}>${esc(d)}</option>`).join('')}</select>`}
function osN(i,f,e){const d=e.value.replace(/\D/g,'').slice(0,3),v=d.length>1?d[0]+','+d.slice(1):d;F.os[i][f]=v;if(e.value!==v)e.value=v}
function osP(i,f,e){const v=nm3(e.value);F.os[i][f]=v;e.value=v;if(f==='b'){const bad=v&&(nB(v)<1.1||nB(v)>3);e.style.borderColor=bad?'var(--bad)':'';if(bad)toast('Periksa Ulang',2500)}}
function osV(i,k,v){F.os[i].v[k]=v}
function pmN(i,e){const d=e.value.replace(/\D/g,'').slice(0,idMax(F.lokasi));F.prem[i].n=d;if(e.value!==d)e.value=d}
function pmC(i,e){F.prem[i].n=nid(e.value);e.value=F.prem[i].n}
function daC(k,e){F.ids[k]=nid(e.value);e.value=F.ids[k]}
function pmX(i,f,e){const d=e.value.replace(/\D/g,'');F.prem[i][f]=d;if(e.value!==d)e.value=d}
function pmD(i,k,v){F.prem[i].d[k]=v}
function daI(k,e){const d=e.value.replace(/\D/g,'').slice(0,idMax(F.lokasi));F.ids[k]=d;if(e.value!==d)e.value=d}
function daT(i,k,e){const d=e.value.replace(/\D/g,'').slice(0,4),v=d.length>2?d.slice(0,2)+':'+d.slice(2):d;F.dur[i][k]=v;if(e.value!==v)e.value=v}
function daN(i,k,e){const v=nmT(e.value);F.dur[i][k]=v;e.value=v}
function osHtml(){return `<div class="card tcard"><div class="lb">${esc(F.periode)} · 10 sampel · Berat: ketik angka (2 → 2,00) · UH/UB: pilih kategori</div><div class="tw"><table class="tb"><thead><tr><th class="s1">No</th><th>Berat</th><th>UH</th><th>UB</th>${[1,2,3,4,5].map(n=>`<th>Visual ${n}</th>`).join('')}</tr></thead><tbody>${F.os.map((r,i)=>`<tr><td class="s1">${i+1}</td><td><input class="bt" inputmode="numeric" autocomplete="off" maxlength="4" placeholder="0,00" value="${esc(r.b)}"${r.b&&(nB(r.b)<1.1||nB(r.b)>3)?' style="border-color:var(--bad)"':''} oninput="osN(${i},'b',this)" onchange="osP(${i},'b',this)"></td>${['uh','ub'].map(f=>`<td><select class="dz" onchange="F.os[${i}].${f}=this.value"><option value="">–</option>${['Kecil','Standar','Besar'].map(c=>`<option${r[f]===c?' selected':''}>${c}</option>`).join('')}</select></td>`).join('')}${[0,1,2,3,4].map(k=>`<td>${selH('vz',`osV(${i},${k},this.value)`,r.v[k]||'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`}
function premHtml(){const nb=isNbk(F.lokasi),inp=(i,f,r,pl)=>`<td><input class="qt" inputmode="numeric" autocomplete="off" placeholder="${pl}" value="${esc(r[f])}" oninput="pmX(${i},'${f}',this)"></td>`;return `<div class="card tcard"><div class="lb">Premium · daftar 1–60 · ${F.lokasi?(nb?'NBK maks 2 angka':'ID maks 4 angka'):'pilih Lokasi dahulu'} · Sampel (default 15 batang, bisa diubah) · Akt Prem &amp; Plan Prem boleh dikosongkan</div><div class="tw tall"><table class="tb"><thead><tr><th class="s1">No</th><th>NBK/ID</th><th>Sampel</th><th>Akt Prem</th><th>Plan Prem</th><th>Reject</th><th>Defect 1</th><th>Defect 2</th><th>Defect 3</th></tr></thead><tbody>${F.prem.map((r,i)=>`<tr><td class="s1">${i+1}</td><td><input class="nb" inputmode="numeric" autocomplete="off" placeholder="${nb?'00':'0000'}" value="${esc(r.n)}" oninput="pmN(${i},this)" onchange="pmC(${i},this)"></td>${inp(i,'s',r,'15')}${inp(i,'a',r,'0')}${inp(i,'p',r,'0')}${inp(i,'q',r,'0')}${[0,1,2].map(k=>`<td>${selH('dz',`pmD(${i},${k},this.value)`,r.d[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`}
function daHtml(){const nb=isNbk(F.lokasi);return `<div class="card tcard"><div class="lb">Durasi Ambri/Sap · ${esc(F.hari)} · ${F.lokasi?'ID maks '+(nb?2:4)+' angka':'pilih Lokasi dahulu'} · jam cukup ketik 1435 → 14:35</div><div class="tw"><table class="tb"><thead><tr><th class="s1">Ambri ke-</th>${[1,2,3].map(n=>`<th>ID ${n}</th>`).join('')}</tr><tr><th class="s1"></th>${[0,1,2].map(k=>`<th><input class="id" inputmode="numeric" autocomplete="off" placeholder="${nb?'00':'0000'}" value="${esc(F.ids[k])}" oninput="daI(${k},this)" onchange="daC(${k},this)"></th>`).join('')}</tr></thead><tbody>${F.dur.map((r,i)=>`<tr><td class="s1">${i+1}</td>${[0,1,2].map(k=>`<td><input class="tm" inputmode="numeric" autocomplete="off" maxlength="5" placeholder="00:00" value="${esc(r[k])}" oninput="daT(${i},${k},this)" onchange="daN(${i},${k},this)"></td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`}
function sbtn(){return `<button class="btn" onclick="save()">${editId?'Simpan Perubahan':(F.laporan==='Verifikasi Proses'?'Simpan Verifikasi':'Simpan Laporan')}</button>`+(editId?`<button class="btn g" style="margin-top:8px" onclick="editId=null;F=blank();render()">Batal Edit</button>`:'')}
function vInput(){const c=cfg(),w=F.waktu,L=F.laporan,vp=L==='Verifikasi Proses',os=L==='OS & IPQC',pm=L==='Premium',da=L==='Durasi Ambri/Sap';
let h=`<div class="card">${editId?'<div class="ins">Mode edit · ubah lalu simpan perubahan</div>':''}
${CFG.loc?'':'<div class="lb">Lokasi</div>'+chips('lokasi',OPT.lokasi)}
<div class="row2"><div><div class="lb">Brand (otomatis)</div><div class="auto">${esc(F.brand)||'–'}</div></div><div><div class="lb">Blok (otomatis)</div><div class="auto">${esc(F.blok)||'–'}</div></div></div>
${pm||da?'':`<div class="lb">${isNbk(F.lokasi)?'No Bangku (NBK) · maks 2 angka':'ID · maks 4 angka'}</div><input inputmode="numeric" maxlength="${idMax(F.lokasi)}" placeholder="${isNbk(F.lokasi)?'00':'0000'}" value="${esc(F.idn)}" oninput="num('idn',this.value)" onchange="F.idn=nid(F.idn);this.value=F.idn">`}
<div class="lb">Laporan</div><div class="g4 lap">${LAP.map(v=>`<button class="chip ${L===v?'on':''}" onclick="S('laporan','${esc(v)}')">${esc(v)}</button>`).join('')}</div>`;
if(L&&(pm||da||(adm&&editId)))h+=`<div class="lb">Tanggal${adm&&editId?' (admin)':''}</div><input type="date" value="${esc(F.tanggal)}"${adm?'':' max="'+today()+'"'} onchange="F.tanggal=this.value">`;
if(!L)return h+'</div>';
if(da){h+=`<div class="lb">Hari</div>${chips('hari',HARI)}</div>`;return h+(F.hari?daHtml()+sbtn():'<div class="card sub">Pilih Hari untuk menampilkan tabel.</div>')}
if(vp){h+=`<div class="lb">Waktu</div>${chips('waktu',OPT.waktu)}`;if(!w)return h+'</div>'}
if(!pm){h+=`<div class="lb">Verifikator${c.ver.length===1?' (otomatis)':''}</div>${chips('verifikator',c.ver)}`;
if(c.per)h+=`<div class="lb">${os?'Batch':'Periode Verifikasi'}</div>${chips('periode',c.pb||OPT.periode)}`;
if(c.rok)h+=`<div class="lb">Rokok Display</div><div class="row2"><input inputmode="numeric" placeholder="Input Sampel" value="${esc(F.sampel)}" oninput="num('sampel',this.value)"><input inputmode="numeric" placeholder="Reject" value="${esc(F.reject)}" oninput="num('reject',this.value)"></div>`}
h+=progLine();h+='</div>';
if(os)return h+(F.periode?osHtml()+sbtn():'<div class="card sub">Pilih Batch untuk menampilkan tabel sampel.</div>');
if(pm)return h+premHtml()+sbtn();
if(!c.pts.length)return h+'<div class="card sub">Pilih verifikator untuk menampilkan point verifikasi.</div>';
h+=ptsHtml(c);
if(w==='End Proses')h+=`<div class="card"><div class="lb">Note temuan</div><textarea rows="3" placeholder="Deskripsikan temuan (kalimat atau kata)…" oninput="F.note=this.value">${esc(F.note)}</textarea></div>`;
return h+sbtn()}
const sev=p=>p<=5?'ok':p<=15?'warn':'bad';
const ago=n=>{const d=new Date();d.setDate(d.getDate()-n);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
function setR(n){if(n===0){if(col&&loadFrom!==''){if(!confirm('Memuat SEMUA data akan membaca seluruh database dan memakai kuota baca harian. Lanjutkan?'))return;loadFrom='';listen();toast('Memuat semua data…',2500)}flt.from='';flt.to=''}else{flt.to=today();flt.from=ago(n-1)}render(true);dlh()}
const rOn=n=>n===0?(!flt.from&&!flt.to):(flt.to===today()&&flt.from===ago(n-1));
let loadFrom=ago(30),unsub=null;flt.from=today();flt.to=today();
function listen(){if(!col)return;if(unsub)unsub();unsub=(loadFrom?col.where('tanggal','>=',loadFrom):col).onSnapshot({includeMetadataChanges:true},sn=>{rows=sn.docs.map(d=>nr({id:d.id,...d.data()}));cache();
status(!sn.metadata.fromCache,sn.metadata.fromCache?'Offline · tersimpan di HP':(sn.metadata.hasPendingWrites?'Menyinkron…':'Online'));if(tab!=='input')render()},e=>status(false,'offline'))}
function need(f){if(!col||!loadFrom||!f||f>=loadFrom)return;loadFrom=f;listen();toast('Memuat data lama…',2500)}
function bars(a){const mx=Math.max(...a.map(x=>x.pct),1);return a.length?a.map(x=>`<div class="bar"><div class="t"><span>${esc(x.k)}</span><em>${x.n} Data · ${x.t} Temuan/${x.p} Sampel · ${x.pct.toFixed(2)}%</em></div><div class="tr"><div class="f ${sev(x.pct)}" style="width:${Math.max(x.pct/mx*100,2)}%"></div></div></div>`).join(''):'<div class="sub">Tidak ada data</div>'}
function trend(rs,key){let a=by(rs,r=>r.tanggal).sort((x,y)=>x.k<y.k?-1:1);if(key==='pr')a=a.filter(x=>x.smp>0);a=a.slice(-14);if(a.length<2)return '<div class="sub">Butuh minimal 2 hari data untuk tren.</div>';
const d=key==='pr'?1:0,mx=Math.max(key==='pr'?1:10,...a.map(x=>x[key])),pt=a.map((x,i)=>[16+i*(288/(a.length-1)),100-x[key]/mx*84]);
return `<svg viewBox="0 0 320 130" width="100%"><path d="M${pt.map(p=>p.join(',')).join(' L')}" fill="none" stroke="var(--gold)" stroke-width="2.5"/>${pt.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--gold)"/><text x="${p[0]}" y="${p[1]-8}" font-size="8.5" text-anchor="middle" fill="var(--mu)">${a[i][key].toFixed(d)}%</text>`).join('')}<text x="16" y="124" font-size="9" fill="var(--mu)">${fd(a[0].k)}</text><text x="304" y="124" font-size="9" text-anchor="end" fill="var(--mu)">${fd(a[a.length-1].k)}</text></svg>`}
function byRk(rs,fn){const m={};rs.filter(r=>+r.sampel>0).forEach(r=>{const k=fn(r)||'-',o=m[k]=m[k]||{s:0,j:0};o.s+=+r.sampel;o.j+=+r.reject||0});return Object.entries(m).map(([k,o])=>({k,s:o.s,j:o.j,pct:o.j/o.s*100})).sort((a,b)=>b.pct-a.pct)}
const VC={PPRK:'#d4af6a',KAUR:'#5aa9ff',Mandor:'#3ecf8e',KANIT:'#c77dff'};
function verList(rs){return '<div class="vl">'+['KAUR','Mandor','PPRK','KANIT'].map(v=>`<span>${v} <b>${rs.filter(r=>r.verifikator===v).length}</b></span>`).join('')+'</div>'}
function waktuList(rs){return '<div class="vl w">'+OPT.waktu.map(w=>`<span>${w} <b>${tally(rs.filter(r=>r.waktu===w)).p}</b></span>`).join('')+'</div>'}
function noteCard(rs){const L=rs.filter(r=>r.waktu==='End Proses'&&r.note&&r.note.trim()).sort((a,b)=>(b.tanggal+(b.jam||'')).localeCompare(a.tanggal+(a.jam||''))),f=nflt?L.filter(r=>r.verifikator===nflt):L;
return `<div class="card"><div class="lb">Temuan End Proses · Catatan</div><div class="g3" style="margin-bottom:8px">${['','KANIT','KAUR'].map(v=>`<button class="chip ${nflt===v?'on':''}" onclick="nflt='${v}';render(true)">${v||'Semua'} (${v?L.filter(r=>r.verifikator===v).length:L.length})</button>`).join('')}</div>
${f.length?f.slice(0,30).map(r=>`<div class="nt"><div class="nh"><b>${esc(r.lokasi)} · Blok ${esc(r.blok)} · ${idShort(r.lokasi)} ${esc(r.idn)}</b><span class="pill" style="background:var(--sf);color:var(--gold)">${esc(r.verifikator)}</span></div><p>${esc(r.note)}</p><small>${fd(r.tanggal)} ${esc(r.jam||'')}</small></div>`).join(''):'<div class="sub">Belum ada catatan temuan End Proses.</div>'}${f.length>30?'<div class="sub">Menampilkan 30 catatan terbaru.</div>':''}</div>`}
let pid=0;
const shade=(h,f)=>{const n=parseInt(h.slice(1),16),m=f<0?0:255,t=Math.abs(f);return '#'+[n>>16,n>>8&255,n&255].map(c=>Math.round(c+(m-c)*t).toString(16).padStart(2,'0')).join('')};
function pie3d(a){const id='pg'+(++pid),cx=100,cy=64,rx=78,ry=40,h=16,tot=a.reduce((s,x)=>s+x.v,0),X=t=>cx+rx*Math.cos(t),Y=t=>cy+ry*Math.sin(t);
const defs=`<defs><radialGradient id="${id}" cx="38%" cy="28%" r="78%"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></radialGradient><filter id="${id}b"><feGaussianBlur stdDeviation="3.5"/></filter></defs>`;
const sh=`<ellipse cx="${cx}" cy="${cy+h+6}" rx="${rx*.92}" ry="${ry*.78}" fill="#000" opacity=".3" filter="url(#${id}b)"/>`;
if(!tot)return `<svg viewBox="0 0 200 132" width="100%">${defs}${sh}<ellipse cx="${cx}" cy="${cy+h}" rx="${rx}" ry="${ry}" fill="#5b6b86"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#8fa0ba"/><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${id})"/><text x="${cx}" y="${cy+5}" text-anchor="middle" font-size="14" font-weight="800" fill="#fff">0%</text></svg>`;
let ang=-Math.PI/2,walls='',tops='',labs='';
a.filter(x=>x.v>0).forEach(x=>{const f=x.v/tot,a1=ang,a2=ang+f*2*Math.PI,m=(a1+a2)/2,dk=shade(x.c,-.4),full=f>=.9999,txt=full?'100%':(f*100).toFixed(f<.1?2:1)+'%';
if(full){walls+=`<path d="M${cx-rx} ${cy} A${rx} ${ry} 0 0 0 ${cx+rx} ${cy} L${cx+rx} ${cy+h} A${rx} ${ry} 0 0 1 ${cx-rx} ${cy+h} Z" fill="${dk}"/>`;tops+=`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${x.c}"/>`}
else{const b1=Math.max(a1,0),b2=Math.min(a2,Math.PI);if(b2>b1)walls+=`<path d="M${X(b1)} ${Y(b1)} A${rx} ${ry} 0 0 1 ${X(b2)} ${Y(b2)} L${X(b2)} ${Y(b2)+h} A${rx} ${ry} 0 0 0 ${X(b1)} ${Y(b1)+h} Z" fill="${dk}"/>`;
tops+=`<path d="M${cx} ${cy} L${X(a1)} ${Y(a1)} A${rx} ${ry} 0 ${f>.5?1:0} 1 ${X(a2)} ${Y(a2)} Z" fill="${x.c}" stroke="#0d1626" stroke-opacity=".4" stroke-width="1"/>`}
if(f>=.08||full)labs+=`<text x="${full?cx:cx+rx*.58*Math.cos(m)}" y="${(full?cy:cy+ry*.58*Math.sin(m))+4}" text-anchor="middle" font-size="12" font-weight="800" fill="#fff" style="paint-order:stroke;stroke:#000a;stroke-width:2.6px;stroke-linejoin:round">${txt}</text>`;
else if(f>=.003){const lx=Math.min(Math.max(cx+rx*1.12*Math.cos(m),24),176),ly=cy+ry*1.2*Math.sin(m)+(Math.sin(m)>0?10:0);labs+=`<text x="${lx}" y="${ly}" text-anchor="middle" font-size="11.5" font-weight="800" style="fill:${x.c==='#c0262d'?'var(--dred)':'var(--tx)'}">${txt}</text>`}
ang=a2});
return `<svg viewBox="0 0 200 132" width="100%">${defs}${sh}${walls}${tops}<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${id})" pointer-events="none"/>${labs}</svg>`}
function sbars(a,l1,l2,c1,c2,nl){if(!a.length)return '<div class="sub">Tidak ada data</div>';
return (nl?'':`<div class="lgd"><span><i style="background:${c1}"></i>${l1}</span><span><i style="background:${c2}"></i>Sesuai</span></div>`)+a.map(x=>{const p=x.b?x.a/x.b*100:0,w=x.a>0?Math.min(100,Math.max(p,.8)):0;return `<div class="bar"><div class="t"><span>${esc(x.k)}</span><em>${x.a} ${l1} / ${x.b} ${l2} · ${p.toFixed(2)}%${x.ex?' · '+x.ex:''}</em></div><div class="sb"><i style="width:${w}%;background:${c1}"></i><i style="width:${100-w}%;background:${c2}"></i></div></div>`}).join('')}
function heroCard(rs,T){const ok=T.p-T.t,s=sev(T.pct),pc=v=>(T.p?v/T.p*100:0).toFixed(1)+'%',cs={'Pra Proses':'#e0a030','In Proses':'#ff6b6b','End Proses':'#c77dff'},
W=OPT.waktu.map(w=>({w,...tally(rs.filter(r=>r.waktu===w))})),sl=[{l:'Sesuai (√)',v:ok,c:'#3ecf8e'},...W.map(x=>({l:'Temuan '+x.w,v:x.t,c:cs[x.w]}))],
last=rs.slice().sort((a,b)=>(b.tanggal+(b.jam||'')).localeCompare(a.tanggal+(a.jam||'')))[0],
tg=(a,f)=>a.filter(x=>x.p).map(x=>`<span class="tg2 ${sev(x.pct)}">${esc(f(x))} <b>${x.pct.toFixed(1)}%</b></span>`).join('')||'<span class="sub">-</span>';
return `<div class="card"><div class="hh"><div class="lb" style="margin:0">Total % Temuan</div><span class="pill ${rs.length?s:'warn'}">${rs.length?({ok:'Terkendali',warn:'Perlu pemantauan',bad:'Kritis'})[s]:'Belum ada data'}</span></div>
<div class="hero2"><div class="hp">${pie3d(sl)}</div><div class="hl"><div class="big"><b style="color:var(--bad)">${T.pct.toFixed(2)}%</b><small>Temuan</small></div><div class="big"><b style="color:var(--ok)">${rs.length?(100-T.pct).toFixed(2):'0.00'}%</b><small>Kepatuhan</small></div></div></div>
${sl.map(x=>`<div class="lg"><i style="background:${x.c}"></i><span style="flex:1;font-weight:700">${esc(x.l)}</span><span class="sub">${x.v} / ${T.p} poin · ${pc(x.v)}</span></div>`).join('')}
<div class="lb">Temuan per Lokasi</div><div>${tg(by(rs,GR.lokasi[1]),x=>x.k)}</div>
<div class="lb">Temuan per Verifikator</div><div>${tg(by(rs,GR.verifikator[1]),x=>x.k)}</div>
<div class="lb">Temuan per Waktu</div><div>${tg(W,x=>x.w)}</div>
${last?`<div class="sub" style="margin-top:10px">Data terakhir: ${fd(last.tanggal)} ${esc(last.jam||'')}</div>`:''}</div>`}
function rokokCard(rs){const T=tally(rs),pr=T.smp?T.pr:0,ok=Math.max(T.smp-T.rej,0),g=byRk(rs,GR[rgrp][1]).map(x=>({k:x.k,a:x.j,b:x.s})),vv=byRk(rs,r=>r.verifikator),tot=vv.reduce((s,x)=>s+x.j,0),
vi=vv.map(x=>({k:x.k,a:x.j,b:x.s,ex:'Porsi '+(tot?(x.j/tot*100).toFixed(1):'0.0')+'% dari reject'}));
return `<div class="card"><div class="lb">Rokok Display</div>
<div class="hero2"><div class="hp">${pie3d([{v:T.rej,c:'#c0262d'},{v:ok,c:'#3ecf8e'}])}</div><div class="hl"><div class="big"><b class="dred">${pr.toFixed(2)}%</b><small>Reject</small></div><div class="big"><b style="color:var(--ok)">${T.smp?(100-pr).toFixed(2):'0.00'}%</b><small>Sesuai</small></div></div></div>
<div class="mini"><div><small>Jumlah Reject</small><b>${T.rej}</b></div><div><small>Jumlah Sampel</small><b>${T.smp}</b></div></div>
<div class="lb" style="margin-top:4px">Per verifikator</div>${sbars(vi,'Reject','Sampel','var(--dred)','var(--ok)')}
<div class="lb">Rincian</div><div class="g4" style="margin-bottom:8px">${['lokasi','blok','idn','verifikator'].map(k=>`<button class="chip ${rgrp===k?'on':''}" onclick="rgrp='${k}';render(true)">${GR[k][0]}</button>`).join('')}</div>
${sbars(g,'Reject','Sampel','var(--dred)','var(--ok)',true)}</div>`}
function matrix(rs){return `<table class="mx"><tr><th></th>${OPT.waktu.map(w=>`<th>${w}</th>`).join('')}</tr>${OPT.lokasi.map(l=>`<tr><th>${l}</th>${OPT.waktu.map(w=>{const x=tally(rs.filter(r=>r.lokasi===l&&r.waktu===w));return x.p?`<td class="${sev(x.pct)}"><b>${x.pct.toFixed(1)}%</b><small>${x.t}/${x.p}</small></td>`:'<td class="e">–</td>'}).join('')}</tr>`).join('')}</table>`}
function prio(rs){const m={};rs.forEach(r=>{const k=`${r.lokasi} · Blok ${r.blok} · ${idShort(r.lokasi)} ${r.idn}`,o=m[k]=m[k]||{p:0,t:0,pt:{}};Object.entries(r.poin||{}).forEach(([n,v])=>{o.p++;if(v==='Tidak'){o.t++;o.pt[n]=(o.pt[n]||0)+1}})});
const a=Object.entries(m).filter(([k,o])=>o.t>0).map(([k,o])=>({k,t:o.t,p:o.p,pct:o.t/o.p*100,tp:Object.entries(o.pt).sort((x,y)=>y[1]-x[1]).slice(0,3)})).sort((a,b)=>b.t-a.t||b.pct-a.pct).slice(0,5);
return a.length?a.map((x,i)=>`<div class="rank"><i>${i+1}</i><div style="flex:1;min-width:0"><b style="font-size:12.5px">${esc(x.k)}</b><div class="tps">${x.tp.map((t,n)=>`<span><u>${n?'Poin '+(n+1):'Utama'}</u>${esc(t[0])} <em>×${t[1]}</em></span>`).join('')}</div></div><div class="rt"><span class="pill ${sev(x.pct)}">${x.pct.toFixed(0)}%</span><small>${x.t}/${x.p}</small></div></div>`).join(''):'<div class="sub">Tidak ada temuan pada data ini.</div>'}
function dTitle(r){const L=lapOf(r),b=esc(r.lokasi)+' · Blok '+esc(r.blok);return L==='Durasi Ambri/Sap'?'Durasi Ambri/Sap · '+b+' · '+esc(r.hari||'')+' · '+(r.ids||[]).filter(Boolean).length+' ID':L==='Premium'?'Premium · '+b+' · '+(r.prem||[]).length+' baris':(L==='OS & IPQC'?'OS &amp; IPQC · ':'')+b+' · '+idShort(r.lokasi)+' '+esc(r.idn)}
const pq=x=>x.qty!==undefined&&x.qty!==''?(+x.qty||0):(+x.q1||0)+(+x.q2||0)+(+x.q3||0);
const STD={os:{d:[190,210],BTR:[166,184]},uh:{d:[805,815],BTR:[795,805]},ub:{d:[945,955],BTR:[895,905]}},cat=(k,l,v)=>{const [lo,hi]=STD[k][l==='BTR'?'BTR':'d'],c=Math.round(v*100);return c<lo?'L':c>hi?'U':'S'},cnt=(a,k)=>{const c={L:0,S:0,U:0};a.forEach(x=>{if(x[k])c[x[k]]++});return c},fP=v=>v.toFixed(2).replace('.',',')+'%',f1=v=>v.toFixed(1).replace('.',',')+'%',
lgd=(a,b,c)=>`<div class="lg"><span><i style="background:#2b7fd8"></i>${a}</span><span><i style="background:var(--ok)"></i>${b}</span><span><i style="background:var(--bad)"></i>${c}</span></div>`,
bar=c=>{const n=c.L+c.S+c.U;if(!n)return '<div class="stk3"></div>';const p=k=>c[k]/n*100,sg=(k,col)=>`<i style="width:${p(k)}%;background:${col}">${p(k)>=12?Math.round(p(k))+'%':''}</i>`;return `<div class="stk3">${sg('L','#2b7fd8')}${sg('S','var(--ok)')}${sg('U','var(--bad)')}</div>`};
const WFV={TS:15,PAK:35,KL:80,BTS:35,ATSP:35,ATSL:35,AT:40,UTR:35,'Ambri Sobek':40,Lubang:100,Kotor:40,'Bercak Minyak':40,Berkerut:35,'Benda Asing':100,Gagang:35,IKM:100,Keropos:70},CATM={Kecil:'L',Standar:'S',Besar:'U'},CN={L:'Kecil',S:'Standar',U:'Besar'},
 BRG={d:[['KPH',c=>c<=180],['KPL',c=>c>180&&c<190],['RKL',c=>c>210&&c<=220],['RKH',c=>c>220]],BTR:[['KPH',c=>c<158],['KPL',c=>c>=158&&c<165],['RKL',c=>c>185&&c<=193],['RKH',c=>c>193]]},
 bcat=(l,b)=>{const c=Math.round(b*100),t=BRG[l==='BTR'?'BTR':'d'].find(z=>z[1](c));return t?t[0]:null},
 dcat=(k,l,x)=>!x?null:CATM[x]||cat(k,l,nB(x)),uv=v=>!v?'':/^\d/.test(v)?nB(v):v,
 osc=v=>v==null?'':v>=80?'ok':'bad',nk=v=>v==null?'–':(Math.floor(v*100+1e-9)/100).toFixed(2).replace('.',','),cc=(v,t)=>v==null?'':v>t?'bad':'ok',
 PLAN={VP:{Mandor:[6,12]},OS:{KAUR:[12,6],PPRK:[12,6]}},LAPK={VP:'Verifikasi Proses',OS:'OS & IPQC'};
function osList(rs){return rs.filter(r=>lapOf(r)==='OS & IPQC').flatMap(r=>(r.os||[]).map(x=>{const num=v=>/^\d/.test(v||''),b=nB(x.berat),h=num(x.uh)?nB(x.uh):null,u=num(x.ub)?nB(x.ub):null;return{r,b,h,u,cb:cat('os',r.lokasi,b),bk:bcat(r.lokasi,b),ch:dcat('uh',r.lokasi,x.uh),cu:dcat('ub',r.lokasi,x.ub),v:[...new Set(x.v||[])],vr:x.v||[]}}))}
function tnk(a){const n=a.length,cv={},cb={KPH:0,KPL:0,RKL:0,RKH:0};a.forEach(x=>{x.vr.forEach(d=>cv[d]=(cv[d]||0)+1);if(x.bk)cb[x.bk]++});
  const nh=a.filter(x=>x.ch).length,nu=a.filter(x=>x.cu).length,ct=(k,v)=>a.filter(x=>x[k]===v).length,dv=(c,w,m)=>m?c*w/m:null,tp=Object.entries(cv).map(([d,c])=>({d,v:c*(WFV[d]||0)/n})).sort((x,y)=>y.v-x.v),kph=dv(cb.KPH,100,n),kpl=dv(cb.KPL,50,n),rkl=dv(cb.RKL,50,n),rkh=dv(cb.RKH,100,n);
  return{n,vis:n?tp.reduce((s,z)=>s+z.v,0):null,top:tp.slice(0,5),KUH:dv(ct('ch','L'),30,nh),BUH:dv(ct('ch','U'),30,nh),KUB:dv(ct('cu','L'),15,nu),BUB:dv(ct('cu','U'),15,nu),KPH:kph,KPL:kpl,RKL:rkl,RKH:rkh,KP:n?kph+kpl:null,RK:n?rkl+rkh:null}}
let tkN=10;
const tkCtl=()=>`<div class="row2" style="align-items:center;margin:4px 0 6px"><button class="chip ${tkN?'':'on'}" onclick="tkN=0;render(true)">Semua ID</button><input inputmode="numeric" placeholder="Jumlah ID, mis. 10" value="${tkN||''}" onchange="tkN=Math.max(0,parseInt(this.value)||0);render(true)"></div>`,
 idLab=x=>(OPT.lokasi.length>1?x.r.lokasi+' – ':'')+idShort(x.r.lokasi)+' '+x.r.idn,
 byId=a=>{const m={};a.forEach(x=>{const k=x.r.lokasi+'|'+x.r.idn;(m[k]=m[k]||{k:idLab(x),n:(OPT.lokasi.length>1?x.r.lokasi+' ':'')+x.r.idn,a:[]}).a.push(x)});return Object.values(m).map(o=>({k:o.k,n:o.n,a:o.a,t:tnk(o.a)}))},
 tbx=h=>`<div class="scroll" style="max-height:62vh;overflow:auto"><table class="dtb cp">${h}</table></div>`;
const TOT=OPT.lokasi.length>1?1:0;
function tnkSum(a,multi){const T=tnk(a),tl=(l,v,g,sub)=>`<div class="tl"><small>${l}</small><b class="${cc(v,g)}">${nk(v)}</b><i>${sub||'target ≤ '+g}</i></div>`,
  rowT=(lab,t)=>{const c=(f,g)=>`<td class="${cc(t[f],g)}">${nk(t[f])}</td>`;return `<tr><td>${esc(lab)}</td>${c('vis',10)}${c('BUH',6)}${c('KUH',6)}${c('BUB',3)}${c('KUB',6)}${c('KP',14)}${c('RK',14)}</tr>`},
  vsOf=l=>[...new Set(a.filter(x=>!l||x.r.lokasi===l).map(x=>x.r.verifikator).filter(Boolean))].sort(),
  hdr='<tr><th>'+(multi?'Lokasi · Verifikator':'Verifikator')+'</th><th>Vis</th><th>BUH</th><th>KUH</th><th>BUB</th><th>KUB</th><th>KP</th><th>RK</th></tr>',
  body=multi?OPT.lokasi.flatMap(l=>vsOf(l).map(v=>rowT(l+' · '+v,tnk(a.filter(x=>x.r.lokasi===l&&x.r.verifikator===v))))).join(''):vsOf().map(v=>rowT(v,tnk(a.filter(x=>x.r.verifikator===v)))).join('');
  return `<div class="card"><div class="lb">Rangkuman TNK · ${multi?'gabungan '+OPT.lokasi.length+' lokasi · ':''}${T.n} sampel</div><div class="tg0">Visual</div><div class="tls t1">${tl('TNK Vis',T.vis,10)}</div>
  <div class="tg0">Diameter</div><div class="tls t4">${tl('BUH',T.BUH,6)}${tl('KUH',T.KUH,6)}${tl('BUB',T.BUB,3)}${tl('KUB',T.KUB,6)}</div>
  <div class="tg0">Berat</div><div class="tls t2">${tl('TNK KP',T.KP,14,'KPL '+nk(T.KPL)+' · KPH '+nk(T.KPH))}${tl('TNK RK',T.RK,14,'RKL '+nk(T.RKL)+' · RKH '+nk(T.RKH))}</div>
  ${body?`<div class="tg0">${multi?'Per Lokasi dan Verifikator':'Per Verifikator'}</div>${tbx(hdr+body)}`:''}</div>`}
let rkBy='TNK All';
const rkCtl=()=>`<div class="lb">Rank by</div><div class="g3">${['TNK All','TNK Visual','TNK Physical'].map(v=>`<button class="chip ${rkBy===v?'on':''}" onclick="rkBy='${v}';render(true)">${v}</button>`).join('')}</div>${tkCtl()}`;
function tnkRank(a){const ph=t=>(t.BUH||0)+(t.KUH||0)+(t.BUB||0)+(t.KUB||0)+(t.KP||0)+(t.RK||0),L=byId(a).map(o=>({...o,ph:ph(o.t),all:(o.t.vis||0)+ph(o.t),os:o.a.length?o.a.filter(x=>x.cb==='S').length/o.a.length*100:null})),key=rkBy==='TNK Visual'?(o=>o.t.vis||0):rkBy==='TNK Physical'?(o=>o.ph):(o=>o.all);
  L.sort((x,y)=>key(y)-key(x));const c=(v,g)=>`<td class="${cc(v,g)}">${nk(v)}</td>`,rows_=L.slice(0,tkN||9999);let head,row;
  if(rkBy==='TNK Visual'){head='<tr><th>ID</th><th>TNK Vis</th><th>Top 5 defect</th></tr>';row=o=>`<tr><td>${esc(o.n)}</td>${c(o.t.vis,10)}<td class="tp">${o.t.top.map(z=>esc(z.d)+' <b>'+nk(z.v)+'</b>').join(' · ')||'–'}</td></tr>`}
  else if(rkBy==='TNK Physical'){head='<tr><th>ID</th><th>BUH</th><th>KUH</th><th>BUB</th><th>KUB</th><th>RK</th><th>KP</th><th>%OS</th></tr>';row=o=>`<tr><td>${esc(o.n)}</td>${c(o.t.BUH,6)}${c(o.t.KUH,6)}${c(o.t.BUB,3)}${c(o.t.KUB,6)}${c(o.t.RK,14)}${c(o.t.KP,14)}<td class="${osc(o.os)}">${o.os==null?'–':f1(o.os)}</td></tr>`}
  else{head='<tr><th rowspan="2">ID</th><th rowspan="2">All</th><th rowspan="2">Vis</th><th colspan="4">Diameter</th><th colspan="3">KP</th><th colspan="3">RK</th></tr><tr><th>BUH</th><th>KUH</th><th>BUB</th><th>KUB</th><th>KP</th><th>KPL</th><th>KPH</th><th>RK</th><th>RKL</th><th>RKH</th></tr>';row=o=>`<tr><td>${esc(o.n)}</td><td class="al">${nk(o.all)}</td>${c(o.t.vis,10)}${c(o.t.BUH,6)}${c(o.t.KUH,6)}${c(o.t.BUB,3)}${c(o.t.KUB,6)}${c(o.t.KP,14)}<td>${nk(o.t.KPL)}</td><td>${nk(o.t.KPH)}</td>${c(o.t.RK,14)}<td>${nk(o.t.RKL)}</td><td>${nk(o.t.RKH)}</td></tr>`}
  return `<div class="scroll" style="max-height:64vh;overflow:auto"><table class="dtb cp stk ra">${head}${rows_.map(row).join('')}</table></div><div class="sub" style="margin-top:6px">${rkBy==='TNK All'?'TNK All = Vis + BUH + KUH + BUB + KUB + KP + RK. ':rkBy==='TNK Physical'?'TNK Physical = BUH + KUH + BUB + KUB + KP + RK. %OS = sampel berat dalam standar (≥ 80% hijau, < 80% merah). ':''}Peringkat teratas = TNK tertinggi. Geser ke samping bila perlu.</div>`}
const planOf=(k,v,d)=>{const w=new Date(d+'T00:00:00').getDay(),p=(PLAN[k]||{})[v];return!p||w===0?0:(w===6?p[1]:p[0])},
 doneIds=(d,k,v,b)=>[...new Set(rows.filter(r=>r.tanggal===d&&lapOf(r)===LAPK[k]&&r.verifikator===v&&(!CFG.loc||r.lokasi===CFG.loc)&&(!b||r.periode===b)).map(r=>r.idn).filter(Boolean))],
 doneN=(d,k,v)=>k==='VP'?doneIds(d,'VP',v).length:doneIds(d,'OS',v,'Batch 1').length+doneIds(d,'OS',v,'Batch 2').length;
function progLine(){const L=F.laporan,v=F.verifikator,d=today(),vp=L==='Verifikasi Proses',os=L==='OS & IPQC';
  if(vp){if(F.waktu!=='In Proses'||!v||!F.periode)return'';const rs=rows.filter(r=>r.tanggal===d&&lapOf(r)===L&&r.waktu==='In Proses'&&r.verifikator===v&&r.periode===F.periode&&(!CFG.loc||r.lokasi===CFG.loc)),cn=k=>new Set(rs.filter(r=>String(r.proses||'').split('+').includes(k)).map(r=>r.idn)).size;
    return `<div class="sub" style="margin:8px 0 2px">Hari ini · ${esc(F.periode)} ${esc(v)} <b>Proses GM ${cn('GM')}/6</b>, <b>Proses PC ${cn('PC')}/6</b>.</div>`}
  if(os){if(!v||!PLAN.OS[v])return'';const nb=planOf('OS',v,d)===6?1:2;return `<div class="sub" style="margin:8px 0 2px">Hari ini · ${v}: ${[1,2].slice(0,nb).map(b=>`Batch ${b} <b>${doneIds(d,'OS',v,'Batch '+b).length}/6</b>`).join(' · ')}</div>`}
  return''}
function vDashRA(){const rs=fr(),M={},G=(l,id)=>{const k=l+'|'+id;return M[k]=M[k]||{l,id,os:[],ps:0,pq:0,ak:0,pl:0,hv:false,da:[]}};
  osList(rs).forEach(x=>{if(x.r.idn)G(x.r.lokasi,x.r.idn).os.push(x)});
  pmList(rs).forEach(x=>{if(x.nb){const o=G(x.r.lokasi,x.nb);o.ps+=x.s;o.pq+=x.q;o.ak+=x.ak;o.pl+=x.pl;if(x.hv)o.hv=true}});
  daList(rs).forEach(x=>{G(x.r.lokasi,x.id).da.push(...nn(x.iv))});
  const L=Object.values(M).map(o=>({...o,t:tnk(o.os),pos:o.os.length?o.os.filter(x=>x.cb==='S').length/o.os.length*100:null,pr:o.ps?o.pq/o.ps*100:null,ab:av(o.da),vr:o.hv?o.ak-o.pl:null})).sort((x,y)=>(y.t.vis==null?-1:y.t.vis)-(x.t.vis==null?-1:x.t.vis)||(x.id<y.id?-1:1));
  if(!L.length)return dashFilter()+'<div class="card sub">Belum ada data pada filter ini.</div>'+shareCard();
  const c=(v,g)=>`<td class="${cc(v,g)}">${nk(v)}</td>`,p1=v=>(Math.round(v*10)/10).toFixed(1).replace('.',','),
  rw=o=>`<tr><td>${esc((OPT.lokasi.length>1&&!flt.lokasi?o.l+' ':'')+o.id)}</td>${c(o.t.vis,10)}${c(o.t.BUH,6)}${c(o.t.KUH,6)}${c(o.t.BUB,3)}${c(o.t.KUB,6)}${c(o.t.KP,14)}${c(o.t.RK,14)}<td class="${o.pos==null?'':o.pos>=80?'ok':'bad'}">${o.pos==null?'–':p1(o.pos)}</td><td class="${o.pr==null?'':sev(o.pr)}">${o.pr==null?'–':p1(o.pr)}</td><td>${fm(o.ab)}</td><td>${o.vr==null?'–':(o.vr>0?'+':'')+o.vr}</td></tr>`;
  return dashFilter()+`<div class="card tcard"><div class="lb">Result All by ID · ${L.length} ID · urut TNK Vis tertinggi</div><div class="scroll" style="max-height:68vh;overflow-y:auto;overflow-x:hidden"><table class="dtb fx bd"><tr><th rowspan="2">${OPT.lokasi.length>1&&!flt.lokasi?'Lokasi<br>ID/NBK':(idShort(flt.lokasi||OPT.lokasi[0]))}</th><th colspan="7">TNK</th><th rowspan="2">%<br>OS</th><th rowspan="2">Prem<br>%Rej</th><th rowspan="2">Ambri<br>Avg</th><th rowspan="2">Var<br>Prem</th></tr><tr><th>Vis</th><th>BUH</th><th>KUH</th><th>BUB</th><th>KUB</th><th>KP</th><th>RK</th></tr>${L.map(rw).join('')}</table></div><div class="sub" style="margin-top:6px">Merah = di atas target (Vis 10 · KP/RK 14 · BUH/KUH/KUB 6 · BUB 3); %OS merah bila &lt; 80%, hijau bila ≥ 80%. Ambri Avg = rata-rata jarak antar ambri (menit). Var Prem = Akt Prem − Plan Prem.</div></div>`+shareCard()}

const ms=a=>({n:a.length,avg:a.length?a.reduce((s,x)=>s+x,0)/a.length:0,sd:sdv(a)});
function gOS(a,f){const m={};a.forEach(x=>{const k=f(x)||'-',o=m[k]=m[k]||{k,n:0,sum:0,mn:1e9,mx:0,vis:0,bs:[],uh:[],ub:[],C:{b:{L:0,S:0,U:0},h:{L:0,S:0,U:0},u:{L:0,S:0,U:0}}};o.bs.push(x.b);if(x.h!=null)o.uh.push(x.h);if(x.u!=null)o.ub.push(x.u);o.C.b[x.cb]++;if(x.ch)o.C.h[x.ch]++;if(x.cu)o.C.u[x.cu]++;o.n++;o.sum+=x.b;o.mn=Math.min(o.mn,x.b);o.mx=Math.max(o.mx,x.b);if(x.v.length)o.vis++});return Object.values(m).map(o=>({...o,avg:o.sum/o.n,sd:sdv(o.bs),pv:o.vis/o.n*100,U:ms(o.uh),B:ms(o.ub)}))}
function pmList(rs){return rs.filter(r=>lapOf(r)==='Premium').flatMap(r=>(r.prem||[]).map(x=>({r,s:+x.smp||0,q:pq(x),d:[x.d1,x.d2,x.d3].filter(Boolean),id:r.lokasi+' – '+idShort(r.lokasi)+' '+x.nbk,nb:x.nbk,ak:+x.akt||0,pl:+x.plan||0,hv:(x.akt!=null&&x.akt!=='')||(x.plan!=null&&x.plan!=='')})))}
function gPM(a,f){const m={};a.forEach(x=>{const k=f(x)||'-',o=m[k]=m[k]||{k,n:0,s:0,q:0,ak:0,pl:0,hv:false};o.n++;o.s+=x.s;o.q+=x.q;o.ak+=x.ak||0;o.pl+=x.pl||0;if(x.hv)o.hv=true});return Object.values(m).map(o=>({...o,pr:o.s?o.q/o.s*100:0,vr:o.hv?o.ak-o.pl:null}))}
const mi=a=>`<div class="mini">${a.map(x=>`<div><small>${x[0]}</small><b${x[2]?' style="font-size:16px"':''}>${x[1]}</b></div>`).join('')}</div>`,
hero=(a,b,l1,l2)=>{const p=b?a/b*100:0;return `<div class="hero2"><div class="hp">${pie3d([{v:Math.min(a,b),c:'#c0262d'},{v:Math.max(b-a,0),c:'#3ecf8e'}])}</div><div class="hl"><div class="big"><b class="dred">${p.toFixed(2)}%</b><small>${l1}</small></div><div class="big"><b style="color:var(--ok)">${Math.max(100-p,0).toFixed(2)}%</b><small>${l2}</small></div></div></div>`},
insH=a=>`<div class="card"><div class="lb">Insight keputusan</div>${a.map(i=>`<div class="ins">${esc(i)}</div>`).join('')}</div>`,
stat=p=>p<=5?'Terkendali.':p<=15?'Perlu pemantauan.':'Kritis, perlu tindakan korektif.',
daily=(a,f)=>{const m={};a.forEach(x=>(m[x.r.tanggal]=m[x.r.tanggal]||[]).push(x));return Object.entries(m).sort((x,y)=>x[0]<y[0]?-1:1).map(([k,v])=>({k,v:f(v)}))},
dmx=(it,top)=>{const m={};it.forEach(x=>x.d.forEach(d=>{const o=m[d]=m[d]||{T:0};o.T+=x.w;o[x.l]=(o[x.l]||0)+x.w}));const r=Object.entries(m).sort((a,b)=>b[1].T-a[1].T).slice(0,top||8);
return r.length?`<div class="scroll"><table class="dtb"><tr><th>Defect</th>${OPT.lokasi.map(l=>`<th>${l}</th>`).join('')}<th>Total</th></tr>${r.map(([d,o])=>`<tr><td>${esc(d)}</td>${OPT.lokasi.map(l=>`<td>${o[l]||'–'}</td>`).join('')}<td><b>${o.T}</b></td></tr>`).join('')}</table></div>`:'<div class="sub">Tidak ada defect tercatat.</div>'};
function lt(a,d,z){a=a.slice(-14);if(a.length<2)return '<div class="sub">Butuh minimal 2 hari data untuk tren.</div>';const v=a.map(p=>p.v),lo=z?0:Math.min(...v),sp=(Math.max(...v)-lo)||1,pt=a.map((p,i)=>[16+i*(288/(a.length-1)),100-(p.v-lo)/sp*76]);
return `<svg viewBox="0 0 320 130" width="100%"><path d="M${pt.map(p=>p.join(',')).join(' L')}" fill="none" stroke="var(--gold)" stroke-width="2.5"/>${pt.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="var(--gold)"/><text x="${p[0]}" y="${p[1]-8}" font-size="8.5" text-anchor="middle" fill="var(--mu)">${a[i].v.toFixed(d)}</text>`).join('')}<text x="16" y="124" font-size="9" fill="var(--mu)">${fd(a[0].k)}</text><text x="304" y="124" font-size="9" text-anchor="end" fill="var(--mu)">${fd(a[a.length-1].k)}</text></svg>`}
function shareCard(){return `<div class="card"><div class="lb">Bagikan &amp; Unduh</div><div class="sub" style="margin-bottom:6px">Nama perangkat (dipakai pada nama file)</div><input value="${esc(devName())}" onchange="try{localStorage.setItem(KP+'dev',this.value.trim())}catch(e){}" style="margin-bottom:12px"><button class="btn" style="margin-bottom:8px" onclick="xl()">Unduh Excel (4 sheet)</button><button class="btn g" style="margin-bottom:8px" onclick="csv()">Unduh CSV (1 file, semua laporan)</button>${adm?`<button class="btn g" style="margin-bottom:8px" onclick="expJ()">Ekspor cadangan (JSON)</button><input type="file" id="impf" accept=".json" style="display:none" onchange="impJ(this.files[0])"><button class="btn g" style="margin-bottom:8px" onclick="document.getElementById('impf').click()">Impor cadangan (JSON)</button>`:''}<button class="btn wa" onclick="shareWA()">Kirim ke WhatsApp (gambar + deskripsi + Excel)</button></div>`}
let dl='Verifikasi Proses';
function lapTabs(){const sh={'Verifikasi Proses':'Verifikasi','Durasi Ambri/Sap':'Ambri/Sap','Result All by ID':'Result ID'};return `<div class="tabs">${['Verifikasi Proses','OS','IPQC','Premium','Durasi Ambri/Sap','Result All by ID'].map(v=>`<button class="chip ${dl===v?'on':''}" onclick="dl='${esc(v)}';render(true);dlh()">${sh[v]||v}</button>`).join('')}</div>`}
function vDash(){return lapTabs()+(dl==='OS'?vDashOS():dl==='IPQC'?vDashIPQC():dl==='Premium'?vDashPM():dl==='Durasi Ambri/Sap'?vDashDA():dl==='Result All by ID'?vDashRA():vDashVP())}
const sdv=a=>{const n=a.length;if(n<2)return 0;const m=a.reduce((s,x)=>s+x,0)/n;return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(n-1))};
function osBlock(a){
const n=a.length,bs=a.map(x=>x.b),avg=bs.reduce((s,x)=>s+x,0)/n,sd=sdv(bs),mn=Math.min(...bs),mx=Math.max(...bs),nd=new Set(a.map(x=>x.r.id)).size,ns=(x,y)=>x.k<y.k?-1:1;
const row=(o,k)=>`<tr><td>${esc(k||o.k)}</td><td>${o.n}</td><td>${fB(o.avg)}</td><td>${fB(o.sd)}</td><td>${fB(o.mn)}–${fB(o.mx)}</td></tr>`,
ot=(t,f,top,by,tot)=>`<div class="lb">${t}</div><div class="scroll"><table class="dtb cp"><tr><th></th><th>Sampel</th><th>Avg</th><th>Std Dev</th><th>Min–Maks</th></tr>${gOS(a,f).sort(by||ns).slice(0,top||99).map(o=>row(o)).join('')}${tot?row({n,avg,sd,mn,mx},'Total'):''}</table></div>`,
pr=(k,m,c)=>m?`<tr><td>${esc(k)}</td><td>${m}</td><td class="c-l">${fP(c.L/m*100)}</td><td class="${osc(c.S/m*100)}">${fP(c.S/m*100)}</td><td class="c-u">${fP(c.U/m*100)}</td></tr>`:`<tr><td>${esc(k)}</td><td>0</td><td>–</td><td>–</td><td>–</td></tr>`,
R=(t,f,top,by,tot)=>`<div class="lb">${t}</div><div class="scroll"><table class="dtb cp"><tr><th></th><th>Sampel</th><th class="c-l">% Lower</th><th class="c-s">% Standar</th><th class="c-u">% Upper</th></tr>${gOS(a,f).sort(by||ns).slice(0,top||99).map(o=>pr(o.k,o.n,o.C.b)).join('')}${tot?pr('Total',n,cnt(a,'cb')):''}</table></div>`;
const gl=gOS(a,x=>x.r.lokasi),ga=gl.slice().sort((x,y)=>y.avg-x.avg),gs=gl.slice().sort((x,y)=>y.sd-x.sd),gv=gOS(a,x=>x.r.verifikator),gb=gOS(a,x=>x.r.periode),T=cnt(a,'cb'),lk=OPT.lokasi.filter(l=>a.some(x=>x.r.lokasi===l));
const I=[`Total ${nd} laporan, ${n} sampel ditimbang. Rata-rata (Avg) ${fB(avg)}, Std Deviasi ${fB(sd)}, koefisien variasi ${avg?(sd/avg*100).toFixed(1):0}%.`,`Sesuai standar ${fP(T.S/n*100)}, Lower ${fP(T.L/n*100)}, Upper ${fP(T.U/n*100)}.`,`Rentang berat ${fB(mn)} sampai ${fB(mx)} (selisih ${fB(mx-mn)}).`];
const ws=gl.slice().sort((x,y)=>x.C.b.S/x.n-y.C.b.S/y.n);if(ws.length>1)I.push(`% Standar terendah ${ws[0].k} (${fP(ws[0].C.b.S/ws[0].n*100)}), tertinggi ${ws[ws.length-1].k} (${fP(ws[ws.length-1].C.b.S/ws[ws.length-1].n*100)}).`);
if(ga.length>1){I.push(`Avg tertinggi ${ga[0].k} (${fB(ga[0].avg)}), terendah ${ga[ga.length-1].k} (${fB(ga[ga.length-1].avg)}), selisih ${fB(ga[0].avg-ga[ga.length-1].avg)}.`);I.push(`Paling tidak konsisten: ${gs[0].k} (Std Dev ${fB(gs[0].sd)}); paling konsisten: ${gs[gs.length-1].k} (${fB(gs[gs.length-1].sd)}).`)}
if(gv.length>1)I.push('Antar verifikator: '+gv.map(o=>`${o.k} Avg ${fB(o.avg)}, Std Dev ${fB(o.sd)}`).join(' · ')+'.');
if(gb.length>1)I.push('Antar batch: '+gb.map(o=>`${o.k} Avg ${fB(o.avg)}, Std Dev ${fB(o.sd)}`).join(' · ')+'.');
return {h:`<div class="card"><div class="lb">OS · Berat</div>${mi([['Rata-rata (Avg)',fB(avg)],['Std Deviasi',fB(sd)],['Min – Maks',fB(mn)+' – '+fB(mx),1],['Koef. Variasi',(avg?sd/avg*100:0).toFixed(1)+'%']])}</div>
<div class="card"><div class="lb">Result Perbandingan · Berat</div>${lgd('Lower','Standar','Upper')}${lk.map(l=>`<div class="bg"><b>${l}</b>${bar(cnt(a.filter(x=>x.r.lokasi===l),'cb'))}</div>`).join('')}${TOT?`<div class="bg"><b>Total</b>${bar(T)}</div>`:''}
${R('% per Lokasi',x=>x.r.lokasi,0,0,TOT)}${R('% per Batch',x=>x.r.periode)}${R('% per Verifikator',x=>x.r.verifikator)}${R('% per ID / NBK (maks 8, % Standar terendah)',x=>x.r.lokasi+' – '+idShort(x.r.lokasi)+' '+x.r.idn,8,(x,y)=>x.C.b.S/x.n-y.C.b.S/y.n)}</div>
<div class="card">${ot('Perbandingan per Lokasi',x=>x.r.lokasi,0,0,TOT)}${ot('Per Batch',x=>x.r.periode)}${ot('Per Verifikator',x=>x.r.verifikator)}${ot('ID / NBK dengan Std Dev tertinggi (maks 8)',x=>x.r.lokasi+' – '+idShort(x.r.lokasi)+' '+x.r.idn,8,(x,y)=>y.sd-x.sd)}</div>
<div class="card"><div class="lb">Tren rata-rata berat harian</div>${lt(daily(a,v=>v.reduce((s,x)=>s+x.b,0)/v.length),2)}<div class="lb">Tren Std Deviasi harian</div>${lt(daily(a,v=>sdv(v.map(x=>x.b))),2,1)}</div>`,I}}

function vDashOS(){const a=osList(fr());if(!a.length)return dashFilter()+'<div class="card sub">Belum ada laporan OS (berat) pada filter ini.</div>'+shareCard();
  if(OPT.lokasi.length<2){const o=osBlock(a);return dashFilter()+o.h+insH(o.I)+shareCard()}
  const g1=a.filter(x=>x.r.lokasi!=='BTR'),g2=a.filter(x=>x.r.lokasi==='BTR'),hd=(n,s)=>`<div class="sec" style="--c:#c9a24b">${n} <small>${s}</small></div>`;
  return dashFilter()+(g1.length?hd('MGT · AREA 2 · AREA 4','standar berat 1,90 – 2,10')+osBlock(g1).h:'')+(g2.length?hd('BTR','standar berat 1,66 – 1,84')+osBlock(g2).h:'')+insH(osBlock(a).I)+shareCard()}
function ipqcParts(a){
const n=a.length,vis=a.filter(x=>x.v.length).length,pv=vis/n*100,nd=new Set(a.map(x=>x.r.id)).size,UH=ms(a.filter(x=>x.h!=null).map(x=>x.h)),UB=ms(a.filter(x=>x.u!=null).map(x=>x.u)),ns=(x,y)=>x.k<y.k?-1:1,lk=OPT.lokasi.filter(l=>a.some(x=>x.r.lokasi===l)),sdn=o=>((o.uh.length?o.C.h.S/o.uh.length:1)+(o.ub.length?o.C.u.S/o.ub.length:1))/2;
const p3=(c,m)=>m?`<td class="c-l">${f1(c.L/m*100)}</td><td class="c-s">${f1(c.S/m*100)}</td><td class="c-u">${f1(c.U/m*100)}</td>`:'<td>–</td><td>–</td><td>–</td>',uc=m=>m.n?`<td>${fB(m.avg)}</td><td>${fB(m.sd)}</td>`:'<td>–</td><td>–</td>',
pt=(t,f,top,by,tot)=>`<div class="lb">${t}</div><div class="scroll"><table class="dtb cp p6"><tr><th rowspan="2"></th><th colspan="3" class="hu">UH</th><th colspan="3" class="hb">UB</th></tr><tr><th class="c-l">Kecil</th><th class="c-s">Std</th><th class="c-u">Besar</th><th class="c-l">Kecil</th><th class="c-s">Std</th><th class="c-u">Besar</th></tr>${gOS(a,f).sort(by||ns).slice(0,top||99).map(o=>`<tr><td>${esc(o.k)}</td>${p3(o.C.h,o.uh.length)}${p3(o.C.u,o.ub.length)}</tr>`).join('')}${tot?`<tr><td>Total</td>${p3(cnt(a,'ch'),UH.n)}${p3(cnt(a,'cu'),UB.n)}</tr>`:''}</table></div>`,
st=(t,f,top,by,tot)=>`<div class="lb">${t}</div><div class="scroll"><table class="dtb cp"><tr><th></th><th>Sampel</th><th class="hu">Avg UH</th><th class="hu">Sd UH</th><th class="hb">Avg UB</th><th class="hb">Sd UB</th></tr>${gOS(a,f).sort(by||ns).slice(0,top||99).map(o=>`<tr><td>${esc(o.k)}</td><td>${o.n}</td>${uc(o.U)}${uc(o.B)}</tr>`).join('')}${tot?`<tr><td>Total</td><td>${n}</td>${uc(UH)}${uc(UB)}</tr>`:''}</table></div>`,
row=(k,o)=>`<tr><td>${esc(k)}</td><td>${o.n}</td><td>${o.vis}</td><td class="${sev(o.pv)}">${o.pv.toFixed(1)}%</td></tr>`,
it=(t,f,top,tot)=>`<div class="lb">${t}</div><div class="scroll"><table class="dtb cp"><tr><th></th><th>Rokok</th><th>Defect</th><th>% Defect</th></tr>${gOS(a,f).sort(tot?ns:((x,y)=>y.pv-x.pv)).slice(0,top||99).map(o=>row(o.k,o)).join('')}${tot?row('Total',{n,vis,pv}):''}</table></div>`,
tr=(t,f,z,d)=>{const b=a.filter(f);return b.length?`<div class="lb">${t}</div>${lt(daily(b,z),d,1)}`:''};
const av=vzL?a.filter(x=>x.r.lokasi===vzL):a,dm={};av.forEach(x=>x.v.forEach(d=>dm[d]=(dm[d]||0)+1));const dr2=Object.entries(dm).sort((x,y)=>y[1]-x[1]),gl=gOS(a,x=>x.r.lokasi),gv=gOS(a,x=>x.r.verifikator),gp=gl.slice().sort((x,y)=>y.pv-x.pv),cH=cnt(a,'ch'),cU=cnt(a,'cu');
const I=[`Total ${nd} laporan, ${n} sampel.`];
if(!MULTI&&UH.n)I.push(`UH: Avg ${fB(UH.avg)}, Sd UH ${fB(UH.sd)}. Standar ${fP(cH.S/UH.n*100)}, Kecil ${fP(cH.L/UH.n*100)}, Besar ${fP(cH.U/UH.n*100)}.`);
if(!MULTI&&UB.n)I.push(`UB: Avg ${fB(UB.avg)}, Sd UB ${fB(UB.sd)}. Standar ${fP(cU.S/UB.n*100)}, Kecil ${fP(cU.L/UB.n*100)}, Besar ${fP(cU.U/UB.n*100)}.`);
[['UH','h','U','uh'],['UB','u','B','ub']].forEach(([nm,c,k,l])=>{const g=gl.filter(o=>o[l].length).sort((x,y)=>x.C[c].S/x[l].length-y.C[c].S/y[l].length);if(g.length>1)I.push(`${nm}: % Standar terendah ${g[0].k} (${fP(g[0].C[c].S/g[0][l].length*100)}), tertinggi ${g[g.length-1].k} (${fP(g[g.length-1].C[c].S/g[g.length-1][l].length*100)}).`)});
I.push(`Visual: ${vis} dari ${n} rokok (${pv.toFixed(2)}%) defect/temuan, ${n-vis} rokok (${(100-pv).toFixed(2)}%) tanpa defect. Status: ${stat(pv)}`);
if(gp.length>1&&gp[0].vis)I.push(`Visual tertinggi di ${gp[0].k} (${gp[0].pv.toFixed(1)}%), terendah ${gp[gp.length-1].k} (${gp[gp.length-1].pv.toFixed(1)}%).`);
if(dr2[0])I.push(`Visual paling sering${vzL?' di '+vzL:''}: ${dr2[0][0]} (${dr2[0][1]} rokok, ${(dr2[0][1]/(av.length||1)*100).toFixed(1)}%). Prioritaskan perbaikan di sini.`);
if(gv.length>1)I.push('Visual antar verifikator: '+gv.map(o=>`${o.k} ${o.pv.toFixed(1)}%`).join(' · ')+'.');
const idF=x=>x.r.lokasi+' – '+idShort(x.r.lokasi)+' '+x.r.idn;I.sort((x,y)=>(/^(Visual|Total)/.test(x)?0:1)-(/^(Visual|Total)/.test(y)?0:1));
return {vis:`<div class="sec" style="--c:#8b5cf6">Visual</div><div class="sd" style="--c:#8b5cf6">
<div class="card">${hero(vis,n,'Rokok defect / Temuan','Rokok tanpa defect / Visual')}${mi([['Jumlah Laporan',nd],['Rokok Diperiksa',n],['Rokok Defect',vis],['Rokok Tanpa Defect',n-vis],['Total Temuan Visual',a.reduce((s,x)=>s+x.v.length,0)]])}</div>
<div class="card">${it('Visual · perbandingan per Lokasi',x=>x.r.lokasi,0,TOT)}${it('Per Batch',x=>x.r.periode)}${it('Per Verifikator',x=>x.r.verifikator)}</div>
<div class="card"><div class="lb">Visual terbanyak · pilih Lokasi</div><div class="g5">${['',...OPT.lokasi].map(l=>`<button class="chip ${vzL===l?'on':''}" onclick="vzL='${l}';render(true)">${l||'Semua'}</button>`).join('')}</div>${av.length?sbars(dr2.slice(0,10).map(([k,c])=>({k,a:c,b:av.length})),'Temuan','Rokok','var(--bad)','var(--ok)'):'<div class="sub">Tidak ada data pada lokasi ini.</div>'}<div class="lb">Visual × Lokasi (jumlah rokok)</div>${dmx(a.map(x=>({d:x.v,l:x.r.lokasi,w:1})))}</div>
<div class="card"><div class="lb">Tren % sampel ada visual harian</div>${lt(daily(a,v=>v.filter(x=>x.v.length).length/v.length*100),1,1)}</div></div>`,dia:`<div class="sec" style="--c:#1f9d8a">Diameter · UH &amp; UB</div><div class="sd" style="--c:#1f9d8a">
<div class="card">${lgd('Kecil','Standar','Besar')}${MULTI?'':mi([['Jumlah Laporan',nd],['Sampel Diperiksa',n],['Avg UH',UH.n?fB(UH.avg):'–'],['Sd UH',UH.n?fB(UH.sd):'–'],['Avg UB',UB.n?fB(UB.avg):'–'],['Sd UB',UB.n?fB(UB.sd):'–']])}
<div class="bg bg2"><span></span><b class="hu2">UH</b><b class="hb2">UB</b></div>${lk.map(l=>{const s=a.filter(x=>x.r.lokasi===l);return `<div class="bg bg2"><b>${l}</b>${bar(cnt(s,'ch'))}${bar(cnt(s,'cu'))}</div>`}).join('')}<div class="bg bg2"><b>Total</b>${bar(cH)}${bar(cU)}</div></div>
<div class="card">${pt('% Kategori per Lokasi',x=>x.r.lokasi,0,0,TOT)}${pt('Per Batch',x=>x.r.periode)}${pt('Per Verifikator',x=>x.r.verifikator)}</div>
${MULTI?'':`<div class="card">${st('Statistik per Lokasi',x=>x.r.lokasi,0,0,TOT)}${st('Per Batch',x=>x.r.periode)}${st('Per Verifikator',x=>x.r.verifikator)}</div>`}
<div class="card">${MULTI?'':`${tr('Tren rata-rata UH harian',x=>x.h!=null,v=>ms(v.filter(x=>x.h!=null).map(x=>x.h)).avg,2)}${tr('Tren rata-rata UB harian',x=>x.u!=null,v=>ms(v.filter(x=>x.u!=null).map(x=>x.u)).avg,2)}`}${tr('Tren % UH onspec (Standar) harian',x=>x.ch,v=>v.filter(x=>x.ch==='S').length/v.length*100,1)}${tr('Tren % UB onspec (Standar) harian',x=>x.cu,v=>v.filter(x=>x.cu==='S').length/v.length*100,1)}</div></div>
`,id:`<div class="sec" style="--c:#c0262d">Hasil per ID / NBK</div><div class="sd" style="--c:#c0262d"><div class="card">${rkCtl()}${tnkRank(a)}</div><div class="card">${it('ID / NBK visual tertinggi (maks 8)',idF,8)}${pt('Per ID / NBK (maks 8, % Standar terendah)',idF,8,(x,y)=>sdn(x)-sdn(y))}${MULTI?'':st('Per ID / NBK (maks 8)',idF,8)}</div></div>`,I}}

function visByLok(a){const rs=OPT.lokasi.filter(l=>a.some(x=>x.r.lokasi===l)).map(l=>{const T=tnk(a.filter(x=>x.r.lokasi===l));return `<tr><td>${esc(l)}</td><td>${T.n}</td><td class="${cc(T.vis,10)}">${nk(T.vis)}</td><td class="tp">${T.top.map(z=>esc(z.d)+' <b>'+nk(z.v)+'</b>').join(' · ')||'–'}</td></tr>`}).join('');
  return `<div class="card"><div class="lb">TNK Visual per Lokasi · Top 5 defect</div>${tbx(`<tr><th>Lokasi</th><th>Sampel</th><th>TNK Vis</th><th>Top 5 defect</th></tr>${rs}`)}</div>`}
function vDashIPQC(){const a=osList(fr());if(!a.length)return dashFilter()+'<div class="card sub">Belum ada laporan IPQC pada filter ini.</div>'+shareCard();
  if(!(OPT.lokasi.length>1&&!flt.lokasi)){const p=ipqcParts(a);return dashFilter()+tnkSum(a)+p.vis+p.dia+p.id+insH(p.I)+shareCard()}
  const g1=a.filter(x=>x.r.lokasi!=='BTR'),g2=a.filter(x=>x.r.lokasi==='BTR'),pa=ipqcParts(a),dg=(g,n)=>g.length?ipqcParts(g).dia.replace('Diameter · UH &amp; UB','Diameter · UH &amp; UB · '+n):'';
  return dashFilter()+tnkSum(a,1)+pa.vis.replace('<div class="sd" style="--c:#8b5cf6">','<div class="sd" style="--c:#8b5cf6">'+visByLok(a))+dg(g2,'BTR')+dg(g1,'MGT · AREA 2 · AREA 4')+pa.id+insH(pa.I)+shareCard()}
function vDashPM(){const a=pmList(fr());if(!a.length)return dashFilter()+'<div class="card sub">Belum ada laporan Premium pada filter ini.</div>'+shareCard();
const n=a.length,S=a.reduce((s,x)=>s+x.s,0),Q=a.reduce((s,x)=>s+x.q,0),pr=S?Q/S*100:0,nd=new Set(a.map(x=>x.r.id)).size;
const pt=(t,f,top,vp)=>`<div class="lb">${t}</div><div class="scroll" style="max-height:60vh;overflow:auto"><table class="dtb cp p6"><tr><th></th><th>MPP</th><th>Sampel</th><th>Reject</th><th>%<br>Reject</th>${vp?'<th>Var<br>Prem</th>':''}</tr>${gPM(a,f).sort((x,y)=>y.pr-x.pr).slice(0,top||99).map(o=>`<tr><td>${esc(o.k)}</td><td>${o.n}</td><td>${o.s}</td><td>${o.q}</td><td class="${sev(o.pr)}">${o.pr.toFixed(1)}%</td>${vp?`<td>${o.vr==null?'–':(o.vr>0?'+':'')+o.vr}</td>`:''}</tr>`).join('')}</table></div>`;
const dm={};a.forEach(x=>x.d.forEach(d=>dm[d]=(dm[d]||0)+x.q));const dr2=Object.entries(dm).sort((x,y)=>y[1]-x[1]),gl=gPM(a,x=>x.r.lokasi).sort((x,y)=>y.pr-x.pr),gi=gPM(a,x=>x.id).filter(o=>o.q>0).sort((x,y)=>y.pr-x.pr);
const I=[`Total ${nd} laporan, ${n} MPP (NBK/ID), ${S} sampel. Qty Reject ${Q} (${pr.toFixed(2)}%). Status: ${stat(pr)}`];
if(gl[0]&&gl[0].q)I.push(`Lokasi reject tertinggi: ${gl[0].k} (${gl[0].pr.toFixed(2)}%, ${gl[0].q}/${gl[0].s}).`);
if(gi[0])I.push(`NBK/ID reject tertinggi: ${gi[0].k} (${gi[0].pr.toFixed(1)}%, ${gi[0].q}/${gi[0].s}).`);
if(dr2[0])I.push(`Defect dominan: ${dr2[0][0]} (menyertai ${dr2[0][1]} qty reject, ${Q?(dr2[0][1]/Q*100).toFixed(0):0}% dari total). Prioritaskan perbaikan di sini.`);
const cnt=a.filter(x=>x.q>0).length;I.push(`${cnt} dari ${n} MPP memiliki reject (${(cnt/n*100).toFixed(0)}%).`);
return dashFilter()+`<div class="card"><div class="lb">Premium · Reject</div>${hero(Q,S,'Reject','Sesuai')}${mi([['Jumlah Laporan',nd],['MPP',n],['Total Sampel',S],['Qty Reject',Q]])}</div>
<div class="card">${pt('Per Lokasi',x=>x.r.lokasi)}${pt('Per Blok',x=>x.r.lokasi+' – Blok '+x.r.blok)}${idCtl()}${pt('NBK/ID reject tertinggi'+(pmTop?' (maks '+pmTop+')':' (semua)'),x=>x.id,pmTop||99999,1)}</div>
${pmDmCard(a)}
<div class="card"><div class="lb">Tren % reject harian</div>${lt(daily(a,v=>{const s=v.reduce((t,x)=>t+x.s,0);return s?v.reduce((t,x)=>t+x.q,0)/s*100:0}),2,1)}</div>`+insH(I)+shareCard()}
let pmTop=8,daM='Lokasi',daH='',daW=0,daLk=CFG.loc||'MGT',daId='';
const idCtl=()=>`<div class="lb">Tampilkan NBK/ID</div><div class="row2" style="align-items:center"><button class="chip ${pmTop?'':'on'}" onclick="pmTop=0;render(true)">Semua pekerja</button><input inputmode="numeric" placeholder="Jumlah ID, mis. 10" value="${pmTop||''}" onchange="pmTop=Math.max(0,parseInt(this.value)||0);render(true)"></div>`,
tmin=s=>{const p=s.split(':');return+p[0]*60+ +p[1]},fm=v=>v==null?'–':String(Math.round(v*10)/10).replace('.',','),av=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null,nn=a=>a.filter(z=>z!=null);
function daRows(r){const o=[];(r.ids||[]).forEach((id,k)=>{if(!id)return;let p=null;(r.dur||[]).slice().sort((x,y)=>x.no-y.no).forEach(x=>{const t=x['t'+(k+1)];if(!t)return;const m=tmin(t);o.push({id,no:x.no,t,sel:p==null?'':(m-p+1440)%1440});p=m})});return o}
function daList(rs){const o=[];rs.filter(r=>lapOf(r)==='Durasi Ambri/Sap'&&(!daH||daH==='W'||r.hari===daH)).forEach(r=>(r.ids||[]).forEach((id,k)=>{if(!id)return;const t=Array(15).fill(null);(r.dur||[]).forEach(x=>{const v=x['t'+(k+1)];if(v&&x.no>=1&&x.no<=15)t[x.no-1]=tmin(v)});const f=nn(t);if(!f.length)return;let tot=0,p=null;t.forEach(v=>{if(v!=null){if(p!=null)tot+=(v-p+1440)%1440;p=v}});o.push({r,id,key:r.lokasi+' – '+idShort(r.lokasi)+' '+id,iv:t.slice(1).map((v,i)=>t[i]!=null&&v!=null?(v-t[i]+1440)%1440:null),n:f.length,tot:f.length>1?tot:null})}));return o}
const ad=(d,n)=>{const x=new Date(d+'T00:00:00');x.setDate(x.getDate()+n);return x.getFullYear()+'-'+pad(x.getMonth()+1)+'-'+pad(x.getDate())},
wdx=d=>(new Date(d+'T00:00:00').getDay()+6)%7,dtl=d=>(+d.slice(8))+' '+BL[+d.slice(5,7)-1],
wkMon=()=>ad(ad(today(),-wdx(today())),7*daW),
effD=r=>{const t=r.tanggal||today(),h=HARI.indexOf(r.hari);if(h<0)return t;let dx=h-wdx(t);if(dx>0)dx-=7;return ad(t,dx)},
inWk=r=>{const m=wkMon(),e=effD(r);return e>=m&&e<=ad(m,6)};
function daWeekly(a){const LK=OPT.lokasi,mon=wkMon(),L=a.filter(x=>x.r.lokasi===daLk),dc=x=>HARI.indexOf(x.r.hari),
  hd=HARI.map((h,i)=>`<th>${h.slice(0,3)}<br><small>${+ad(mon,i).slice(8)}</small></th>`).join(''),
  lk=LK.length<2?'':`<div class="lb">Lokasi</div><div class="g4">${LK.map(l=>`<button class="chip ${daLk===l?'on':''}" onclick="daLk='${l}';daId='';render(true)">${l}</button>`).join('')}</div>`;
  if(!L.length)return `<div class="card">${lk}<div class="sub" style="margin-top:10px">Belum ada data Durasi Ambri/Sap untuk ${daLk} pada minggu ini.</div></div>`;
  const g={};L.forEach(x=>{const o=g[x.id]=g[x.id]||{id:x.id,d:HARI.map(()=>[]),all:[]};if(x.tot!=null){const k=dc(x);if(k>=0)o.d[k].push(x.tot);o.all.push(x.tot)}});
  const T=Object.values(g).filter(o=>o.all.length).sort((x,y)=>av(y.all)-av(x.all)),allT=T.flatMap(o=>o.all);
  const t1=`<div class="lb" style="margin-top:12px">Durasi total per ID (menit) · Ambri pertama → terakhir</div><div class="scroll"><table class="dtb wk"><tr><th>${idShort(daLk)}</th>${hd}<th>Avg</th></tr>${T.map(o=>`<tr><td>${esc(o.id)}</td>${o.d.map(v=>`<td>${fm(av(v))}</td>`).join('')}<td>${fm(av(o.all))}</td></tr>`).join('')}<tr class="ft"><td>Rata²</td>${HARI.map((h,i)=>`<td>${fm(av(T.flatMap(o=>o.d[i])))}</td>`).join('')}<td>${fm(av(allT))}</td></tr></table></div>`;
  const ids=[...new Set(L.map(x=>x.id))].sort(),sel=daId?L.filter(x=>x.id===daId):L,steps=[...Array(14).keys()].filter(i=>sel.some(x=>x.iv[i]!=null));
  const t2=`<div class="lb">Jarak antar Ambri per pengambilan (menit)</div><div class="sel" style="margin-bottom:8px"><select onchange="daId=this.value;render(true)"><option value="">Semua ID ${daLk}</option>${ids.map(i=>`<option value="${esc(i)}"${daId===i?' selected':''}>${idShort(daLk)} ${esc(i)}</option>`).join('')}</select></div>`+(steps.length?`<div class="scroll"><table class="dtb wk"><tr><th>Ambri</th>${hd}<th>Avg</th></tr>${steps.map(i=>`<tr><td>${i+1}→${i+2}</td>${HARI.map((h,k)=>`<td>${fm(av(nn(sel.filter(x=>dc(x)===k).map(x=>x.iv[i]))))}</td>`).join('')}<td>${fm(av(nn(sel.map(x=>x.iv[i]))))}</td></tr>`).join('')}</table></div>`:'<div class="sub">Belum ada jarak antar Ambri.</div>');
  return `<div class="card">${lk}${t1}<div class="sub" style="margin-top:6px;font-size:10.5px">Sel = rata² per hari (menit). Avg = rata² seluruh sesi ID dalam minggu ini. "–" = tidak ada data.</div></div><div class="card">${t2}</div>`}
function vDashDA(){const a=daList(daH?rows.filter(inWk):fr()),LK=OPT.lokasi,
ctl=`<div class="card"><div class="lb">Tampilan</div><div class="chip-row chips">${['Lokasi','ID'].map(v=>`<button class="chip ${daM===v?'on':''}" onclick="daM='${v}';render(true)">${v}</button>`).join('')}</div><div class="lb">Hari</div><div class="srow" style="align-items:center;margin-bottom:8px"><button class="mini-b" onclick="daW--;need(wkMon());render(true);dlw()">‹</button><div class="sub" style="flex:1;text-align:center">Minggu ${dtl(wkMon())} – ${dtl(ad(wkMon(),6))} ${ad(wkMon(),6).slice(0,4)}${daW===0?' (berjalan)':''}</div><button class="mini-b" ${daW>=0?'disabled style="opacity:.35"':''} onclick="daW++;render(true);dlw()">›</button></div><div class="sel"><select onchange="daH=this.value;render(true);dlw()"><option value="">Semua Hari</option><option value="W"${daH==='W'?' selected':''}>Weekly (Senin–Minggu)</option>${HARI.map((h,i)=>`<option value="${h}"${daH===h?' selected':''}>${h}, ${dtl(ad(wkMon(),i))}</option>`).join('')}</select></div>${daH?'<div class="sub" style="margin-top:6px;font-size:10.5px">Pilihan hari/Weekly memakai data minggu di atas (filter periode diabaikan).</div>':''}</div>`;
if(!a.length)return dashFilter()+ctl+'<div class="card sub">Belum ada laporan Durasi Ambri/Sap pada filter ini.</div>'+shareCard();
const sub=l=>l?a.filter(x=>x.r.lokasi===l):a,st=[...Array(14).keys()].filter(i=>a.some(x=>x.iv[i]!=null)),cols=[null,...LK],
A=`<div class="lb">Rata-rata jarak antar Ambri (menit)</div><div class="scroll"><table class="dtb"><tr><th>Ambri</th><th>Semua</th>${LK.map(l=>`<th>${l}</th>`).join('')}</tr>${st.map(i=>`<tr><td>${i+1}→${i+2}</td>${cols.map(l=>`<td>${fm(av(nn(sub(l).map(x=>x.iv[i]))))}</td>`).join('')}</tr>`).join('')}<tr><td><b>Total 1→akhir</b></td>${cols.map(l=>`<td><b>${fm(av(nn(sub(l).map(x=>x.tot))))}</b></td>`).join('')}</tr><tr><td>Sesi (ID)</td>${cols.map(l=>`<td>${sub(l).length}</td>`).join('')}</tr></table></div>`;
const g={};a.forEach(x=>(g[x.key]=g[x.key]||[]).push(x));
const ids=Object.entries(g).map(([k,s])=>({k,n:s.length,tot:av(nn(s.map(x=>x.tot))),avg:av(nn(s.flatMap(x=>x.iv))),st:st.map(i=>av(nn(s.map(x=>x.iv[i]))))})).sort((x,y)=>(y.tot==null?-1:y.tot)-(x.tot==null?-1:x.tot));
const B=daM==='Lokasi'?`<div class="lb">Perbandingan per Lokasi</div><div class="scroll"><table class="dtb"><tr><th>Lokasi</th><th>Sesi</th><th>Ambri/ID</th><th>Total (mnt)</th><th>Min–Maks</th><th>Avg jarak</th></tr>${LK.map(l=>{const s=sub(l);if(!s.length)return '';const T=nn(s.map(x=>x.tot));return `<tr><td>${l}</td><td>${s.length}</td><td>${fm(av(s.map(x=>x.n)))}</td><td>${fm(av(T))}</td><td>${T.length?fm(Math.min(...T))+'–'+fm(Math.max(...T)):'–'}</td><td>${fm(av(nn(s.flatMap(x=>x.iv))))}</td></tr>`}).join('')}</table></div>`
:`<div class="lb">Jarak antar Ambri per ID (menit) · urut durasi total terpanjang</div><div class="scroll" style="max-height:60vh;overflow:auto"><table class="dtb stk cp"><tr><th>ID</th><th>Sesi</th><th>Total</th><th>Avg</th>${st.map(i=>`<th>${i+1}→${i+2}</th>`).join('')}</tr>${ids.map(o=>`<tr><td>${esc(o.k)}</td><td>${o.n}</td><td><b>${fm(o.tot)}</b></td><td>${fm(o.avg)}</td>${o.st.map(v=>`<td>${fm(v)}</td>`).join('')}</tr>`).join('')}</table></div><div class="sub" style="margin-top:6px">Contoh: Ambri 08:00 dikurangi 07:30 = 30 menit. Total = Ambri pertama sampai terakhir.</div>`;
const I=[],sa=st.map(i=>({i,v:av(nn(a.map(x=>x.iv[i])))})).sort((x,y)=>y.v-x.v),lt2=LK.map(l=>({l,v:av(nn(sub(l).map(x=>x.tot)))})).filter(z=>z.v!=null).sort((x,y)=>y.v-x.v),it2=ids.filter(z=>z.tot!=null);
I.push(`${a.length} sesi ID dianalisis. Jarak antar Ambri rata-rata ${fm(av(nn(a.flatMap(x=>x.iv))))} menit.`);
if(sa.length>1)I.push(`Jarak terlama ambri ${sa[0].i+1}→${sa[0].i+2} (${fm(sa[0].v)} mnt), tercepat ${sa[sa.length-1].i+1}→${sa[sa.length-1].i+2} (${fm(sa[sa.length-1].v)} mnt).`);
if(lt2.length>1)I.push(`Total durasi pertama→terakhir terpanjang di ${lt2[0].l} (${fm(lt2[0].v)} mnt), terpendek ${lt2[lt2.length-1].l} (${fm(lt2[lt2.length-1].v)} mnt).`);
if(it2.length)I.push(`ID durasi total terpanjang: ${it2[0].k} (${fm(it2[0].tot)} mnt); terpendek: ${it2[it2.length-1].k} (${fm(it2[it2.length-1].tot)} mnt).`);
return dashFilter()+ctl+(daH==='W'?daWeekly(a):`<div class="card">${A}</div><div class="card">${B}</div>`)+insH(I)+shareCard()}
let pmDm='Keseluruhan',vzL='';
function pmDmCard(a){const top3=(f,l)=>{const m={};a.forEach(x=>{const k=f(x),o=m[k]=m[k]||{k,q:0,d:{}};o.q+=x.q;x.d.forEach(d=>o.d[d]=(o.d[d]||0)+x.q)});return Object.values(m).filter(o=>Object.keys(o.d).length).sort((x,y)=>y.q-x.q).slice(0,l).map(o=>({...o,t:Object.entries(o.d).sort((x,y)=>y[1]-x[1]).slice(0,3)}))},
tb=r=>`<div class="scroll" style="max-height:60vh;overflow:auto"><table class="dtb cp"><tr><th></th><th>Reject</th><th>#1</th><th>#2</th><th>#3</th></tr>${r.map(o=>`<tr><td>${esc(o.k)}</td><td>${o.q}</td>${[0,1,2].map(i=>`<td>${o.t[i]?esc(o.t[i][0])+' <small>('+o.t[i][1]+')</small>':'–'}</td>`).join('')}</tr>`).join('')}</table></div>`;
const body=pmDm==='Lokasi'?tb(top3(x=>x.r.lokasi,99)):pmDm==='ID'?`<div class="sub" style="margin-bottom:6px">Jumlah ID mengikuti pilihan "Tampilkan NBK/ID" di atas.</div>${tb(top3(x=>x.id,pmTop||99999))}`:dmx(a.map(x=>({d:x.d,l:x.r.lokasi,w:x.q})),3);
return `<div class="card"><div class="lb">3 Defect terbanyak (qty reject)</div><div class="chip-row chips">${['Keseluruhan','Lokasi','ID'].map(v=>`<button class="chip ${pmDm===v?'on':''}" onclick="pmDm='${v}';render(true)">${v}</button>`).join('')}</div><div style="margin-top:8px">${body}</div></div>`}
function dashFilter(){return `<div class="card dcf"><div class="lb">Periode data</div><div class="g4">${[[1,'Hari ini'],[7,'7 hari'],[30,'30 hari'],[0,'Semua']].map(([n,l])=>`<button class="chip ${rOn(n)?'on':''}" onclick="setR(${n})">${l}</button>`).join('')}</div>
<div class="row2" style="margin-top:10px"><input type="date" value="${flt.from}" onchange="flt.from=this.value;need(flt.from);render(true);dlh()"><input type="date" value="${flt.to}" onchange="flt.to=this.value;render(true);dlh()"></div>
${OPT.lokasi.length>1?`<div class="lb">Lokasi</div><div class="g5">${['',...OPT.lokasi].map(l=>`<button class="chip ${flt.lokasi===l?'on':''}" onclick="flt.lokasi='${l}';render(true)">${l||'Semua'}</button>`).join('')}</div>`:''}${MULTI?'<div class="sub" style="margin-top:5px;font-size:10.5px">Real-time dari 4 lokasi</div>':`<div class="sub" style="margin-top:5px;font-size:10.5px">Data dimuat: ${loadFrom?'sejak '+fd(loadFrom):'semua'}</div>`}</div>`}
const dr=()=>rows.filter(r=>(!df.from||r.tanggal>=df.from)&&(!df.to||r.tanggal<=df.to)&&(!df.lokasi||r.lokasi===df.lokasi)&&(!df.ver||r.verifikator===df.ver)&&(!df.batch||r.periode===df.batch)&&(!df.lap||lapOf(r)===df.lap));
function dataFilter(){const o=(arr,k,all)=>`<select onchange="df.${k}=this.value;render(true)"><option value="">${all}</option>${arr.map(v=>`<option ${df[k]===v?'selected':''}>${v}</option>`).join('')}</select>`;
return `<div class="card"><div class="row2"><div><div class="lb" style="margin:0 0 4px">Dari</div><input type="date" value="${df.from}" onchange="df.from=this.value;need(df.from);render(true)"></div><div><div class="lb" style="margin:0 0 4px">Sampai</div><input type="date" value="${df.to}" onchange="df.to=this.value;render(true)"></div></div>
<div class="sub" style="margin-top:6px;font-size:10.5px">Data dimuat: ${loadFrom?'sejak '+fd(loadFrom)+' · pilih tanggal "Dari" lebih lama untuk memuat data lama':'semua'}</div>
<div class="g3 sel" style="margin-top:8px">${o(OPT.lokasi,'lokasi','Lokasi')}${o(OPT.ver,'ver','Verifikator')}${o(OPT.periode,'batch','Batch')}</div>
<div class="sel" style="margin-top:8px"><select onchange="df.lap=this.value;render(true)"><option value="">Semua Laporan</option>${LAP.map(v=>`<option value="${esc(v)}" ${df.lap===v?'selected':''}>${esc(v)}</option>`).join('')}</select></div>
<div class="srow"><input placeholder="Cari data…" value="${esc(df.q)}" onchange="df.q=this.value;render(true)"><button class="mini-b" onclick="df={from:'',to:'',lokasi:'',ver:'',batch:'',lap:'',q:''};render(true)">Reset</button></div></div>`}
function vDashVP(){const rs=fr().filter(isVP),T=tally(rs),g=by(rs,GR[grp][1]);
return dashFilter()+heroCard(rs,T)+`
<div class="kpi"><div class="k"><small>Verifikasi</small><b>${T.n}</b>${verList(rs)}</div><div class="k"><small>Poin diperiksa</small><b>${T.p}</b>${waktuList(rs)}</div><div class="k"><small>Temuan (X)</small><b style="color:var(--bad)">${T.t}</b></div><div class="k"><small>Poin sesuai (√)</small><b style="color:var(--ok)">${T.p-T.t}</b></div></div>
<div style="height:12px"></div>`+rokokCard(rs)+`
<div class="card"><div class="lb">Temuan / Sampel</div><div class="g4" style="margin-bottom:8px">${['lokasi','idn','verifikator','periode'].map(k=>`<button class="chip ${grp===k?'on':''}" onclick="grp='${k}';render(true)">${GR[k][0]}</button>`).join('')}</div>${bars(g)}</div>
<div class="card"><div class="lb">Peta temuan · Lokasi × Waktu</div>${matrix(rs)}<div class="sub" style="margin-top:6px">Hijau ≤5% · Kuning ≤15% · Merah &gt;15%</div></div>
<div class="card"><div class="lb">Prioritas tindakan</div>${prio(rs)}</div>
<div class="card"><div class="lb">Rank Temuan terbanyak</div>${sbars(byPoin(rs).slice(0,10).map(x=>({k:x.k,a:x.t,b:x.p})),'Temuan','Sampel','var(--bad)','var(--ok)')}</div>
<div class="card"><div class="lb">Tren temuan harian</div>${trend(rs,'pct')}</div>
<div class="card"><div class="lb">Tren reject rokok display harian</div>${trend(rs,'pr')}</div>
${noteCard(rs)}
<div class="card"><div class="lb">Insight keputusan</div>${insights(rs).map(i=>`<div class="ins">${esc(i)}</div>`).join('')}</div>
${shareCard()}`}
function vData(){const adm=isAdm(),admUI=adm?`<div class="card" style="padding:10px 12px;border-color:var(--gold)"><div style="font-size:12px;line-height:1.5"><b style="color:var(--gold)">Mode Admin aktif</b> · perangkat ini bisa mengedit dan menghapus semua data, termasuk mengubah tanggal.</div><div class="acts" style="margin-top:8px"><button onclick="admOut()">Keluar Admin</button></div></div>`:'',admBtm=adm?'':(admAsk?`<div class="card" style="padding:10px 12px"><div class="lb" style="margin:0 0 6px">Kode Admin</div><div class="srow"><input id="admc" type="password" autocomplete="off" placeholder="Masukkan kode"><button class="mini-b" onclick="admLogin()">Masuk</button></div><div class="acts" style="margin-top:6px"><button onclick="admAsk=false;render(true)">Batal</button></div></div>`:`<div style="text-align:center;margin:12px 0 4px"><button class="mini-b" style="opacity:.5" onclick="admAsk=true;render(true)">Admin</button></div>`);
  const q=df.q.toLowerCase(),rs=dr().filter(r=>!q||JSON.stringify(r).toLowerCase().includes(q)).sort((a,b)=>(b.tanggal+(b.jam||'')).localeCompare(a.tanggal+(a.jam||'')));
return dataFilter()+admUI+`<div class="sub" style="margin:0 4px 8px">${rs.length} data${rs.length!==rows.length?' dari '+rows.length:''}</div>`+(rs.length?rs.map(r=>`<div class="it c"><div style="min-width:0"><h4>${dTitle(r)}</h4><p>${fd(r.tanggal)} · Save ${esc(r.jam||'-')}${r.jamEdit?` · <span class="ed">Edit ${r.tglEdit&&r.tglEdit!==r.tanggal?fd(r.tglEdit)+' ':''}${esc(r.jamEdit)}</span>`:''}${r.waktu?' · '+esc(r.waktu):''}${r.verifikator?' · '+esc(r.verifikator):''}${r.periode?' · '+esc(r.periode):''}</p></div>
${canEdit(r)?`<div class="acts">${delId===r.id?`<button class="d" onclick="del('${r.id}')">Hapus permanen</button><button onclick="delId=null;render(true)">Batal</button>`:`<button onclick="edit('${r.id}')">Edit</button><button class="d" onclick="delId='${r.id}';render(true)">Hapus</button>`}</div>`:'<div class="lockt">Terkunci<br>perangkat lain</div>'}</div>`).join(''):'<div class="card sub">Tidak ada data yang cocok.</div>')+admBtm}
function reportText(){const rs=fr().filter(isVP);return `*LAPORAN VERIFIKASI PROSES PRODUKSI*\n${flt.from||flt.to?fd(flt.from)+' s/d '+fd(flt.to):'Semua periode'} · ${flt.lokasi||'Semua lokasi'}\n\n`+insights(rs).map(x=>'• '+x).join('\n')+'\n\n_Dikirim dari aplikasi Verifikasi Proses Produksi_'}
async function saveBlob(name,data){const b=data instanceof Blob?data:new Blob([data]);const u=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)});const a=document.createElement('a');a.href=u;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();setTimeout(()=>a.remove(),500)}
const vmax=rs=>Math.max(5,...rs.filter(r=>lapOf(r)==='OS & IPQC').flatMap(r=>(r.os||[]).map(x=>(x.v||[]).length)));
const srt=src=>(src||fr()).slice().sort((a,b)=>(a.tanggal+(a.jam||'')).localeCompare(b.tanggal+(b.jam||''))),byNo=a=>(a||[]).slice().sort((x,y)=>x.no-y.no),hd=r=>[r.tanggal,r.jam||'',r.jamEdit||'',r.lokasi,r.brand,r.blok],mkP=v=>v==='Ya'?'√':v==='Tidak'?'X':(v||''),
allP=rs=>[...new Set([...TMB,'Rokok Display',...PIN,'Verifikasi Blok',...rs.flatMap(r=>Object.keys(r.poin||{}))])];
function csvBlob(src){const rs=srt(src),all=allP(rs),vm=vmax(rs);
const H=['Tanggal','Jam Save','Jam Edit','Lokasi','Brand','Blok','ID / NBK','Waktu','Verifikator','Proses','Periode','Rokok Sampel','Rokok Reject','Note',...all,'Temuan','Poin Diperiksa','% Temuan','Laporan','No Urut','Berat','UH','UB',...Array.from({length:vm},(_,i)=>'Visual '+(i+1)),'Sampel Premium','Qty Reject','Defect 1','Defect 2','Defect 3','Hari','Ambri Ke','Jam Ambri','Selisih Menit'];
const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"',L=[H.map(q).join(',')],bp=all.map(()=>''),
tl=(lap,no,ber,uh,ub,vis,sm,qt,ds,dx)=>[lap,no,ber,uh,ub,...Array.from({length:vm},(_,i)=>(vis||[])[i]||''),sm,qt,...[0,1,2].map(i=>(ds||[])[i]||''),...(dx||['','','',''])],E7=['','','','','','',''];
rs.forEach(r=>{const lp=lapOf(r);
if(lp==='OS & IPQC')byNo(r.os).forEach(x=>L.push([...hd(r),r.idn,'',r.verifikator,'',r.periode||'','','','',...bp,'','','',...tl(lp,x.no,x.berat,x.uh||'',x.ub||'',x.v,'','',null)].map(q).join(',')));
else if(lp==='Premium')byNo(r.prem).forEach(x=>L.push([...hd(r),x.nbk,...E7,...bp,'','','',...tl(lp,x.no,'','','',null,x.smp,pq(x),[x.d1,x.d2,x.d3])].map(q).join(',')));
else if(lp==='Durasi Ambri/Sap')daRows(r).forEach(x=>L.push([...hd(r),x.id,...E7,...bp,'','','',...tl(lp,'','','','',null,'','',null,[r.hari,x.no,x.t,x.sel])].map(q).join(',')));
else{const t=tally([r]);L.push([...hd(r),r.idn,r.waktu,r.verifikator,r.proses||'',r.periode||'',r.sampel||'',r.reject||'',r.note||'',...all.map(p=>mkP((r.poin||{})[p])),t.t,t.p,t.pct.toFixed(1),...tl('Verifikasi Proses','','','','',null,'','',null)].map(q).join(','))}});
return new Blob(['\ufeff'+L.join('\r\n')],{type:'text/csv;charset=utf-8'})}
const crcT=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})(),crc32=b=>{let c=-1;for(let i=0;i<b.length;i++)c=crcT[(c^b[i])&255]^(c>>>8);return(c^-1)>>>0};
function zipX(files){const te=new TextEncoder(),ch=[],cd=[],u16=v=>[v&255,v>>8&255],u32=v=>[v&255,v>>8&255,v>>16&255,v>>>24&255];let off=0;
files.forEach(([n,t])=>{const nb=te.encode(n),d=te.encode(t),c=crc32(d),h=[...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(d.length),...u32(d.length),...u16(nb.length),...u16(0)];
ch.push(new Uint8Array(h),nb,d);cd.push(new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(0x21),...u32(c),...u32(d.length),...u32(d.length),...u16(nb.length),...u16(0),...u16(0),...u16(0),...u16(0),...u32(0),...u32(off)]),nb);off+=h.length+nb.length+d.length});
const cs=cd.reduce((s,x)=>s+x.length,0),e=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(files.length),...u16(files.length),...u32(cs),...u32(off),...u16(0)]);
return new Blob([...ch,...cd,e],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
const xe=s=>String(s).replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c])).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,''),cl=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=(i-m-1)/26}return s},XH='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',NS='xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
function sheetX(rows,fm){return XH+`<worksheet ${NS}><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetData>`+rows.map((r,i)=>`<row r="${i+1}">`+r.map((v,j)=>{if(v===''||v==null)return '';const a=cl(j)+(i+1),s=i===0?' s="2"':(fm&&fm[j]?' s="1"':'');return typeof v==='number'?`<c r="${a}"${s}><v>${v}</v></c>`:`<c r="${a}"${s} t="inlineStr"><is><t>${xe(v)}</t></is></c>`}).join('')+'</row>').join('')+'</sheetData></worksheet>'}
function xlsxBlob(src){const rs=srt(src),all=allP(rs),vm=vmax(rs),N=v=>v===''||v==null?'':(+v),V=rs.filter(isVP),O=rs.filter(r=>lapOf(r)==='OS & IPQC'),P=rs.filter(r=>lapOf(r)==='Premium'),D=rs.filter(r=>lapOf(r)==='Durasi Ambri/Sap');
const s1=[['Tanggal','Jam Save','Jam Edit','Lokasi','Brand','Blok','ID / NBK','Waktu','Verifikator','Proses','Periode','Rokok Sampel','Rokok Reject','Note',...all,'Temuan','Poin Diperiksa','% Temuan'],...V.map(r=>{const t=tally([r]);return[...hd(r),nidN(r.idn),r.waktu,r.verifikator,r.proses||'',r.periode||'',N(r.sampel),N(r.reject),r.note||'',...all.map(p=>mkP((r.poin||{})[p])),t.t,t.p,+t.pct.toFixed(1)]})];
const s2=[['Tanggal','Jam Save','Jam Edit','Lokasi','Brand','Blok','ID / NBK','Verifikator','Batch','No Urut','Berat','UH','UB',...Array.from({length:vm},(_,i)=>'Visual '+(i+1)),'Jumlah Visual','Kategori UH','Kategori UB'],...O.flatMap(r=>byNo(r.os).map(x=>[...hd(r),nidN(r.idn),r.verifikator,r.periode||'',x.no,nB(x.berat),uv(x.uh),uv(x.ub),...Array.from({length:vm},(_,i)=>(x.v||[])[i]||''),(x.v||[]).length,CN[dcat('uh',r.lokasi,x.uh)]||'',CN[dcat('ub',r.lokasi,x.ub)]||'']))];
const s3=[['Tanggal','Jam Save','Jam Edit','Lokasi','Brand','Blok','NBK/ID','No Urut','Sampel','Qty Reject','Defect 1','Defect 2','Defect 3','% Reject'],...P.flatMap(r=>byNo(r.prem).map(x=>[...hd(r),nidN(x.nbk),x.no,N(x.smp),pq(x),x.d1||'',x.d2||'',x.d3||'',+x.smp?+(pq(x)/(+x.smp)*100).toFixed(2):'']))];
const s4=[['Tanggal','Jam Save','Jam Edit','Lokasi','Brand','Blok','Hari','ID / NBK','Ambri Ke','Jam Ambri','Selisih Menit'],...D.flatMap(r=>daRows(r).map(x=>[...hd(r),r.hari||'',nidN(x.id),x.no,x.t,x.sel]))];
const f2=[];f2[10]=f2[11]=f2[12]=1;const f3=[];f3[13]=1;const nm=['Verifikasi Proses','OS & IPQC','Premium','Durasi Ambri/Sap'],ix=[1,2,3,4];
return zipX([['[Content_Types].xml',XH+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+ix.map(i=>`<Override PartName="/xl/worksheets/sheet${i}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')+'<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
['_rels/.rels',XH+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
['xl/workbook.xml',XH+`<workbook ${NS} xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${nm.map((n,i)=>`<sheet name="${xe(n).replace('/','-')}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
['xl/_rels/workbook.xml.rels',XH+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+ix.map(i=>`<Relationship Id="rId${i}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i}.xml"/>`).join('')+'<Relationship Id="rId5" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
['xl/styles.xml',XH+`<styleSheet ${NS}><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="2" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
['xl/worksheets/sheet1.xml',sheetX(s1)],['xl/worksheets/sheet2.xml',sheetX(s2,f2)],['xl/worksheets/sheet3.xml',sheetX(s3,f3)],['xl/worksheets/sheet4.xml',sheetX(s4)]])}
async function xl(){try{await saveBlob(fname('xlsx'),xlsxBlob());toast('Save Success ✓')}catch(e){toast('Gagal membuat Excel')}}
function guessDev(){const u=navigator.userAgent,m=u.match(/;\s*([^;)]+?)\s+Build/)||u.match(/Android[^;]*;\s*([^;)]+)\)/);let d=m?m[1].trim():/iPhone/.test(u)?'iPhone':/iPad/.test(u)?'iPad':'HP';return d==='K'||!d?'HP':d}
function devName(){let d='';try{d=localStorage.getItem(KP+'dev')||localStorage.getItem('vp_dev')||''}catch(e){}return d||guessDev()}
function fname(x){const n=new Date();return today()+'_'+devName().replace(/[^\w-]+/g,'-')+'_'+pad(n.getHours())+'-'+pad(n.getMinutes())+'-'+pad(n.getSeconds())+'.'+(x||'csv')}
async function csv(){try{await saveBlob(fname(),csvBlob());toast('Save Success ✓')}catch(e){toast('Gagal membuat CSV')}}
function makeImage(){const rs=fr().filter(isVP),T=tally(rs),W=1080,H=1750,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
x.fillStyle='#0d1626';x.fillRect(0,0,W,H);x.fillStyle='#d4af6a';x.fillRect(0,0,W,10);x.font='800 44px sans-serif';x.fillStyle='#eef2f8';x.fillText('Verifikasi Proses & Output Produksi',60,110);
x.font='28px sans-serif';x.fillStyle='#8fa0ba';x.fillText((flt.from||flt.to?fd(flt.from)+' s/d '+fd(flt.to):'Semua periode')+' · '+(flt.lokasi||'Semua lokasi'),60,155);
[['Verifikasi',T.n,'#eef2f8'],['Poin',T.p,'#eef2f8'],['Temuan',T.t,'#ff6b6b'],['Kepatuhan',(rs.length?100-T.pct:0).toFixed(1)+'%','#3ecf8e']].forEach((k,i)=>{const px=60+i*240;x.fillStyle='#15233a';x.beginPath();x.roundRect(px,200,220,150,24);x.fill();x.fillStyle='#8fa0ba';x.font='24px sans-serif';x.fillText(k[0],px+20,245);x.fillStyle=k[2];x.font='800 48px sans-serif';x.fillText(k[1],px+20,315)});
x.fillStyle='#d4af6a';x.font='700 28px sans-serif';x.fillText('Rokok Display: Reject '+T.rej+' / Sampel '+T.smp+' = '+T.pr.toFixed(2)+'%',60,400);
let y=450;const sec=(t,a)=>{x.fillStyle='#d4af6a';x.font='700 26px sans-serif';x.fillText(t.toUpperCase(),60,y);y+=20;a.slice(0,5).forEach(i=>{y+=52;x.fillStyle='#eef2f8';x.font='600 26px sans-serif';x.fillText(i.k.slice(0,28),60,y);x.fillStyle='#8fa0ba';x.font='22px sans-serif';x.textAlign='right';x.fillText(i.t+'/'+i.p+' · '+i.pct.toFixed(1)+'%',1020,y);x.textAlign='left';x.fillStyle='#243656';x.fillRect(60,y+10,960,12);x.fillStyle='#d4af6a';x.fillRect(60,y+10,Math.max(6,9.6*i.pct),12);y+=22});y+=50};
sec('Temuan per Lokasi',by(rs,GR.lokasi[1]));sec('Temuan per Verifikator',by(rs,GR.verifikator[1]));sec('Poin temuan tertinggi',byPoin(rs));
x.fillStyle='#8fa0ba';x.font='22px sans-serif';x.fillText('Dibuat '+fd(today())+' '+hms(new Date()),60,H-50);
return new Promise(r=>c.toBlob(r,'image/png'))}
async function shareWA(){try{const b=await makeImage(),cb=xlsxBlob(),cn=fname('xlsx'),f=new File([b],'dashboard-verifikasi.png',{type:'image/png'}),fc=new File([cb],cn,{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),text=reportText();
for(const fl of [[f,fc],[f]]){if(navigator.canShare&&navigator.canShare({files:fl})){try{await navigator.share({files:fl,text});if(fl.length===1)toast('HP hanya mengizinkan gambar. Gunakan Unduh CSV lalu lampirkan manual.');return}catch(e){if(e.name==='AbortError')return}}}
await saveBlob('dashboard-verifikasi.png',b);await saveBlob(cn,cb);toast('Gambar & CSV diunduh. Membuka WhatsApp, lampirkan file tersebut…');
setTimeout(()=>window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank'),900)}catch(e){toast('Gagal membuat gambar')}}
const tick=()=>{const e=document.getElementById('clk'),d=document.getElementById('dt'),n=new Date();if(e)e.textContent=hms(n);if(d)d.textContent=fd(today())};
setInterval(tick,1000);tick();
render();init();if('serviceWorker' in navigator)navigator.serviceWorker.register(CFG.sw||'sw.js',CFG.scope?{scope:CFG.scope}:undefined).catch(()=>{});

const ADMH=CFG.adm;
async function sha(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
let tapN=0,tapT=0;
async function tt(){const n=Date.now();tapN=n-tapT<1500?tapN+1:1;tapT=n;if(tapN<5)return;tapN=0;
  if(adm){if(confirm('Matikan mode admin di perangkat ini?')){adm=false;try{localStorage.removeItem(KP+'adm')}catch(e){}toast('Mode admin dimatikan');paintSt();render(true)}return}
  const c=prompt('Kode admin');if(!c)return;let ok=false;try{ok=await sha(c.trim().toUpperCase())===ADMH}catch(e){}
  if(ok){adm=true;try{localStorage.setItem(KP+'adm','1')}catch(e){}toast('Mode admin aktif · bisa edit dan hapus semua data',3500);paintSt();render(true)}else toast('Kode salah')}
async function expJ(){try{await saveBlob(fname('json'),new Blob([JSON.stringify({app:'verifikasi',loc:CFG.loc||'',exported:new Date().toISOString(),docs:rows})],{type:'application/json'}))}catch(e){toast('Gagal ekspor')}}
async function impJ(f){if(!f||!adm||!DB||!col)return toast('Impor hanya untuk admin dan butuh koneksi');
  try{const j=JSON.parse(await f.text()),L=(j.docs||j).filter(d=>d&&d.id&&(!CFG.loc||d.lokasi===CFG.loc));if(!L.length)return toast('Tidak ada data lokasi '+(CFG.loc||'')+' di berkas',4000);
    if(!confirm('Impor '+L.length+' data lokasi '+(CFG.loc||'')+' ke database ini?'))return;
    let b=DB.batch(),n=0;for(const x of L){const {id,...y}=x;b.set(col.doc(id),y);if(++n%400===0){await b.commit();b=DB.batch()}}await b.commit();
    const m=new Map(rows.map(r=>[r.id,r]));L.forEach(x=>m.set(x.id,nr(x)));rows=[...m.values()];cache();render(true);toast('Impor selesai: '+n+' data',4500)
  }catch(e){toast('Gagal impor: '+(e.message||e.code),5000)}}

const dlh=()=>{if(MULTI)mlisten()},dlw=dlh;
function mrange(){let from=flt.from,to=flt.to;if(dl==='Durasi Ambri/Sap'&&daH){const w=wkMon(),w2=ad(w,12);if(from&&w<from)from=w;if(to&&w2>to)to=w2}return[from,to]}
function mlisten(){if(!MULTI)return;const [from,to]=mrange(),key=(from||'')+'|'+(to||'');if(mkey===key)return;
  if(!from&&!to&&!confirm('Mode real-time untuk SEMUA data membaca banyak dokumen. Lanjutkan?')){flt.from=ago(6);flt.to=today();render(true);return}
  mkey=key;munsub.forEach(f=>f());munsub=[];mper={};
  CFG.fbs.forEach(x=>{let q=x.db.collection('verifikasi');if(from)q=q.where('tanggal','>=',from);if(to)q=q.where('tanggal','<=',to);
    munsub.push(q.onSnapshot(sn=>{mper[x.loc]=sn.docs.map(d=>nr({id:x.loc+':'+d.id,...d.data()}));clearTimeout(mtimer);mtimer=setTimeout(()=>{rows=Object.values(mper).flat();status(true,'Online · real-time');render(true)},250)},e=>status(false,'Gagal terhubung '+x.loc)))})}
async function initMulti(){try{CFG.fbs.forEach(x=>{x.db=firebase.initializeApp(x.fb,x.loc).firestore()});document.querySelectorAll('nav button').forEach(b=>{if(b.dataset.t!=='dash')b.style.display='none'});status(true,'Online');render();mlisten()}catch(e){status(false,'Gagal terhubung')}}
