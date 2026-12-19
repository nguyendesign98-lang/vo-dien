'use strict';
const pick=a=>a[Math.floor(Math.random()*a.length)];
/* =========================================================
   VÔ DIỆN — NỘI DUNG CÂU CHUYỆN
   Dòng thoại: "Tên|nội dung". Tên đặc biệt: "Ngạ" (giọng đỏ),
   "An" (suy nghĩ). "#..." = tiêu đề, "!..." = ghi chú hệ thống.
   ========================================================= */

const LOCS = {
  home:   {n:'Phòng trọ',        s:'Bình Thạnh — nhà của An',       x:76, y:20, i:'⌂'},
  govap:  {n:'Gò Vấp',           s:'Chùa Pháp Vân & những con hẻm cũ', x:32, y:12, i:'☸'},
  bv:     {n:'Bệnh viện',        s:'Quận 5 — nơi Má nằm',            x:22, y:36, i:'✚'},
  q1:     {n:'Quận 1',           s:'Phố đi bộ & quán cóc của Tuấn',  x:56, y:42, i:'☕'},
  cholon: {n:'Chợ Lớn',          s:'Hẻm đèn lồng, bánh mì Bà Tư',    x:16, y:64, i:'🏮'},
  cang:   {n:'Cảng Khánh Hội',   s:'Quận 4 — container & bóng tối',  x:50, y:76, i:'⚓'},
  tt:     {n:'Tháp Hưng Thịnh',  s:'Thủ Thiêm — 88 tầng kính',       x:86, y:58, i:'◈'},
};

const ENEMIES = {
  thug:   {n:'Côn đồ',             hp:45,  atk:8,  spd:.9,  kind:'human', col:'#a89a80', shape:'human', guard:.12, combo:.1,  xp:15},
  thug2:  {n:'Đàn em Hải Thẹo',    hp:60,  atk:10, spd:1,   kind:'human', col:'#c9b48a', shape:'human', guard:.18, combo:.2,  xp:20},
  haitheo:{n:'Hải Thẹo',           hp:120, atk:14, spd:1,   kind:'human', col:'#d0a050', shape:'brute', guard:.25, combo:.3,  xp:45},
  ret:    {n:'Dị Thể Rết',         hp:85,  atk:11, spd:1.25,kind:'beast', col:'#8ee23b', shape:'centipede', guard:.05, combo:.35, xp:30},
  doi:    {n:'Dị Thể Dơi',         hp:80,  atk:12, spd:1.5, kind:'beast', col:'#b15cff', shape:'bat',  guard:.05, combo:.4,  xp:32},
  trau:   {n:'Dị Thể Trâu Sắt',    hp:150, atk:17, spd:.8,  kind:'beast', col:'#ff8a3b', shape:'brute',guard:.3,  combo:.15, xp:50},
  guard:  {n:'Vệ binh Hưng Thịnh', hp:80,  atk:11, spd:1.1, kind:'human', col:'#4b8df0', shape:'armor',guard:.3,  combo:.25, xp:30},
  kimo:   {n:'Kim Ô',              hp:180, atk:14, spd:1.4, kind:'rider', col:'#f0c23a', shape:'rider',guard:.3,  combo:.45, xp:80},
  boss:   {n:'Thiên Nhãn Vương',   hp:330, atk:19, spd:1.15,kind:'boss',  col:'#ff3b7a', shape:'eye',  guard:.15, combo:.4,  xp:0, phase2:true},
};

/* ---------- Hành động trên bản đồ ----------
   phase: 'day' (sáng/chiều) | 'night' | 'any'
   main: true => đánh dấu ★ (cốt truyện). once => chỉ một lần. */
const ACTIONS = [
  // Toàn thành phố
  {id:'grab', loc:'*', phase:'day', label:'Chạy xe ôm công nghệ', sub:'Kiếm tiền · gặp đủ loại người', go:()=>pickGrab()},

  // Phòng trọ
  {id:'h_sleep',  loc:'home', phase:'day', label:'Ngủ một giấc', sub:'Hồi phục máu', go:'h_sleep'},
  {id:'h_reflect',loc:'home', phase:'day', label:'Ngồi một mình với Ngạ', sub:'Đối thoại với bản ngã', go:'h_reflect',
     main:S=>(S.flags.refl||0)<3 || (S.hieu>=3 && !S.purpose)},
  {id:'h_stay',   loc:'home', phase:'night', label:'Ở nhà đêm nay', sub:'Không hóa thân · hồi máu · thành phố tự lo', go:'h_stay'},
  {id:'h_remove', loc:'home', phase:'any', label:'Tháo chiếc đai ra', sub:'Từ bỏ tất cả', cls:'dark', if:S=>S.day>=3, go:'h_remove'},

  // Quận 1
  {id:'q1_tuan', loc:'q1', phase:'day', label:'Cà phê với Tuấn', sub:'Bạn thân từ hồi trung học', go:'q1_tuan',
     main:S=>!S.flags.metLinh || (S.day>=4 && !S.flags.tuanDebt)},
  {id:'q1_linh', loc:'q1', phase:'day', label:'Gặp Linh', sub:'Nhà báo tự do', if:S=>S.flags.metLinh, go:'q1_linh',
     main:S=>!S.flags.linh1 || (S.hieu>=2 && !S.flags.thuAddr)},
  {id:'q1_theo', loc:'q1', phase:'night', label:'Đến sòng bạc của Hải Thẹo', sub:'Món nợ của Tuấn', main:true,
     if:S=>S.flags.tuanDebt && !S.flags.debtDone, go:'q1_theo'},
  {id:'m8', loc:'q1', phase:'night', label:'Sân thượng — Kim Ô hẹn gặp', sub:'Ánh sáng và bóng tối', main:true, once:true,
     if:S=>S.flags.metKimo && S.hieu>=3, go:'m8'},

  // Bệnh viện
  {id:'bv_mom', loc:'bv', phase:'day', label:'Thăm Má', sub:'Viện phí: 250k / 3 ngày', go:'bv_mom',
     main:S=>S.momPaid<=S.day || (S.day>=4 && !S.flags.offer)},

  // Chợ Lớn
  {id:'cl_batu', loc:'cholon', phase:'day', label:'Ăn bánh mì Bà Tư', sub:'20k · hồi chút sức', go:'cl_batu', main:S=>!S.flags.binMet},
  {id:'cl_bin', loc:'cholon', phase:'day', label:'Tìm thằng nhóc Bin', sub:'Ở hẻm sau chợ', main:true, once:true,
     if:S=>S.flags.binMet, go:'cl_bin'},
  {id:'m2', loc:'cholon', phase:'night', label:'Điều tra vụ mất tích', sub:'Theo bản đồ của Linh', main:true, once:true,
     if:S=>S.flags.linh1, go:'m2'},

  // Cảng
  {id:'cg_work', loc:'cang', phase:'day', label:'Bốc vác ở cảng', sub:'+180k · mất máu', go:'cg_work'},
  {id:'m4', loc:'cang', phase:'night', label:'Những container không số hiệu', sub:'Có tiếng người bên trong', main:true, once:true,
     if:S=>S.hieu>=1 || S.flags.cangHint, go:'m4'},

  // Gò Vấp
  {id:'gv_chua', loc:'govap', phase:'day', label:'Lên chùa gặp thầy Tâm', sub:'Làm dịu cơn đói trong lòng', go:'gv_chua',
     main:S=>(S.flags.monk||0)<3 && S.ma>=25},
  {id:'gv_thu', loc:'govap', phase:'day', label:'Nhà cũ của bác sĩ Thu', sub:'Địa chỉ Linh đưa', main:true, once:true,
     if:S=>S.flags.thuAddr, go:'gv_thu'},

  // Thủ Thiêm
  {id:'tt_clinic', loc:'tt', phase:'day', label:'Phòng khám Thiên Nhãn', sub:'Khám sức khỏe miễn phí', main:true, once:true, go:'tt_clinic'},
  {id:'tt_final', loc:'tt', phase:'night', label:'Đột nhập Tháp Hưng Thịnh', sub:'Không còn đường lui', cls:'dark', main:true,
     if:S=>S.hieu>=5, go:'f1'},
];

/* Tuần tra đêm: chọn ngẫu nhiên theo trọng số */
const NIGHT = [
  {s:'n_rob',   loc:'*', w:3},
  {s:'n_beast', loc:'*', w:S=>2+S.threat/25},
  {s:'n_fire',  loc:['q1','cholon','home','bv'], w:1.4},
  {s:'n_quiet', loc:'*', w:1},
  {s:'n_gang',  loc:['cholon','cang','q1'], w:2},
  {s:'n_kimo',  loc:['q1','tt','cang','bv'], w:2, if:S=>S.flags.metKimo && !S.flags.kimoStaged},
  {s:'n_brute', loc:'*', w:1.2, if:S=>S.threat>=40},
  {s:'n_child', loc:['govap','home','bv'], w:1, if:S=>!S.seen.n_child},
];

const GRABS = ['g_student','g_oldman','g_biz','g_fear','g_tourist','g_employee','g_kid','g_monk','g_girl'];

/* =========================================================
   CẢNH
   ========================================================= */
const SC = {};

/* ---------------- MỞ ĐẦU ---------------- */
SC.p1 = {bg:'rain', t:[
  '#Sài Gòn · 23:47 · Mưa',
  'Nguyễn Văn An, 24 tuổi. Shipper. Ba năm chạy xe, bốn trăm nghìn mỗi ngày nếu may, Má nằm viện, phòng trọ dột ba chỗ.',
  'Đơn cuối cùng trong ngày hiện lên màn hình: một hộp cơm tấm, giao tới công trường Thủ Thiêm. Ghi chú của khách chỉ có một chữ:',
  '!“CỨU”',
  'An|Chắc giỡn. Mà giỡn thì cũng đã trả tiền rồi.',
  'Cổng công trường mở toang. Đèn công trình chớp tắt. Bên trong có tiếng gì đó như ai đang nhai xương.',
], c:[
  {t:'Bước vào trong', go:'p2'},
  {t:'Gọi điện cho khách trước', go:'p1b'},
]};
SC.p1b = {bg:'rain', t:[
  'Chuông reo. Rất gần. Ngay sau đống thép kia.',
  'Rồi tiếng chuông tắt giữa chừng — kèm theo một tiếng thét.',
  'An|Chạy đi. Không phải việc của mình. Không phải việc của mình…',
  'Chân anh lại bước về phía tiếng thét.',
], c:[{t:'Bước vào trong', go:'p2'}]};
SC.p2 = {bg:'red', t:[
  'Một người phụ nữ mặc áo blouse trắng ngồi tựa vào cột bê tông, máu loang khắp vạt áo. Ôm chặt trong lòng là một hộp kim loại.',
  'Cách đó vài mét, một sinh vật dài như con rết khổng lồ đang cúi xuống xác người bảo vệ. Sau gáy nó, một con chip nhấp nháy ánh xanh.',
  'Người phụ nữ nhìn thấy An. Ánh mắt chị không cầu xin. Nó tính toán.',
], c:[
  {t:'Lao tới kéo chị ấy chạy', fx:S=>{ch({nhan:3});}, go:'p3'},
  {t:'Đứng chết trân', fx:S=>{ch({ma:2});}, go:'p3'},
]};
SC.p3 = {bg:'red', t:[
  'Chị bật nắp hộp, ném thứ bên trong về phía An. Một chiếc đai kim loại đen, khóa giữa khắc hình một cái miệng đang há.',
  'Nó không rơi xuống đất. Nó bay tới — và tự quấn lấy eo anh. Lạnh như nước đá. Rồi nóng như than.',
  'Bác sĩ|Cậu… không cần là người tốt. Chỉ cần đừng để nó ăn mất cậu.',
  'Ngạ|Ahh… Cuối cùng. Một thân xác. Đói quá, đói quá lâu rồi…',
  'Con rết quay đầu lại. Hàng trăm cái chân gõ xuống nền xi măng như mưa đá.',
], c:[
  {t:'“HÓA THÂN!”', cls:'main', go:'p4'},
  {t:'“Không… Không!”', go:'p4b'},
]};
SC.p4b = {bg:'red', t:[
  'Cơ thể anh không hỏi ý anh.',
  'Ngạ|Ngươi tưởng ngươi có quyền chọn à? Đêm nay thì chưa.',
], c:[{t:'…', go:'p4'}]};
SC.p4 = {bg:'red', on:S=>{log('Đêm đầu tiên. Chiếc đai Ngạ chọn tôi — hay tôi bị nó chọn.');}, t:[
  'Khóa đai mở miệng. Bóng tối tràn ra như mực đổ vào nước, phủ lên da thịt, cứng lại thành giáp.',
  'Mặt nạ không có miệng, không có mũi. Chỉ hai khe mắt đỏ. Một dải khăn rằn đỏ đen quấn quanh cổ, bay ngược chiều gió.',
  'Anh thấy mọi thứ chậm lại. Anh nghe được nhịp tim con quái vật.',
  '!HƯỚNG DẪN CHIẾN ĐẤU — sẽ hiện ngay sau đây.',
], c:[{t:'Chiến đấu', cls:'main', fight:{e:'ret', hpMul:.7, noScale:true, win:'p5', lose:'p_lose', tag:'prologue'}}]};
SC.p_lose = {bg:'red', t:[
  'Anh ngã xuống. Rồi Ngạ đứng dậy thay anh.',
  'Khi An tỉnh lại, con rết đã nằm bất động. Anh không nhớ mình đã làm gì. Tay anh — tay bộ giáp — dính đầy thứ dịch xanh.',
  'Ngạ|Lần sau, để ta làm từ đầu.',
], c:[{t:'Tiếp', fx:S=>ch({ma:8}), go:'p5'}]};
SC.p5 = {bg:'rain', t:S=>[
  S.lastFight==='spare' ? 'Bên dưới lớp vỏ rết là một người đàn ông gầy gò, mặc đồng phục công nhân. Anh ta thở. Con chip sau gáy đã tắt.' :
  S.lastFight==='absorb' ? 'Ngạ nuốt trọn con quái vật. Một luồng ấm nóng chạy dọc sống lưng An — ngon, và anh ghét việc mình thấy nó ngon.' :
  'Con quái vật tan ra thành thứ dịch đen. Bên dưới chỉ còn lại một tấm thẻ công nhân ướt nhẹp.',
  'Người phụ nữ đã tắt thở. Trên bảng tên: “TS. Trần Minh Thu — Tập đoàn Hưng Thịnh”.',
  'Xa xa, còi cảnh sát. Ánh đèn pha chiếu vào vũng nước, và An thấy mình trong đó: một gương mặt không có mặt.',
  'An|Mình là cái gì vậy?',
  'Ngạ|Ngươi là bữa ăn của ta. Hoặc là răng của ta. Tùy ngươi.',
], c:[{t:'Chạy khỏi đó', fx:S=>{S.lastNight={type:'first',loc:'tt'};}, go:'>next'}]};

/* ---------------- BUỔI SÁNG ---------------- */
SC.morning = {bg:'day', t:S=>{
  const L=[`#Ngày ${S.day} · Sáng`];
  if(S.day===2){
    L.push('An tỉnh dậy trên sàn phòng trọ, người còn ướt. Chiếc đai đã biến mất — chỉ còn một vết bớt đen chạy vòng quanh eo, ấm như có mạch đập.');
    L.push('Điện thoại có 3 cuộc gọi nhỡ từ bệnh viện. Tin nhắn chủ trọ: “Tiền phòng tháng này?”');
  }
  L.push('📰 '+headline(S));
  if(S.momHp<35) L.push('Bệnh viện nhắn: “Tình trạng bà Lê Thị Hoa xấu đi. Đề nghị người nhà vào gấp.”');
  else if(S.momPaid<=S.day) L.push('Viện phí của Má đã đến hạn.');
  if(S.ma>=70) L.push('Ngạ|Ngươi nghe thấy không? Cả thành phố đang thở. Ta đói.');
  else if(S.ma>=45) L.push('Ngạ|Đêm qua ngươi ngủ ngon chứ? Ta thì không.');
  if(S.threat>=75) L.push('!Thành phố đang trượt vào hỗn loạn. Đường phố vắng hoe sau 8 giờ tối.');
  if(S.day===2) L.push('!Gợi ý: Chạm vào một địa điểm trên bản đồ. Mỗi ngày có Sáng, Chiều và Đêm. Ban ngày bạn là An. Ban đêm — bạn chọn.');
  return L;
}, c:[{t:'Bắt đầu ngày mới', go:'>map'}]};

function headline(S){
  const n=S.lastNight||{type:'none'}; const where=n.loc&&LOCS[n.loc]?LOCS[n.loc].n:'thành phố';
  const fear=S.danh<=-30, love=S.danh>=30;
  switch(n.type){
    case 'first': return '“Hiện trường đẫm máu ở công trường Thủ Thiêm. Nhân chứng thấy một bóng người mặc giáp đen.”';
    case 'spare': return love?`“Vô Diện lại cứu người ở ${where}. Dân mạng: ‘Anh hùng thật sự không cần lộ mặt’.”`
                       :fear?`“Kẻ đeo mặt nạ xuất hiện ở ${where}. Nạn nhân: ‘Nó tha cho tôi… nhưng tôi vẫn run’.”`
                       :`“Bóng đen bí ẩn ở ${where}: kẻ cứu người hay tội phạm?”`;
    case 'kill': return fear?`“TÀN SÁT ở ${where}. Cảnh sát treo thưởng cho thông tin về ‘Quỷ Không Mặt’.”`
                       :`“Hiện trường kinh hoàng ở ${where}. Kẻ đeo mặt nạ không để lại người sống.”`;
    case 'brutal': return `“Côn đồ ở ${where} nhập viện với tứ chi gãy nát. Nạn nhân run rẩy: ‘Cái mặt nạ… không có mặt’.”`;
    case 'absorb': return `“Thi thể biến mất không dấu vết ở ${where}. Nhân chứng: ‘Nó… ăn’.”`;
    case 'rescue': return `“Cháy lớn ở ${where}: một người lạ mặc giáp đen bế trẻ em ra khỏi biển lửa.”`;
    case 'lost': return `“Kẻ áo đen bị đánh gục ở ${where}? Hắn biến mất trước khi cảnh sát tới.”`;
    case 'kimo': return '“KIM Ô — người hùng của Hưng Thịnh — lại cứu thành phố! Cổ phiếu HTG tăng 6%.”';
    case 'none': default: return pick([
      '“Hưng Thịnh: chương trình chip sức khỏe Thiên Nhãn miễn phí cho 100.000 người dân.”',
      '“Thêm 3 người mất tích ở Chợ Lớn. Công an: chưa có manh mối.”',
      '“Giá xăng tăng lần thứ tư trong năm. Tài xế công nghệ than trời.”',
      '“Kim Ô ký hợp đồng quảng cáo nước tăng lực. Fan xếp hàng xin chữ ký.”',
    ]);
  }
}

/* ---------------- PHÒNG TRỌ ---------------- */
SC.h_sleep = {bg:'night', on:S=>ch({hp:45}), t:[
  'An kéo tấm rèm rách, nằm vật xuống. Quạt trần kêu cót két.',
  'Trong mơ, anh thấy mình đứng trước gương. Trong gương không có ai.',
], c:[{t:'Thức dậy', go:'>next'}]};

SC.h_stay = {bg:'night', on:S=>{ch({hp:35,threat:4}); S.lastNight={type:'none'};}, t:S=>[
  'Đêm nay An không hóa thân. Anh nằm nghe tiếng còi xe cứu thương vọng từ xa, đếm từng cái.',
  S.ma>=40 ? 'Ngạ|Hèn. Ngoài kia có đồ ăn, có kẻ cần bị trừng phạt, còn ngươi nằm đây đếm còi xe.' :
             'Ngạ|Ngươi nghĩ ngươi được nghỉ sao? Thành phố không nghỉ.',
  'An|Tao cũng là người. Người thì phải ngủ.',
  'Ngạ|Ngươi vẫn tin mình là người à. Dễ thương thật.',
], c:[{t:'Ngủ', go:'>next'}]};

SC.h_remove = {bg:'red', t:S=>[
  'An đứng trước gương, bấu móng tay vào vết bớt quanh eo. Chiếc đai hiện ra, rỉ máu nơi nó bám vào da.',
  'Ngạ|Ngươi tháo ta ra thì sao? Quay về chạy xe? Quay về làm cái bóng không ai nhớ tên?',
  'Ngạ|Bọn Hưng Thịnh vẫn ở đó. Những kẻ mất tích vẫn mất tích. Chỉ là ngươi sẽ không phải nhìn thấy nữa.',
  'An|…',
  '!Đây là một kết thúc. Bạn chắc chứ?',
], c:[
  {t:'Giật mạnh. Tháo nó ra.', cls:'dark', go:'end_buong'},
  {t:'Không. Chưa phải lúc.', go:'>map'},
]};

SC.h_reflect = {bg:'night', t:S=>{
  const r=S.flags.refl||0;
  if(r===0) return [
    'An ngồi trên mái tôn, bên dưới là con hẻm Bình Thạnh vẫn còn quán nhậu sáng đèn.',
    'An|Tại sao lại là tao?',
    'Ngạ|Vì ngươi đang đói. Ta ngửi thấy từ xa ba cây số.',
    'An|Tao đâu có đói. Tao chỉ… mệt.',
    'Ngạ|Ngươi bỏ đại học năm hai để nuôi mẹ. Ba ngươi bỏ đi năm ngươi mười tuổi. Ngày nào ngươi cũng giao đồ ăn cho người khác ăn. Ngươi đói lắm, An. Đói được nhìn thấy.',
    'An không trả lời. Anh không chắc mình ghét Ngạ vì nó sai, hay vì nó đúng.',
  ];
  if(r===1) return [
    'Mưa. An nhìn bàn tay mình, nhớ lại một chuyện cũ.',
    'An|Năm lớp 9, có thằng chửi Má tao là “con mẹ bị chồng bỏ”. Tao đánh nó gãy mũi. Tao không dừng được.',
    'Ngạ|Ta nhớ chứ. Ta ở đó mà. Ta luôn ở đó.',
    'An|Mày nói láo. Mày mới tới ba hôm.',
    'Ngạ|Cái đai chỉ là cái cửa, ngốc ạ. Ta là thứ đã ngồi sau cửa từ trước.',
  ];
  if(r===2) return [
    'An nhìn tấm ảnh thẻ shipper của mình. Không ai nhớ mặt shipper. Người ta chỉ nhớ đồ ăn tới trễ.',
    'An|Buồn cười thật. Lúc tao có mặt, không ai thấy. Lúc tao đeo mặt nạ, cả thành phố nói về tao.',
    'Ngạ|Vậy thì cái nào mới là mặt thật của ngươi?',
    'An|…',
  ];
  if(r===3 && S.hieu>=3 && !S.purpose) return [
    'Đêm thứ '+S.day+'. An đã thấy đủ: những container chở người, những con chip sau gáy, nụ cười của Kim Ô trên màn hình.',
    'Ngạ|Ta hỏi một lần thôi. Ngươi đánh nhau mỗi đêm — vì cái gì?',
  ];
  if(r===3) return [
    'An ngồi lặng. Có những câu hỏi chưa có câu trả lời, vì anh chưa thấy đủ.',
    '!(Thu thập thêm manh mối để mở cuộc đối thoại tiếp theo.)',
  ];
  return reflectLate(S);
}, c:S=>{
  const r=S.flags.refl||0;
  if(r===0) return [
    {t:'“Tao sẽ không để mày điều khiển tao.”', fx:S=>{ch({nhan:3}); addShard('ole');}, go:'h_reflect_end'},
    {t:'“Ừ. Có lẽ tao đói thật.”', fx:S=>{ch({ma:4}); addShard('ole');}, go:'h_reflect_end'},
  ];
  if(r===1) return [
    {t:'“Tao không phải thằng đó nữa.”', fx:S=>{ch({nhan:4}); addShard('gian');}, go:'h_reflect_end'},
    {t:'“Có lẽ cơn giận đó mới là tao thật.”', fx:S=>{ch({ma:5}); addShard('gian');}, go:'h_reflect_end'},
  ];
  if(r===2) return [
    {t:'“Cả hai. Hoặc chẳng cái nào.”', fx:S=>{ch({nhan:2,ma:-2}); addShard('mat');}, go:'h_reflect_end'},
    {t:'“Cái mặt nạ. Ít nhất nó được nhìn thấy.”', fx:S=>{ch({ma:4,danh:0}); addShard('mat');}, go:'h_reflect_end'},
  ];
  if(r===3 && S.hieu>=3 && !S.purpose) return [
    {t:'“Vì Má.”', sub:'Người hùng của một người', fx:S=>setPurpose('ma'), go:'h_reflect_end'},
    {t:'“Vì những người không ai nhìn thấy.”', sub:'Như mình đã từng', fx:S=>setPurpose('city'), go:'h_reflect_end'},
    {t:'“Vì tao muốn biết tao là ai.”', sub:'Hành trình của bản ngã', fx:S=>setPurpose('self'), go:'h_reflect_end'},
    {t:'“Vì sức mạnh này là của tao.”', sub:'Không xin lỗi ai cả', cls:'dark', fx:S=>setPurpose('power'), go:'h_reflect_end'},
  ];
  if(r===3) return [{t:'Đứng dậy', go:'>next'}];
  return [{t:'Đứng dậy', fx:S=>ch({nhan:S.nhan<S.ma?2:0, ma:S.ma>S.nhan?-2:0}), go:'>next'}];
}};
SC.h_reflect_end = {bg:'night', on:S=>{S.flags.refl=(S.flags.refl||0)+1;}, t:S=>[
  'Gió từ sông Sài Gòn thổi qua, mang mùi bùn và mùi khói xe.',
  S.purpose && (S.flags.refl===4) ? ('An|'+PURPOSE[S.purpose].line) : 'Ngạ|Ngươi sẽ hiểu thôi. Sớm hơn ngươi muốn.',
], c:[{t:'Tiếp', go:'>next'}]};

function reflectLate(S){
  const L=['An ngồi một mình. Thành phố lấp lánh như không có chuyện gì xảy ra.'];
  if(S.ma>S.nhan+20) L.push('Ngạ|Ngươi càng ngày càng giống ta. Ngươi có thấy nhẹ nhõm không?','An|Tao thấy… nhẹ. Đó mới là thứ làm tao sợ.');
  else if(S.nhan>S.ma+30) L.push('Ngạ|Ngươi cứ tha, cứ cứu. Rồi họ vẫn gọi ngươi là quái vật.','An|Kệ họ. Tao không làm để được gọi tên.');
  else L.push('Ngạ|Một nửa ngươi muốn làm thánh. Một nửa muốn làm vua. Ngươi định cãi nhau với chính mình tới bao giờ?','An|Tới khi nào tao tìm ra cái thứ ba.');
  if(S.purpose) L.push('An|'+PURPOSE[S.purpose].line);
  return L;
}

const PURPOSE = {
  ma:   {n:'Vì Má',                    line:'Tao làm vì Má. Ít nhất có một người trên đời này tao không được phép làm thất vọng.'},
  city: {n:'Vì những người vô hình',   line:'Tao làm vì những người như tao — những người thành phố này đi ngang qua mà không thấy.'},
  self: {n:'Để biết mình là ai',      line:'Tao làm vì tao cần biết: bỏ mặt nạ ra, còn lại cái gì.'},
  power:{n:'Vì sức mạnh là của mình',  line:'Tao làm vì tao có thể. Lần đầu tiên trong đời, tao có thể.'},
};
function setPurpose(p){ S.purpose=p; log('Tôi đã chọn lý do để tiếp tục: '+PURPOSE[p].n+'.'); toast('Mục đích: '+PURPOSE[p].n,'gold'); if(p==='power') ch({ma:6}); else ch({nhan:4}); }

const SHARDS = {
  ole:  {n:'Kẻ ở lại', d:'Ba bỏ đi. Mình ở lại. Mình chưa bao giờ hỏi mình có muốn ở lại không.'},
  gian: {n:'Cơn giận được giấu kỹ', d:'Ngạ không đến từ cái đai. Nó đến từ năm lớp 9, từ cái mũi gãy, từ bàn tay không dừng được.'},
  mat:  {n:'Gương mặt không ai thấy', d:'Shipper thì vô hình. Vô Diện thì cả thành phố nói tới. Cái nào là mình?'},
  vongai:{n:'Vô ngã', d:'Thầy Tâm: “Con đi tìm cái tôi như người đi tìm cái bóng. Càng đuổi, nó càng chạy.”', light:true},
  tubi: {n:'Từ bi không phải yếu đuối', d:'Tha cho một kẻ đáng chết cần nhiều sức mạnh hơn là giết hắn.', light:true},
  trachnhiem:{n:'Trách nhiệm', d:'Không ai giao việc này cho mình. Vì vậy mà nó là của mình.', light:true},
  thu:  {n:'Lời của bác sĩ Thu', d:'“Ngạ không phải con quái vật bị nhốt trong đai. Nó là cơn đói của chính người đeo.”'},
  kimo: {n:'Hai mặt của mặt trời', d:'Kim Ô được cả thành phố yêu, nhưng anh ta cũng đeo một chiếc vòng cổ. Ánh sáng cũng có thể là xiềng xích.'},
  bin:  {n:'Đứa trẻ trong hẻm', d:'Bin trộm ví mình. Năm mười tuổi, mình cũng đã từng muốn trộm một thứ gì đó: một người cha.'},
};
function addShard(id){ if(!S.shards.includes(id)){ S.shards.push(id); toast('Mảnh ghép bản ngã: '+SHARDS[id].n,'gold'); } }

/* ---------------- QUẬN 1: TUẤN & LINH ---------------- */
SC.q1_tuan = {bg:'day', t:S=>{
  if(!S.flags.metLinh) return [
    'Quán cóc của Tuấn nằm dưới gốc me, sáu cái ghế nhựa và một cái TV cũ treo trên cột điện.',
    'Tuấn|Ê An! Coi nè, coi nè. Tin nóng!',
    'Trên TV: đoạn clip mờ nhòe quay bằng điện thoại. Một bóng đen mặc giáp, khăn đỏ bay phần phật, đang vật lộn với thứ gì đó trong công trường.',
    'Tuấn|Người ta kêu nó là “Vô Diện”. Có đứa nói nó giết người, có đứa nói nó cứu người. Tao thì tao chỉ tin Kim Ô thôi. Kim Ô là chính chủ, có tập đoàn đứng sau đàng hoàng.',
    'Một cô gái ngồi bàn bên gõ laptop, ngẩng lên.',
    'Linh|Tập đoàn đứng sau thì càng phải nghi chứ, anh Tuấn.',
    'Tuấn|À, An, đây là Linh, khách quen. Nhà báo… tự do. Tức là thất nghiệp.',
    'Linh|Tức là không ai bịt miệng được. Chào anh shipper.',
    'Cô nhìn An lâu hơn mức cần thiết. Nhìn vết trầy trên tay anh.',
  ];
  if(S.day>=4 && !S.flags.tuanDebt) return [
    'Tuấn có một vết bầm tím dưới mắt. Anh cười, nhưng nụ cười rách một bên.',
    'An|Ai đánh mày?',
    'Tuấn|Té xe.',
    'An|Té xe mà in dấu nhẫn trên mặt?',
    'Tuấn im một lúc lâu.',
    'Tuấn|Tao mượn Hải Thẹo một triệu rưỡi để sửa quán. Giờ nó đòi lãi lên gấp ba. Tụi nó nói tuần sau không có tiền thì đốt quán.',
    'Tuấn|Đừng nói với ai nghe. Tao tự lo được.',
  ];
  if(S.flags.tuanDebt && !S.flags.debtDone) return [
    'Tuấn lau ly, mắt cứ liếc ra đầu hẻm.',
    'Tuấn|Hôm qua tụi nó lại tới. Đập cái TV rồi.',
    `!Món nợ: 1.500k. Bạn đang có ${fmt(S.money)}.`,
  ];
  if(S.flags.debtDone && !S.flags.debtTalk) return S.flags.debtByFist ? [
    'Tuấn|An! Mày tin không? Hải Thẹo tự nhiên xóa nợ cho tao! Nghe nói đêm đó cái thằng Vô Diện tới sòng của nó…',
    'Tuấn hạ giọng.',
    'Tuấn|…nghe nói nó đánh dữ lắm. Tao mừng, mà tao cũng sợ. Mày nói coi, thằng đó là người tốt hay người xấu?',
  ] : [
    'Tuấn|Tao chưa cảm ơn mày đàng hoàng. Một triệu rưỡi đó… mày lấy đâu ra vậy?',
    'An|Chạy xe.',
    'Tuấn|Mày chạy xe kiểu gì mà mắt thâm như gấu trúc vậy? Thôi, ly này tao bao. Ly nào cũng tao bao.',
  ];
  return pick([
    ['Tuấn|Nay vắng khách. Người ta sợ ra đường ban đêm, ban ngày cũng lười luôn.', 'Tuấn|Ê, mày có nghĩ cái thằng Vô Diện đó… nó có gia đình không? Có ai chờ nó về không?'],
    ['Tuấn mở nhạc Trịnh. Hai thằng ngồi im nghe hết một bài.', 'Tuấn|Hồi đó tụi mình định học xong rồi mở tiệm sửa xe chung, nhớ không?', 'An|Nhớ.'],
    ['Tuấn|Kim Ô lên TV quảng cáo chip Thiên Nhãn kìa. “Gắn chip, sống khỏe, sống an toàn”. Tao cũng tính đi gắn.', 'An|Đừng.', 'Tuấn|Sao vậy?', 'An không trả lời được mà không lộ mình.'],
  ]);
}, c:S=>{
  if(!S.flags.metLinh) return [{t:'Chào Linh', fx:S=>{S.flags.metLinh=1; ch({linh:5});}, go:'>next'}];
  if(S.day>=4 && !S.flags.tuanDebt) return [
    {t:'“Để tao lo.”', fx:S=>{S.flags.tuanDebt=1; ch({tuan:5}); log('Tuấn nợ Hải Thẹo 1,5 triệu. Tôi hứa sẽ lo.');}, go:'>next'},
    {t:'“Ừ… mày tự lo đi.”', fx:S=>{S.flags.tuanDebt=1; ch({tuan:-5});}, go:'>next'},
  ];
  if(S.flags.tuanDebt && !S.flags.debtDone) return [
    {t:'Đưa Tuấn 1.500k', sub:'Cách của một người bình thường', if:S=>S.money>=1500, cls:'light',
      fx:S=>{ch({money:-1500,tuan:25,nhan:6}); S.flags.debtDone=1; log('Tôi trả nợ cho Tuấn bằng tiền chạy xe. Không cần mặt nạ.');}, go:'>next'},
    {t:'“Tao sẽ nghĩ cách.”', sub:'Ban đêm, sòng bạc của Hải Thẹo ở Quận 1', go:'>next'},
  ];
  if(S.flags.debtDone && !S.flags.debtTalk) return S.flags.debtByFist ? [
    {t:'“Người tốt thì không làm người ta sợ.”', fx:S=>{S.flags.debtTalk=1; ch({nhan:3});}, go:'>next'},
    {t:'“Người xấu mà làm được việc tốt thì sao?”', fx:S=>{S.flags.debtTalk=1; ch({tuan:3});}, go:'>next'},
  ] : [{t:'Cụng ly', fx:S=>{S.flags.debtTalk=1; ch({hp:10});}, go:'>next'}];
  return [{t:'Uống hết ly cà phê', fx:S=>ch({hp:10,tuan:2}), go:'>next'}];
}};

SC.q1_linh = {bg:'day', t:S=>{
  if(!S.flags.linh1) return [
    'Linh trải ra bàn một tấm bản đồ đầy kim ghim đỏ.',
    'Linh|47 người mất tích trong ba tháng. Phần lớn ở Chợ Lớn và quanh cảng Khánh Hội. Phần lớn là người nghèo, người vô gia cư, dân nhập cư.',
    'Linh|Không ai báo án, vì không ai nhớ tới họ. Nhưng có một điểm chung: tất cả đều từng đi “khám sức khỏe miễn phí” của Hưng Thịnh.',
    'Cô nhìn An.',
    'Linh|Anh chạy xe khắp thành phố. Nếu anh thấy gì lạ — ở Chợ Lớn, ban đêm — nhắn em.',
  ];
  if(S.hieu>=2 && !S.flags.thuAddr) return [
    'Linh|Em tìm ra người phụ nữ chết ở Thủ Thiêm đêm đó. Tiến sĩ Trần Minh Thu, trưởng dự án “Khóa Ngạ” của Hưng Thịnh. Dự án bị hủy hai năm trước.',
    'Linh|Nhà cũ của bà ấy ở Gò Vấp. Bị niêm phong nhưng chưa ai dọn.',
    'Cô đẩy tờ giấy ghi địa chỉ qua bàn. Rồi không rút tay lại.',
    'Linh|Anh An. Em hỏi thẳng nhé. Đêm đó, ở công trường, người mặc giáp đen là anh, đúng không?',
  ];
  return pick([
    ['Linh|Bài báo về container ở cảng của em bị gỡ sau 40 phút. Ba tờ báo từ chối đăng. Hưng Thịnh mua quảng cáo ở cả ba.', 'Linh|Nhưng em có bản lưu. Em luôn có bản lưu.'],
    ['Linh|Anh biết vì sao em làm báo tự do không? Vì ba em làm báo cả đời, viết đúng thứ người ta muốn đọc. Em thì muốn viết thứ người ta cần biết.', 'Linh|Nghe như anh hùng nhỉ. Thật ra chỉ là cứng đầu.'],
    ['Linh mở cho An xem bình luận dưới clip về Vô Diện. Một nửa chửi, một nửa thả tim.', 'Linh|Người ta không ghét anh ta. Người ta ghét việc không biết anh ta là ai. Không có mặt thì không phán xét được.'],
  ]);
}, c:S=>{
  if(!S.flags.linh1) return [{t:'“Tôi sẽ để ý.”', fx:S=>{S.flags.linh1=1; S.flags.cangHint=1; ch({linh:10}); log('Linh nói về 47 người mất tích. Chợ Lớn. Cảng. Và Hưng Thịnh.');}, go:'>next'}];
  if(S.hieu>=2 && !S.flags.thuAddr) return [
    {t:'“Ừ. Là tôi.”', cls:'light', fx:S=>{S.flags.thuAddr=1; S.flags.linhKnows=1; ch({linh:25,nhan:3}); log('Tôi đã nói thật với Linh. Lần đầu tiên có người biết.');}, go:'q1_linh_truth'},
    {t:'“Cô đọc truyện tranh nhiều quá.”', fx:S=>{S.flags.thuAddr=1; ch({linh:-5});}, go:'>next'},
  ];
  return [{t:'Uống cà phê cùng Linh', fx:S=>ch({linh:3,hp:8}), go:'>next'}];
}};
SC.q1_linh_truth = {bg:'day', t:[
  'Linh không cười, không hốt hoảng. Cô chỉ gật đầu như thể vừa xác nhận một con số.',
  'Linh|Cảm ơn vì đã không nói dối. Em sẽ không viết về anh. Chưa.',
  'Linh|Nhưng nếu một ngày anh trở thành thứ anh đang đánh, em sẽ là người đầu tiên viết.',
], c:[{t:'“Công bằng.”', go:'>next'}]};

SC.q1_theo = {bg:'red', t:[
  'Sòng bạc của Hải Thẹo nằm sau một tiệm karaoke ở Quận 1. Khói thuốc, tiếng xóc đĩa, và mùi tiền bẩn.',
  'Hải Thẹo — vết sẹo chạy từ trán xuống cằm — đang đếm tiền thì cửa bật tung.',
  'Hải Thẹo|Đ… Vô Diện? Mày tới đây làm gì? Tao đâu có dính tới mấy vụ quái vật!',
  'Ngạ|Hắn có mùi sợ hãi. Ngon.',
], c:[
  {t:'“Xóa nợ cho Tuấn. Ngay.”', go:'q1_theo2'},
  {t:'Không nói gì. Chỉ bước tới.', fx:S=>ch({ma:2}), fight:{e:'haitheo', win:'q1_theo_win', lose:'ko', loc:'q1', threat:-5}},
]};
SC.q1_theo2 = {bg:'red', t:[
  'Hải Thẹo|Tuấn nào? Thằng bán cà phê hả? Ha! Mày đeo mặt nạ đi đòi nợ giùm thằng bán cà phê?',
  'Hắn búng tay. Sáu thằng đàn em rút mã tấu.',
], c:[{t:'Chiến đấu', cls:'main', fight:{e:'haitheo', win:'q1_theo_win', lose:'ko', loc:'q1', threat:-5}}]};
SC.q1_theo_win = {bg:'red', on:S=>{S.flags.debtDone=1; S.flags.debtByFist=1; log('Tôi đã đánh gục Hải Thẹo. Nợ của Tuấn được xóa.');}, t:S=>[
  S.lastFight==='spare' ? 'Hải Thẹo quỳ, tay run run xé tờ giấy nợ thành từng mảnh.' : 'Hải Thẹo nằm co trên sàn, rên rỉ. Đàn em của hắn đã chạy hết.',
  'Hải Thẹo|Xóa… xóa rồi! Tao thề, tao không đụng tới thằng Tuấn nữa!',
  'Trong góc phòng, An thấy một thùng các-tông in logo Hưng Thịnh. Bên trong: hàng trăm con chip Thiên Nhãn.',
  'Hải Thẹo|Tụi nó… tụi nó trả tiền để tao gom người vô gia cư đi “khám bệnh”. Tao chỉ là chạy việc thôi!',
], c:[{t:'Rời đi', fx:S=>{S.flags.chipsSeen=1;}, go:'>next'}]};

/* ---------------- BỆNH VIỆN ---------------- */
SC.bv_mom = {bg:'hosp', t:S=>{
  const L=['Phòng bệnh 8 giường, quạt trần, mùi thuốc sát trùng. Má nằm ở giường gần cửa sổ.'];
  if(S.momHp<35) L.push('Má gầy rộc đi. Bác sĩ nói phổi bà yếu, cần thuốc đặc trị mà bảo hiểm không chi trả.');
  else if(S.momHp>70) L.push('Má ngồi dậy được, đang lột cam cho bà cụ giường bên.');
  else L.push('Má cười khi thấy An, nụ cười mệt mỏi quen thuộc.');
  L.push(pick([
    'Má|Con ăn cơm chưa? Ốm nhom vậy. Chạy xe thì nhớ mặc áo mưa nghe chưa.',
    'Má|Hồi nhỏ con hay sợ ma lắm. Giờ lớn rồi chắc hết sợ rồi ha.',
    'Má|Con đừng có lo cho Má quá. Má sống tới giờ này là lời rồi.',
    'Má|Hồi đó ba con… thôi, không nói chuyện đó. Con giống ba ở cái tính lì. Nhưng con tốt hơn ba nhiều.',
  ]));
  if(S.ma>=60) L.push('Má nhìn An lâu. “Mắt con sao đỏ vậy? Con có chuyện gì giấu Má không?”');
  if(S.day>=4 && !S.flags.offer){
    L.push('Một bác sĩ trẻ gọi An ra hành lang.');
    L.push('Bác sĩ|Có một chương trình của Hưng Thịnh: cấy chip Thiên Nhãn theo dõi sức khỏe, kèm thuốc đặc trị miễn phí. Mẹ anh đủ điều kiện. Chỉ cần ký.');
    if(S.seen.tt_clinic||S.seen.m2) L.push('An|(Con chip đó… Mình đã thấy nó nhấp nháy sau gáy một con quái vật.)');
  }
  L.push(`!Viện phí: 250k cho 3 ngày. ${S.momPaid>S.day?'Đã trả đến hết ngày '+(S.momPaid-1)+'.':'ĐÃ ĐẾN HẠN.'} Bạn có ${fmt(S.money)}.`);
  return L;
}, c:S=>{
  const C=[];
  if(S.day>=4 && !S.flags.offer){
    C.push({t:'Ký giấy cho Má gắn chip', sub:'Miễn phí. Má sẽ khỏe lại.', cls:'dark', fx:S=>{S.flags.offer=1; S.flags.chipMom=1; S.momPaid=S.day+999; ch({momHp:35}); log('Tôi đã ký cho Má gắn chip Thiên Nhãn. Má khỏe hơn. Tôi thì không ngủ được.');}, go:'>next'});
    C.push({t:'Từ chối', sub:'Tự lo viện phí', fx:S=>{S.flags.offer=1; ch({nhan:3});}, go:'bv_mom_pay'});
    return C;
  }
  return momPayChoices(S);
}};
SC.bv_mom_pay = {bg:'hosp', t:['An quay lại bên giường. Má đã ngủ.', `!Viện phí: 250k cho 3 ngày.`], c:S=>momPayChoices(S)};
function momPayChoices(S){
  const C=[];
  if(!S.flags.chipMom){
    C.push({t:'Đóng viện phí 250k', if:S=>S.money>=250, cls:'light', fx:S=>{ch({money:-250,momHp:12,nhan:2}); S.momPaid=Math.max(S.momPaid,S.day)+3;}, go:'>next'});
    C.push({t:'Đóng thêm 600k mua thuốc đặc trị', if:S=>S.money>=600 && S.momHp<80, fx:S=>{ch({money:-600,momHp:30,nhan:3});}, go:'>next'});
  }
  C.push({t:'Ngồi với Má một lúc', fx:S=>ch({nhan:3,ma:-2,momHp:3}), go:'>next'});
  return C;
}

/* ---------------- CHỢ LỚN ---------------- */
SC.cl_batu = {bg:'day', on:S=>{ if(S.flags.binMet) ch({money:-20,hp:18}); }, t:S=> !S.flags.binMet ? [
  'Xe bánh mì của Bà Tư nằm ở góc chợ đã bốn mươi năm. Bà gói ổ bánh mì bằng giấy báo cũ, thêm một nhúm đồ chua.',
  'Bà Tư|Ăn đi con. Ốm vậy sao chạy xe nổi.',
  'An vừa cắn miếng đầu tiên thì có một bàn tay nhỏ lướt qua túi quần. Một thằng nhóc chừng mười tuổi phóng vào hẻm, tay cầm ví của anh.',
  'Bà Tư|Thằng Bin! Lại là cái thằng quỷ đó!',
] : [
  'Bà Tư gói bánh mì, dúi thêm một trái trứng.',
  pick(['Bà Tư|Dạo này tụi côn đồ đi thu tiền “bảo kê” dữ quá con ơi. Bà già rồi, còn bao nhiêu đâu mà thu.',
        'Bà Tư|Con có thấy thằng Bin hông? Nó hay đứng đó ăn ké bánh mì bà.',
        'Bà Tư|Ngày xưa chợ này đông vui lắm. Giờ tối tới là ai cũng đóng cửa sớm, sợ quái vật.']),
], c:S=> !S.flags.binMet ? [
  {t:'Đuổi theo thằng nhóc', go:'cl_chase'},
  {t:'Thôi. Có 80k trong ví.', fx:S=>{ch({money:-80,nhan:2}); S.flags.binMet=1;}, go:'cl_letgo'},
] : [{t:'Cảm ơn bà', fx:S=>ch({nhan:1}), go:'>next'}]};
SC.cl_chase = {bg:'day', t:S=>[
  'Thằng nhóc nhanh, nhưng An chạy xe ba năm, thuộc từng con hẻm. Anh bắt kịp nó ở cuối ngõ cụt.',
  'Thằng nhóc gầy nhom, chân trần, ôm chặt cái ví. Mắt nó không sợ. Mắt nó đói.',
  S.ma>=40 ? 'Ngạ|Bẻ tay nó. Cho nó nhớ.' : 'Ngạ|Một con chuột nhắt. Không đáng để ta thức dậy.',
], c:[
  {t:'Lấy lại ví, cho nó 50k', cls:'light', fx:S=>{ch({money:-50,nhan:5,bin:20}); S.flags.binMet=1; addShard('bin');}, go:'cl_bin_meet'},
  {t:'Lấy lại ví, mắng cho một trận', fx:S=>{ch({bin:-5}); S.flags.binMet=1;}, go:'cl_bin_meet'},
  {t:'Bóp cổ tay nó thật mạnh', cls:'dark', fx:S=>{ch({ma:5,nhan:-4,bin:-25}); S.flags.binMet=1;}, go:'cl_bin_meet'},
]};
SC.cl_letgo = {bg:'day', t:['An nhìn theo bóng thằng nhóc. Anh nhớ năm mười tuổi, anh cũng đã từng muốn trộm một thứ — một người cha.','Bà Tư|Con hiền quá. Hiền quá là thiệt thân đó con.'], c:[{t:'Đi tiếp', fx:S=>addShard('bin'), go:'>next'}]};
SC.cl_bin_meet = {bg:'day', t:S=>[
  'Bin|Ông anh đừng báo công an. Em… em đi kiếm tiền tìm chị em.',
  'Bin|Chị Na đi khám bệnh miễn phí ở cái xe tải trắng đầu chợ. Rồi không về nữa.',
  S.rel.bin>0 ? 'Thằng nhóc cầm tờ 50k, nhìn An như nhìn một thứ gì đó rất lạ.' : 'Rồi nó vùng ra, biến mất vào mê cung hẻm Chợ Lớn.',
], c:[{t:'Đi tiếp', go:'>next'}]};
SC.cl_bin = {bg:'day', t:S=>[
  'An tìm thấy Bin trong một căn chòi sau chợ, dựng bằng tôn và bạt. Trên vách dán đầy ảnh một cô bé tóc ngắn.',
  S.rel.bin>=10 ? 'Bin|Anh tới thiệt hả? Em tưởng người lớn nói gì cũng xạo.' : 'Bin|Anh tới làm gì? Đòi tiền hả?',
  'Bin đưa ra một tờ giấy nhàu nát: phiếu hẹn khám của “Phòng khám Thiên Nhãn — Hưng Thịnh”. Ở mặt sau, chị Na viết vội bằng bút bi:',
  '!“Tầng 66. Họ không chữa bệnh. Họ đếm người.”',
  'Bin|Chị em để lại trong túi áo em. Chị biết. Chị biết là sẽ không về.',
], c:[
  {t:'“Anh sẽ tìm chị Na về cho em.”', cls:'light', fx:S=>{ch({hieu:1,bin:20,nhan:4}); S.flags.naMissing=1; log('Bin đưa tôi mảnh giấy của chị Na: “Tầng 66. Họ đếm người.”');}, go:'>next'},
  {t:'“Anh không hứa được gì.”', fx:S=>{ch({hieu:1,bin:5}); S.flags.naMissing=1; log('Tầng 66, tháp Hưng Thịnh. Chị của Bin bị đưa đến đó.');}, go:'>next'},
]};

/* ---------------- CẢNG ---------------- */
SC.cg_work = {bg:'day', on:S=>ch({money:180,hp:-15}), t:()=>[
  'Mười tiếng vác bao xi măng. Lưng An như muốn gãy. Bộ giáp làm anh khỏe hơn — nhưng ban ngày, anh chỉ là một thằng bốc vác.',
  pick(['Một ông chú bốc vác già chia cho An nửa điếu thuốc. “Mấy container số lạ ở bến 9 đó, đừng có lại gần. Đêm nào cũng có xe đen tới.”',
        'Đốc công la hét suốt buổi. An nghiến răng. Ngạ thì thầm: “Một cú thôi. Một cú là hắn im.”',
        'Lúc nghỉ trưa, có đứa mở clip Vô Diện. Cả đám cãi nhau ỏm tỏi: anh hùng hay sát nhân.']),
], c:[{t:'Lãnh tiền', go:'>next'}]};

/* ---------------- GÒ VẤP: CHÙA & NHÀ BÁC SĨ THU ---------------- */
SC.gv_chua = {bg:'temple', t:S=>{
  const m=S.flags.monk||0;
  if(m===0) return [
    'Chùa Pháp Vân nhỏ, nằm lọt thỏm giữa những dãy nhà ống. Mùi nhang trầm. Tiếng mõ đều đều.',
    'Thầy Tâm — một vị sư già, gầy, mắt sáng — đang quét lá. Thầy không ngẩng lên.',
    'Thầy Tâm|Con mang theo một vị khách. Nó ồn ào quá.',
    'Ngạ im bặt. Lần đầu tiên.',
    'Thầy Tâm|Con đang đi tìm “mình là ai”, phải không? Thầy nói con nghe: con đi tìm cái tôi như người đi tìm cái bóng. Càng đuổi, nó càng chạy.',
  ];
  if(m===1) return [
    'Thầy Tâm|Hôm trước con tha cho một người. Con thấy mình yếu đuối, phải không?',
    'An|Sao thầy biết?',
    'Thầy Tâm|Vai con kể. Con nghe thầy: tha cho kẻ đáng bị đánh cần nhiều sức hơn là đánh nó. Từ bi không phải yếu đuối. Từ bi là sức mạnh không cần chứng minh.',
  ];
  if(m===2) return [
    'Thầy Tâm|Con hỏi thầy: không ai giao cho con việc này, sao con phải làm?',
    'Thầy Tâm|Chính vì không ai giao, nên nó mới là của con. Việc người ta giao thì gọi là bổn phận. Việc mình tự nhận lấy mới gọi là trách nhiệm.',
    'Thầy Tâm|Và con nhớ: người gánh nước không cần ai thấy mặt. Nước vẫn tới được ruộng.',
  ];
  return [
    'An ngồi thiền trong chánh điện. Tiếng mõ. Hơi thở vào. Hơi thở ra.',
    'Cơn đói trong bụng dịu xuống như con thú được vuốt lưng.',
    pick(['Ngạ|…ngươi tưởng ngồi im là ta biến mất à.','Ngạ|Ta vẫn ở đây. Ta chỉ… mệt.','Ngạ|Ông già đó nguy hiểm.']),
  ];
}, c:S=>{
  const m=S.flags.monk||0;
  const nx=s=>{S.flags.monk=m+1;};
  if(m===0) return [{t:'Cúi đầu chào thầy', fx:S=>{nx(); ch({ma:-8,nhan:5}); addShard('vongai');}, go:'>next'}];
  if(m===1) return [{t:'Lặng im lắng nghe', fx:S=>{nx(); ch({ma:-8,nhan:5}); addShard('tubi');}, go:'>next'}];
  if(m===2) return [{t:'“Con hiểu rồi.”', fx:S=>{nx(); ch({ma:-8,nhan:6}); addShard('trachnhiem'); log('Thầy Tâm: việc tự nhận lấy mới gọi là trách nhiệm.');}, go:'>next'}];
  return [{t:'Mở mắt', fx:S=>ch({ma:-5,nhan:2,hp:15}), go:'>next'}];
}};

SC.gv_thu = {bg:'lab', on:S=>{ch({hieu:1}); addShard('thu'); log('Nhật ký của bác sĩ Thu: Ngạ là cơn đói của chính người đeo.');}, t:[
  'Căn nhà ba tầng trong hẻm, cửa niêm phong bằng giấy đỏ đã bong một góc. An lách vào.',
  'Tầng trên cùng là phòng thí nghiệm tạm bợ: bảng trắng kín công thức, một con mèo chết khô, và một cuốn nhật ký bìa da.',
  '#Nhật ký — TS. Trần Minh Thu',
  '“Ngày 14/3. Hưng muốn một đội quân. Thiên Nhãn sẽ cấy vào gáy người bệnh, khuếch đại bản năng, rồi điều khiển từ xa. Ông ta gọi đó là ‘tối ưu hóa con người’.”',
  '“Ngày 2/6. Khóa Ngạ thành công. Nhưng tôi đã sai: Ngạ không phải sinh vật được nhốt trong đai. Cái đai chỉ mở cửa. Ngạ là cơn đói của chính người đeo — được phóng đại lên ngàn lần.”',
  '“Ngày 9/9. Người đeo thử thứ ba đã bị nuốt hoàn toàn. Hưng gọi đó là thành công. Tôi gọi đó là giết người.”',
  '“Ngày cuối. Tôi mang Khóa Ngạ đi. Nếu có ai đó nhặt được nó: cậu không cần là người tốt. Cậu chỉ cần biết mình đói cái gì. Đói được yêu khác với đói quyền lực. Người đeo biết mình đói gì — sẽ không bị nuốt.”',
  'Ngạ|…Mụ đàn bà lắm lời.',
], c:[
  {t:'“Vậy mày là tao.”', fx:S=>ch({nhan:3,ma:-3}), go:'gv_thu2'},
  {t:'“Mày nói dối tao từ đầu.”', fx:S=>ch({ma:2}), go:'gv_thu2'},
]};
SC.gv_thu2 = {bg:'lab', t:[
  'Ngạ|Ta chưa bao giờ nói dối. Ta chỉ để ngươi tự tin những gì ngươi muốn tin.',
  'Ngạ|Ngươi muốn một con quái vật để đổ lỗi. Ta tử tế đóng vai đó thôi.',
  'Trong ngăn kéo cuối, An tìm thấy sơ đồ tháp Hưng Thịnh. Tầng 66 khoanh đỏ: “Kho lưu trữ sinh học”. Tầng 88: “Thiên Nhãn — Lõi”.',
], c:[{t:'Rời khỏi căn nhà', go:'>next'}]};

/* ---------------- THỦ THIÊM: PHÒNG KHÁM ---------------- */
SC.tt_clinic = {bg:'lab', t:[
  'Sảnh tháp Hưng Thịnh lát đá trắng, mát lạnh. Màn hình khổng lồ chiếu Kim Ô cười tươi: “Thiên Nhãn — Vì một thành phố không còn bệnh tật”.',
  'Phòng khám miễn phí ở tầng trệt xếp hàng dài: người già, người vô gia cư, công nhân. Ai cũng cầm số.',
  'Một y tá phát tờ rơi. Trên đó, mô hình con chip: đúng y hệt con chip An thấy sau gáy con quái vật rết.',
  'Ngạ|Ta ngửi thấy mùi của đồng loại. Tầng trên. Rất nhiều.',
], c:[
  {t:'Lén chụp hồ sơ bệnh nhân trên quầy', sub:'Rủi ro, nhưng có ích', fx:S=>{ch({hieu:1}); log('Hồ sơ phòng khám Thiên Nhãn: bệnh nhân được phân loại “phù hợp chuyển hóa”.');}, go:'tt_clinic2'},
  {t:'Xếp hàng khám thử', sub:'Để xem họ làm gì', cls:'dark', go:'tt_clinic3'},
  {t:'Rời đi', go:'>next'},
]};
SC.tt_clinic2 = {bg:'lab', t:[
  'Màn hình máy tính quầy lễ tân mở sẵn danh sách. Cột cuối cùng có ba giá trị: “Theo dõi”, “Phù hợp chuyển hóa”, “Đã chuyển — Tầng 66”.',
  'An chụp được ba tấm trước khi bảo vệ quay lại.',
], c:[{t:'Lặng lẽ rời đi', go:'>next'}]};
SC.tt_clinic3 = {bg:'lab', t:[
  'Đến lượt An. Bác sĩ dí máy quét vào gáy anh. Màn hình nháy đỏ.',
  'Bác sĩ|Lạ nhỉ… Có tín hiệu đối kháng. Anh từng phẫu thuật gì không?',
  'Ngạ gầm gừ. Máy quét bốc khói. An bật dậy, giả vờ chóng mặt rồi chuồn ra cửa.',
  'Trên đường ra, anh kịp thấy danh sách “Phù hợp chuyển hóa” trên bàn bác sĩ.',
], c:[{t:'Chuồn', fx:S=>{ch({hieu:1,ma:3}); S.flags.flagged=1; log('Hưng Thịnh đã quét gáy tôi. Họ biết có gì đó khác thường.');}, go:'>next'}]};

/* ---------------- ĐÊM: CỐT TRUYỆN ---------------- */
SC.m2 = {bg:'rain', t:[
  'Chợ Lớn sau nửa đêm. Đèn lồng đỏ lắc lư. An theo bản đồ của Linh tới một miệng cống lớn sau dãy nhà thuốc bắc.',
  'Có tiếng kéo lê. Rồi một bàn tay người thò ra từ miệng cống — bị kéo ngược vào trong.',
  'Ngạ|Một con rết nữa. Mập hơn con trước.',
], c:[
  {t:'Hóa thân, lao xuống cống', cls:'main', fight:{e:'ret', win:'m2_win', lose:'ko', loc:'cholon', threat:-8}},
]};
SC.m2_win = {bg:'rain', on:S=>{ch({hieu:1}); log('Trong cống Chợ Lớn: những cái kén. Người còn sống bên trong.');}, t:S=>[
  'Dưới cống là một cái tổ. Năm cái kén nhớp nháp. Bên trong — người, vẫn còn thở.',
  'Trên vách cống: một hộp tiếp tín hiệu gắn logo Hưng Thịnh, đèn xanh nhấp nháy theo nhịp với những con chip.',
  S.lastFight==='absorb' ? 'Ngạ vẫn còn nhai. An cố không nghĩ về việc đó.' : 'An xé từng cái kén. Một người phụ nữ ôm chặt lấy tay anh, không chịu buông.',
  'An|(Hưng Thịnh không chỉ biết. Hưng Thịnh đang làm.)',
], c:[
  {t:'Gọi Linh tới ghi hình', fx:S=>{ch({linh:10,danh:5});}, go:'>next'},
  {t:'Đập nát hộp tín hiệu rồi đi', fx:S=>ch({threat:-3}), go:'>next'},
]};

SC.m4 = {bg:'night', t:[
  'Cảng Khánh Hội, bến 9. Ba container không số hiệu. Một xe tải đen đậu sát, hai gã mặc đồ bảo hộ đang mở cửa.',
  'Bên trong container: người. Ngồi xếp hàng, mắt trống rỗng, sau gáy ai cũng có ánh xanh.',
  'Ngạ|Đàn gia súc. Họ đang chở gia súc.',
], c:[{t:'Hóa thân', cls:'main', fight:{e:'guard', win:'m4b', lose:'ko', loc:'cang', threat:-6}}]};
SC.m4b = {bg:'night', t:[
  'Gã vệ binh gục xuống. Nhưng trước khi An kịp mở container thứ hai, một luồng sáng vàng rực xé toạc màn đêm.',
  'Một bóng người đáp xuống nóc container. Giáp vàng, đôi cánh kim loại xếp sau lưng, mặt nạ hình mỏ quạ.',
  'Kim Ô|Dừng lại, Vô Diện. Mày đang phá tài sản của Tập đoàn Hưng Thịnh.',
  'An|Trong đó có người.',
  'Kim Ô|Bệnh nhân. Đang được chuyển viện. Còn mày là gì? Một con quái vật trộm giáp.',
], c:[
  {t:'“Mở ra mà coi.”', go:'m4c'},
  {t:'Tấn công trước', cls:'dark', fx:S=>ch({ma:3}), go:'m4c'},
]};
SC.m4c = {bg:'gold', on:S=>{S.flags.metKimo=1; ch({hieu:1}); log('Gặp Kim Ô ở cảng. Anh ta bảo vệ những container chở người.');}, t:S=>[
  'Kim Ô lao xuống. Hai bộ giáp va vào nhau, kim loại nghiến kim loại.',
  'Nhưng khi Kim Ô đạp tung cửa container để hất An vào trong — anh ta thấy. Những gương mặt. Những con chip.',
  'Kim Ô khựng lại nửa giây. Đủ để An thoát ra.',
  'Kim Ô|…Đây không phải là bệnh nhân.',
  'Còi xe cảnh sát. Kim Ô bay lên, nhìn xuống An một lần cuối.',
  'Kim Ô|Chuyện này chưa xong.',
  S.ma>=50?'Ngạ|Lần sau, ta muốn nếm thử mặt trời.':'An mở hết ba container. Người ta ngồi đó, không ai chạy. Họ không còn biết chạy.',
], c:[{t:'Rời khỏi cảng', go:'>next'}]};

SC.m8 = {bg:'gold', t:S=>[
  'Sân thượng tòa nhà Bitexco. Gió rất lớn. Kim Ô đứng ở mép, cánh xếp lại.',
  'Kim Ô|Tao tên Huy. Trịnh Quang Huy. Cựu đặc công. Hưng Thịnh cứu tao khỏi xe lăn, cho tao bộ giáp này. Tao nợ họ cái chân.',
  'Anh ta chạm vào gáy mình. Dưới mép giáp, một ánh xanh lấp lóe.',
  'Kim Ô|Sau đêm ở cảng, tao đi hỏi. Không ai trả lời. Hôm qua tao bay nhầm tầng — tầng 66. Mày biết tao thấy gì không?',
  S.flags.kimoStaged ? 'An|Tao biết. Và tao biết những vụ “giải cứu” của mày đều được dàn dựng.' : 'An|Tao đoán được.',
  'Kim Ô|Cả thành phố gọi tao là anh hùng. Còn mày là quái vật. Vậy mà tao mới là đứa canh cửa cho tụi nó.',
], c:S=>[
  {t:'“Vậy thì đứng về phía tao.”', sub:S.nhan>=50||S.flags.kimoStaged?'Anh ta đang dao động':'Cần Nhân ≥ 50 hoặc đã vạch trần màn kịch', cls:'light',
    if:S=>S.nhan>=50||S.flags.kimoStaged, go:'m8_ally'},
  {t:'“Mày cũng là một trong số tụi nó.”', go:'m8_fight'},
  {t:'“Tao không cần đồng minh.”', cls:'dark', fx:S=>ch({ma:3}), go:'m8_fight'},
]};
SC.m8_ally = {bg:'gold', on:S=>{S.flags.kimoAlly=1; ch({hieu:1,kimo:40,nhan:4}); addShard('kimo'); log('Kim Ô — Huy — đứng về phía tôi. Mặt trời và bóng đêm.');}, t:[
  'Kim Ô im lặng rất lâu.',
  'Kim Ô|Con chip trong gáy tao. Nếu tao phản, Hưng chỉ cần bấm một nút. Tao sẽ thành một trong mấy con quái vật mày đánh mỗi đêm.',
  'An|Vậy thì đừng để ông ta có cơ hội bấm.',
  'Kim Ô cười — lần đầu tiên không phải cho máy quay.',
  'Kim Ô|Khi nào mày lên tháp, gọi tao. Mặt trời mọc ở đằng Đông, thằng không mặt.',
], c:[{t:'Gật đầu', go:'>next'}]};
SC.m8_fight = {bg:'gold', t:[
  'Kim Ô|Vậy thì để tao xem, giữa ánh sáng và bóng tối, ai đứng dậy được.',
  'Cánh vàng bung ra. Gió quật tung khăn rằn của An.',
], c:[{t:'Chiến đấu', cls:'main', fight:{e:'kimo', mercy:false, win:'m8_win', lose:'m8_lose', loc:'q1', threat:-3}}]};
SC.m8_win = {bg:'gold', t:[
  'Kim Ô nằm ngửa trên sân thượng, mặt nạ nứt đôi. Bên dưới là gương mặt một thanh niên chỉ hơn An vài tuổi, đầy sẹo.',
  'Ngạ|Mặt trời. Ta chưa bao giờ được nếm mặt trời.',
], c:[
  {t:'Đưa tay kéo anh ta dậy', cls:'light', fx:S=>{S.flags.kimoAlly=1; ch({hieu:1,kimo:30,nhan:6}); addShard('kimo'); log('Tôi đánh bại Kim Ô rồi kéo anh ta đứng dậy. Anh ta sẽ ở bên tôi.');}, go:'m8_after'},
  {t:'Bỏ đi, không nói gì', fx:S=>{ch({hieu:1,kimo:-10}); log('Tôi đánh bại Kim Ô và bỏ đi.');}, go:'>next'},
  {t:'Để Ngạ nếm thử', cls:'dark', fx:S=>{S.flags.kimoEaten=1; ch({hieu:1,ma:18,hp:60,maxhp:15,xp:60}); S.absorbs++; log('Ngạ đã nuốt ánh sáng của Kim Ô. Tôi mạnh hơn. Tôi không còn chắc mình là ai.');}, go:'m8_eat'},
]};
SC.m8_after = {bg:'gold', t:['Kim Ô|…Mày đánh như quỷ, nhưng mày không giết. Lạ thật.','Kim Ô|Khi mày lên tháp, gọi tao.'], c:[{t:'Rời đi', go:'>next'}]};
SC.m8_eat = {bg:'red', t:['Ánh vàng rút khỏi bộ giáp Kim Ô như máu chảy khỏi vết thương. Huy hét lên, rồi im bặt.','Anh ta vẫn sống. Nhưng đôi chân của anh ta không bao giờ cử động được nữa.','Ngạ|Ngon. Ngon quá. Thêm nữa.'], c:[{t:'…', go:'>next'}]};
SC.m8_lose = {bg:'gold', t:[
  'An gục xuống. Kim Ô đứng trên anh, nắm đấm giơ lên — rồi hạ xuống.',
  'Kim Ô|Mày không phải người xấu. Mày chỉ là người đang giận. Tao biết cảm giác đó.',
  'Kim Ô|Tầng 66. Tự đi mà xem.',
], c:[{t:'Đứng dậy', fx:S=>{ch({hieu:1,hp:30,kimo:10}); S.flags.kimoRespect=1;}, go:'>next'}]};

/* ---------------- ĐÊM: NGẪU NHIÊN ---------------- */
SC.n_rob = {bg:'rain', t:S=>[
  `${LOCS[S.patrol].n}, 1 giờ sáng. Tiếng thét từ một con hẻm.`,
  pick(['Hai gã đi xe máy đang giật túi một chị bán vé số, kéo lê chị trên mặt đường.',
        'Ba thằng thanh niên dồn một cậu sinh viên vào góc, dao bấm lóe sáng.',
        'Một gã say rượu đang đập cửa kính tiệm vàng, tay lăm lăm cây sắt.']),
  'Ngạ|Đồ ăn vặt.',
], c:[
  {t:'Hóa thân', cls:'main', fight:{e:'thug', win:'n_after', lose:'ko', threat:-4}},
  {t:'Hét lên, đánh động hàng xóm', sub:'Không hóa thân', fx:S=>{ch({nhan:2,threat:1}); S.lastNight={type:'none'};}, go:'n_rob_shout'},
]};
SC.n_rob_shout = {bg:'rain', t:['An hét lớn. Đèn các nhà bật sáng. Bọn chúng bỏ chạy.','Không ai biết người vừa hét là ai. Cũng như mọi khi.'], c:[{t:'Về nhà', go:'>next'}]};

SC.n_gang = {bg:'red', t:S=>[
  'Bọn côn đồ đang “thu tiền bảo kê” các sạp hàng đêm. Một ông cụ bán hủ tiếu gõ bị đạp ngã, nồi nước lèo đổ tung tóe.',
  S.flags.debtByFist ? 'Một thằng nhận ra khăn rằn đỏ. “Chết mẹ, Vô Diện!” Nhưng tụi nó đông.' : 'Tụi nó cười. Tụi nó đông.',
], c:[{t:'Hóa thân', cls:'main', fight:{e:'thug2', win:'n_after', lose:'ko', threat:-5}}]};

SC.n_beast = {bg:'red', on:S=>{S.tmpE = S.day>=5 && Math.random()<.5 ? 'doi':'ret';}, t:S=>[
  `${LOCS[S.patrol].n}. Một tiếng rít không phải của người.`,
  S.tmpE==='doi' ? 'Một sinh vật có cánh da treo ngược trên cột điện, hai tay vẫn còn đeo đồng hồ, chiếc nhẫn cưới lấp lánh.' :
                   'Một con rết lớn đang trườn ra từ lối thoát hiểm, kéo theo nửa tấm biển quảng cáo.',
  'Sau gáy nó, chip Thiên Nhãn chớp xanh. Nó đã từng là ai đó.',
], c:[{t:'Hóa thân', cls:'main', fight:{e:'@tmp', win:'n_after', lose:'ko', threat:-8}}]};

SC.n_brute = {bg:'red', t:[
  'Đất rung. Một Dị Thể to như xe tải lao qua ngã tư, cặp sừng sắt húc tung hai chiếc taxi.',
  'Người dân ôm nhau chạy. Không có Kim Ô. Không có ai.',
  'Ngạ|Cuối cùng cũng có món chính.',
], c:[{t:'Hóa thân', cls:'main', fight:{e:'trau', win:'n_after', lose:'ko', threat:-10}}]};

SC.n_after = {bg:'night', t:S=>{
  const r=S.lastFight;
  if(r==='spare') return [pick([
    'Người bị nạn ngước nhìn An. “Cảm ơn…” Rồi họ lùi lại, như thể không chắc mình nên cảm ơn hay nên chạy.',
    'An để lại kẻ thua cuộc cho cảnh sát. Một đứa trẻ trên ban công giơ tay vẫy anh.',
    'Một người quay video. An quay mặt đi. Không có mặt để quay.']),
    S.ma>40?'Ngạ|Phí của.':'Ngạ|Lại tha. Ngươi định làm thánh à.'];
  if(r==='kill') return [pick([
    'Mọi chuyện kết thúc nhanh và xấu xí. Những người được cứu không dám nhìn An.',
    'Máu trên giáp không phải của anh. An đứng đó rất lâu, chờ cảm thấy tội lỗi. Nó tới chậm hơn anh nghĩ.']),
    'Ngạ|Đó. Thấy chưa. Dễ mà.'];
  if(r==='absorb') return ['Ngạ ăn. An cảm thấy cơ thể mình nóng lên, mạnh lên. Và có một khoảng trống nhỏ, ở đâu đó trong ngực, vừa lớn thêm.','Ngạ|Ngon. Ngươi cũng thấy ngon, phải không?'];
  if(r==='punish') return ['An không giết. Nhưng kẻ đó sẽ không bao giờ cầm dao được nữa. Cả khu phố nghe tiếng xương gãy.','Ngạ|Gần rồi. Gần lắm rồi.'];
  return ['Đêm yên trở lại.'];
}, c:[{t:'Về nhà', go:'>next'}]};

SC.n_fire = {bg:'red', t:S=>[
  `Khói đen bốc lên từ một dãy nhà trọ ở ${LOCS[S.patrol].n}. Lính cứu hỏa chưa tới — hẻm quá nhỏ cho xe vào.`,
  'Trên tầng ba, có tiếng trẻ con khóc.',
  'Ngạ|Lửa không phải kẻ thù. Không ăn được. Đi chỗ khác.',
], c:[
  {t:'Hóa thân, lao vào lửa', cls:'light', sub:'Mất máu, nhưng…', fx:S=>{ch({hp:-25,nhan:7,danh:12,threat:-3}); S.lastNight={type:'rescue',loc:S.patrol};}, go:'n_fire2'},
  {t:'Đi tìm kẻ phóng hỏa', sub:'Có một bóng người chạy khỏi hiện trường', fight:{e:'thug', win:'n_after', lose:'ko', threat:-3}},
]};
SC.n_fire2 = {bg:'red', t:['Giáp chịu được lửa. Da thịt bên trong thì không hẳn.','An bế ra hai đứa nhỏ và một bà cụ. Khi anh đặt đứa cuối cùng xuống, đám đông im lặng. Rồi ai đó vỗ tay.','Tiếng vỗ tay lan ra. An đứng đó, không biết làm gì với hai bàn tay mình.'], c:[{t:'Biến mất vào bóng tối', go:'>next'}]};

SC.n_quiet = {bg:'night', on:S=>{S.lastNight={type:'none'}; ch({threat:-2});}, t:S=>[
  'Một đêm yên. An ngồi trên nóc một chung cư cũ, chân đung đưa trên khoảng không mười tầng.',
  pick(['Dưới kia, một bà cụ đẩy xe chè, một cặp đôi cãi nhau, một con chó đi lạc. Thành phố sống tiếp mà không cần anh.',
        'Đèn neon chữ “CẦM ĐỒ” chớp tắt. Anh nhớ Má từng cầm chiếc nhẫn cưới ở đó, năm anh mười hai tuổi.',
        'Anh thấy một shipper khác chạy xe ngang qua, áo mưa rách. Giống anh. Giống anh của tuần trước.']),
  S.ma>S.nhan ? 'Ngạ|Chán. Đêm nay không ai chết.' : 'Ngạ|…Đêm nay đẹp nhỉ. Đừng nói với ai là ta nói vậy.',
], c:[
  {t:'Ngồi đó tới khi trời sáng', fx:S=>ch({nhan:2,ma:-3,hp:10}), go:'>next'},
]};

SC.n_kimo = {bg:'gold', t:S=>[
  'Ánh sáng vàng. Đám đông. Máy quay. Kim Ô đang “giải cứu” một chiếc xe buýt khỏi một con Dị Thể.',
  'Nhưng từ trên mái nhà, An thấy rõ: con Dị Thể đeo một chiếc vòng cổ điều khiển. Một gã mặc vest đứng sau xe tải, cầm remote. Đèn quay phim đã dựng sẵn từ trước.',
  'Ngạ|Một vở kịch. Thành phố này yêu kịch.',
], c:[
  {t:'Phá vở kịch: đập nát cái remote', cls:'main', fx:S=>{S.flags.kimoStaged=1; ch({danh:5,threat:-2}); log('Tôi vạch trần màn kịch của Kim Ô và Hưng Thịnh trước máy quay.');}, go:'n_kimo2'},
  {t:'Đứng nhìn', fx:S=>{ch({threat:2}); S.lastNight={type:'kimo'};}, go:'>next'},
]};
SC.n_kimo2 = {bg:'gold', t:S=>[
  'Remote vỡ tan. Con Dị Thể giật đứt vòng cổ — và lần này nó tấn công thật. Kim Ô khựng lại, nhìn gã mặc vest, rồi nhìn An.',
  'Hai bộ giáp, vàng và đen, cùng lao vào con quái vật. Máy quay vẫn chạy.',
  S.flags.linhKnows ? 'Sáng hôm sau, Linh đăng đoạn clip lên mạng. Ba triệu lượt xem trước khi bị gỡ.' : 'Sáng hôm sau, đoạn clip lan khắp mạng trước khi bị gỡ.',
], c:[{t:'Chiến đấu cùng Kim Ô', cls:'main', fight:{e:'doi', win:'n_after', lose:'ko', threat:-6, hpMul:.75}}]};

SC.n_child = {bg:'night', t:[
  'Một cô bé chừng sáu tuổi đứng một mình dưới đèn đường, ôm con gấu bông. Cô bé nhìn thẳng vào An — vào bộ giáp — không sợ.',
  'Bé|Chú là quái vật hả?',
], c:[
  {t:'“Ừ.”', fx:S=>ch({ma:2}), go:'n_child2'},
  {t:'“Không. Chú chỉ là… người đi giao hàng.”', fx:S=>ch({nhan:4,ma:-2}), go:'n_child2'},
  {t:'“Chú không biết nữa.”', fx:S=>{ch({nhan:2}); }, go:'n_child2'},
]};
SC.n_child2 = {bg:'night', on:S=>S.lastNight={type:'spare',loc:S.patrol}, t:[
  'Bé|Mẹ con nói quái vật không có mặt. Chú không có mặt.',
  'Bé|Nhưng chú dừng lại nói chuyện với con. Quái vật không có dừng lại.',
  'Mẹ cô bé hớt hải chạy tới, bế con đi. Cô bé vẫy tay qua vai mẹ.',
  'An đưa cô bé về tới nhà, đứng từ xa, nhìn cho tới khi đèn trong nhà tắt.',
], c:[{t:'Về nhà', go:'>next'}]};

SC.ko = {bg:'night', on:S=>{S.hp=Math.round(S.maxhp*.4); ch({money:-Math.min(S.money,100),threat:5}); S.lastNight={type:'lost',loc:S.patrol};}, t:[
  'Mọi thứ tối sầm.',
  'An tỉnh dậy trong một con hẻm, giáp đã rút vào trong da. Ví mất. Điện thoại vỡ màn hình. Trời đã gần sáng.',
  'Ngạ|Yếu. Lần sau để ta giúp nhiều hơn.',
], c:[{t:'Lê về nhà', go:'>next'}]};

/* ---------------- XE ÔM ---------------- */
function pickGrab(){ const un=GRABS.filter(g=>!S.seen[g] && (!SC[g].if || SC[g].if(S))); return un.length?pick(un):pick(GRABS.filter(g=>!SC[g].once && (!SC[g].if||SC[g].if(S)))); }
const earn=(a,b)=>Math.round((a+Math.random()*(b-a))/10)*10;

SC.g_student = {bg:'day', t:['Khách: một cậu sinh viên năm nhất, ôm chồng sách, đi từ ký túc xá ra Quận 1 phỏng vấn làm thêm.','Tới nơi, cậu lục túi. “Anh ơi… em chỉ còn 15 nghìn. App báo 42…”','An nhìn cậu. Năm năm trước, anh cũng ôm chồng sách y như vậy.'], c:[
  {t:'“Thôi khỏi. Đi phỏng vấn đi.”', cls:'light', fx:S=>ch({money:earn(60,90),nhan:4}), go:'>next'},
  {t:'Lấy 15 nghìn', fx:S=>ch({money:earn(80,110)}), go:'>next'},
]};
SC.g_oldman = {bg:'day', t:['Một ông cụ đi ra nghĩa trang Bình Hưng Hòa. Ông ôm một bó cúc vàng.','“Bà nhà tui mất năm ngoái. Năm mươi hai năm, chưa bỏ nhau ngày nào.”','“Con có ai để về không?”'], c:[
  {t:'“Con có Má.”', fx:S=>ch({money:earn(90,130),nhan:2,momHp:2}), go:'>next'},
  {t:'Im lặng', fx:S=>ch({money:earn(90,130)}), go:'>next'},
]};
SC.g_biz = {bg:'day', t:['Một doanh nhân mặc vest, nói điện thoại suốt chặng.','“…cổ phiếu HTG sẽ còn lên. Thiên Nhãn mà phủ được một triệu người thì ông Hưng nắm cả thành phố trong tay. Theo nghĩa đen luôn, haha.”','Ông ta cúp máy, quay sang. “Chạy nhanh lên, tao trễ họp rồi. Đồ shipper chậm như rùa.”'], c:[
  {t:'Chạy nhanh, im lặng, nhận tiền', fx:S=>ch({money:earn(130,170)}), go:'>next'},
  {t:'Phanh gấp. “Xuống.”', cls:'dark', fx:S=>ch({money:earn(20,40),ma:3,danh:0}), go:'>next'},
]};
SC.g_fear = {bg:'day', t:S=>['Một chị nhân viên văn phòng. Trên đường, chị kể:','“Tối qua em thấy nó. Vô Diện. Nó đi ngang qua chung cư em, khăn đỏ bay bay.”', S.danh>=20?'“Em không sợ. Em thấy nó… cô đơn. Giống như nó chẳng có ai để về.”':S.danh<=-20?'“Em run cả đêm. Ai biết được nó có ăn thịt người không. Người ta đồn vậy mà.”':'“Em không biết nên sợ hay nên cảm ơn nữa.”','Chị không biết người chở mình là ai.'], c:[
  {t:'“Có lẽ nó cũng không biết.”', fx:S=>ch({money:earn(90,120),nhan:1}), go:'>next'},
]};
SC.g_tourist = {bg:'day', t:['Một du khách balo người Hàn, cầm điện thoại dịch: “Tôi muốn ăn phở mà người Sài Gòn ăn, không phải phở cho khách du lịch.”','An chở anh ta tới một quán phở không biển hiệu trong hẻm Quận 3. Anh ta ăn hai tô, rồi bắt An ăn cùng.'], c:[
  {t:'Ăn phở', fx:S=>ch({money:earn(150,200),hp:15}), go:'>next'},
]};
SC.g_employee = {bg:'day', once:true, if:S=>S.day>=3, t:['Khách: một kỹ sư trẻ của Hưng Thịnh, mắt thâm, tay run. Đi từ tháp Thủ Thiêm về Gò Vấp.','Giữa đường, anh ta nói như nói với chính mình: “Tầng 66… tôi không ký vào đó. Tôi chỉ viết code. Tôi chỉ viết code thôi…”','Khi xuống xe, anh ta đánh rơi một tấm thẻ từ. An gọi theo, nhưng anh ta đã chạy mất.'], c:[
  {t:'Giữ tấm thẻ', fx:S=>{ch({money:earn(90,120),hieu:1}); S.flags.keycard=1; log('Một kỹ sư Hưng Thịnh đánh rơi thẻ từ. Tầng 66. “Tôi chỉ viết code.”');}, go:'>next'},
]};
SC.g_kid = {bg:'day', t:['Một bà mẹ trẻ bế đứa con đang sốt cao, đi bệnh viện Nhi Đồng. Đường kẹt cứng.','Đứa bé thở khò khè.'], c:[
  {t:'Leo lề, vượt đèn đỏ, chạy như điên', cls:'light', fx:S=>ch({money:earn(60,90),nhan:4,hp:-5}), go:'g_kid2'},
  {t:'Chạy an toàn, đúng luật', fx:S=>ch({money:earn(90,110)}), go:'>next'},
]};
SC.g_kid2 = {bg:'day', t:['Bảy phút. An không biết mình đã làm được bằng cách nào — có lẽ một chút Ngạ đã chạy trong chân ga.','Bà mẹ không kịp cảm ơn. Không sao.'], c:[{t:'Tiếp', go:'>next'}]};
SC.g_monk = {bg:'day', t:['Một chú tiểu chừng mười hai tuổi, đi từ chùa ra chợ mua rau.','Chú nhìn An qua gương chiếu hậu. “Anh ơi, sao anh có hai cái bóng vậy?”','An nhìn xuống đường. Chỉ có một cái bóng. Nhưng nó dài hơn bình thường.'], c:[
  {t:'Cười trừ', fx:S=>ch({money:earn(70,100)}), go:'>next'},
]};
SC.g_girl = {bg:'day', t:['Một cô gái khóc suốt chặng đường, ôm cái hộp quà chưa mở.','Tới nơi, cô nói: “Anh cầm cái này đi. Em không muốn thấy nó nữa.” Bên trong là một chiếc đồng hồ đeo tay.'], c:[
  {t:'Nhận rồi bán lấy tiền', fx:S=>ch({money:earn(200,260)}), go:'>next'},
  {t:'“Giữ lại đi. Mai mốt có khi chị muốn thấy.”', fx:S=>ch({money:earn(80,100),nhan:3}), go:'>next'},
]};

/* ---------------- KHỦNG HOẢNG CỦA MÁ ---------------- */
SC.mom_crisis = {bg:'hosp', on:S=>{S.flags.momCrisis=1;}, t:[
  '3 giờ sáng. Điện thoại reo. Bệnh viện.',
  'Má được chuyển vào phòng cấp cứu. Bác sĩ nói cần 1.200k cho thuốc ngay đêm nay.',
  'Ngạ|Ngươi biết ở đâu có tiền mà. Sòng bạc. Tiệm vàng. Một cú thôi.',
], c:S=>[
  {t:'Trả 1.200k', if:S=>S.money>=1200, cls:'light', fx:S=>{ch({money:-1200,momHp:40}); S.momPaid=S.day+3;}, go:'>map'},
  {t:'Hóa thân, đi “lấy” tiền từ sòng bài', cls:'dark', fx:S=>{ch({money:1200,ma:12,danh:-10}); ch({money:-1200,momHp:40}); S.momPaid=S.day+3; log('Tôi đã cướp tiền để cứu Má. Ngạ hài lòng.');}, go:'mom_crisis2'},
  {t:'Ký cho Má gắn chip Thiên Nhãn', if:S=>!S.flags.chipMom, fx:S=>{S.flags.chipMom=1; S.flags.offer=1; S.momPaid=S.day+999; ch({momHp:45}); log('Đêm Má cấp cứu, tôi đã ký cho Má gắn chip.');}, go:'>map'},
]};
SC.mom_crisis2 = {bg:'red', t:['Không ai chết. Nhưng Hải Thẹo — hoặc ai đó giống hắn — sẽ nhớ đêm nay rất lâu.','Má qua cơn nguy kịch. Má không biết tiền từ đâu ra. An sẽ không bao giờ kể.'], c:[{t:'Tiếp', go:'>map'}]};

/* ---------------- HỒI KẾT ---------------- */
SC.final_forced = {bg:'red', t:[
  '#Thành phố bốc cháy',
  'Đêm ấy, mọi con chip Thiên Nhãn trong thành phố đồng loạt sáng xanh. Hàng ngàn người đứng dậy giữa đường, mắt trống rỗng, rồi bắt đầu biến đổi.',
  'Trên đỉnh tháp Hưng Thịnh, một con mắt khổng lồ mở ra giữa trời.',
  'Không còn thời gian để điều tra. Không còn thời gian để chuẩn bị.',
  'Ngạ|Đến giờ ăn rồi, An.',
], c:[{t:'Lên tháp', cls:'main', go:'f1'}]};

SC.f1 = {bg:'night', on:S=>log('Đêm cuối cùng. Tôi lên tháp Hưng Thịnh.'), t:S=>{
  const L=['#Tháp Hưng Thịnh · 88 tầng','Mưa lớn. Tòa tháp kính phản chiếu cả thành phố, như một con mắt khổng lồ không chớp.'];
  if(S.flags.kimoAlly) L.push('Một vệt sáng vàng đáp xuống cạnh An. Kim Ô — Huy — đã tự rạch gáy, móc con chip ra, vết thương còn rỉ máu.','Kim Ô|Đi thôi, thằng không mặt. Lần này mặt trời đi cùng bóng tối.');
  if(S.flags.linhKnows) L.push('Tai nghe rè rè. Giọng Linh: “Em đang livestream từ ngoài cổng. Anh làm gì trong đó, cả thành phố sẽ thấy. Đừng làm em thất vọng.”');
  if(S.flags.keycard) L.push('An quẹt tấm thẻ từ của gã kỹ sư. Cửa thoát hiểm mở ra không một tiếng động.');
  else L.push('Cửa chính. Bốn vệ binh. Không có cách nào khác.');
  return L;
}, c:S=> S.flags.keycard ? [{t:'Lẻn vào cầu thang thoát hiểm', go:'f2'}] :
  [{t:'Hóa thân, phá cửa', cls:'main', fight:{e:'guard', win:'f2', lose:'f_lose1', loc:'tt', mercy:true, hpMul:S.flags.kimoAlly?.7:1.2}}]};
SC.f_lose1 = {bg:'red', t:['An ngã xuống bậc thềm đá. Mưa rửa máu trên mặt nạ.','Ngạ|Đứng dậy. Ta chưa ăn xong.'], c:[{t:'Đứng dậy', fx:S=>{S.hp=Math.round(S.maxhp*.7);}, go:'f1'}]};

SC.f2 = {bg:'lab', t:S=>{
  const L=['#Tầng 66','Hàng trăm khoang kính chứa đầy dung dịch xanh. Trong mỗi khoang là một con người, cuộn mình như thai nhi, sau gáy là ánh chip.','Những người mất tích. Bốn mươi bảy người của Linh. Và nhiều hơn nữa.'];
  if(S.flags.naMissing) L.push('Ở khoang số 214, một cô bé tóc ngắn. An nhận ra gương mặt trên những tấm ảnh dán vách chòi của Bin.');
  if(S.flags.chipMom) L.push('Trên màn hình giám sát: “Bệnh nhân Lê Thị Hoa — Bệnh viện Q5 — Trạng thái: SẴN SÀNG KÍCH HOẠT”. Má.');
  L.push('Ngạ|Bao nhiêu là thức ăn…');
  return L;
}, c:[
  {t:'Phá các khoang, cứu người trước', sub:'Mất máu và thời gian', cls:'light', fx:S=>{S.flags.freed=1; ch({hp:-20,nhan:8});}, go:'f2b'},
  {t:'Lên thẳng tầng 88', sub:'Cắt đầu rắn trước', go:'f3'},
  {t:'Để Ngạ ăn vài khoang', sub:'Sức mạnh cho trận cuối', cls:'dark', fx:S=>{ch({ma:20,hp:60,maxhp:10}); S.flags.ateFreed=1;}, go:'f3'},
]};
SC.f2b = {bg:'lab', t:S=>['Kính vỡ. Dung dịch tràn ra sàn. Từng người một ho sặc, mở mắt.', S.flags.naMissing?'Cô bé ở khoang 214 run rẩy hỏi: “Bin đâu? Em trai em đâu?” — “Đang chờ em,” An nói.':'Một ông cụ nắm tay An: “Cậu là ai?”', S.flags.kimoAlly?'Kim Ô|Tao lo dẫn họ xuống. Mày lên đi. Đừng chết.':'An chỉ cho họ lối cầu thang thoát hiểm, rồi một mình đi lên.'], c:[{t:'Lên tầng 88', go:'f3'}]};

SC.f3 = {bg:'red', t:S=>{
  const L=['#Tầng 88 — Lõi Thiên Nhãn','Một căn phòng tròn, trần kính, giữa phòng là một khối cầu như con mắt, nối hàng ngàn sợi cáp. Đứng trước nó: Đoàn Thế Hưng. Vest trắng. Không vũ trang.',
    'Hưng|Vô Diện. Hay ta nên gọi cậu là An? Shipper, 24 tuổi, mẹ nằm viện Quận 5. Thiên Nhãn thấy hết.',
    'Hưng|Cậu biết vì sao Thu chết không? Vì bà ấy nghĩ con người cần được bảo vệ khỏi cơn đói của chính mình. Ta thì nghĩ khác. Thành phố này đói. Ta chỉ cho cơn đói một cái lồng, và một chủ nhân.',
    'Hưng|Cậu và ta giống nhau. Cả hai đều từng là kẻ không ai nhìn thấy. Cả hai đều chọn đeo mặt nạ. Đứng cạnh ta. Mẹ cậu sẽ được chữa ở bệnh viện tốt nhất thế giới.'];
  if(S.flags.chipMom) L.push('Ông ta giơ một chiếc điều khiển nhỏ.','Hưng|Hoặc là… cậu biết đấy. Con chip trong gáy bà ấy rất ngoan.');
  return L;
}, c:S=>{
  const C=[{t:'Đứng về phía Hưng', cls:'dark', go:'end_join'}];
  if(S.flags.chipMom){
    if(S.flags.kimoAlly) C.push({t:'“Huy, bệnh viện Quận 5!”', sub:'Kim Ô bay nhanh hơn tín hiệu', cls:'light', fx:S=>{S.flags.momSaved='kimo';}, go:'f4'});
    if(S.flags.linhKnows && S.rel.linh>=30) C.push({t:'“Linh — cắt điện trạm phát!”', sub:'Linh đang ở ngay ngoài cổng', cls:'light', fx:S=>{S.flags.momSaved='linh';}, go:'f4'});
    C.push({t:'Để Ngạ nuốt tín hiệu', sub:'Ngạ +25. Cứu Má bằng cái giá của chính mình', cls:'dark', fx:S=>{S.flags.momSaved='nga'; ch({ma:25});}, go:'f4'});
  } else C.push({t:'“Không.”', cls:'main', go:'f4'});
  return C;
}};

SC.f4 = {bg:'red', t:S=>{
  const L=[];
  if(S.flags.momSaved==='kimo') L.push('Một vệt vàng xé ngang bầu trời về hướng Quận 5. Mười giây sau, tai nghe: “Má mày an toàn. Tao đang ngồi cạnh bà. Bà mời tao ăn cam.”');
  if(S.flags.momSaved==='linh') L.push('Toàn bộ khu Thủ Thiêm tắt điện một giây. Đủ để tín hiệu đứt. Giọng Linh, run run: “Em… em vừa đập một cái tủ điện bằng bình cứu hỏa. Đi đi!”');
  if(S.flags.momSaved==='nga') L.push('An để Ngạ vươn ra, theo những sợi cáp, nuốt trọn tín hiệu trước khi nó rời khỏi tháp. Cơn đói tràn vào anh như nước lũ. Nhưng ở Quận 5, Má vẫn ngủ yên.');
  L.push('Hưng thở dài, như người cha thất vọng.','Hưng|Vậy thì ta sẽ tự làm.','Ông ta bước vào khối cầu. Những sợi cáp quấn lấy ông, xuyên vào da. Con mắt khổng lồ mở ra — và nó là mắt của Hưng.');
  L.push('Ngạ|An. Nghe ta. Lần này hắn mạnh hơn ngươi. Để ta ra. Hết. Không giữ lại gì.');
  return L;
}, c:S=>[
  {t:'Thả Ngạ ra hoàn toàn', sub:`Ngạ +35 (hiện ${S.ma}). Kẻ thù yếu đi một nửa.`, cls:'dark', fx:S=>{S.flags.fullNga=1; ch({ma:35});}, go:'f_boss'},
  {t:'“Không. Lần này là tao.”', sub:'Chiến đấu như chính mình', cls:'light', fx:S=>ch({nhan:5}), go:'f_boss'},
]};
SC.f_boss = {bg:'red', t:S=>[
  S.flags.fullNga ? 'Bộ giáp nứt ra, mọc gai, khăn rằn hóa thành lửa đỏ. An không còn thấy rõ đâu là mình, đâu là nó.' : 'An siết nắm đấm. Khăn rằn bay ngược. Hai khe mắt — lần đầu tiên — không đỏ, mà trắng.',
  S.flags.kimoAlly && !S.flags.momSaved ? 'Kim Ô đáp xuống bên cạnh. “Mày đánh phía trước. Tao lo mấy sợi cáp.”' : '',
  'Thiên Nhãn Vương|NGƯƠI KHÔNG CÓ MẶT. VẬY TA SẼ CHO NGƯƠI MẮT CỦA TA.',
].filter(Boolean), c:S=>[{t:'TRẬN CUỐI', cls:'main', fight:{e:'boss', mercy:false, win:'f5', lose:'f_boss_lose', loc:'tt',
  hpMul:(S.flags.fullNga?.55:1)*(S.flags.kimoAlly?.85:1)*(S.flags.ateFreed?.9:1), noScale:true}}]};
SC.f_boss_lose = {bg:'red', t:['An bị quật xuống sàn kính. Bên dưới, cả thành phố lấp lánh.','Ngạ|Ngươi muốn chết ở đây à? Ngay trước mặt Má ngươi, trước mặt thằng nhóc Bin, trước mặt cả thành phố?'], c:[
  {t:'Đứng dậy', fx:S=>{S.hp=Math.round(S.maxhp*.8);}, go:'f_boss'},
  {t:'Để Ngạ đứng dậy thay', cls:'dark', fx:S=>{S.hp=S.maxhp; S.flags.fullNga=1; ch({ma:20});}, go:'f_boss'},
]};
SC.f5 = {bg:'dawn', on:S=>log('Thiên Nhãn Vương sụp đổ. Bình minh trên Thủ Thiêm.'), t:S=>[
  'Con mắt vỡ tan. Hàng ngàn con chip trên khắp thành phố đồng loạt tắt. Những người đang biến đổi giữa đường ngã quỵ — rồi tỉnh dậy, là người.',
  'Đoàn Thế Hưng nằm giữa đống cáp, già đi hai mươi tuổi, vẫn còn thở.',
  'Hưng|Giết ta đi. Cậu muốn mà. Ta thấy trong mắt cậu.',
  S.ma>=60 ? 'Ngạ|Đúng. Ta muốn. NGƯƠI muốn.' : 'Ngạ|…Ngươi muốn làm gì thì làm. Ta mệt rồi.',
  'Mặt trời mọc từ phía Đông, rọi qua trần kính. Trong ánh bình minh, An thấy mình phản chiếu trên mặt kính vỡ: bộ giáp, khăn rằn, gương mặt không có mặt.',
  'Câu hỏi cuối cùng không phải là Hưng. Là chính anh.',
], c:S=>[
  {t:'Để Hưng cho pháp luật. Giữ mặt nạ, biến mất vào thành phố.', cls:'main', go:S=>S.ma>=70?'end_dark':(S.nhan>=60&&S.ma<50?'end_hero':'end_anti')},
  {t:'Tháo mặt nạ trước máy quay', sub:'Để thành phố thấy mặt thật', cls:'light', go:'end_reveal'},
  {t:'Tháo đai, đập nát nó', sub:'Trả Ngạ về hư không. Trả mình về đời thường.', go:'end_normal'},
  {t:'Kết liễu Hưng', cls:'dark', fx:S=>ch({ma:15}), go:S=>S.ma>=100?'end_nga':'end_dark'},
]};

/* ---------------- KẾT THÚC ---------------- */
function epilogue(S){
  const L=[];
  if(S.flags.chipMom && S.flags.momSaved) L.push('Má xuất viện vào một sáng thứ Hai. Bà không bao giờ biết đêm đó con chip trong gáy mình đã sáng lên.');
  else if(S.momHp>=50) L.push('Má khỏe dần. Mỗi sáng bà vẫn hỏi An ăn cơm chưa.');
  else L.push('Má vẫn nằm viện. An vẫn đóng viện phí. Có những trận chiến không dùng nắm đấm được.');
  if(S.flags.debtDone) L.push(`Quán cóc của Tuấn có TV mới. ${S.flags.debtByFist?'Tuấn vẫn không biết ai đã xóa nợ cho mình.':'Tuấn vẫn bao cà phê cho An. Ly nào cũng bao.'}`);
  else if(S.flags.tuanDebt) L.push('Quán của Tuấn đóng cửa. Tuấn về quê. Anh không nhắn tin cho An nữa.');
  if(S.flags.naMissing) L.push(S.flags.freed?'Bin và chị Na dọn về ở với Bà Tư. Bin vẫn ăn ké bánh mì, nhưng không trộm ví ai nữa.':'Người ta tìm thấy chị Na giữa đống đổ nát tầng 66. Bin không bao giờ biết ai đã mở đường cho chị ra.');
  if(S.flags.kimoAlly) L.push('Kim Ô vẫn bay trên bầu trời thành phố — lần này không có máy quay, không có hợp đồng quảng cáo.');
  else if(S.flags.kimoEaten) L.push('Trịnh Quang Huy ngồi xe lăn trở lại. Thỉnh thoảng anh nhìn lên trời, rất lâu.');
  if(S.flags.linhKnows) L.push('Bài báo của Linh về Hưng Thịnh được đăng trên mười hai tờ báo quốc tế. Trong bài, Vô Diện chỉ được nhắc đến một lần: “một người không cần được nhìn thấy”.');
  if(S.purpose) L.push('An|'+PURPOSE[S.purpose].line);
  return L;
}
const ENDINGS = {
  end_hero:  {title:'Người Hùng Không Tên', bg:'dawn', t:S=>['Đoàn Thế Hưng bị bắt sáng hôm đó. Không ai biết ai đã trói ông ta trước cửa trụ sở công an.','Vô Diện vẫn xuất hiện, thỉnh thoảng. Một bóng đen trên mái nhà, một dải khăn rằn đỏ trong cơn mưa. Trẻ con Sài Gòn có một trò chơi mới: vẽ một gương mặt không mặt lên tường, và bên dưới viết “Ở đây có người canh”.','Ban ngày, An chạy xe. Không ai nhớ mặt shipper. Anh thấy điều đó… ổn.','Ngạ vẫn ở đó. Nhưng nó đã thôi đói — hoặc An đã học được cách cho nó ăn thứ khác.']},
  end_anti:  {title:'Phản Anh Hùng', bg:'night', t:S=>['Hưng ra tòa. Thành phố được cứu. Nhưng không ai cảm ơn Vô Diện.','Báo chí vẫn gọi anh là “mối đe dọa”. Cảnh sát vẫn treo thưởng. Những người anh cứu vẫn lùi lại một bước khi thấy anh.','An chấp nhận điều đó. Anh không làm để được yêu. Anh làm vì nếu anh không làm, sẽ không ai làm.','Mỗi đêm, anh và Ngạ ngồi trên mái nhà, cãi nhau như hai ông già. Không ai thắng. Có lẽ đó chính là thăng bằng.']},
  end_dark:  {title:'Bóng Đêm Của Thành Phố', bg:'red', t:S=>['Thiên Nhãn sụp đổ. Nhưng thành phố không trở lại như cũ.','Bọn côn đồ không còn dám ra đường. Bọn tham nhũng ngủ không yên. Tội phạm giảm 80%. Và cả thành phố sống trong nỗi sợ một bóng đen không mặt.','An đã trở thành thứ trật tự mà anh từng chiến đấu chống lại — chỉ khác ở chỗ không có con chip nào. Chỉ có nỗi sợ.','Ngạ|Ta đã nói rồi. Ngươi và Hưng giống nhau. Chỉ là ngươi thắng.']},
  end_reveal:{title:'Lộ Diện', bg:'dawn', t:S=>S.danh>=15?['An tháo mặt nạ. Trước ống kính của Linh. Trước cả thành phố đang xem livestream.','“Tôi tên Nguyễn Văn An. Tôi là shipper. Tôi không phải người hùng. Tôi chỉ là người đã thấy, và không thể giả vờ không thấy.”','Ba ngày sau, cả ngàn người tới đứng trước phòng trọ ở Bình Thạnh. Không phải để bắt anh. Họ mang theo cơm, mang theo hoa, mang theo con cái.','Thành phố đã có một gương mặt để tin. Và đó là gương mặt của một người bình thường.']:['An tháo mặt nạ trước máy quay.','Ngay đêm đó, ảnh anh tràn ngập mạng xã hội — bên cạnh những clip máu me, những hiện trường kinh hoàng.','Má bị ném đá vào cửa sổ phòng bệnh. Cảnh sát phát lệnh truy nã.','An biến mất khỏi Sài Gòn. Người ta đồn anh ở đâu đó ngoài Trung, chạy xe ôm, không đeo đai. Người ta đồn Ngạ vẫn theo anh, như một cái bóng dài hơn bình thường.']},
  end_normal:{title:'Người Bình Thường', bg:'dawn', t:S=>['An tháo chiếc đai. Lần này nó không cưỡng lại. Anh đập nó vào cột bê tông cho tới khi khóa đai vỡ làm đôi.','Ngạ|…An. Ta… vẫn ở đây. Ngươi biết mà. Ta luôn ở đây.','An|Tao biết. Nhưng giờ tao biết mày tên gì rồi.','Anh quay về chạy xe. Đi thăm Má. Ngồi quán Tuấn. Thỉnh thoảng lên chùa quét lá với thầy Tâm.','Có những đêm, nghe tiếng thét trong hẻm, anh vẫn chạy tới — không giáp, không mặt nạ. Chỉ một thằng shipper với cái điện thoại gọi 113. Hóa ra như vậy cũng đủ, nhiều lần hơn anh tưởng.']},
  end_join:  {title:'Con Mắt Thứ Hai', bg:'red', t:S=>['An cúi đầu.','Hưng|Khôn ngoan.','Sáu tháng sau, Thiên Nhãn phủ khắp thành phố. Má được chữa ở Singapore. Vô Diện trở thành “Đội trưởng an ninh” của Hưng Thịnh, đứng cạnh Kim Ô trên những tấm biển quảng cáo.','Đêm nào An cũng mơ thấy tầng 66.','Ngạ|Ngươi đói được nhìn thấy. Giờ cả thành phố nhìn ngươi. Vậy mà ngươi vẫn đói. Lạ thật.']},
  end_nga:   {title:'Ngạ Vương', bg:'red', t:S=>['Không còn An nữa.','Thứ đứng dậy trong bộ giáp đen cao hơn, gầy hơn, và cái mặt nạ không có miệng giờ đã có miệng.','Ngạ|Cảm ơn, An. Thân xác này rất tốt.','Đêm đó, thành phố có một vị vua mới. Nó không cần chip để điều khiển ai. Nó chỉ cần đói.','Ở đâu đó, sâu bên trong, một thằng shipper 24 tuổi vẫn đang gõ cửa. Không ai mở.']},
  end_buong: {title:'Buông Bỏ', bg:'night', t:S=>['An giật mạnh. Da thịt rách. Chiếc đai rơi xuống sàn phòng trọ, im lặng như một món đồ cũ.','Sáng hôm sau, anh ném nó xuống sông Sài Gòn từ cầu Thủ Thiêm.',...(S.threat>=60?['Ba tháng sau, Thiên Nhãn được kích hoạt. Thành phố chìm trong hỗn loạn. An xem tin tức từ quê nhà ở Bến Tre, tay run run cầm ly trà.']:S.flags.kimoAlly?['Kim Ô một mình đột nhập tháp Hưng Thịnh. Anh thắng — với cái giá là đôi chân. Thành phố được cứu bởi một người hùng khác.']:['Hưng Thịnh tiếp tục lớn mạnh. Những người mất tích tiếp tục mất tích. Không ai biết đã từng có một người có thể ngăn chuyện đó lại.']),'An sống tiếp. Bình thường. An toàn.','Đôi khi, nghe tiếng còi xe cứu thương, anh vẫn đếm.']},
};
for(const k in ENDINGS){
  const E=ENDINGS[k];
  SC[k]={bg:E.bg, end:true, on:S=>{S.ended=k; log('KẾT THÚC: '+E.title); saveEnding(k);}, t:S=>{
    const L=['#'+E.title, ...E.t(S)];
    if(!['end_nga','end_join','end_buong'].includes(k)) L.push(...epilogue(S));
    return L;
  }, c:[{t:'Xem lại hành trình', cls:'main', go:'credits'}]};
}
SC.credits = {bg:'night', t:S=>{
  const got=getEndings();
  return ['#Hành trình của An',
    `Kết thúc: ${ENDINGS[S.ended]?ENDINGS[S.ended].title:'?'}`,
    `Số ngày: ${S.day} · Cấp độ: ${S.lv}`,
    `Nhân: ${S.nhan} · Ngạ: ${S.ma} · Danh tiếng: ${danhLabel(S.danh)}`,
    `Tha: ${S.spares} · Diệt: ${S.kills} · Nuốt: ${S.absorbs}`,
    `Mảnh ghép bản ngã: ${S.shards.length}/${Object.keys(SHARDS).length}`,
    `Các kết thúc đã mở: ${got.length}/${Object.keys(ENDINGS).length} — ${got.map(k=>ENDINGS[k].title).join(', ')}`,
    '!Mỗi lựa chọn mở ra một con đường khác. Không có con đường nào là “đúng”.',
  ];
}, c:[{t:'Hành trình mới', cls:'main', go:'@restart'}, {t:'Về màn hình chính', go:'@title'}]};
