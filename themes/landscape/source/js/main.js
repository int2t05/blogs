var $=document.querySelector.bind(document),$$=function(s){return document.querySelectorAll(s);};
function toggleTheme(){
var c=document.documentElement.dataset.theme,n=c==='dark'?'light':'dark';
document.documentElement.dataset.theme=n;
localStorage.setItem('theme',n);
$('meta[name="theme-color"]').content=n==='dark'?'#181a1f':'#f4f5f7';
}
function filterByTag(t){
$$('.post-card').forEach(function(c){c.hidden=t&&c.dataset.tags.split(',').indexOf(t)===-1;});
$$('.archive-item').forEach(function(c){c.hidden=t&&c.dataset.tags.split(',').indexOf(t)===-1;});
$$('.tag-filter-btn').forEach(function(b){b.classList.toggle('active',b.dataset.tag===t);});
try{history.pushState(null,'',location.pathname+(t?'?tag='+encodeURIComponent(t):''));}catch(e){}
}
function initTagFilter(){
var m=location.search.match(/[?&]tag=([^&]*)/);
if(m)filterByTag(decodeURIComponent(m[1]));
}
function initTOCHighlight(){
var hs=$$('.post-body h2, .post-body h3'),ls=$$('.toc-list-link');
var ob=new IntersectionObserver(function(e){e.forEach(function(x){if(!x.isIntersecting)return;var id=x.target.id;ls.forEach(function(l){l.classList.toggle('active',l.getAttribute('href')==='#'+id);});});},{rootMargin:'-80px 0px -80% 0px'});
hs.forEach(function(h){ob.observe(h);});
}
function initReadingIndicator(){
var ind=$('.reading-indicator'),body=$('.post-body');
if(!ind||!body)return;
var hs=body.querySelectorAll('h2');
var t;window.addEventListener('scroll',function(){
if(t)return;
requestAnimationFrame(function(){
var st=window.scrollY+120,a=null;
for(var i=hs.length-1;i>=0;i--){if(hs[i].getBoundingClientRect().top+window.scrollY<=st){a=hs[i];break;}}
if(a){var cr=body.parentElement.getBoundingClientRect();ind.style.transform='translateY('+(a.getBoundingClientRect().top-cr.top)+'px)';ind.classList.add('visible');}
else ind.classList.remove('visible');
t=false;
});
t=true;
},{passive:true});
}
function initSidebarPanels(){
var d=$('.post-sidebar-left'),m=document.getElementById('related-posts-mobile');
if(d&&m)m.innerHTML=d.innerHTML;
d=$('.post-sidebar-right'),m=document.getElementById('toc-mobile');
if(d&&m)m.innerHTML=d.innerHTML;
var o=document.createElement('div');o.className='sidebar-overlay';document.body.appendChild(o);
function s(btn,panel){if(!btn||!panel)return;btn.addEventListener('click',function(){panel.classList.add('open');o.classList.add('visible');});panel.querySelector('.sidebar-panel-close').addEventListener('click',function(){panel.classList.remove('open');o.classList.remove('visible');});}
s($('.sidebar-float-btn-left'),$('.sidebar-panel-left'));
s($('.sidebar-float-btn-right'),$('.sidebar-panel-right'));
o.addEventListener('click',function(){var pl=$('.sidebar-panel-left'),pr=$('.sidebar-panel-right');if(pl)pl.classList.remove('open');if(pr)pr.classList.remove('open');o.classList.remove('visible');});
}
function initProgressBar(){
var bar=document.getElementById('progress-bar'),t;
window.addEventListener('scroll',function(){if(t)return;requestAnimationFrame(function(){var h=document.documentElement.scrollHeight-window.innerHeight;if(h>0)bar.style.width=(window.scrollY/h*100)+'%';t=false;});t=true;},{passive:true});
}
function initSearch(){
var box=document.getElementById('search-box');
if(!box)return;
var timer;
box.addEventListener('input',function(){clearTimeout(timer);timer=setTimeout(function(){var q=box.value.trim().toLowerCase();$$('.post-card').forEach(function(card){if(!q){card.hidden=false;return;}var title=(card.querySelector('.post-card-title')||{}).textContent||'';var tags=card.dataset.tags||'';var excerpt=(card.querySelector('.post-card-excerpt')||{}).textContent||'';var haystack=(title+' '+tags+' '+excerpt).toLowerCase();card.hidden=haystack.indexOf(q)===-1;});},200);});
}
function initCodeCopy(){
$$('figure.highlight').forEach(function(b){var btn=document.createElement('button');btn.className='code-copy-btn';var lang=b.getAttribute('data-lang')||'Code';btn.textContent=lang;btn.setAttribute('aria-label','Copy '+lang+' code');btn.addEventListener('click',function(){var pre=(b.querySelector('.code pre')||b.querySelector('pre code')||b.querySelector('pre')||{});var t=pre.innerText||'';navigator.clipboard.writeText(t).then(function(){btn.textContent='Copied!';btn.classList.add('copied');setTimeout(function(){btn.textContent=lang;btn.classList.remove('copied');},1500);}).catch(function(){});});b.appendChild(btn);});
}
function isEditing(){var e=document.activeElement;return e&&(e.tagName==='INPUT'||e.tagName==='TEXTAREA');}
function initKeyboard(){
var isPost=!!$('.post-layout'),sb=document.getElementById('search-box'),panel=document.getElementById('shortcut-panel');
document.addEventListener('keydown',function(e){
if(isEditing()&&e.key!=='Escape')return;
if(e.key==='?'&&!e.ctrlKey&&!e.metaKey){e.preventDefault();if(panel){panel.classList.toggle('open');panel.setAttribute('aria-hidden',!panel.classList.contains('open'));}return;}
if(e.key==='Escape'&&panel&&panel.classList.contains('open')){panel.classList.remove('open');panel.setAttribute('aria-hidden','true');return;}
if(e.key==='/'&&!e.ctrlKey&&!e.metaKey){if(sb){e.preventDefault();sb.focus();}return;}
if(isPost){var prev=$('.post-nav a[href]:first-of-type'),next=$('.post-nav span:last-of-type a[href]');if(e.key==='j'&&next){e.preventDefault();next.click();}else if(e.key==='k'&&prev){e.preventDefault();prev.click();}return;}
var cards=Array.from($$('.post-card:not([hidden])'));
if(!cards.length)return;
var idx=cards.indexOf(document.activeElement);
if(e.key==='j'||e.key==='k'){e.preventDefault();var dir=e.key==='j'?1:-1,ni=idx===-1?0:(idx+dir+cards.length)%cards.length;cards.forEach(function(c){c.classList.remove('focused');});cards[ni].focus();cards[ni].classList.add('focused');}
else if(e.key==='Enter'&&idx>=0){e.preventDefault();var u=cards[idx].dataset.permalink;if(u)location.href=u;}
});
var o=panel&&panel.querySelector('.shortcut-panel-overlay');
if(o)o.addEventListener('click',function(){panel.classList.remove('open');panel.setAttribute('aria-hidden','true');});
}
function initHeaderFold(){
var foldBtn=$('.header-fold-btn'),expandTab=$('.header-expand-tab'),header=$('.site-header');
if(!foldBtn||!header)return;
/* 恢复折叠状态（禁用过渡避免刷新动画） */
try{if(localStorage.getItem('headerFolded')){
header.style.transition='none';
header.classList.add('folded');
header.offsetHeight; /* 强制重排，立即应用折叠态 */
header.style.transition='';
}}catch(e){}
foldBtn.addEventListener('click',function(){header.classList.add('folded');try{localStorage.setItem('headerFolded','1');}catch(e){}});
if(expandTab)expandTab.addEventListener('click',function(){header.classList.remove('folded');try{localStorage.removeItem('headerFolded');}catch(e){}});
}
document.addEventListener('DOMContentLoaded',function(){
var tb=$('.theme-toggle');if(tb)tb.addEventListener('click',toggleTheme);
var fb=$('.tag-filter-bar, .tag-filter-sidebar');
if(fb){fb.addEventListener('click',function(e){var btn=e.target.closest('.tag-filter-btn');if(btn)filterByTag(btn.dataset.tag);});initTagFilter();}
initTOCHighlight();initReadingIndicator();initSidebarPanels();initCodeCopy();initProgressBar();initSearch();initKeyboard();initHeaderFold();
});
