'use strict';
/* =========================================================
   VÔ DIỆN — ENGINE
   ========================================================= */
const $ = s => document.querySelector(s);
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const rnd = (a,b) => a + Math.random()*(b-a);
const fmt = n => (n>=1000 ? (n/1000).toFixed(n%1000?1:0).replace('.',',')+'tr' : n+'k');
const PHASES = ['Sáng','Chiều','Đêm'];
const SAVE_KEY = 'vodien_save_v1', END_KEY = 'vodien_endings_v1', OPT_KEY = 'vodien_opts';
let S = null;
let OPT = Object.assign({sound:true, vib:true}, JSON.parse(localStorage.getItem(OPT_KEY)||'{}'));

function newState(){
  return {day:1, phase:2, hp:100, maxhp:100, money:150, nhan:50, ma:10, danh:0, hieu:0, threat:12,
    lv:1, xp:0, momHp:62, momPaid:3, flags:{}, seen:{}, rel:{tuan:50, linh:0, kimo:0, bin:0},
    kills:0, spares:0, absorbs:0, purpose:null, shards:[], log:[], lastNight:null, lastFight:null,
    patrol:'home', sel:'home', cur:null, ended:null};
}
function save(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }catch(e){} }
function load(){ try{ return JSON.parse(localStorage.getItem(SAVE_KEY)); }catch(e){ return null; } }
function getEndings(){ try{ return JSON.parse(localStorage.getItem(END_KEY))||[]; }catch(e){ return []; } }
function saveEnding(k){ const g=getEndings(); if(!g.includes(k)){ g.push(k); localStorage.setItem(END_KEY, JSON.stringify(g)); } }
function log(t){ S.log.push({d:S.day, p:S.phase, t}); }

/* ---------- Chỉ số ---------- */
const LABEL = {hp:'Máu', money:'Tiền', nhan:'Nhân', ma:'Ngạ', danh:'Danh tiếng', hieu:'Manh mối', threat:'Hỗn loạn',
  momHp:'Sức khỏe Má', xp:'Kinh nghiệm', maxhp:'Máu tối đa', tuan:'Tuấn', linh:'Linh', kimo:'Kim Ô', bin:'Bin'};
const BAD_UP = {ma:1, threat:1};
function ch(d, quiet){
  for(const k in d){
    const v = d[k]; if(!v) continue;
    if(k in S.rel) S.rel[k] = clamp(S.rel[k]+v, -100, 100);
    else if(k==='money') S.money = Math.max(0, S.money+v);
    else if(k==='hp') S.hp = clamp(S.hp+v, 0, S.maxhp);
    else if(k==='maxhp'){ S.maxhp += v; S.hp += v; }
    else if(k==='danh') S.danh = clamp(S.danh+v, -100, 100);
    else if(['nhan','ma','momHp','threat'].includes(k)) S[k] = clamp(S[k]+v, 0, 100);
    else S[k] = (S[k]||0) + v;
    if(!quiet && k!=='hp'){
      const good = BAD_UP[k] ? v<0 : v>0;
      const val = k==='money' ? fmt(Math.abs(v)) : Math.abs(v);
      toast(`${v>0?'+':'−'}${val} ${LABEL[k]||k}`, k==='hieu'||k==='money'?'gold':good?'good':'bad');
    }
    if(k==='xp') checkLevel();
  }
  hud();
}
function checkLevel(){
  while(S.xp >= S.lv*100){ S.xp -= S.lv*100; S.lv++; S.maxhp += 12; S.hp = S.maxhp; toast(`Cấp ${S.lv}! Bộ giáp mạnh hơn.`, 'gold'); }
}
function danhLabel(d){ if(S && S.day<2) return 'Vô danh'; return d<=-50?'Quỷ dữ':d<=-20?'Bị sợ hãi':d<20?'Bí ẩn':d<50?'Được tin':'Huyền thoại'; }

function hud(){
  if(!S) return;
  $('#hud-time').textContent = `Ngày ${S.day} · ${PHASES[S.phase]}`;
  $('#hud-money').textContent = fmt(S.money);
  $('#b-hp').style.width = (S.hp/S.maxhp*100)+'%';
  $('#b-nhan').style.width = S.nhan+'%';
  $('#b-ma').style.width = S.ma+'%';
  $('#hud-danh').textContent = 'Danh: '+danhLabel(S.danh);
  const th = $('#hud-threat'); th.textContent = 'Hỗn loạn '+S.threat+'%'; th.classList.toggle('hot', S.threat>=70);
  $('#hud-hieu').textContent = 'Manh mối '+S.hieu;
}

/* ---------- Toast / Modal ---------- */
function toast(t, cls='good'){
  const el = document.createElement('div'); el.className = 'toast '+cls; el.textContent = t;
  $('#toasts').appendChild(el); setTimeout(()=>el.remove(), 2300);
}
function modal(html, btns){
  $('#modal-card').innerHTML = html;
  (btns||[{t:'Đóng'}]).forEach(b=>{
    const e = document.createElement('button'); e.className = 'btn '+(b.cls||''); e.textContent = b.t;
    e.onclick = ()=>{ $('#modal').classList.add('hidden'); b.fn && b.fn(); };
    $('#modal-card').appendChild(e);
  });
  $('#modal').classList.remove('hidden');
}
const HOWTO = `<h2>Cách chơi</h2>
<p><b>Ban ngày</b> bạn là An — shipper, con trai, bạn thân. Chạy xe kiếm tiền, đóng viện phí cho Má, gặp gỡ mọi người, tìm manh mối.</p>
<p><b>Ban đêm</b> bạn chọn: hóa thân thành <b>Vô Diện</b> đi tuần, hoặc ở nhà làm người bình thường.</p>
<p><b>Nhân</b> và <b>Ngạ</b> là hai nửa của bạn. Ngạ cho sức mạnh, nhưng nếu nó đầy, nó sẽ nuốt bạn.</p>
<p><b>Chiến đấu</b>: CHẠM để đánh · VUỐT theo mũi tên khi địch ra đòn để né/đỡ (vuốt lúc vòng tròn sắp khép = hoàn hảo) · VUỐT ↓ để phá thế thủ · Khí đầy thì VUỐT ↑ tung Cước Vô Diện · GIỮ ngón tay để thả Ngạ (cuồng nộ).</p>
<p>Không có con đường đúng. Có 8 kết thúc. Thế giới không chờ bạn — <b>Hỗn loạn</b> tăng mỗi ngày.</p>`;

/* ---------- Màn hình ---------- */
function show(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  $('#scr-'+id).classList.add('active');
  const inGame = id!=='title';
  $('#hud').classList.toggle('hidden', !inGame || id==='fight');
  $('#tabs').classList.toggle('hidden', !['map','self','log'].includes(id));
  document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on', b.dataset.tab===id));
}

/* ---------- Cảnh ---------- */
function go(id){
  if(S.ma>=100 && !String(id).startsWith('end_') && id!=='credits') id = 'end_nga';
  renderScene(id, true);
}
function renderScene(id, runOn){
  const sc = SC[id];
  if(!sc){ console.error('Missing scene', id); return toMap(); }
  S.cur = id;
  if(runOn){ S.seen[id] = (S.seen[id]||0)+1; if(sc.on) sc.on(S); }
  if(S.ma>=100 && !id.startsWith('end_') && id!=='credits') return go('end_nga');
  const lines = typeof sc.t==='function' ? sc.t(S) : sc.t;
  $('#scene-bg').className = 'bg-'+(sc.bg||'night');
  const box = $('#scene-text'); box.innerHTML = '';
  lines.forEach((ln,i)=>{
    let el;
    if(ln.startsWith('#')){ el = document.createElement('h2'); el.textContent = ln.slice(1); }
    else {
      el = document.createElement('p');
      if(ln.startsWith('!')){ el.className = 'sys'; el.textContent = ln.slice(1); }
      else {
        const bar = ln.indexOf('|');
        if(bar>0 && bar<22){
          const who = ln.slice(0,bar), txt = ln.slice(bar+1);
          if(who==='An'){ el.className = 'think'; el.textContent = txt; }
          else {
            el.className = who==='Ngạ' ? 'nga' : 'say';
            el.innerHTML = `<span class="who"></span>`; el.firstChild.textContent = who;
            el.appendChild(document.createTextNode(txt));
          }
        } else el.textContent = ln;
      }
    }
    el.style.animationDelay = (i*0.12)+'s';
    box.appendChild(el);
  });
  box.scrollTop = 0;
  const cs = $('#scene-choices'); cs.innerHTML = '';
  let choices = typeof sc.c==='function' ? sc.c(S) : (sc.c||[]);
  choices = choices.filter(c=>!c.if || c.if(S));
  if(!choices.length) choices = [{t:'Tiếp', go:'>next'}];
  const delay = lines.length*0.12 + 0.15;
  choices.forEach((c,i)=>{
    const b = document.createElement('button'); b.className = 'btn '+(c.cls||'');
    b.textContent = c.t;
    if(c.sub){ const sm = document.createElement('small'); sm.textContent = c.sub; b.appendChild(sm); }
    b.style.animationDelay = (delay+i*0.06)+'s';
    b.onclick = ()=>{ if(b.dataset.used) return; b.dataset.used = 1; sfx('ui'); choose(c); };
    cs.appendChild(b);
  });
  show('scene'); hud(); save();
  // cuộn tới cuối nếu text dài
  setTimeout(()=>{ box.scrollTop = 0; }, 30);
}
function choose(c){
  if(c.fx) c.fx(S);
  if(c.fight) return startFight(c.fight);
  nav(typeof c.go==='function' ? c.go(S) : c.go);
}
function nav(g){
  if(!g || g==='>next') return nextPhase();
  if(g==='>map') return toMap();
  if(g==='@restart') return newGame();
  if(g==='@title') return toTitle();
  go(g);
}
function nextPhase(){
  S.phase++;
  if(S.phase>2){ S.phase = 0; S.day++; newDay(); go('morning'); }
  else toMap();
}
function newDay(){
  ch({threat: 2 + Math.floor(S.day/6)}, true);
  if(!S.flags.chipMom){ if(S.day>=S.momPaid) ch({momHp:-7}, true); else ch({momHp:2}, true); }
  if(S.ma>=40) ch({ma:1}, true);
  ch({hp:15}, true);
}
function toMap(){
  S.cur = null;
  if(S.threat>=100 && !S.flags.forced){ S.flags.forced = 1; return go('final_forced'); }
  if(S.momHp<=20 && !S.flags.momCrisis && !S.flags.chipMom) return go('mom_crisis');
  renderMap(); show('map'); hud(); save();
}

/* ---------- Bản đồ ---------- */
function phaseOk(p){ return p==='any' || (p==='day' ? S.phase<2 : S.phase===2); }
function availActions(loc){
  return ACTIONS.filter(a=>(a.loc===loc || a.loc==='*') && phaseOk(a.phase)
    && (!a.once || !S.seen[a.go]) && (!a.if || a.if(S)));
}
function isMain(a){ return typeof a.main==='function' ? a.main(S) : !!a.main; }
function renderMap(){
  const night = S.phase===2;
  $('#map').className = night ? 'night' : 'day';
  $('#map-phase').textContent = `Ngày ${S.day} · ${PHASES[S.phase]}`;
  const nodes = $('#map-nodes'); nodes.innerHTML = '';
  for(const k in LOCS){
    const L = LOCS[k];
    const b = document.createElement('button'); b.className = 'node'+(S.sel===k?' sel':'');
    b.style.left = L.x+'%'; b.style.top = L.y+'%';
    b.innerHTML = `<div class="dot">${L.i}</div><div class="nm">${L.n}</div>`;
    const acts = availActions(k).filter(a=>a.loc!=='*');
    if(acts.some(isMain)){ const st = document.createElement('div'); st.className = 'star'+(night?' red':''); st.textContent = '!'; b.appendChild(st); }
    b.onclick = ()=>{ S.sel = k; sfx('ui'); renderMap(); };
    nodes.appendChild(b);
  }
  const L = LOCS[S.sel];
  $('#loc-name').textContent = L.n;
  $('#loc-sub').textContent = L.s;
  const box = $('#loc-actions'); box.innerHTML = '';
  const acts = availActions(S.sel).sort((a,b)=>isMain(b)-isMain(a));
  const add = (label, sub, cls, fn)=>{
    const b = document.createElement('button'); b.className = 'btn '+(cls||'');
    b.textContent = label;
    if(sub){ const s = document.createElement('small'); s.textContent = sub; b.appendChild(s); }
    b.onclick = ()=>{ sfx('ui'); fn(); }; box.appendChild(b);
  };
  acts.forEach(a=>{
    add((isMain(a)?'★ ':'')+a.label, a.sub, a.cls || (isMain(a)?'main':''), ()=>{
      S.patrol = S.sel;
      const g = typeof a.go==='function' ? a.go() : a.go; go(g);
    });
  });
  if(night){
    add('Hóa thân & tuần tra', 'Vô Diện đi săn ở '+L.n, 'dark', ()=>patrol(S.sel));
    if(S.sel==='tt' && S.hieu<5) { const p=document.createElement('p'); p.className='sys'; p.style.cssText='font-size:12px;color:#8d8a86;margin:4px 2px'; p.textContent=`Cần 5 manh mối để đột nhập tháp (hiện có ${S.hieu}).`; box.appendChild(p); }
  }
  $('#hint').textContent = hint();
}
function patrol(loc){
  S.patrol = loc;
  const pool = NIGHT.filter(n=>(n.loc==='*' || n.loc.includes(loc)) && (!n.if || n.if(S)));
  const ws = pool.map(n=>typeof n.w==='function' ? n.w(S) : n.w);
  let r = Math.random()*ws.reduce((a,b)=>a+b,0), i = 0;
  while(r > ws[i]){ r -= ws[i]; i++; }
  go(pool[Math.min(i,pool.length-1)].s);
}
function hint(){
  if(S.phase===2){
    if(S.hieu>=5) return '💡 Bạn đã đủ manh mối. Tháp Hưng Thịnh đang chờ — khi bạn sẵn sàng.';
    return '💡 Đêm: chọn nơi để tuần tra, hoặc về phòng trọ nghỉ. Dấu ! đỏ là sự kiện quan trọng.';
  }
  if(!S.flags.metLinh) return '💡 Ghé quán cà phê của Tuấn ở Quận 1. Dấu ! vàng là nơi có chuyện đang chờ.';
  if(S.momPaid<=S.day && !S.flags.chipMom) return '💡 Viện phí của Má đã đến hạn. Chạy xe ôm để kiếm thêm tiền.';
  if(S.ma>=60) return '💡 Ngạ đang lớn dần. Chùa ở Gò Vấp, hoặc thời gian bên Má, có thể làm dịu nó.';
  if(S.threat>=70) return '💡 Thành phố đang hỗn loạn. Tuần tra ban đêm sẽ giảm Hỗn loạn.';
  return '💡 Không có con đường đúng. Đi đâu, gặp ai, làm gì — là do bạn.';
}

/* ---------- Bản ngã & Nhật ký ---------- */
function identity(){
  if(S.ma>=75) return ['Kẻ Đang Bị Nuốt','Giọng Ngạ giờ to hơn giọng của chính anh. Có những buổi sáng, An không nhớ đêm qua mình đã làm gì.'];
  if(S.nhan>=70 && S.ma<40) return ['Người Gánh Nước','Anh không cần ai thấy mặt. Nước vẫn tới được ruộng.'];
  if(S.ma>S.nhan+15) return ['Con Thú Đeo Mặt Nạ','Anh bảo vệ thành phố như con chó dữ giữ nhà: người ta an toàn, nhưng không ai dám lại gần.'];
  if(S.nhan>S.ma+15) return ['Kẻ Cứu Người Vô Danh','Anh vẫn tha, vẫn cứu, dù người ta vẫn gọi anh là quái vật.'];
  return ['Kẻ Đứng Giữa','Một nửa muốn làm thánh, một nửa muốn làm vua. An vẫn đang đi tìm cái thứ ba.'];
}
function renderSelf(){
  const [id, desc] = identity();
  const shards = Object.keys(SHARDS).map(k=> S.shards.includes(k)
    ? `<div class="shard ${SHARDS[k].light?'':'dark'}"><b>${SHARDS[k].n}</b><span>${SHARDS[k].d}</span></div>`
    : `<div class="shard" style="opacity:.35"><b>? ? ?</b><span>Chưa khám phá</span></div>`).join('');
  const rel = (n,v,note)=>`<div class="rel"><span>${n}</span><span>${note||relLabel(v)}</span></div>`;
  $('#self-body').innerHTML = `
    <div class="card"><h3>Tôi là ai?</h3><p class="ident">${id}</p><p>${desc}</p>
      <p style="color:#8d8a86;font-size:13px">Mục đích: ${S.purpose?PURPOSE[S.purpose].n:'— chưa rõ —'}</p></div>
    <div class="card"><h3>Mảnh ghép bản ngã · ${S.shards.length}/${Object.keys(SHARDS).length}</h3>${shards}</div>
    <div class="card"><h3>Những người quanh tôi</h3>
      ${rel('Má', 0, S.momHp>=70?'Khỏe dần':S.momHp>=40?'Ổn định':S.momHp>=25?'Yếu':'Nguy kịch')}
      ${rel('Tuấn', S.rel.tuan)}
      ${S.flags.metLinh?rel('Linh', S.rel.linh, S.flags.linhKnows?'Biết bí mật':null):''}
      ${S.flags.metKimo?rel('Kim Ô', S.rel.kimo, S.flags.kimoAlly?'Đồng minh':null):''}
      ${S.flags.binMet?rel('Bin', S.rel.bin):''}
    </div>
    <div class="card"><h3>Vô Diện</h3><div class="stat-grid">
      <div>Cấp ${S.lv}</div><div>KN ${S.xp}/${S.lv*100}</div>
      <div>Máu ${S.hp}/${S.maxhp}</div><div>Manh mối ${S.hieu}/5</div>
      <div>Nhân ${S.nhan}</div><div>Ngạ ${S.ma}</div>
      <div>Tha ${S.spares}</div><div>Diệt ${S.kills} · Nuốt ${S.absorbs}</div>
    </div></div>`;
}
function relLabel(v){ return v>=60?'Thân thiết':v>=25?'Tin tưởng':v>=0?'Bình thường':v>=-30?'Xa cách':'Thù ghét'; }
function renderLog(){
  const es = S.log.slice().reverse().map(e=>`<div class="log-e"><i>Ngày ${e.d} · ${PHASES[e.p]}</i>${e.t}</div>`).join('');
  $('#log-body').innerHTML = `<div class="card"><h3>Nhật ký của An</h3>${es||'<p>Chưa có gì.</p>'}</div>`;
}

/* ---------- Âm thanh ---------- */
let AC = null;
function sfx(type){
  if(!OPT.sound) return;
  try{
    AC = AC || new (window.AudioContext||window.webkitAudioContext)();
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    const P = {ui:[520,.05,'sine',.05], hit:[160,.09,'square',.12], crit:[90,.16,'sawtooth',.16], block:[900,.06,'triangle',.08],
      parry:[1200,.18,'triangle',.14], hurt:[70,.22,'sawtooth',.18], kick:[50,.5,'sawtooth',.22], dodge:[700,.08,'sine',.07],
      nga:[40,.8,'sawtooth',.2], tele:[300,.06,'sine',.05], win:[660,.5,'triangle',.12]}[type] || [400,.05,'sine',.05];
    o.type = P[2]; o.frequency.setValueAtTime(P[0], t);
    o.frequency.exponentialRampToValueAtTime(Math.max(30, P[0]*(type==='parry'||type==='win'?1.8:.5)), t+P[1]);
    g.gain.setValueAtTime(P[3], t); g.gain.exponentialRampToValueAtTime(.001, t+P[1]);
    o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t+P[1]+.02);
  }catch(e){}
}
function vib(ms){ if(OPT.vib && navigator.vibrate) navigator.vibrate(ms); }

/* =========================================================
   CHIẾN ĐẤU
   ========================================================= */
let F = null;
const cv = $('#fight-cv'), cx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, CITY = [];

function sizeCanvas(){
  const r = $('#view').getBoundingClientRect();
  DPR = Math.min(2, window.devicePixelRatio||1);
  W = r.width; H = r.height;
  cv.width = W*DPR; cv.height = H*DPR; cx.setTransform(DPR,0,0,DPR,0,0);
  CITY = []; let x = -10;
  while(x < W+20){ const w = rnd(26,60); CITY.push({x, w, h:rnd(H*.12,H*.4), win:Math.random()}); x += w+rnd(2,8); }
}

function startFight(cfg){
  const key = cfg.e==='@tmp' ? S.tmpE : cfg.e;
  const B = ENEMIES[key];
  const sc = cfg.noScale ? 1 : 1 + (S.day-1)*0.035;
  const hp = Math.round(B.hp*sc*(cfg.hpMul||1));
  F = {cfg, key, e:Object.assign({}, B, {max:hp, hp, atk:B.atk*(cfg.noScale?1:1+(S.day-1)*0.02)}),
    st:'intro', t:0, khi:0, berserk:0, bcd:0, parts:[], nums:[], shake:0, flash:0, hurt:0, eflash:0,
    pdx:0, pdxT:0, tele:null, kick:null, msg:null, msgT:0, blocks:0, phase2:false, time:0, running:true, ptr:null, ended:false};
  if(B.kind==='boss'){ F.e.atk = B.atk; }
  sizeCanvas(); show('fight');
  const first = !S.flags.tut;
  $('#fight-over').innerHTML = `<div class="panel">
    <p style="color:#8d8a86;font-size:12px;letter-spacing:.14em;text-transform:uppercase;margin:0">${kindName(B.kind)}</p>
    <h2>${B.n}</h2>
    <div class="ctl">${first?`<b>CHẠM</b> — đánh<br><b>VUỐT theo mũi tên</b> khi địch ra đòn — né / đỡ<br>&nbsp;&nbsp;(vòng tròn khép gần hết = <b>hoàn hảo</b>, phản đòn)<br><b>VUỐT ↓</b> khi địch thủ — phá thế<br><b>Khí đầy + VUỐT ↑</b> — Cước Vô Diện<br><b>GIỮ</b> ngón tay — thả Ngạ (mạnh x2, hút máu, nhưng Ngạ tăng)`
      :`Chạm: đánh · Vuốt theo mũi tên: né/đỡ · Vuốt ↓: phá thủ · Khí đầy + vuốt ↑: Cước · Giữ: thả Ngạ`}</div>
    <button class="btn primary" id="fight-go">CHIẾN</button></div>`;
  $('#fight-go').onclick = ()=>{ S.flags.tut = 1; $('#fight-over').innerHTML = ''; F.st = 'idle'; F.t = 1.0; sfx('nga'); };
  F.last = performance.now();
  requestAnimationFrame(loop);
}
function kindName(k){ return {human:'Con người', beast:'Dị Thể — từng là người', rider:'Chiến binh giáp vàng', boss:'Lõi Thiên Nhãn'}[k]||''; }

function setE(st, t){ F.st = st; F.t = t||0; }
function say(m, col){ F.msg = m; F.msgT = 1.0; F.msgC = col||'#fff'; }
function pDmg(){ return (7 + S.lv*2.2) * rnd(.85,1.15) * (F.berserk>0?2:1); }

function startTele(fast){
  const r = Math.random();
  const dir = r<.28 ? 'up' : r<.64 ? 'left' : 'right';
  let dur = clamp(1.1/F.e.spd, .48, 1.4) * (fast?.82:1) * (F.phase2?.85:1);
  F.tele = {dir, dur, t:0}; setE('tele'); sfx('tele');
}
function afterAttack(){
  F.tele = null;
  if(Math.random() < F.e.combo + (F.phase2?.15:0)) setE('gap', .18);
  else setE('idle', rnd(.8,1.6)/F.e.spd);
}
function hitPlayer(mult){
  const d = Math.round(F.e.atk * rnd(.9,1.1) * (mult||1));
  S.hp = Math.max(0, S.hp - d);
  F.hurt = .35; F.shake = 12; sfx('hurt'); vib(60);
  num('-'+d, W/2+F.pdx, H*.72, '#ff5050');
  if(S.hp<=0) endFight(false);
}
function hitEnemy(d, crit){
  d = Math.round(d);
  F.e.hp = Math.max(0, F.e.hp - d); F.eflash = .15; F.shake = Math.max(F.shake, crit?8:4);
  if(F.berserk>0) S.hp = Math.min(S.maxhp, S.hp + Math.round(d*.25));
  const ey = H*.34;
  num((crit?'!':'')+d, W/2+rnd(-30,30), ey-rnd(10,50), crit?'#f0b93a':'#fff', crit?28:20);
  for(let i=0;i<(crit?16:8);i++) F.parts.push({x:W/2+rnd(-20,20), y:ey+rnd(-20,20), vx:rnd(-220,220), vy:rnd(-260,80), l:rnd(.3,.6), c:F.berserk>0?'#ff3b3b':crit?'#f0b93a':'#e8e6e1'});
  sfx(crit?'crit':'hit'); vib(crit?25:10);
  if(F.e.boss || F.e.phase2) checkPhase2();
  if(F.e.hp<=0 && F.st!=='dead'){ setE('dead', 1.3); F.tele = null; sfx('win'); say('HẠ GỤC', '#f0b93a'); }
}
function checkPhase2(){
  if(!F.phase2 && F.e.hp < F.e.max*.5 && F.e.hp>0){
    F.phase2 = true; F.e.spd *= 1.2; say('CON MẮT THỨ HAI MỞ RA', '#ff3b7a'); F.shake = 16; sfx('nga');
  }
}
function num(t,x,y,c,s){ F.nums.push({t,x,y,c,s:s||20,l:.9}); }

/* --- Input --- */
cv.addEventListener('pointerdown', e=>{
  if(!F || F.st==='intro' || F.ended) return;
  e.preventDefault();
  F.ptr = {x:e.clientX, y:e.clientY, t:performance.now(), held:false};
});
cv.addEventListener('pointermove', e=>{
  if(!F || !F.ptr) return;
  if(Math.hypot(e.clientX-F.ptr.x, e.clientY-F.ptr.y) > 34 && !F.ptr.held){ swipeFrom(e); }
});
cv.addEventListener('pointerup', e=>{
  if(!F || !F.ptr) return;
  const p = F.ptr; F.ptr = null;
  if(p.held || p.done) return;
  const dx = e.clientX-p.x, dy = e.clientY-p.y;
  if(Math.hypot(dx,dy) > 30) onSwipe(Math.abs(dx)>Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'down':'up'));
  else onTap();
});
cv.addEventListener('pointercancel', ()=>{ if(F) F.ptr = null; });
function swipeFrom(e){
  const p = F.ptr; const dx = e.clientX-p.x, dy = e.clientY-p.y;
  p.done = true; F.ptr = null;
  onSwipe(Math.abs(dx)>Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'down':'up'));
}
// Bàn phím cho máy tính
window.addEventListener('keydown', e=>{
  if(!F || F.st==='intro' || F.ended || !$('#scr-fight').classList.contains('active')) return;
  const m = {ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[e.key];
  if(m) onSwipe(m); else if(e.key===' ') onTap(); else if(e.key==='n' || e.key==='N') onHold();
});

function onTap(){
  const st = F.st;
  if(st==='idle' || st==='gap' || st==='recover'){
    hitEnemy(pDmg()); F.khi = Math.min(100, F.khi+5);
    if(st==='idle') F.t -= .1;
  } else if(st==='stun'){
    hitEnemy(pDmg()*1.8, true); F.khi = Math.min(100, F.khi+6);
  } else if(st==='guard'){
    sfx('block'); say('THỦ — VUỐT ↓', '#8fb8ff'); F.khi = Math.min(100, F.khi+1); F.blocks++;
    if(F.blocks>=3){ F.blocks = 0; startTele(true); }
  }
}
function onSwipe(dir){
  const st = F.st;
  if(st==='tele' && F.tele){
    if(F.tele.t < .1) return;
    const prog = F.tele.t / F.tele.dur;
    if(dir===F.tele.dir){
      const perfect = prog >= .6;
      if(dir==='up'){
        sfx('parry'); vib(20);
        if(perfect){ say('PHẢN ĐÒN!', '#35e0cf'); F.khi = Math.min(100,F.khi+30); F.tele=null; setE('stun', 1.5); }
        else { say('ĐỠ', '#cfd'); F.khi = Math.min(100,F.khi+14); F.tele=null; setE('stun', .7); }
        for(let i=0;i<12;i++) F.parts.push({x:W/2, y:H*.55, vx:rnd(-300,300), vy:rnd(-300,0), l:.4, c:'#35e0cf'});
      } else {
        sfx('dodge'); F.pdxT = (dir==='left'?-1:1)*W*.26;
        if(perfect){ say('NÉ HOÀN HẢO', '#35e0cf'); F.khi = Math.min(100,F.khi+20); F.tele=null; setE('stun', .75); }
        else { say('NÉ', '#cfd'); F.khi = Math.min(100,F.khi+8); afterAttack(); }
      }
    } else {
      say(dir==='down'?'SAI HƯỚNG':'SAI HƯỚNG', '#ff7070'); hitPlayer(1.15); if(!F.ended) afterAttack();
    }
    return;
  }
  if(dir==='down' && st==='guard'){
    say('PHÁ THẾ!', '#f0b93a'); F.blocks = 0; hitEnemy(pDmg()*.6); setE('stun', 1.1); return;
  }
  if(dir==='up' && st!=='dead' && st!=='kick'){
    if(F.khi>=100){ F.khi = 0; F.kick = {t:0, hit:false}; setE('kick'); sfx('kick'); say('CƯỚC VÔ DIỆN', '#e8353b'); }
    else say('KHÍ CHƯA ĐẦY', '#888');
  }
}
function onHold(){
  if(F.bcd>0 || F.st==='dead'){ if(F.bcd>0) say('NGẠ ĐANG NGỦ…', '#844'); return; }
  F.berserk = 6; F.bcd = 18; sfx('nga'); vib([30,40,60]); F.shake = 10;
  say('THẢ NGẠ', '#e8353b'); S.ma = clamp(S.ma+5, 0, 100); F.ngaUsed = (F.ngaUsed||0)+1;
}

/* --- Vòng lặp --- */
function loop(now){
  if(!F || !F.running) return;
  const dt = Math.min(.05, (now-F.last)/1000); F.last = now; F.time += dt;
  update(dt); draw();
  requestAnimationFrame(loop);
}
function update(dt){
  if(F.ptr && !F.ptr.held && performance.now()-F.ptr.t > 450){ F.ptr.held = true; onHold(); }
  F.shake = Math.max(0, F.shake - dt*40); F.eflash = Math.max(0, F.eflash-dt); F.hurt = Math.max(0, F.hurt-dt);
  F.msgT = Math.max(0, F.msgT-dt*.9);
  if(F.berserk>0) F.berserk -= dt; if(F.bcd>0) F.bcd -= dt;
  F.pdx += (F.pdxT - F.pdx)*Math.min(1, dt*14); F.pdxT *= Math.pow(.02, dt);
  F.parts.forEach(p=>{ p.x+=p.vx*dt; p.y+=p.vy*dt; p.vy+=600*dt; p.l-=dt; }); F.parts = F.parts.filter(p=>p.l>0);
  F.nums.forEach(n=>{ n.y-=50*dt; n.l-=dt; }); F.nums = F.nums.filter(n=>n.l>0);
  if(F.kick){
    F.kick.t += dt;
    if(!F.kick.hit && F.kick.t>.35){ F.kick.hit = true; hitEnemy(42 + S.lv*9 + F.e.max*.12, true); F.shake = 18; for(let i=0;i<30;i++) F.parts.push({x:W/2,y:H*.34,vx:rnd(-400,400),vy:rnd(-400,200),l:rnd(.4,.8),c:'#e8353b'}); }
    if(F.kick.t>.75){ F.kick = null; if(F.st==='kick') setE('stun', .6); }
  }
  if(F.st==='intro' || F.ended) return;
  F.t -= dt;
  switch(F.st){
    case 'idle': if(F.t<=0){ if(Math.random()<F.e.guard) setE('guard', rnd(1,1.7)); else startTele(); } break;
    case 'gap': if(F.t<=0) startTele(true); break;
    case 'guard': case 'stun': case 'recover': if(F.t<=0){ F.blocks = 0; setE('idle', rnd(.6,1.2)/F.e.spd); } break;
    case 'tele': F.tele.t += dt; if(F.tele.t >= F.tele.dur){ say('TRÚNG ĐÒN', '#ff5050'); hitPlayer(); if(!F.ended) afterAttack(); } break;
    case 'kick': break;
    case 'dead': if(F.t<=0) endFight(true); break;
  }
}

/* --- Vẽ --- */
function draw(){
  const c = cx, e = F.e;
  c.save();
  if(F.shake>0) c.translate(rnd(-F.shake,F.shake)*.5, rnd(-F.shake,F.shake)*.5);
  // nền
  const g = c.createLinearGradient(0,0,0,H);
  g.addColorStop(0, F.berserk>0?'#2a0508':F.key==='kimo'?'#2a1f08':'#0b1020'); g.addColorStop(.6,'#07080d'); g.addColorStop(1,'#050507');
  c.fillStyle = g; c.fillRect(-20,-20,W+40,H+40);
  // thành phố
  const base = H*.62;
  CITY.forEach((b,i)=>{
    c.fillStyle = '#0d1019'; c.fillRect(b.x, base-b.h, b.w, b.h);
    c.fillStyle = 'rgba(240,185,58,.18)';
    for(let y=base-b.h+8; y<base-6; y+=12) for(let x=b.x+5; x<b.x+b.w-5; x+=9) if(((x*7+y*3+i)|0)%5===0) c.fillRect(x,y,3,5);
  });
  ['PHỞ','KARAOKE','CẦM ĐỒ','HƯNG THỊNH'].forEach((s,i)=>{
    const b = CITY[Math.floor((i+.5)/4*CITY.length)]; if(!b) return;
    c.font = '800 10px "Be Vietnam Pro",sans-serif'; c.fillStyle = ['#ff4d6d','#35e0cf','#f0b93a','#4b8df0'][i];
    c.globalAlpha = .55+.45*Math.abs(Math.sin(F.time*(1+i*.7))); c.fillText(s, b.x+3, base-b.h+16); c.globalAlpha = 1;
  });
  // mặt đất
  c.fillStyle = '#0a0b10'; c.fillRect(0, base, W, H-base);
  c.strokeStyle = 'rgba(255,255,255,.05)';
  for(let i=0;i<8;i++){ c.beginPath(); c.moveTo(W/2, base); c.lineTo(W/2+(i-3.5)*W*.4, H); c.stroke(); }
  // mưa
  c.strokeStyle = 'rgba(160,190,255,.18)'; c.lineWidth = 1;
  for(let i=0;i<60;i++){ const x = (i*53 + F.time*120)%(W+40)-20, y = (i*97 + F.time*700)%H; c.beginPath(); c.moveTo(x,y); c.lineTo(x-4,y+14); c.stroke(); }

  // kẻ địch
  const ex = W/2 + (F.st==='tele'? Math.sin(F.time*40)*2 : 0), ey = H*.31 + Math.sin(F.time*2)*4;
  const R = Math.min(W,H) * (e.kind==='boss'?.17:e.shape==='brute'?.17:.15);
  if(F.st!=='dead' || F.t>.6){
    c.save();
    if(F.st==='dead'){ c.globalAlpha = Math.max(0,(F.t-.6)/.7); }
    drawEnemy(c, ex, ey, R, e);
    c.restore();
  }
  // vòng cảnh báo
  if(F.st==='tele' && F.tele){
    const p = F.tele.t/F.tele.dur, rr = R*1.15 + (1-p)*R*1.6;
    c.lineWidth = 4; c.strokeStyle = p>=.6 ? '#35e0cf' : '#ffffff';
    c.globalAlpha = .4+.6*p; c.beginPath(); c.arc(ex, ey, rr, 0, Math.PI*2); c.stroke();
    c.lineWidth = 1.5; c.strokeStyle = 'rgba(53,224,207,.5)'; c.beginPath(); c.arc(ex, ey, R*1.15+R*1.6*.4, 0, Math.PI*2); c.stroke();
    c.globalAlpha = 1;
  }
  if(F.st==='guard'){
    c.strokeStyle = '#8fb8ff'; c.lineWidth = 5; c.globalAlpha = .6+.3*Math.sin(F.time*10);
    c.beginPath(); c.arc(ex, ey, R*1.2, Math.PI*1.1, Math.PI*1.9); c.stroke(); c.globalAlpha = 1;
    c.font = '800 13px "Be Vietnam Pro",sans-serif'; c.fillStyle = '#8fb8ff'; c.textAlign = 'center';
    c.fillText('THỦ · VUỐT ↓', W/2, H*.56);
  }
  if(F.st==='stun'){ c.font='800 14px "Be Vietnam Pro",sans-serif'; c.fillStyle='#f0b93a'; c.textAlign='center'; c.fillText('★ CHOÁNG — ĐÁNH! ★', W/2, ey-R*1.3); }

  // người chơi
  drawPlayer(c, W/2+F.pdx, H*.86);
  if(F.st==='tele' && F.tele) drawArrow(c, W/2, H*.555, F.tele.dir, F.tele.t/F.tele.dur);

  // hạt & số
  F.parts.forEach(p=>{ c.globalAlpha = Math.max(0,p.l*2); c.fillStyle = p.c; c.fillRect(p.x,p.y,3,3); }); c.globalAlpha = 1;
  F.nums.forEach(n=>{ c.globalAlpha = Math.min(1,n.l*2); c.font = `800 ${n.s}px "Be Vietnam Pro",sans-serif`; c.textAlign='center';
    c.fillStyle='#000'; c.fillText(n.t, n.x+2, n.y+2); c.fillStyle = n.c; c.fillText(n.t, n.x, n.y); }); c.globalAlpha = 1;

  // lớp phủ
  if(F.hurt>0){ c.fillStyle = `rgba(232,53,59,${F.hurt*.8})`; c.fillRect(-20,-20,W+40,H+40); }
  if(F.berserk>0){
    const rg = c.createRadialGradient(W/2,H/2,H*.2,W/2,H/2,H*.75); rg.addColorStop(0,'rgba(0,0,0,0)'); rg.addColorStop(1,`rgba(180,0,20,${.35+.1*Math.sin(F.time*8)})`);
    c.fillStyle = rg; c.fillRect(0,0,W,H);
  }
  c.restore();
  drawUI(c);
}
function drawArrow(c, x, y, dir, p){
  c.save(); c.translate(x,y);
  const ang = {left:Math.PI, right:0, up:-Math.PI/2}[dir];
  c.rotate(ang);
  const col = p>=.6 ? '#35e0cf' : '#fff';
  c.globalAlpha = .5 + .5*Math.abs(Math.sin(p*12));
  c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 18;
  c.beginPath(); c.moveTo(46,0); c.lineTo(10,-26); c.lineTo(10,-10); c.lineTo(-40,-10); c.lineTo(-40,10); c.lineTo(10,10); c.lineTo(10,26); c.closePath(); c.fill();
  c.restore();
  c.save(); c.font = '800 16px "Be Vietnam Pro",sans-serif'; c.textAlign = 'center'; c.fillStyle = col; c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.85)'; c.strokeText(dir==='up'?'VUỐT ↑ ĐỠ':'VUỐT '+(dir==='left'?'←':'→')+' NÉ', x, y-(dir==='up'?56:40));
  c.fillText(dir==='up'?'VUỐT ↑ ĐỠ':'VUỐT '+(dir==='left'?'←':'→')+' NÉ', x, y-(dir==='up'?56:40)); c.restore();
}
function drawUI(c){
  const e = F.e;
  // máu địch
  c.font = '800 13px "Be Vietnam Pro",sans-serif'; c.textAlign = 'left'; c.fillStyle = '#ebe7df';
  c.fillText(e.n.toUpperCase(), 14, 26 + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t'))||0));
  bar(c, 14, 34, W-28, 8, e.hp/e.max, F.phase2?'#ff3b7a':e.col);
  // máu người chơi + khí
  const by = H - 54;
  c.textAlign='left'; c.font = '700 11px "Be Vietnam Pro",sans-serif'; c.fillStyle = '#8d8a86';
  c.fillText(`VÔ DIỆN · ${Math.ceil(S.hp)}/${S.maxhp}`, 14, by-6);
  bar(c, 14, by, W-28, 8, S.hp/S.maxhp, F.berserk>0?'#ff3b3b':'#ebe7df');
  c.fillText('KHÍ', 14, by+26);
  bar(c, 44, by+18, W*.45, 7, F.khi/100, F.khi>=100?'#f0b93a':'#6b5a2a');
  if(F.khi>=100){ c.fillStyle='#f0b93a'; c.globalAlpha=.6+.4*Math.sin(F.time*8); c.fillText('VUỐT ↑ CƯỚC!', 44+W*.45+8, by+26); c.globalAlpha=1; }
  c.textAlign = 'right'; c.fillStyle = F.berserk>0?'#ff3b3b':F.bcd>0?'#5a3a3a':'#e8353b';
  c.fillText(F.berserk>0?`NGẠ ${F.berserk.toFixed(1)}s`:F.bcd>0?`NGẠ ${Math.ceil(F.bcd)}s`:'GIỮ: NGẠ', W-14, by+26);
  // thông báo
  if(F.msgT>0){
    c.save(); c.globalAlpha = Math.min(1, F.msgT*2); c.textAlign = 'center';
    c.font = '800 26px "Be Vietnam Pro",sans-serif'; c.fillStyle = '#000'; c.fillText(F.msg, W/2+2, H*.16+2);
    c.fillStyle = F.msgC; c.fillText(F.msg, W/2, H*.16); c.restore();
  }
}
function bar(c,x,y,w,h,p,col){ c.fillStyle='#1b1e2a'; c.fillRect(x,y,w,h); c.fillStyle=col; c.fillRect(x,y,w*clamp(p,0,1),h); }

function drawPlayer(c, x, y){
  const t = F.time, red = F.berserk>0 || S.ma>S.nhan+15, acc = red?'#e8353b':S.nhan>=70?'#e8f6ff':'#35e0cf';
  let ky = 0, ks = 1;
  if(F.kick){ const k = F.kick.t; ky = -Math.sin(Math.min(1,k/.4)*Math.PI/2)*H*.38*(k<.4?1:Math.max(0,1-(k-.4)/.35)); ks = 1-.35*Math.min(1,k/.4); }
  c.save(); c.translate(x, y+ky); c.scale(ks, ks);
  c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(0, 8-ky/ks, 46, 10, 0, 0, Math.PI*2); c.fill();
  const br = Math.sin(t*3)*2;
  // chân
  c.fillStyle = '#14161f'; c.fillRect(-24, -40, 18, 46); c.fillRect(6, -40, 18, 46);
  // khăn rằn bay
  c.save(); c.translate(0, -112+br);
  for(let i=0;i<9;i++){ const sx = 10+i*10, sy = Math.sin(t*6+i*.7)*6 + i*3;
    c.fillStyle = i%2? '#170608' : (red?'#c0141b':'#b3141b'); c.fillRect(sx, sy, 11, 12); }
  c.restore();
  // thân
  c.fillStyle = '#16181f'; c.beginPath(); c.moveTo(-40,-110+br); c.lineTo(40,-110+br); c.lineTo(28,-38); c.lineTo(-28,-38); c.closePath(); c.fill();
  c.strokeStyle = acc; c.lineWidth = 2; c.shadowColor = acc; c.shadowBlur = 10;
  c.beginPath(); c.moveTo(0,-104+br); c.lineTo(0,-44); c.moveTo(-30,-96+br); c.lineTo(-14,-60); c.moveTo(30,-96+br); c.lineTo(14,-60); c.stroke();
  // đai
  c.shadowBlur = 0; c.fillStyle = '#0c0d12'; c.fillRect(-30,-48,60,10); c.fillStyle = acc; c.fillRect(-6,-49,12,12);
  // tay
  c.fillStyle = '#14161f'; c.fillRect(-54,-104+br,16,54); c.fillRect(38,-104+br,16,54);
  // khăn quấn cổ
  c.fillStyle = '#b3141b'; c.fillRect(-26,-118+br,52,12);
  // mũ giáp (nhìn từ sau)
  c.fillStyle = '#1a1c25'; c.beginPath(); c.ellipse(0,-140+br, 26, 30, 0, 0, Math.PI*2); c.fill();
  c.strokeStyle = acc; c.lineWidth = 2.5; c.shadowColor = acc; c.shadowBlur = 14;
  c.beginPath(); c.moveTo(-14,-160+br); c.quadraticCurveTo(-30,-190+br,-8,-200+br); c.moveTo(14,-160+br); c.quadraticCurveTo(30,-190+br,8,-200+br); c.stroke();
  c.beginPath(); c.moveTo(-24,-140+br); c.quadraticCurveTo(0,-128+br,24,-140+br); c.stroke();
  c.restore();
}

function drawEnemy(c, x, y, R, e){
  const t = F.time, col = F.eflash>0 ? '#ffffff' : (F.phase2 ? '#ff3b7a' : e.col);
  const lean = F.st==='tele' && F.tele ? ({left:-1,right:1,up:0}[F.tele.dir])*R*.25*(F.tele.t/F.tele.dur) : 0;
  const stun = F.st==='stun';
  c.save(); c.translate(x+lean, y + (stun?Math.sin(t*20)*2:0));
  const eye = (ex,ey,s)=>{ c.fillStyle = F.st==='tele'?'#ff3030':'#fff7c2'; c.shadowColor = c.fillStyle; c.shadowBlur = 12; c.beginPath(); c.arc(ex,ey,s,0,Math.PI*2); c.fill(); c.shadowBlur = 0; };
  const chip = (cx_,cy_)=>{ c.fillStyle = `rgba(53,224,207,${.5+.5*Math.sin(t*6)})`; c.fillRect(cx_-4,cy_-4,8,8); };
  switch(e.shape){
    case 'human': {
      c.fillStyle = '#1a1a22'; c.fillRect(-R*.35, R*.2, R*.25, R*.9); c.fillRect(R*.1, R*.2, R*.25, R*.9);
      c.fillStyle = col; c.beginPath(); c.moveTo(-R*.55,-R*.5); c.lineTo(R*.55,-R*.5); c.lineTo(R*.42,R*.35); c.lineTo(-R*.42,R*.35); c.fill();
      c.fillRect(-R*.8,-R*.45+Math.sin(t*5)*4, R*.25, R*.7); c.fillRect(R*.55,-R*.45-Math.sin(t*5)*4, R*.25, R*.7);
      c.fillStyle = '#d8b48c'; c.beginPath(); c.arc(0,-R*.8,R*.3,0,Math.PI*2); c.fill();
      c.fillStyle = '#222'; c.fillRect(-R*.32,-R*1.08,R*.64,R*.2);
      c.strokeStyle = '#ccc'; c.lineWidth = 3; c.beginPath(); c.moveTo(R*.68,-R*.1); c.lineTo(R*.95,-R*.6); c.stroke();
      break; }
    case 'armor': {
      c.fillStyle = '#1b2233'; c.fillRect(-R*.4,R*.2,R*.3,R*.9); c.fillRect(R*.1,R*.2,R*.3,R*.9);
      c.fillStyle = col; c.fillRect(-R*.7,-R*.6,R*1.4,R*.9);
      c.fillStyle = '#2a3550'; c.fillRect(-R*.95,-R*.6,R*.3,R*.8); c.fillRect(R*.65,-R*.6,R*.3,R*.8);
      c.fillStyle = '#20283a'; c.beginPath(); c.arc(0,-R*.85,R*.35,0,Math.PI*2); c.fill();
      c.fillStyle = '#4bf0ff'; c.shadowColor='#4bf0ff'; c.shadowBlur=10; c.fillRect(-R*.28,-R*.9,R*.56,R*.1); c.shadowBlur=0;
      c.fillStyle = '#8fb8ff'; c.fillRect(-R*1.05,-R*.7,R*.22,R*1.3);
      break; }
    case 'centipede': {
      for(let i=7;i>=0;i--){
        const sx = Math.sin(t*4+i*.8)*R*.35, sy = -R*.9 + i*R*.28, s = R*(.42-i*.025);
        c.fillStyle = i%2?col:shade(col,-.25); c.beginPath(); c.ellipse(sx,sy,s,s*.62,0,0,Math.PI*2); c.fill();
        c.strokeStyle = shade(col,-.4); c.lineWidth = 2;
        c.beginPath(); c.moveTo(sx-s,sy); c.lineTo(sx-s-R*.3,sy+Math.sin(t*12+i)*8); c.moveTo(sx+s,sy); c.lineTo(sx+s+R*.3,sy+Math.cos(t*12+i)*8); c.stroke();
      }
      const hx = Math.sin(t*4-.8)*R*.35; eye(hx-R*.14,-R*1.05,4); eye(hx+R*.14,-R*1.05,4); chip(hx,-R*.75);
      c.strokeStyle='#e8e6e1'; c.lineWidth=3; c.beginPath(); c.moveTo(hx-R*.15,-R*1.2); c.lineTo(hx-R*.3,-R*1.45); c.moveTo(hx+R*.15,-R*1.2); c.lineTo(hx+R*.3,-R*1.45); c.stroke();
      break; }
    case 'bat': {
      const f = Math.sin(t*9)*R*.35;
      c.fillStyle = shade(col,-.3);
      c.beginPath(); c.moveTo(0,-R*.3); c.lineTo(-R*1.5,-R*.6-f); c.lineTo(-R*1.2,R*.1-f*.5); c.lineTo(-R*.8,-R*.05); c.lineTo(-R*.5,R*.35); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(0,-R*.3); c.lineTo(R*1.5,-R*.6-f); c.lineTo(R*1.2,R*.1-f*.5); c.lineTo(R*.8,-R*.05); c.lineTo(R*.5,R*.35); c.closePath(); c.fill();
      c.fillStyle = col; c.beginPath(); c.ellipse(0,0,R*.38,R*.6,0,0,Math.PI*2); c.fill();
      c.beginPath(); c.arc(0,-R*.65,R*.3,0,Math.PI*2); c.fill();
      c.beginPath(); c.moveTo(-R*.25,-R*.8); c.lineTo(-R*.32,-R*1.15); c.lineTo(-R*.08,-R*.88); c.moveTo(R*.25,-R*.8); c.lineTo(R*.32,-R*1.15); c.lineTo(R*.08,-R*.88); c.fill();
      eye(-R*.12,-R*.68,4); eye(R*.12,-R*.68,4); chip(0,-R*.3);
      break; }
    case 'brute': {
      c.fillStyle = shade(col,-.35); c.fillRect(-R*.6,R*.2,R*.45,R*.9); c.fillRect(R*.15,R*.2,R*.45,R*.9);
      c.fillStyle = col; c.beginPath(); c.ellipse(0,-R*.2,R*.95,R*.7,0,0,Math.PI*2); c.fill();
      c.fillStyle = shade(col,-.2); c.beginPath(); c.arc(-R*1,-R*.1+Math.sin(t*3)*5,R*.35,0,Math.PI*2); c.arc(R*1,-R*.1-Math.sin(t*3)*5,R*.35,0,Math.PI*2); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(0,-R*.85,R*.38,0,Math.PI*2); c.fill();
      c.strokeStyle = '#ddd'; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-R*.3,-R*1.05); c.quadraticCurveTo(-R*.8,-R*1.2,-R*.7,-R*1.6); c.moveTo(R*.3,-R*1.05); c.quadraticCurveTo(R*.8,-R*1.2,R*.7,-R*1.6); c.stroke();
      eye(-R*.14,-R*.85,5); eye(R*.14,-R*.85,5);
      if(e.kind==='beast') chip(0,-R*.5);
      else { c.strokeStyle='#7a2a2a'; c.lineWidth=3; c.beginPath(); c.moveTo(-R*.2,-R*1.1); c.lineTo(R*.15,-R*.6); c.stroke(); }
      break; }
    case 'rider': {
      const f = Math.sin(t*3)*R*.1;
      c.fillStyle = shade(col,-.3);
      for(let s of [-1,1]){ c.beginPath(); c.moveTo(s*R*.3,-R*.5); c.lineTo(s*R*1.6,-R*1.1+f); c.lineTo(s*R*1.4,-R*.6+f); c.lineTo(s*R*1.5,-R*.2+f); c.lineTo(s*R*.5,R*.1); c.fill(); }
      c.fillStyle = '#2a2416'; c.fillRect(-R*.35,R*.2,R*.28,R*.9); c.fillRect(R*.07,R*.2,R*.28,R*.9);
      c.fillStyle = col; c.beginPath(); c.moveTo(-R*.55,-R*.55); c.lineTo(R*.55,-R*.55); c.lineTo(R*.38,R*.3); c.lineTo(-R*.38,R*.3); c.fill();
      c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(0,-R*.15,R*.14,0,Math.PI*2); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(0,-R*.85,R*.32,0,Math.PI*2); c.fill();
      c.beginPath(); c.moveTo(-R*.12,-R*.8); c.lineTo(0,-R*.45); c.lineTo(R*.12,-R*.8); c.fill();
      c.fillStyle = '#120d02'; c.fillRect(-R*.24,-R*.95,R*.48,R*.12);
      eye(-R*.12,-R*.89,3); eye(R*.12,-R*.89,3);
      break; }
    case 'eye': {
      for(let i=0;i<10;i++){
        const a = i/10*Math.PI*2 + t*.4; c.strokeStyle = shade(col,-.3); c.lineWidth = 5;
        c.beginPath(); c.moveTo(Math.cos(a)*R*.8, Math.sin(a)*R*.8);
        c.quadraticCurveTo(Math.cos(a+.4)*R*1.5, Math.sin(a+.4)*R*1.5+Math.sin(t*3+i)*12, Math.cos(a)*R*1.9, Math.sin(a)*R*1.9); c.stroke();
      }
      const rg = c.createRadialGradient(0,0,R*.2,0,0,R); rg.addColorStop(0,'#fff'); rg.addColorStop(.6,'#f3d7de'); rg.addColorStop(1, col);
      c.fillStyle = rg; c.beginPath(); c.arc(0,0,R,0,Math.PI*2); c.fill();
      const px = F.pdx*.15, irisCol = F.st==='tele'?'#ff2050':'#35e0cf';
      c.fillStyle = irisCol; c.shadowColor = irisCol; c.shadowBlur = 20; c.beginPath(); c.arc(px, R*.1, R*.45, 0, Math.PI*2); c.fill(); c.shadowBlur = 0;
      c.fillStyle = '#000'; c.beginPath(); c.ellipse(px, R*.1, R*.12, R*.35, 0, 0, Math.PI*2); c.fill();
      if(F.phase2){ c.fillStyle = '#ff2050'; c.beginPath(); c.ellipse(0,-R*.65,R*.25,R*.12,0,0,Math.PI*2); c.fill(); }
      break; }
  }
  c.restore();
}
function shade(hex, p){
  const n = parseInt(hex.slice(1),16); let r = n>>16, g = n>>8&255, b = n&255;
  const f = v=>Math.round(clamp(p<0 ? v*(1+p) : v+(255-v)*p, 0, 255));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

/* --- Kết thúc trận --- */
function endFight(win){
  if(F.ended) return; F.ended = true;
  setTimeout(()=>{ F.running = false; }, 50);
  const cfg = F.cfg, B = ENEMIES[F.key], loc = cfg.loc || S.patrol;
  if(F.ngaUsed) toast(`+${F.ngaUsed*5} Ngạ`, 'bad');
  if(!win){ S.lastFight = 'lost'; hud(); return setTimeout(()=>nav(cfg.lose||'ko'), 700); }
  if(B.xp) ch({xp:B.xp});
  if(cfg.threat) ch({threat:cfg.threat});
  const mercy = cfg.mercy===false ? false : (B.kind==='human' || B.kind==='beast');
  if(!mercy){ S.lastFight = 'win'; return setTimeout(()=>nav(cfg.win), 600); }
  const opts = B.kind==='human' ? [
    {t:'Tha cho hắn', sub:'Giao cho công an', cls:'light', r:'spare', fx:{nhan:4,danh:3}},
    {t:'Trừng phạt', sub:'Để hắn không bao giờ dám nữa', cls:'dark', r:'punish', fx:{ma:4,nhan:-2,danh:-4}},
  ] : [
    {t:'Giải thoát', sub:'Xé con chip, trả lại con người', cls:'light', r:'spare', fx:{nhan:5,danh:4}},
    {t:'Kết liễu', sub:'Nhanh, gọn', r:'kill', fx:{ma:3,nhan:-3,danh:-3}},
    {t:'Để Ngạ nuốt', sub:'Hồi máu, mạnh hơn — Ngạ +9', cls:'dark', r:'absorb', fx:{ma:9,hp:35,maxhp:4,xp:15}},
  ];
  setTimeout(()=>{
    const over = $('#fight-over');
    over.innerHTML = `<div class="panel"><h2>${B.n} gục ngã</h2><p>${B.kind==='human'?'Hắn nằm dưới chân bạn, run rẩy.':'Bên dưới lớp vỏ quái vật, có tiếng người đang thở.'}</p>
      <p style="color:#ff6b6b;font-style:italic">Ngạ: ${S.ma>=50?'Ăn đi. Ngươi xứng đáng.':'Ngươi biết ta muốn gì mà.'}</p></div>`;
    opts.forEach(o=>{
      const b = document.createElement('button'); b.className = 'btn '+(o.cls||'');
      b.textContent = o.t; const sm = document.createElement('small'); sm.textContent = o.sub; b.appendChild(sm);
      b.onclick = ()=>{
        if(b.dataset.u) return; b.dataset.u = 1;
        ch(o.fx); S.lastFight = o.r;
        if(o.r==='spare') S.spares++; else if(o.r==='kill') S.kills++; else if(o.r==='absorb') S.absorbs++;
        S.lastNight = {type: o.r==='punish'?'brutal':o.r, loc};
        over.innerHTML = ''; nav(cfg.win);
      };
      over.appendChild(b);
    });
  }, 900);
}

/* =========================================================
   KHỞI ĐỘNG
   ========================================================= */
function newGame(){ S = newState(); go('p1'); }
function toTitle(){
  if(F) F.running = false;
  const sv = load();
  $('#btn-continue').classList.toggle('hidden', !(sv && !sv.ended));
  show('title');
}
$('#btn-new').onclick = ()=>{
  const sv = load();
  if(sv && !sv.ended) modal('<h2>Bắt đầu lại?</h2><p>Hành trình hiện tại sẽ bị xóa.</p>', [{t:'Bắt đầu mới', cls:'primary', fn:newGame},{t:'Thôi'}]);
  else newGame();
};
$('#btn-continue').onclick = ()=>{
  S = load(); if(!S) return newGame();
  if(S.cur && SC[S.cur]) renderScene(S.cur, false); else toMap();
};
$('#btn-howto').onclick = ()=>modal(HOWTO);
document.querySelectorAll('#tabs button').forEach(b=>b.onclick = ()=>{
  sfx('ui');
  const t = b.dataset.tab;
  if(t==='map'){ renderMap(); show('map'); }
  else if(t==='self'){ renderSelf(); show('self'); }
  else if(t==='log'){ renderLog(); show('log'); }
  else modal('<h2>Tạm dừng</h2>', [
    {t:'Tiếp tục'},
    {t:'Cách chơi', fn:()=>modal(HOWTO)},
    {t:`Âm thanh: ${OPT.sound?'Bật':'Tắt'}`, fn:()=>{ OPT.sound=!OPT.sound; localStorage.setItem(OPT_KEY, JSON.stringify(OPT)); }},
    {t:`Rung: ${OPT.vib?'Bật':'Tắt'}`, fn:()=>{ OPT.vib=!OPT.vib; localStorage.setItem(OPT_KEY, JSON.stringify(OPT)); }},
    {t:'Về màn hình chính', fn:toTitle},
  ]);
});
window.addEventListener('resize', ()=>{ if(F && F.running) sizeCanvas(); });
document.addEventListener('contextmenu', e=>e.preventDefault());
toTitle();
