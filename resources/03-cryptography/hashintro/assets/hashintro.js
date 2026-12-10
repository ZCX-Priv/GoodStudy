/* 哈希算法课件脚本。
   逻辑来源：源站 teach-page 模板（步骤演示 / 悬停词典 / 自测）+ 页面自定义逻辑
   （MD5 / SHA-1 / SHA-256 / SM3 纯 JS 实现与五类场景演示）。
   与源站一致地保留全部交互行为；差异只有三处：
   1. 删除顶部导航的滚动高亮（页码导航已按设计系统移除，章节定位交给 courseware-kit 的 KitSpy）；
   2. 状态文案去掉对勾与叉号符号，改成纯文字；
   3. 按 Chrome 80 约束改写：避开 05-chrome80.md 列出的禁用 API 与逻辑赋值运算符。 */

/* ══════ 模板通用逻辑：步骤演示 / 悬停词典 / 自测 ══════ */
(function(){
  "use strict";
  var $ = function(s,r){ return (r||document).querySelector(s); };
  var $$ = function(s,r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); };

  /* 步骤演示：STEPS 数据驱动 */
  var STEPS = [
    { title:'步骤 1 · 填充（Padding）', text:'"hello" 只有 5 个字节（40 位）。先在末尾补一个 0x80，再补若干个 0x00，最后用 8 个字节写入原始数据的位长度（40 = 0x28）——总长度必须凑成 512 位的整数倍。',
      mem:'<div class="mini-mem"><div class="col"><h5>原始数据（5 字节）</h5><div class="row"><span>内容</span><span class="v">68 65 6c 6c 6f</span></div><div class="row"><span>位长度</span><span class="v">40 位</span></div><div class="row"><span>补到</span><span class="pend">512 位</span></div></div><div class="col"><h5>填充后（64 字节）</h5><div class="row"><span>数据 + 0x80 + 0x00…</span><span class="ok">前 56 字节</span></div><div class="row"><span>末尾写长度</span><span class="ok">… 00 00 00 28</span></div><div class="row"><span>块数</span><span class="ok">1 块</span></div></div></div>' },
    { title:'步骤 2 · 分块（Chunking）', text:'把填充后的数据按 512 位（64 字节）切块。"hello" 只占 1 块；一部 2 GB 的电影则要切成约 3400 万块，一块接一块地送进压缩函数。',
      mem:'<div class="mini-mem"><div class="col"><h5>块列表</h5><ul class="list"><li class="found">块 1 · 64 字节（本例仅此一块）</li></ul></div><div class="col"><h5>每块再细拆</h5><div class="row"><span>16 个 32 位字</span><span class="v">W0 … W15</span></div><div class="row"><span>每字 4 字节</span><span class="v">大端序读入</span></div><div class="row"><span>进入压缩函数</span><span class="ok">准备就绪</span></div></div></div>' },
    { title:'步骤 3 · 迭代压缩（Compression）', text:'8 个 32 位寄存器 a~h 从一组固定常数出发。每个块执行 64 轮混合运算：移位、异或、加常数表 K……并且<b>上一块的输出会作为下一块的输入</b>，环环相扣像一条链。',
      mem:'<div class="mini-mem"><div class="col"><h5>工作寄存器（32 位 ×8）</h5><div class="row"><span>初值</span><span class="v">6a09e667 bb67ae85 …</span></div><div class="row"><span>每轮被搅动</span><span class="ok">64 轮 × 每块</span></div></div><div class="col"><h5>轮函数原料</h5><div class="row"><span>常数表</span><span class="v">K[0..63]</span></div><div class="row"><span>消息字</span><span class="v">W0 … W15</span></div><div class="row"><span>运算</span><span class="v">移位 / 异或 / 加法</span></div></div></div>' },
    { title:'步骤 4 · 输出摘要（Digest）', text:'全部块处理完，把最终 8 个寄存器（共 256 位）按顺序连成十六进制串——这就是 "hello" 的 SHA-256 指纹：5 字节的输入，永远得到 64 个字符的输出。',
      mem:'<div class="mini-mem"><div class="col"><h5>最终寄存器</h5><div class="row"><span>a b c d e f g h</span><span class="v">8 × 32 位</span></div><div class="row"><span>顺序拼接</span><span class="ok">256 位</span></div></div><div class="col"><h5>SHA-256("hello")</h5><div class="row"><span class="v">2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824</span></div><div class="row"><span>长度</span><span class="ok">64 个十六进制字符</span></div></div></div>' }
  ];
  var demoPanel=$('#demoPanel'), demoStepEls=$$('#demoSteps .step'), demoNext=$('#demoNext'), demoReset=$('#demoReset');
  var curStep=0;
  function renderStep(i){
    if(!demoPanel) return;
    var d=STEPS[i];
    demoPanel.innerHTML='<h3>'+d.title+'</h3><p class="step-text">'+d.text+'</p>'+d.mem;
    demoStepEls.forEach(function(el,idx){
      el.classList.remove('active');
      el.classList.remove('done');
      if(idx<i) el.classList.add('done');
      else if(idx===i) el.classList.add('active');
    });
    demoNext.textContent=(i===STEPS.length-1)?'完成':'下一步 →';
    demoNext.disabled=(i===STEPS.length-1);
  }
  if(demoPanel){
    demoStepEls.forEach(function(el,idx){ el.addEventListener('click',function(){ curStep=idx; renderStep(curStep); }); });
    demoNext.addEventListener('click',function(){ if(curStep<STEPS.length-1){ curStep++; renderStep(curStep); } });
    demoReset.addEventListener('click',function(){ curStep=0; renderStep(0); demoNext.disabled=false; });
    renderStep(0);
  }

  /* 悬停词典（章节时间线与术语共用） */
  var tipEl=document.createElement('div'); tipEl.id='tip'; document.body.appendChild(tipEl);
  function showTip(el){
    var raw=el.dataset.tip; if(!raw) return;
    var i=raw.indexOf('|'); var head=i>-1?raw.slice(0,i):''; var body=i>-1?raw.slice(i+1):raw;
    tipEl.innerHTML=(head?'<span class="tt-h">'+head+'</span>':'')+body;
    tipEl.classList.add('show');
    var r=el.getBoundingClientRect(); var tw=tipEl.offsetWidth, th=tipEl.offsetHeight;
    var x=r.left+r.width/2-tw/2, y=r.top-th-10;
    if(y<8) y=r.bottom+10;
    x=Math.max(8,Math.min(x,window.innerWidth-tw-8));
    tipEl.style.left=x+'px'; tipEl.style.top=y+'px';
  }
  function hideTip(){ tipEl.classList.remove('show'); }
  document.addEventListener('mouseover',function(e){ var el=e.target.closest('.tip-t'); if(el) showTip(el); });
  document.addEventListener('mouseout',function(e){ var el=e.target.closest('.tip-t'); if(el && !(e.relatedTarget&&el.contains(e.relatedTarget))) hideTip(); });
  document.addEventListener('focusin',function(e){ var el=e.target.closest('.tip-t'); if(el) showTip(el); });
  document.addEventListener('focusout',function(e){ var el=e.target.closest('.tip-t'); if(el) hideTip(); });
  window.addEventListener('scroll',hideTip,true);
  window.addEventListener('resize',hideTip);

  /* 自测：单选 / 多选 / 排序，即时反馈 */
  var quizScore=$('#quizScore'), quizQs=$$('.quiz .q');
  var answered=0, score=0;
  var bump=function(good){
    answered++; if(good) score++;
    if(quizScore) quizScore.textContent='已答 '+answered+' / '+quizQs.length+' · 答对 '+score;
  };
  quizQs.forEach(function(q){
    var type=q.dataset.type||'single'; var why=$('.why',q); var opts=$$('.opt',q);
    if(type==='single'){
      var correct=q.dataset.a;
      opts.forEach(function(o){
        o.addEventListener('click',function(){
          opts.forEach(function(x){ x.disabled=true; });
          opts.forEach(function(x){ if(x.dataset.v===correct) x.classList.add('right'); });
          var good=(o.dataset.v===correct); if(!good) o.classList.add('wrong');
          if(why) why.classList.add('show');
          bump(good);
        });
      });
    }
    if(type==='multi'){
      var correctSet=new Set((q.dataset.a||'').split(',')); var check=$('.check-btn',q);
      opts.forEach(function(o){ o.addEventListener('click',function(){ o.classList.toggle('sel'); }); });
      check.addEventListener('click',function(){
        var good=true;
        opts.forEach(function(o){
          o.disabled=true;
          var v=o.dataset.v, sel=o.classList.contains('sel');
          if(correctSet.has(v)){ o.classList.add('right'); if(!sel) good=false; }
          else if(sel){ o.classList.add('wrong'); good=false; }
        });
        check.disabled=true; if(why) why.classList.add('show'); bump(good);
      });
    }
    if(type==='order'){
      var checkO=$('.check-btn',q), redo=$('.redo-btn',q); var seq=0;
      opts.forEach(function(o){
        var badge=document.createElement('i'); badge.className='seq'; o.insertBefore(badge, o.firstChild);
        o.addEventListener('click',function(){
          if(o.classList.contains('picked')||o.disabled) return;
          o.classList.add('picked'); seq++; badge.textContent=seq;
        });
      });
      redo.addEventListener('click',function(){
        seq=0;
        opts.forEach(function(o){ o.classList.remove('picked'); var b=$('.seq',o); if(b) b.textContent=''; });
      });
      checkO.addEventListener('click',function(){
        var good=true;
        opts.forEach(function(o){
          o.disabled=true;
          var b=$('.seq',o); var got=b?b.textContent:'';
          if(String(got)===String(o.dataset.v)) o.classList.add('right');
          else { o.classList.add('wrong'); good=false; }
        });
        checkO.disabled=true; redo.disabled=true; if(why) why.classList.add('show'); bump(good);
      });
    }
  });
})();


/* ══════ 页面自定义逻辑：四种哈希实现 + 实验室 + 五大场景 ══════ */
(function(){
  "use strict";
  const $ = (s,r=document)=>r.querySelector(s);
  const $$ = (s,r=document)=>[...r.querySelectorAll(s)];
  const enc = s => new TextEncoder().encode(s);
  const hex = n => { let s=''; for(let i=0;i<4;i++) s+=((n>>>(i*8))&0xff).toString(16).padStart(2,'0'); return s; };

  /* ── MD5（RFC 1321）── */
  function md5(data){
    const len=data.length, bitLen=len*8;
    const padded=new Uint8Array((((len+8)>>6)+1)*64);
    padded.set(data); padded[len]=0x80;
    const dv=new DataView(padded.buffer);
    dv.setUint32(padded.length-8, bitLen>>>0, true);
    dv.setUint32(padded.length-4, Math.floor(bitLen/4294967296), true);
    const K=new Uint32Array(64);
    for(let i=0;i<64;i++) K[i]=Math.floor(Math.abs(Math.sin(i+1))*4294967296);
    const S=[7,12,17,22,5,9,14,20,4,11,16,23,6,10,15,21];
    const rotl=(x,n)=>((x<<n)|(x>>>(32-n)))>>>0;
    let a0=0x67452301,b0=0xefcdab89,c0=0x98badcfe,d0=0x10325476;
    for(let off=0;off<padded.length;off+=64){
      const M=new Uint32Array(16);
      for(let i=0;i<16;i++) M[i]=dv.getUint32(off+i*4,true);
      let A=a0,B=b0,C=c0,D=d0;
      for(let i=0;i<64;i++){
        let F,g;
        if(i<16){F=(B&C)|(~B&D);g=i;}
        else if(i<32){F=(D&B)|(~D&C);g=(5*i+1)%16;}
        else if(i<48){F=B^C^D;g=(3*i+5)%16;}
        else{F=C^(B|~D);g=(7*i)%16;}
        F=(F+A+K[i]+M[g])>>>0;
        A=D;D=C;C=B;
        B=(B+rotl(F,S[(i>>4)*4+(i&3)]))>>>0;
      }
      a0=(a0+A)>>>0;b0=(b0+B)>>>0;c0=(c0+C)>>>0;d0=(d0+D)>>>0;
    }
    return hex(a0)+hex(b0)+hex(c0)+hex(d0);
  }

  /* ── SHA-1（FIPS 180）── */
  function sha1(data){
    const len=data.length, bitLen=len*8;
    const padded=new Uint8Array((((len+8)>>6)+1)*64);
    padded.set(data); padded[len]=0x80;
    const dv=new DataView(padded.buffer);
    dv.setUint32(padded.length-8, Math.floor(bitLen/4294967296));
    dv.setUint32(padded.length-4, bitLen>>>0);
    let h0=0x67452301,h1=0xEFCDAB89,h2=0x98BADCFE,h3=0x10325476,h4=0xC3D2E1F0;
    const w=new Uint32Array(80);
    for(let off=0;off<padded.length;off+=64){
      for(let i=0;i<16;i++) w[i]=dv.getUint32(off+i*4);
      for(let i=16;i<80;i++){const x=w[i-3]^w[i-8]^w[i-14]^w[i-16];w[i]=((x<<1)|(x>>>31))>>>0;}
      let a=h0,b=h1,c=h2,d=h3,e=h4;
      for(let i=0;i<80;i++){
        let f,k;
        if(i<20){f=(b&c)|(~b&d);k=0x5A827999;}
        else if(i<40){f=b^c^d;k=0x6ED9EBA1;}
        else if(i<60){f=(b&c)|(b&d)|(c&d);k=0x8F1BBCDC;}
        else{f=b^c^d;k=0xCA62C1D6;}
        const t=((((a<<5)|(a>>>27))>>>0)+(f>>>0)+e+k+w[i])>>>0;
        e=d;d=c;c=((b<<30)|(b>>>2))>>>0;b=a;a=t;
      }
      h0=(h0+a)>>>0;h1=(h1+b)>>>0;h2=(h2+c)>>>0;h3=(h3+d)>>>0;h4=(h4+e)>>>0;
    }
    return [h0,h1,h2,h3,h4].map(n=>n.toString(16).padStart(8,'0')).join('');
  }

  /* ── SHA-256（FIPS 180-4）── */
  const K256=new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  function sha256(data){
    const len=data.length, bitLen=len*8;
    const padded=new Uint8Array((((len+8)>>6)+1)*64);
    padded.set(data); padded[len]=0x80;
    const dv=new DataView(padded.buffer);
    dv.setUint32(padded.length-8, Math.floor(bitLen/4294967296));
    dv.setUint32(padded.length-4, bitLen>>>0);
    const H=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
    const w=new Uint32Array(64);
    const rotr=(x,n)=>((x>>>n)|(x<<(32-n)))>>>0;
    for(let off=0;off<padded.length;off+=64){
      for(let i=0;i<16;i++) w[i]=dv.getUint32(off+i*4);
      for(let i=16;i<64;i++){
        const s0=rotr(w[i-15],7)^rotr(w[i-15],18)^(w[i-15]>>>3);
        const s1=rotr(w[i-2],17)^rotr(w[i-2],19)^(w[i-2]>>>10);
        w[i]=(w[i-16]+s0+w[i-7]+s1)>>>0;
      }
      let a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
      for(let i=0;i<64;i++){
        const S1=rotr(e,6)^rotr(e,11)^rotr(e,25);
        const ch=(e&f)^(~e&g);
        const t1=(h+S1+ch+K256[i]+w[i])>>>0;
        const S0=rotr(a,2)^rotr(a,13)^rotr(a,22);
        const maj=(a&b)^(a&c)^(b&c);
        const t2=(S0+maj)>>>0;
        h=g;g=f;f=e;e=(d+t1)>>>0;
        d=c;c=b;b=a;a=(t1+t2)>>>0;
      }
      H[0]=(H[0]+a)>>>0;H[1]=(H[1]+b)>>>0;H[2]=(H[2]+c)>>>0;H[3]=(H[3]+d)>>>0;
      H[4]=(H[4]+e)>>>0;H[5]=(H[5]+f)>>>0;H[6]=(H[6]+g)>>>0;H[7]=(H[7]+h)>>>0;
    }
    return [...H].map(n=>n.toString(16).padStart(8,'0')).join('');
  }

  /* ── SM3（GB/T 32905-2016）── */
  function sm3(data){
    const len=data.length, bitLen=len*8;
    const padded=new Uint8Array((((len+8)>>6)+1)*64);
    padded.set(data); padded[len]=0x80;
    const dv=new DataView(padded.buffer);
    dv.setUint32(padded.length-8, Math.floor(bitLen/4294967296));
    dv.setUint32(padded.length-4, bitLen>>>0);
    const rotl=(x,n)=>((x<<n)|(x>>>(32-n)))>>>0;
    const P0=x=>(x^rotl(x,9)^rotl(x,17))>>>0;
    const P1=x=>(x^rotl(x,15)^rotl(x,23))>>>0;
    const V=Uint32Array.from([0x7380166f,0x4914b2b9,0x172442d7,0xda8a0600,0xa96f30bc,0x163138aa,0xe38dee4d,0xb0fb0e4e]);
    const W=new Uint32Array(68), Wp=new Uint32Array(64);
    for(let off=0;off<padded.length;off+=64){
      for(let i=0;i<16;i++) W[i]=dv.getUint32(off+i*4);
      for(let i=16;i<68;i++) W[i]=P1(W[i-16]^W[i-9]^rotl(W[i-3],15))^rotl(W[i-13],7)^W[i-6];
      for(let i=0;i<64;i++) Wp[i]=W[i]^W[i+4];
      let A=V[0],B=V[1],C=V[2],D=V[3],E=V[4],F=V[5],G=V[6],H=V[7];
      for(let j=0;j<64;j++){
        const T=j<16?0x79cc4519:0x7a879d8a;
        const SS1=rotl((rotl(A,12)+E+rotl(T,j%32))>>>0,7);
        const SS2=SS1^rotl(A,12);
        const FF=j<16?(A^B^C):((A&B)|(A&C)|(B&C));
        const GG=j<16?(E^F^G):((E&F)|(~E&G));
        const TT1=(FF+D+SS2+Wp[j])>>>0;
        const TT2=(GG+H+SS1+W[j])>>>0;
        D=C;C=rotl(B,9);B=A;A=TT1;
        H=G;G=rotl(F,19);F=E;E=P0(TT2);
      }
      V[0]^=A;V[1]^=B;V[2]^=C;V[3]^=D;V[4]^=E;V[5]^=F;V[6]^=G;V[7]^=H;
    }
    return [...V].map(n=>n.toString(16).padStart(8,'0')).join('');
  }

  /* ── 通用小工具 ── */
  const group8 = h => h.replace(/(.{8})/g,'$1 ').trim();
  const trunc  = h => h.slice(0,32)+'…';
  function diffHTML(h, prev){
    if(!prev || prev.length!==h.length) return h;
    let out='';
    for(let i=0;i<h.length;i++){
      out += (h[i]===prev[i]) ? h[i] : '<span class="dif">'+h[i]+'</span>';
    }
    return out;
  }
  function setPill(el, cls, txt){
    el.className='pill '+cls;
    el.textContent=txt;
  }
  /* ── 步进引擎：流程拆为多步，每步完成后等用户点"下一步" ── */
  let flowQueue=null, flowIdx=0, flowBusy=false, flowBtn=null, flowUnlock=null;
  function flowRunning(){ return flowQueue!==null; }
  function startFlow(btn, steps, lockBtns, done){
    flowBtn=btn; flowQueue=steps; flowIdx=0;
    flowUnlock=()=>{ (lockBtns||[]).forEach(b=>{ if(b) b.disabled=false; }); if(done) done(); };
    (lockBtns||[]).forEach(b=>{ if(b) b.disabled=true; });
    btn.style.display='inline-block'; btn.disabled=true; btn.textContent='…';
    advanceFlow();
  }
  async function advanceFlow(){
    if(!flowQueue || flowBusy) return;
    flowBusy=true;
    flowBtn.disabled=true; flowBtn.textContent='处理中…';
    await flowQueue[flowIdx].run();
    flowIdx++;
    if(flowIdx < flowQueue.length){
      flowBtn.disabled=false;
      flowBtn.textContent='下一步：' + flowQueue[flowIdx].label + ' →';
    }else{
      flowBtn.disabled=true;
      flowQueue=null;
      (flowUnlock||(()=>{}))();
      flowBtn.style.display='none';
    }
    flowBusy=false;
  }
  ['#flowNext4','#flowNext5'].forEach(id=>{
    const b=document.querySelector(id);
    if(b) b.addEventListener('click',()=>advanceFlow());
  });

  /* ═══ 第 4 章 · 哈希实验室 ═══ */
  const labIn=$('#labIn');
  const ALGS=[
    {id:'labMd5',fn:md5,name:'MD5'},
    {id:'labSha1',fn:sha1,name:'SHA-1'},
    {id:'labSha256',fn:sha256,name:'SHA-256'},
    {id:'labSm3',fn:sm3,name:'SM3'}
  ];
  const prevH={};
  function renderLab(){
    const v=enc(labIn.value);
    $('#labMeta').textContent=`当前输入 ${v.length} 字节`;
    ALGS.forEach(a=>{
      const h=a.fn(v);
      $('#'+a.id+' .hv').innerHTML=diffHTML(h,prevH[a.id]);
      prevH[a.id]=h;
    });
  }
  labIn.addEventListener('input',renderLab);
  $$('[data-lab-text]').forEach(b=>b.addEventListener('click',()=>{labIn.value=b.dataset.labText;renderLab();}));
  renderLab();

  /* ═══ 场景一 · 数据身份识别（MD5） ═══ */
  const idIn=$('#idIn');
  function renderId(){
    const v=enc(idIn.value);
    const h=md5(v);
    $('#icName').textContent=idIn.value.split('\n')[0].slice(0,26)||'（未命名数据）';
    $('#icMeta').textContent=`数据大小：${v.length} 字节 · 身份证号长度：恒为 32 字符`;
    $('#icNo').textContent=group8(h);
  }
  idIn.addEventListener('input',renderId);
  renderId();

  /* ═══ 场景二 · 快速鉴别数据是否相同（SHA-1） ═══ */
  const FILE_SIZE=524288;                        // 512 KB 数据文件
  const FILE_A=new Uint8Array(FILE_SIZE);
  for(let i=0;i<FILE_SIZE;i++) FILE_A[i]=(i*13+0x1F)&0xFF;
  const FILE_B=FILE_A.slice();
  FILE_B[27]=(FILE_B[27]+1)&0xFF;                // 与 A 相比：仅 1 个字节 +1
  const fhA=$('#fhA'), fhB=$('#fhB'), cmpPill=$('#cmpPill'), cmpCost=$('#cmpCost');
  const dumpA=$('#dumpA'), dumpB=$('#dumpB'), dumpNote=$('#dumpNote');
  function renderDump(el, buf, highlight){
    let html='';
    for(let r=0;r<4;r++){
      let row='0x'+(r*16).toString(16).padStart(4,'0')+'  ';
      for(let c=0;c<16;c++){
        const idx=r*16+c;
        const b=buf[idx].toString(16).padStart(2,'0');
        row+=(highlight&&idx===27)?'<span class="mod">'+b+'</span>':b;
        row+=(c===7?'  ':' ');
      }
      html+=row+'\n';
    }
    el.innerHTML=html;
  }
  function resetCmp(){
    fhA.textContent='—'; fhB.textContent='—';
    renderDump(dumpA,FILE_A,false); renderDump(dumpB,FILE_B,false);
    setPill(cmpPill,'wait','两个文件同名、同大小、同图标——先算指纹试试');
    cmpCost.textContent='两个文件各 512 KB。逐字节比对要来回搬运 1 MB 数据；指纹比对只碰 80 个字符。';
    dumpNote.textContent='';
  }
  $('#btnFileHash').addEventListener('click',()=>{
    fhA.textContent=sha1(FILE_A); fhB.textContent=sha1(FILE_B);
    setPill(cmpPill,'bad','指纹不同 → 这两个"看起来完全一样"的文件，内容其实不同！');
    cmpCost.textContent='比对成本：只比对了 2 × 40 个十六进制字符（160 位指纹）。若人眼逐字节核对 2 × 524,288 个字节，几乎不可能找出差别在哪。';
  });
  $('#btnDump').addEventListener('click',()=>{
    renderDump(dumpA,FILE_A,true); renderDump(dumpB,FILE_B,true);
    const a=FILE_A[27].toString(16).padStart(2,'0'), b=FILE_B[27].toString(16).padStart(2,'0');
    dumpNote.innerHTML=`逐字节对比结果：全部 <b>${FILE_SIZE}</b> 个字节中，只有第 <b>28</b> 字节不同（两栏红字标出）——文件 A 是 <code class="inline">0x${a}</code>，文件 B 是 <code class="inline">0x${b}</code>，数值恰好<b>相差 1</b>，其余 ${FILE_SIZE-1} 个字节完全一样。就这么一点差异，两个文件的指纹已经面目全非——这就是<b>雪崩效应</b>。`;
    setPill(cmpPill,'wait','差异只有 1 个字节 · 指纹却截然不同');
  });
  $('#btnFileReset').addEventListener('click',resetCmp);
  resetCmp();

  /* ═══ 场景三 · 文件是否被篡改（SHA-256） ═══ */
  const ORIG='《项目合作合同》（节选）\n甲方：晨光科技有限公司\n乙方：陈同学\n第四条：合作金额为人民币 100,000 元\n第七条：本合同经双方电子签章后生效。';
  const OFFICIAL=sha256(enc(ORIG));
  let tampered=false;
  const fileBox=$('#fileBox'), vPill=$('#vPill'), vTxt=$('#vTxt');
  $('#offHash').textContent=group8(OFFICIAL);
  function renderFile(){
    if(tampered){
      fileBox.innerHTML=ORIG.replace('100,000 元','<span class="mod">900,000 元</span>');
    }else{
      fileBox.textContent=ORIG;
    }
  }
  $('#btnVerify').addEventListener('click',()=>{
    const cur=tampered?ORIG.replace('100,000 元','900,000 元'):ORIG;
    const local=sha256(enc(cur));
    if(local===OFFICIAL){
      setPill(vPill,'ok','指纹一致 — 文件完整，未被篡改');
      vTxt.textContent=`本地计算 ${group8(local)}　与官方值相同，可以放心使用。`;
    }else{
      setPill(vPill,'bad','指纹不一致 — 文件已被篡改！');
      vTxt.innerHTML=`本地计算　${group8(local)}<br>官方公布　${group8(OFFICIAL)}<br>两个指纹完全不同——哪怕文件只被改了一个字符，也会是这种结果。<b>这份文件不可信，请从官方渠道重新下载。</b>`;
    }
  });
  $('#btnTamper').addEventListener('click',()=>{
    if(tampered) return;
    tampered=true; renderFile();
    vTxt.textContent='传输途中，有人把合同金额改掉了（100,000 → 900,000，红字标出）。表面几乎看不出差别——点"① 本地计算指纹"验证。';
    setPill(vPill,'wait','文件已被动过，等待重新验证…');
  });
  $('#btnRestore').addEventListener('click',()=>{
    tampered=false; renderFile();
    vTxt.textContent='文件已恢复为原始版本，可以重新验证。';
    setPill(vPill,'wait','尚未验证');
  });
  renderFile();

  
/* ═══ 场景四 · 登录密码校验（SM3，前后端分离演示，主体不带盐） ═══ */
  const regPwd=$('#regPwd');
  const fePill=$('#lgPill'), feMsg=$('#lgTxt'), beMsg=$('#beSt');
  const userRows=$('#userRows');
  const pktReq=$('#pktReq'), pktRes=$('#pktRes');
  const salt1El=$('#salt1'), salt2El=$('#salt2'), saltTxt=$('#saltTxt');
  const netBtns=[$('#btnReg'),$('#btnLogin'),$('#btnFillRight'),$('#btnFillWrong'),$('#btnReg2'),$('#btnSalt')];
  const allFlowBtns=()=>[...netBtns, ...upBtns];
  const users=[];
  const nap=ms=>new Promise(r=>setTimeout(r,ms));
  function randSalt(){
    const b=new Uint8Array(8);
    crypto.getRandomValues(b);
    return [...b].map(x=>x.toString(16).padStart(2,'0')).join('');
  }
  function renderUsers(freshName){
    if(!users.length){
      userRows.innerHTML='<div class="dbr"><span class="u">（空）</span><span class="muted">尚未注册任何用户</span></div>';
      return;
    }
    userRows.innerHTML=users.map(u=>
      `<div class="dbr${u.name===freshName?' fresh':''}"><span class="u">${u.name}</span><span>${u.hash}</span></div>`
    ).join('');
  }
  function setLbl(pkt,txt,cls){
    const l=pkt.querySelector('.lbl');
    l.textContent=txt;
    l.className='lbl'+(cls?' '+cls:'');
  }
  async function fly(pkt){
    pkt.style.transition='none';
    pkt.style.left=pkt.classList.contains('res')?'96%':'4%';
    pkt.style.opacity='1';
    await nap(40);
    pkt.style.transition='left .95s ease-in-out';
    pkt.style.left=pkt.classList.contains('res')?'4%':'96%';
    await nap(1050);
    pkt.style.opacity='0';
    await nap(220);
  }
  function doRegister(name){
    const pwd=regPwd.value;
    if(!pwd){
      setPill(fePill,'bad','密码不能为空');
      feMsg.textContent='先在前端输入框里填一个密码。';
      return;
    }
    const steps=[
      { label:'前端发送注册请求', run:async()=>{
          setLbl(pktReq,'注册请求 · 密码');
          setPill(fePill,'wait','前端：正在发送注册请求…');
          feMsg.textContent='前端把注册请求和密码明文打包，准备发往后端（真实系统走 HTTPS 加密通道）。';
          await fly(pktReq);
        }},
      { label:'后端计算 SM3 指纹', run:async()=>{
          beMsg.textContent='收到注册请求 → 正在计算 SM3(密码)…';
          await nap(700);
          beMsg.textContent='计算完成，指纹 = '+trunc(sm3(enc(pwd)));
        }},
      { label:'后端写入数据库', run:async()=>{
          const hash=sm3(enc(pwd));
          const old=users.findIndex(u=>u.name===name);
          if(old>-1) users[old].hash=hash; else users.push({name,hash});
          renderUsers(name);
          beMsg.textContent=`已写入数据库 （指纹 ${trunc(hash)}）`;
          await nap(400);
        }},
      { label:'后端返回应答', run:async()=>{
          setLbl(pktRes,'注册成功','ok');
          await fly(pktRes);
        }},
      { label:'前端显示注册结果', run:async()=>{
          setPill(fePill,'ok',`${name} 注册成功`);
          feMsg.textContent='后端存进数据库的是指纹，不是密码本身——拖走整个数据库也拿不到明文。';
          beMsg.textContent='等待前端发来请求…';
          if(name==='li_02' && users.length>=2 && users[0].hash===users[1].hash){
            feMsg.innerHTML='注意看数据库：<b>两条指纹一模一样！</b>相同密码 → 相同指纹，彩虹表一张表就能同时攻破所有同密码账户——这就是"不带盐"的漏洞。';
          }
        }}
    ];
    startFlow($('#flowNext4'), steps, allFlowBtns(), ()=>allFlowBtns().forEach(b=>b.disabled=false));
  }
  function doLogin(){
    if(!users.length){
      setPill(fePill,'bad','请先注册');
      feMsg.textContent='数据库里还没有用户，先点"注册"。';
      return;
    }
    const pwd=regPwd.value;
    const u=users[0];
    const attempt=sm3(enc(pwd));
    const ok=attempt===u.hash;
    const steps=[
      { label:'前端发送登录请求', run:async()=>{
          setLbl(pktReq,'登录请求 · 密码');
          setPill(fePill,'wait','前端：正在发送登录请求…');
          feMsg.textContent='前端把登录请求和密码明文打包发往后端。';
          await fly(pktReq);
        }},
      { label:'后端重算 SM3 指纹', run:async()=>{
          beMsg.textContent='收到登录请求 → 正在重算 SM3(输入密码)…';
          await nap(700);
          beMsg.textContent='重算完成，本次输入的指纹 = '+trunc(attempt);
        }},
      { label:'后端比对指纹', run:async()=>{
          beMsg.innerHTML=`比对：本次输入指纹 ${trunc(attempt)}<br>　　库中存储指纹 ${trunc(u.hash)}`;
          await nap(600);
        }},
      { label:'后端返回结果', run:async()=>{
          setLbl(pktRes, ok?'登录成功 ':'登录失败 ', ok?'ok':'bad');
          await fly(pktRes);
        }},
      { label:'前端显示登录结果', run:async()=>{
          if(ok){
            setPill(fePill,'ok','登录成功 — 指纹一致，放行');
            feMsg.textContent='两个指纹一致，后端放行——后端全程只接触指纹，它也不知道你的明文密码。';
          }else{
            setPill(fePill,'bad','登录失败 — 指纹不一致，密码错误');
            feMsg.innerHTML='本次输入算出的指纹与库中不同 → 后端当场拒绝。';
          }
          beMsg.textContent='等待前端发来请求…';
        }}
    ];
    startFlow($('#flowNext4'), steps, allFlowBtns(), ()=>allFlowBtns().forEach(b=>b.disabled=false));
  }
  $('#btnReg').addEventListener('click',()=>doRegister('zhang_01'));
  $('#btnLogin').addEventListener('click',doLogin);
  $('#btnFillRight').addEventListener('click',()=>{regPwd.value='我的密码abc123';});
  $('#btnFillWrong').addEventListener('click',()=>{regPwd.value='try888';});
  $('#btnReg2').addEventListener('click',()=>{
    if(flowRunning()) return;
    if(!users.length){ feMsg.textContent='先注册 zhang_01，再用相同密码注册 li_02。'; return; }
    doRegister('li_02');
  });
  $('#btnSalt').addEventListener('click',()=>{
    const pwd=regPwd.value||'我的密码abc123';
    const s1=randSalt(), s2=randSalt();
    salt1El.textContent=`盐=${s1.slice(0,8)}… → 指纹 = ${trunc(sm3(enc(s1+pwd)))}`;
    salt2El.textContent=`盐=${s2.slice(0,8)}… → 指纹 = ${trunc(sm3(enc(s2+pwd)))}`;
    $('#saltDemo').style.display='block';
    saltTxt.textContent='同样两个"相同密码"，加了各自的随机盐之后指纹完全不同——彩虹表失效。实际数据库里存的就是三列：用户名、盐、SM3(盐+密码)。';
  });

  /* ═══ 场景五 · 云盘秒传（客户端与云端分离演示） ═══ */
  const LIB=[
    {name:'星际漫游.mkv', size:'2.1 GB', data:'SIMULATED-2GB-MOVIE-BINARY-DATA-星际漫游-0x1A2B3C'},
    {name:'setup_v2.exe', size:'640 MB', data:'SIMULATED-INSTALLER-PAYLOAD-V2-BINARY-0x9F8E7D'},
    {name:'哈希入门课件.pdf', size:'12 MB', data:'SIMULATED-PDF-SLIDES-DECK-CONTENT-20261123'}
  ];
  LIB.forEach(f=>{ f.hash=md5(enc(f.data)); });
  const NEWFILE={name:'我的实习笔记.docx', size:'3 MB', data:'MY-INTERNSHIP-NOTES-2026-WINTER-SEMESTER-DOCX'};
  const libRows=$('#libRows'), upSt=$('#upSt'), upEx=$('#upEx'), upBar=$('#upBar'), upPill=$('#upPill'), beSt2=$('#beSt2');
  const pktUpReq=$('#pktUpReq'), pktUpRes=$('#pktUpRes'), pktStream=$('#pktStream');
  const upBtns=[$('#btnUpFast'),$('#btnUpNew'),$('#btnUpReset')];
  function renderLib(freshName){
    libRows.innerHTML=LIB.map(f=>
      `<div class="dbr librow${f.name===freshName?' fresh':''}"><span class="u big">${f.name}</span><span>${f.size}</span><span>${f.hash}</span></div>`
    ).join('');
  }
  function animateBar(from,to,ms){
    return new Promise(done=>{
      const t0=performance.now();
      (function tick(){
        const p=Math.min(1,(performance.now()-t0)/ms);
        upBar.style.width=(from+(to-from)*p)+'%';
        if(p<1) requestAnimationFrame(tick); else done();
      })();
    });
  }
  function upload(file){
    if(flowRunning()) return;
    upBtns.forEach(b=>b.disabled=true);
    const hit=LIB.some(f=>f.name===file.name);
    upBar.style.width='0%';
    const h=md5(enc(file.data));
    const calcStep={
      label:'客户端本地计算 MD5 指纹', run:async()=>{
        setPill(upPill,'wait','客户端：正在本地计算 MD5 指纹…');
        upSt.textContent='① 读取文件 → 本地计算 MD5 指纹…';
        await nap(900);
        upSt.textContent='② 指纹算好了（MD5 恒为 32 个十六进制字符）：'+h+' → 发给云端查询';
      }
    };
    const queryStep={
      label:'把指纹发给云端查询', run:async()=>{
        setLbl(pktUpReq,'指纹查询 · '+h.slice(0,8)+'…');
        await fly(pktUpReq);
      }
    };
    let steps;
    if(hit){
      steps=[
        calcStep, queryStep,
        { label:'云端检索指纹索引', run:async()=>{
            beSt2.textContent='收到指纹查询 → 在云端索引中检索…';
            await nap(900);
            beSt2.textContent='命中！云端已有指纹相同的文件 → 直接把账号指向同一份存储，无需传输';
            await nap(400);
          }},
        { label:'云端返回秒传结果', run:async()=>{
            setLbl(pktUpRes,'秒传成功 ','ok');
            await fly(pktUpRes);
          }},
        { label:'客户端显示秒传完成', run:async()=>{
            setPill(upPill,'ok','秒传完成：全程只上传了一个 32 字符的 MD5 指纹');
            upSt.textContent=`秒传完成：${file.size} 的文件 1 秒上云。`;
            upEx.textContent='分享"秒传链接"分享的其实就是指纹，不是文件。';
            beSt2.textContent='等待客户端发来指纹…';
          }}
      ];
    }else{
      steps=[
        calcStep, queryStep,
        { label:'云端检索指纹索引', run:async()=>{
            beSt2.textContent='收到指纹查询 → 在云端索引中检索…';
            await nap(900);
            beSt2.textContent='未命中 → 通知客户端：云端没有这个文件，需要完整上传';
            await nap(400);
          }},
        { label:'云端通知客户端未命中', run:async()=>{
            setLbl(pktUpRes,'未命中，请上传');
            await fly(pktUpRes);
          }},
        { label:'客户端上传文件数据', run:async()=>{
            upSt.textContent='③ 完整上传：把文件数据源源不断传给云端…';
            setPill(upPill,'wait','客户端：正在传输文件数据…');
            beSt2.textContent='正在接收文件数据…';
            pktStream.classList.add('streaming');
            await animateBar(0,100,2600);
            pktStream.classList.remove('streaming');
          }},
        { label:'云端建立指纹索引', run:async()=>{
            file.hash=h;
            LIB.push(file);
            renderLib(file.name);
            $('#upNewTag').textContent='已入库 · 再选即秒传';
            beSt2.textContent='接收完成 → 已为它建立指纹索引 ';
            await nap(500);
          }},
        { label:'云端返回上传完成', run:async()=>{
            setLbl(pktUpRes,'上传完成 ','ok');
            await fly(pktUpRes);
          }},
        { label:'客户端显示上传完成', run:async()=>{
            setPill(upPill,'ok','上传完成：数据全部传完，云端已建立指纹索引');
            upSt.textContent='上传完成。';
            upEx.textContent='再选一次同样的文件试试——这一次云端命中指纹，立刻秒传。';
            beSt2.textContent='等待客户端发来指纹…';
          }}
      ];
    }
    startFlow($('#flowNext5'), steps, allFlowBtns(), ()=>allFlowBtns().forEach(b=>b.disabled=false));
  }
  $('#btnUpFast').addEventListener('click',()=>upload(LIB[0]));
  $('#btnUpNew').addEventListener('click',()=>upload(NEWFILE));
  $('#btnUpReset').addEventListener('click',()=>{
    if(flowRunning()) return;
    const i=LIB.findIndex(f=>f.name===NEWFILE.name);
    if(i>-1) LIB.splice(i,1);
    renderLib();
    upBar.style.width='0%';
    setPill(upPill,'wait','等待操作…');
    upSt.textContent='选择一个文件开始上传演示';
    upEx.textContent='真实网盘还会附加文件长度、分片 CRC 等多重校验，但第一步永远是客户端在本地算指纹。';
    beSt2.textContent='等待客户端发来指纹…';
    $('#upNewTag').textContent='3 MB · 新文件';
  });
  renderLib();

  /* ═══ 第 6 章 · 彩虹表演示 ═══ */
  const RT_WORDS=['123456','password','123456789','12345678','qwerty','abc123','111111','123123','iloveyou','admin','letmein','000000'];
  const rtRows=$('#rtRows'), rtPill=$('#rtPill'), rtTxt=$('#rtTxt');
  const rtStolen=$('#rtStolen'), rtSalted=$('#rtSalted'), rtInput=$('#rtInput');
  const rtMap={};
  RT_WORDS.forEach(w=>{ rtMap[md5(enc(w))]=w; });
  const STOLEN_HASH=md5(enc('abc123'));
  rtStolen.textContent=STOLEN_HASH;
  let rtBuilt=false, rtBusy=false;
  function rtHighlight(word){
    [...rtRows.children].forEach(r=>{
      const first=r.firstChild;
      r.classList.toggle('hit', !!first && first.textContent===word);
    });
  }
  $('#btnRtBuild').addEventListener('click',async()=>{
    if(rtBusy) return; rtBusy=true;
    setPill(rtPill,'wait','正在预计算：把词表里每条密码都算一遍 MD5…');
    rtTxt.textContent='预计算只需做一次；做好的表可以无限次复用——这就是彩虹表的可怕之处。';
    rtRows.innerHTML='';
    for(let i=0;i<RT_WORDS.length;i++){
      const w=RT_WORDS[i];
      rtRows.innerHTML+=`<div class="dbr"><span class="u">${w}</span><span>${md5(enc(w))}</span></div>`;
      setPill(rtPill,'wait',`预计算中… ${i+1} / ${RT_WORDS.length} 条`);
      await nap(130);
    }
    rtBuilt=true;
    setPill(rtPill,'ok',`彩虹表就绪：${RT_WORDS.length} 条"密码 → MD5"对照已装入内存`);
    rtTxt.textContent='表已就绪。接下来点"②"，用这张表去反查泄露库里偷到的指纹。';
    rtBusy=false;
  });
  $('#btnRtCrack').addEventListener('click',()=>{
    if(rtBusy) return;
    if(!rtBuilt){ setPill(rtPill,'bad','彩虹表还没生成——先点"① 生成彩虹表"'); rtTxt.textContent=''; return; }
    const t0=performance.now();
    const word=rtMap[STOLEN_HASH];
    const ms=performance.now()-t0;
    if(word){
      rtHighlight(word);
      setPill(rtPill,'bad',`破解成功：明文 = ${word}（查表耗时 ${ms<1?'不足 1':ms.toFixed(2)} 毫秒）`);
      rtTxt.innerHTML='这条指纹是<b>不带盐</b>存出来的，所以"指纹 ↔ 密码"一一对应，查表即中（对应行已高亮）。受害者根本不知道密码是怎么泄露的——他没有输错任何东西，只是网站没加盐。';
    }
  });
  $('#btnRtSalt').addEventListener('click',()=>{
    if(rtBusy) return;
    if(!rtBuilt){ setPill(rtPill,'bad','彩虹表还没生成——先点"① 生成彩虹表"'); rtTxt.textContent=''; return; }
    const salt=randSalt();
    const h=md5(enc(salt+'abc123'));
    rtSalted.textContent=h;
    rtHighlight('');
    if(!rtMap[h]){
      setPill(rtPill,'ok','彩虹表失效：查无此指纹');
      rtTxt.innerHTML=`同一个密码 abc123，加了随机盐 <code class="inline">${salt}</code> 之后，指纹变成表里没有的新值。攻击者只能针对"这一个盐"重新预计算一张表——而每个用户的盐都不同，表无法复用。盐 + 慢哈希，正是彩虹表的克星（对应场景四的加盐方案）。`;
    }
  });
  $('#btnRtTry').addEventListener('click',()=>{
    if(rtBusy) return;
    if(!rtBuilt){ setPill(rtPill,'bad','彩虹表还没生成——先点"① 生成彩虹表"'); rtTxt.textContent=''; return; }
    const q=rtInput.value.trim().toLowerCase();
    if(!/^[0-9a-f]{32}$/.test(q)){
      setPill(rtPill,'bad','请输入 32 位十六进制 MD5 指纹');
      rtTxt.textContent='提示：把上面"偷到"那一行的指纹复制进来试试，或者用其他工具算一个常见密码的 MD5。';
      return;
    }
    const word=rtMap[q];
    if(word){
      rtHighlight(word);
      setPill(rtPill,'bad',`反查命中：明文 = ${word}`);
      rtTxt.textContent='你输入的指纹在表里——如果它是某个泄露库里的真实指纹，对应的密码已经等同泄露。';
    }else{
      rtHighlight('');
      setPill(rtPill,'ok','不在本演示词表中');
      rtTxt.textContent='但注意：查不到 ≠ 安全。真实彩虹表覆盖数十亿条密码及其变形。防御从来不靠"词表小"，靠的是盐 + 慢哈希。';
    }
  });
})();
