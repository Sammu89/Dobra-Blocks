(()=>{"use strict";const e={filterMode:{data:"data-filter-mode",type:"string",default:"Include all headings",alwaysSaved:!0},includeH1:{data:"data-include-h1",type:"boolean",default:!1,alwaysSaved:!0
},includeH2:{data:"data-include-h2",type:"boolean",default:!0,alwaysSaved:!0},includeH3:{data:"data-include-h3",type:"boolean",default:!0,alwaysSaved:!0},includeH4:{data:"data-include-h4",
type:"boolean",default:!0,alwaysSaved:!0},includeH5:{data:"data-include-h5",type:"boolean",default:!0,alwaysSaved:!0},includeH6:{data:"data-include-h6",type:"boolean",default:!0,alwaysSaved:!0},
includeLevels:{data:"data-include-levels",type:"numbers",default:[2,3,4,5,6],alwaysSaved:!0},includeClasses:{data:"data-include-classes",type:"string",default:"",alwaysSaved:!0},excludeLevels:{
data:"data-exclude-levels",type:"array",default:[],alwaysSaved:!0},excludeClasses:{data:"data-exclude-classes",type:"string",default:"",alwaysSaved:!0},includeAccordions:{
data:"data-include-accordions",type:"boolean",default:!0,alwaysSaved:!0},includeTabs:{data:"data-include-tabs",type:"boolean",default:!0,alwaysSaved:!0},isCollapsible:{data:"data-collapsible",
type:"boolean",default:!0,alwaysSaved:!0},initiallyCollapsed:{data:"data-initially-collapsed",type:"boolean",default:!1,alwaysSaved:!0},positionType:{data:"data-position-type",type:"string",
default:"normal",alwaysSaved:!0},smoothScroll:{data:"data-smooth-scroll",type:"boolean",default:!0,alwaysSaved:!0},scrollOffset:{data:"data-scroll-offset",type:"number",default:0,alwaysSaved:!0},
autoHighlight:{data:"data-auto-highlight",type:"boolean",default:!0,alwaysSaved:!0},clickBehavior:{data:"data-click-behavior",type:"string",default:"navigate",alwaysSaved:!0},h1NumberingStyle:{
data:"data-h1-numbering",type:"string",default:"decimal",alwaysSaved:!0,inlineVar:"--toc-h1-numbering"},h2NumberingStyle:{data:"data-h2-numbering",type:"string",default:"decimal",alwaysSaved:!0,
inlineVar:"--toc-h2-numbering"},h3NumberingStyle:{data:"data-h3-numbering",type:"string",default:"decimal",alwaysSaved:!0,inlineVar:"--toc-h3-numbering"},h4NumberingStyle:{data:"data-h4-numbering",
type:"string",default:"decimal",alwaysSaved:!0,inlineVar:"--toc-h4-numbering"},h5NumberingStyle:{data:"data-h5-numbering",type:"string",default:"decimal",alwaysSaved:!0,inlineVar:"--toc-h5-numbering"
},h6NumberingStyle:{data:"data-h6-numbering",type:"string",default:"decimal",alwaysSaved:!0,inlineVar:"--toc-h6-numbering"},enableHierarchicalIndent:{data:"data-enable-hierarchical-indent",
type:"boolean",default:!0,alwaysSaved:!0},levelIndent:{data:"data-level-indent",type:"string",default:"1.25rem",alwaysSaved:!0},positionHorizontalSide:{data:"data-position-horizontal-side",
type:"string",default:"right",alwaysSaved:!0},animationType:{data:"data-animation-type",type:"string",default:"slide"},animationCurve:{data:"data-animation-curve",type:"string",default:"smooth"},
compactOnMobile:{data:"data-compact-on-mobile",type:"boolean",default:!1},showProgress:{data:"data-show-progress",type:"boolean",default:!1},showReadingTime:{data:"data-reading-time",type:"boolean",
default:!1},foldSublevels:{data:"data-fold-sublevels",type:"boolean",default:!1},minHeadings:{data:"data-min-headings",type:"number",default:0},backdrop:{data:"data-backdrop",type:"string",
default:"none"},glassStrength:{data:"data-glass",type:"number",default:100},textPlace:{data:"data-text-place",type:"string",default:"front"},textReveal:{data:"data-text-reveal",type:"boolean",
default:!0}},t='[aria-hidden="true"], [hidden], [data-fn], .screen-reader-text, svg, script, style, template, noscript, iframe, textarea';function a(e){if(e.matches(t))return""
;const a=(e.querySelector(".accordion-title-text, .tab-button-text")||e).cloneNode(!0);return a.querySelectorAll(t).forEach(e=>e.remove()),a.querySelectorAll("br").forEach(e=>e.replaceWith(" ")),
a.textContent.replace(/\s+/g," ").trim()}const n={tablet:782,mobile:480};const o=".dobra-accordion, .tab-panel";function r(e){const t=function(e){
const t=[],a=e.closest(".tab-button")||e.closest(".tab-heading")?.querySelector(".tab-button");a&&t.push(document.getElementById(a.getAttribute("aria-controls")))
;for(let a=e.closest(o);a;a=a.parentElement.closest(o))t.push(a);return t.filter(Boolean)}(e);if(0===t.length)return null
;if([...t].reverse().forEach(e=>e.dispatchEvent(new CustomEvent("dobra-blocks-open"))),e.matches(".tab-panel, .tab-heading")||e.closest(".tab-button")){
const t=e.closest(".tab-button")||e.querySelector(".tab-button")||document.querySelector(`.is-stacked [aria-controls="${CSS.escape(e.id)}"]`)
;return t?.closest(".is-stacked")?t.parentElement:e.closest(".dobra-tabs")}return e.closest(".accordion-title-wrapper")?.parentElement||e}function i(){const e=function(){
let e=window.location.hash.slice(1);try{e=decodeURIComponent(e)}catch(e){}if(!e)return null;const t=CSS.escape(e)
;return document.getElementById(e)||document.querySelector(`[data-tab-link="${t}"], [data-accordion-id="${t}"], [data-tab-id="${t}"]`)}(),t=e&&r(e);if(!t)return
;const a="complete"!==document.readyState,[n]=window.performance.getEntriesByType("navigation");if((!a||!n||"navigate"===n.type)&&(t.scrollIntoView(),
t.querySelector('.accordion-title, .tab-button[aria-selected="true"], .tab-button[aria-expanded="true"]')?.focus({preventScroll:!0}),a)){const e=window.scrollY
;window.addEventListener("load",()=>Math.abs(window.scrollY-e)<2&&t.scrollIntoView(),{once:!0})}}
const l=["height","paddingTop","paddingBottom","borderTopWidth","borderBottomWidth"],c=new WeakMap,s=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches,d=e=>{var t
;return e.getClientRects().length>0&&(null===(t=e.checkVisibility?.())||void 0===t||t)},u=new WeakSet;function m(e,t,a){if("none"===a||!e.animate||s())return null
;const n=e.ownerDocument.defaultView.getComputedStyle(e),o=(e=>parseFloat(e)*(/\ds$/.test(e.trim())?1e3:1))(n.getPropertyValue(`--${t}-animation-duration`));return o>0?{type:a,duration:o,
easing:n.getPropertyValue("--gp-curve").trim()||"ease"}:null}function p(e,t,a,n,o={}){const r=[...l,...Object.keys(o)],i=()=>{const t=e.ownerDocument.defaultView.getComputedStyle(e)
;return Object.fromEntries([...r,"opacity"].map(e=>[e,t[e]]))},s={...Object.fromEntries(l.map(e=>[e,"0px"])),...o,opacity:"0"},d=e.hidden?s:i();(function(e){c.get(e)?.cancel(),c.delete(e)})(e),
e.hidden=!1;const m=()=>{t||function(e){u.has(e)?e.setAttribute("hidden","until-found"):e.hidden=!0}(e),n?.()};if(!a)return void m()
;const p=t?i():s,h=[..."fade"===a.type?[]:r,..."slide"===a.type?[]:["opacity"]],g=e=>Object.fromEntries(h.map(t=>[t,e[t]]));!function(e,t,{duration:a,easing:n},o){const r=e.animate(t,{duration:a,
easing:n});c.set(e,r),r.onfinish=()=>{c.delete(e),o?.()}}(e,[g(d),g(p)],a,m)}const h=e=>"transparent"===e||/^rgba\(.*,\s*0\)$/.test(e),g=(e,t,a)=>{const n=document.createElement(t)
;return n.className=a,e.append(n),n};const b=e=>Number(e.className.match(/\btoc-h(\d)/)?.[1]||1)
;const f=/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/gu,y=/[\p{L}\p{M}\p{N}]+(?:['’.,-][\p{L}\p{M}\p{N}]+)*/gu;const w="is-read";let v=!1
;const S=".entry-content, .post-content, .page-content, article .content, main.content, .site-content article",E="header, footer, nav, aside, .sidebar, .widget, .dobra-toc",x=e=>e.closest(S)||document.querySelector(S)
;function k(){document.querySelectorAll(".dobra-toc").forEach(t=>{try{!function(e,t){const n=e.querySelector(".toc-list"),o=x(e);let i;if(n?.dataset.ready?i=C(n):(i=function(e,t,n){return function(e){
e?.querySelectorAll("h1, h2, h3, h4, h5, h6").forEach(e=>{const t=e.closest(E)?"":a(e);t&&!e.id&&(e.id=function(e,t){
const a=e.normalize("NFD").replace(/[\u0300-\u036f]/g,"").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,"-").replace(/^-+|-+$/g,"")||"section";let n=a
;for(let e=2;t(n);e++)n=`${a}-${e}`;return n}(t,e=>document.getElementById(e)))})}(t),function(e,{order:t=[],texts:a={},hidden:n=[]}={}){let o=1/0;return function(e,t){
const a=new Map(t.map((e,t)=>[e,t])),n=new Map;e.forEach(e=>{a.has(e.key)&&!n.has(e.key)&&n.set(e.key,e)});const o=[...n.values()].sort((e,t)=>a.get(e.key)-a.get(t.key));return e.forEach((t,a)=>{
n.get(t.key)!==t&&o.splice(0===a?0:o.indexOf(e[a-1])+1,0,t)}),o}(e,t).map(e=>{const t=e.level>o,r=t||n.includes(e.key);return t||(o=r?e.level:1/0),{...e,text:a[e.key]||e.text,isHidden:r,
isParentHidden:t}})}(function(e,t){const n=x(e);if(!n)return[];const o=[];if(["h1","h2","h3","h4","h5","h6"].forEach(e=>{!1!==t[`include${e.toUpperCase()}`]&&o.push(e)}),0===o.length)return[]
;const r=n.querySelectorAll(o.join(", ")),i=[];return r.forEach(e=>{if(e.closest(E))return
;const n=parseInt(e.tagName.charAt(1),10),o=e.matches(".accordion-heading, .wp-block-accordion-heading"),r=e.classList.contains("tab-heading");if(o&&!t.includeAccordions)return
;if(r&&!t.includeTabs)return;const l=a(e);if(!l)return;const c=e.id||"",s=Array.from(e.classList);(function(e,t){const{filterMode:a,includeClasses:n,excludeClasses:o}=t
;return"Include by class"===a?!!n&&n.split(",").some(t=>e.classes.includes(t.trim())):"Exclude by class"!==a||(!o||!o.split(",").some(t=>e.classes.includes(t.trim())))})({level:n,classes:s
},t)&&i.push({level:n,text:l,id:c,classes:s,key:L(e),element:e})}),i}(e,n),function(e){try{return JSON.parse(decodeURIComponent(e.dataset.tocEdits||""))||{}}catch(e){return{}}
}(e)).filter(e=>!e.isHidden)}(e,o,t),n&&function(e,t,a){e.innerHTML="",e.style.setProperty("--toc-h1-numbering",a.h1NumberingStyle||"decimal"),
e.style.setProperty("--toc-h2-numbering",a.h2NumberingStyle||"decimal"),e.style.setProperty("--toc-h3-numbering",a.h3NumberingStyle||"decimal"),
e.style.setProperty("--toc-h4-numbering",a.h4NumberingStyle||"decimal"),e.style.setProperty("--toc-h5-numbering",a.h5NumberingStyle||"decimal"),
e.style.setProperty("--toc-h6-numbering",a.h6NumberingStyle||"decimal"),e.classList.add("toc-hierarchical-numbering"),e.setAttribute("data-h1-numbering",a.h1NumberingStyle||"decimal"),
e.setAttribute("data-h2-numbering",a.h2NumberingStyle||"decimal"),e.setAttribute("data-h3-numbering",a.h3NumberingStyle||"decimal"),e.setAttribute("data-h4-numbering",a.h4NumberingStyle||"decimal"),
e.setAttribute("data-h5-numbering",a.h5NumberingStyle||"decimal"),e.setAttribute("data-h6-numbering",a.h6NumberingStyle||"decimal");let n=t.length>0?Math.min(...t.map(e=>e.level||6)):1
;if("none"===(a.h1NumberingStyle||"decimal")&&n<=1&&(n=2),e.setAttribute("data-base-level",n),0===t.length){const t=document.createElement("li");return t.className="toc-empty",
t.textContent=e.closest(".dobra-toc")?.dataset.emptyText||"No headings found.",void e.append(t)}
const o=document.createDocumentFragment(),r=a&&a.enableHierarchicalIndent,i=a&&a.levelIndent||"1.25rem",l=function(e,t){if(!t)return e.map(e=>e-1);const a=[];return e.map(e=>{
for(;a.length>0&&a[a.length-1]>=e;)a.pop();return a.push(e),a.length-1})}(t.map(e=>e.level),r);t.forEach((e,t)=>{const a=document.createElement("li");a.className=`toc-item toc-h${e.level}`
;const n=l[t];n>0&&(a.style.paddingLeft=`calc(${n} * ${i})`);const r=document.createElement("a");r.href=`#${e.id}`,r.className="toc-link",r.textContent=e.text,r.setAttribute("data-heading-id",e.id),
a.appendChild(r),o.appendChild(a)}),e.appendChild(o)}(n,i,t),t.showReadingTime&&o&&function(e,t){const a=t.cloneNode(!0);a.querySelectorAll(".dobra-toc, script, style").forEach(e=>e.remove())
;const n=document.createElement("span");n.className="toc-reading-time",n.textContent=(e.dataset.readingText||"%s min read").replace("%s",function(e){
const t=e.replace(/<!--[\s\S]*?-->|<[^>]*>/g," ").replace(/&nbsp;/g," "),a=t.replace(f," ").match(y)?.length||0,n=t.match(f)?.length||0;return Math.max(1,Math.round(a/200+n/500))}(a.innerHTML)),
(e.querySelector(".toc-title-text")||e.querySelector(".toc-header-wrapper")).append(" ",n)}(e,o),e.hidden=i.length<t.minHeadings),e.hidden)return
;const l=t.compactOnMobile&&o&&i.length>0?function(e,t,a,n){const o=e.querySelector(".toc-content"),r=document.createElement("div"),i=document.createElement("button");i.type="button",
i.className="toc-title toc-bar",i.setAttribute("aria-controls",o.id);const l=g(i,"span","toc-bar-text")
;g(l,"span","toc-bar-title").textContent=e.querySelector(".toc-title-text")?.firstChild?.textContent.trim()||o.getAttribute("aria-label"),l.append(" ");const c=g(l,"span","toc-bar-current")
;g(i,"span","toc-bar-arrow").setAttribute("aria-hidden","true"),e.prepend(i);let s=!1,u=!1,b=!1,f=!1;const y=(t,a=null)=>{b=t,e.classList.toggle("is-compact-open",b),
i.setAttribute("aria-expanded",String(b)),p(o,b,a)},w=()=>parseFloat(window.getComputedStyle(i).top)||0,v=()=>s?w()+i.offsetHeight+12:0,S=t=>{if(t!==u){if(u=t,u){
const{marginTop:t,marginBottom:a}=window.getComputedStyle(e);r.style.cssText=`height:${e.getBoundingClientRect().height}px;margin-top:${t};margin-bottom:${a}`,
e.style.setProperty("--toc-backdrop",function(e){for(let t=e.parentElement;t;t=t.parentElement){const{backgroundColor:e}=window.getComputedStyle(t);if(!h(e))return e}return"#fff"}(e)),e.before(r),f=b}
e.classList.toggle("is-docked",u),y(!u&&f),u||r.remove()}};return i.addEventListener("click",()=>y(!b,m(e,"toc",n.animationType))),o.addEventListener("click",e=>{
s&&e.target.closest(".toc-link")&&y(!1)},!0),document.addEventListener("click",t=>{u&&b&&!e.contains(t.target)&&y(!1)}),e.addEventListener("keydown",e=>{s&&b&&"Escape"===e.key&&(y(!1),i.focus({
preventScroll:!0}))}),{getOffset:v,isActive:()=>s,setCurrent:e=>{c.textContent=e},update:()=>{var l;(l="mobile"===e.dataset.dobraDevice)!==s&&(S(!1),s=l,e.classList.toggle("is-compact",s),y(!1),
s||p(o,!n.isCollapsible||e.classList.contains("is-open"),null),a.forEach(e=>{e.style.scrollMarginTop=s?`${v()}px`:""}));const c=u?r:e;if(!s||!d(c))return;const m=w()
;S(c.getBoundingClientRect().bottom<=m&&t.getBoundingClientRect().bottom>m+i.offsetHeight)}}}(e,o,i.map(e=>e.element).filter(Boolean),t):null,c=t.foldSublevels?function(e,t){
const a=[...e.querySelectorAll(".toc-item")],n=a.map(b),o=(e=>e.map((t,a)=>{let n=a-1;for(;n>=0&&e[n]>=t;)n--;return n}))(n),r=new Map,i=new Map,l=a.map(e=>!e.hidden);let c=-1;const s=e=>{
for(let t=c;t>=0;t=o[t])if(t===e)return!0;return!1},u=e=>{var t;return null!==(t=i.get(e))&&void 0!==t?t:s(e)},h=(e=null)=>{a.forEach((t,a)=>{const n=o[a],r=n<0||l[n]&&u(n);r!==l[a]&&(l[a]=r,
function(e,t,a){const n=parseFloat(window.getComputedStyle(e.parentElement).rowGap)||0;e.classList.add("is-moving"),p(e,t,a,()=>e.classList.remove("is-moving"),{marginBottom:-n+"px"})}(t,r,e))}),
r.forEach((e,t)=>e.setAttribute("aria-expanded",String(u(t))))},g=()=>d(a[0].parentElement)?m(e,"toc",t):null;return a.forEach((t,a)=>{if(!(n[a+1]>n[a]))return;const o=document.createElement("button")
;o.type="button",o.className="toc-fold",o.setAttribute("aria-label",(e.dataset.foldText||"Subheadings of “%s”").replace("%s",()=>t.querySelector(".toc-link").textContent)),
o.addEventListener("click",()=>{i.set(a,!u(a)),h(g())}),t.append(o),r.set(a,o)}),e.classList.add("has-folds"),h(),{follow:e=>{const t=e?a.indexOf(e.closest(".toc-item")):-1;t!==c&&(c=t,
i.forEach((e,t)=>!e&&!s(t)&&i.delete(t)),h(g()))}}}(e,t.animationType):null;t.smoothScroll&&function(e,t,a){if(!e||!t)return;const n=e.querySelectorAll('.toc-link[href^="#"]')
;n&&0!==n.length&&n.forEach(n=>{n&&n.addEventListener("click",o=>{try{o.preventDefault();const i=n.getAttribute("href");if(!i||i.length<=1)return;const l=i.slice(1),c=document.getElementById(l)
;if(!c)return;const d=r(c)||c;window.scrollTo({top:d.getBoundingClientRect().top+window.scrollY-t.scrollOffset-(a?.getOffset()||0),behavior:s()?"auto":"smooth"}),
history.pushState?history.pushState(null,null,`#${l}`):window.location.hash=l,c.focus({preventScroll:!0}),
!a?.isActive()&&"navigate-and-collapse"===t.clickBehavior&&t.isCollapsible&&t.showIcon&&setTimeout(()=>{try{e.classList.contains("is-open")&&A(e,!1,t)}catch(e){}},600)}catch(e){}})})}(e,t,l),
t.isCollapsible&&function(e,t){if(!e||!t)return;const a=e.querySelector(".toc-toggle-button"),n=e.querySelector(".toc-content");if(!a||!n)return;if(!(!1!==t.showIcon))return
;const o=t.initiallyCollapsed;o?n.setAttribute("hidden","true"):(n.removeAttribute("hidden"),e.classList.add("is-open")),a.setAttribute("aria-expanded",!o),
a.addEventListener("click",()=>A(e,!e.classList.contains("is-open"),t))}(e,t),function({block:e,area:t,headings:a,config:n,compact:o,folds:r}){const i=n.showProgress&&t?function(e){
const t=document.createElement("div");t.className="toc-progress-track",t.setAttribute("aria-hidden","true");const a=document.createElement("div");return a.className="toc-progress",t.append(a),
e.querySelector(".toc-header-wrapper").after(t),a}(e):null;if(!(n.autoHighlight||o||i||r))return
;const l=a.filter(e=>e.element).sort((e,t)=>e.element.compareDocumentPosition(t.element)&window.Node.DOCUMENT_POSITION_FOLLOWING?-1:1),c=[...e.querySelectorAll(".toc-link")];let s;const u=()=>{
o?.update();const e=Math.max(100,n.scrollOffset+(o?.getOffset()||0)+10);if((e=>{if(e===s)return;s=e,o?.setCurrent(e?.text||"");const t=e&&c.find(t=>t.dataset.headingId===e.id)
;n.autoHighlight&&c.forEach(e=>{e.classList.toggle("active",e===t),e===t?e.setAttribute("aria-current","location"):e.removeAttribute("aria-current")}),
r&&(o?.isActive()||"normal"!==n.positionType)&&r.follow(t)})(l.filter(({element:t})=>d(t)&&t.getBoundingClientRect().top<=e).pop()),i){
const{top:e,height:a}=t.getBoundingClientRect(),n=a-window.innerHeight,o=n>0?Math.min(1,Math.max(0,-e/n)):1;i.style.transform=`scaleX(${o})`}};let m=!1;const p=()=>{m||(m=!0,
window.requestAnimationFrame(()=>{m=!1,u()}))};u(),window.addEventListener("scroll",p,{passive:!0}),window.addEventListener("resize",p),new window.MutationObserver(p).observe(e,{
attributeFilter:["data-dobra-device"]})}({block:e,area:o,headings:i,config:t,compact:l,folds:c})}(t,(t=>{return{...(a=e,n=t,Object.fromEntries(Object.entries(a).map(([e,t])=>{
const a=n.getAttribute(t.data);if(null===a)return[e,t.default];switch(t.type){case"boolean":return[e,"true"===a];case"number":return[e,Number(a)];case"numbers":
return[e,a.split(",").filter(Boolean).map(Number)];case"array":return[e,a.split(",").filter(Boolean)];default:return[e,a]}}))),showIcon:"false"!==t.getAttribute("data-show-icon")};var a,n})(t))
}catch(e){}})}const C=e=>[...e.querySelectorAll(".toc-link")].map(e=>({id:e.dataset.headingId,text:e.textContent,element:e.dataset.headingId?document.getElementById(e.dataset.headingId):null}))
;function L(e){if(e.classList.contains("accordion-heading"))return e.closest(".dobra-accordion")?.dataset.accordionId||e.id;if(e.classList.contains("tab-heading")){
const t=e.querySelector(".tab-button");if(t?.id.startsWith("tab-"))return t.id.replace("tab-","");const a=t?.getAttribute("aria-controls")||"";return/^(tabs_\d+-tab-\d+)?$/.test(a)?e.id:a}return e.id}
function A(e,t,a){e.classList.toggle("is-open",t),e.querySelector(".toc-toggle-button").setAttribute("aria-expanded",String(t)),p(e.querySelector(".toc-content"),t,m(e,"toc",a.animationType))}var N
;N=()=>{(function(e){const t=()=>{const t=function(){const{tablet:e,mobile:t}=window.dobraBlocksSettings?.breakpoints||n;return window.innerWidth<=t?"mobile":window.innerWidth<=e?"tablet":"global"}()
;document.querySelectorAll(e).forEach(e=>{e.dataset.dobraDevice!==t&&(e.dataset.dobraDevice=t)})};let a;window.addEventListener("resize",()=>{clearTimeout(a),a=setTimeout(t,100)}),t()})(".dobra-toc"),
!v&&document.querySelector('[data-text-place="blur"]')&&(v=!0,document.addEventListener("click",({target:e})=>{const t=e.closest?.(".accordion-content, .tab-panel, .dobra-toc")
;document.querySelectorAll(`.${w}`).forEach(t=>{t.contains(e)||t.classList.remove(w)}),t?.closest('[data-text-place="blur"]')&&t.classList.add(w)})),k(),i(),
window.dobraBlocksFollowsLinks||(window.dobraBlocksFollowsLinks=!0,window.addEventListener("hashchange",i),document.addEventListener("click",e=>{const t=e.target.closest?.('a[href*="#"]')
;t&&!e.defaultPrevented&&t.href===window.location.href&&i()}))},"loading"===document.readyState?document.addEventListener("DOMContentLoaded",N):N()})();