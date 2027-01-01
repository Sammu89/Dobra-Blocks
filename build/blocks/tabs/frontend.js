(()=>{"use strict";const t={headingLevel:{data:"data-heading-level",type:"string",default:"none",alwaysSaved:!0},orientation:{data:"data-orientation",type:"string",default:"horizontal",alwaysSaved:!0
},activationMode:{data:"data-activation-mode",type:"string",default:"click",alwaysSaved:!0},stretchButtonsToRow:{data:"data-stretch-buttons",type:"boolean",default:!1,alwaysSaved:!0},animationType:{
data:"data-animation-type",type:"string",default:"slideFade"},animationCurve:{data:"data-animation-curve",type:"string",default:"fast-start"},ownIconPosition:{data:"data-own-icon-position",
type:"string",default:"beside"},mobileLayout:{data:"data-mobile-layout",type:"string",default:"scroll"},tabStyle:{data:"data-tab-style",type:"string",default:"tabs"},tabStyleDark:{
data:"data-tab-style-dark",type:"boolean",default:!1},backdrop:{data:"data-backdrop",type:"string",default:"none"},backdropPlace:{data:"data-backdrop-place",type:"string",default:"block"},
glassStrength:{data:"data-glass",type:"number",default:100},textPlace:{data:"data-text-place",type:"string",default:"front"},textReveal:{data:"data-text-reveal",type:"boolean",default:!0}},e={
tablet:782,mobile:480};const a="dobra-blocks-open",n=".dobra-accordion, .tab-panel";function o(t){const e=function(t){
const e=[],a=t.closest(".tab-button")||t.closest(".tab-heading")?.querySelector(".tab-button");a&&e.push(document.getElementById(a.getAttribute("aria-controls")))
;for(let a=t.closest(n);a;a=a.parentElement.closest(n))e.push(a);return e.filter(Boolean)}(t);if(0===e.length)return null;if([...e].reverse().forEach(t=>t.dispatchEvent(new CustomEvent(a))),
t.matches(".tab-panel, .tab-heading")||t.closest(".tab-button")){
const e=t.closest(".tab-button")||t.querySelector(".tab-button")||document.querySelector(`.is-stacked [aria-controls="${CSS.escape(t.id)}"]`)
;return e?.closest(".is-stacked")?e.parentElement:t.closest(".dobra-tabs")}return t.closest(".accordion-title-wrapper")?.parentElement||t}function i(){const t=function(){
let t=window.location.hash.slice(1);try{t=decodeURIComponent(t)}catch(t){}if(!t)return null;const e=CSS.escape(t)
;return document.getElementById(t)||document.querySelector(`[data-tab-link="${e}"], [data-accordion-id="${e}"], [data-tab-id="${e}"]`)}(),e=t&&o(t);if(!e)return
;const a="complete"!==document.readyState,[n]=window.performance.getEntriesByType("navigation");if((!a||!n||"navigate"===n.type)&&(e.scrollIntoView(),
e.querySelector('.accordion-title, .tab-button[aria-selected="true"], .tab-button[aria-expanded="true"]')?.focus({preventScroll:!0}),a)){const t=window.scrollY
;window.addEventListener("load",()=>Math.abs(window.scrollY-t)<2&&e.scrollIntoView(),{once:!0})}}
const r=["height","paddingTop","paddingBottom","borderTopWidth","borderBottomWidth"],s=new WeakMap,d=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches,l=new WeakSet;function c(t){
l.has(t)?t.setAttribute("hidden","until-found"):t.hidden=!0}function u(t,e,{duration:a,easing:n},o){const i=t.animate(e,{duration:a,easing:n});s.set(t,i),i.onfinish=()=>{s.delete(t),o?.()}}
function b(t){s.get(t)?.cancel(),s.delete(t)}const f={horizontal:t=>`translateY(${t})`,"vertical-left":t=>`translateX(${t})`,"vertical-right":t=>`translateX(-${t})`},p="is-read";let g=!1
;const m=new WeakSet;function h({buttons:t,panels:e},a){t.forEach((t,e)=>{const n=e===a;t.setAttribute("aria-selected",String(n)),t.setAttribute("tabindex",n?"0":"-1"),t.classList.toggle("active",n)
}),e.forEach((t,e)=>{const n=e===a;n?t.hidden=!1:c(t),t.setAttribute("tabindex",n?"0":"-1"),t.classList.toggle("active",n)})}const v=(t,e)=>t.scrollBy({...e,behavior:d()?"auto":"smooth"})
;function y(e){const n=function(t){const e=t.querySelector(".tabs-list"),a=[...e?.querySelectorAll(".tab-button")||[]],n=[...t.querySelectorAll(".tab-panel")].filter(e=>e.closest(".dobra-tabs")===t)
;return a.length>0&&n.length>0?{list:e,buttons:a,panels:n}:null}(e);if(!n)return;const{list:i,buttons:s,panels:p}=n,{orientation:g,activationMode:m,animationType:y,mobileLayout:w,tabStyle:E}=(A=t,S=e,
Object.fromEntries(Object.entries(A).map(([t,e])=>{const a=S.getAttribute(e.data);if(null===a)return[t,e.default];switch(e.type){case"boolean":return[t,"true"===a];case"number":return[t,Number(a)]
;case"numbers":return[t,a.split(",").filter(Boolean).map(Number)];case"array":return[t,a.split(",").filter(Boolean)];default:return[t,a]}})));var A,S
;const L="horizontal"===g,k="hover"===m,x=function(t,{list:e,buttons:a,panels:n}){const o=a.map(t=>t.parentElement),i=t=>"true"===a[t].getAttribute("aria-expanded");let s=!1;const l=(t,e,o,s)=>{
i(t)!==e&&(a[t].setAttribute("aria-expanded",String(e)),a[t].classList.toggle("active",e),n[t].classList.toggle("active",e),function(t,e,a,n,o={}){const i=[...r,...Object.keys(o)],s=()=>{
const e=t.ownerDocument.defaultView.getComputedStyle(t);return Object.fromEntries([...i,"opacity"].map(t=>[t,e[t]]))},d={...Object.fromEntries(r.map(t=>[t,"0px"])),...o,opacity:"0"},l=t.hidden?d:s()
;b(t),t.hidden=!1;const f=()=>{e||c(t),n?.()};if(!a)return void f();const p=e?s():d,g=[..."fade"===a.type?[]:i,..."slide"===a.type?[]:["opacity"]],m=t=>Object.fromEntries(g.map(e=>[e,t[e]]))
;u(t,[m(l),m(p)],a,f)}(n[t],e,o,s))};return{isActive:()=>s,isOpen:i,close:(t,e)=>l(t,!1,e),open:(t,e)=>{a.forEach((a,n)=>n!==t&&l(n,!1,e)),l(t,!0,e,()=>{
return e&&void((n=a[t]).getBoundingClientRect().top<0&&n.scrollIntoView({behavior:d()?"auto":"smooth"}));var n})},getOpen:()=>a.findIndex((t,e)=>i(e)),setActive:(i,r)=>{s=i,
t.classList.toggle("is-stacked",i),o.forEach((t,o)=>{const s=a[o],d=n[o];i?(d.before(t),["role","tabindex","aria-selected"].forEach(t=>s.removeAttribute(t)),
s.setAttribute("aria-expanded",String(o===r)),d.setAttribute("role","region"),d.removeAttribute("tabindex")):(e.append(t),s.setAttribute("role","tab"),s.removeAttribute("aria-expanded"),
d.setAttribute("role","tabpanel"))})}}}(e,n),B=t=>"true"===s[t].getAttribute("aria-selected"),O=()=>function(t,e,a){if("none"===a||!t.animate||d())return null
;const n=t.ownerDocument.defaultView.getComputedStyle(t),o=(t=>parseFloat(t)*(/\ds$/.test(t.trim())?1e3:1))(n.getPropertyValue(`--${e}-animation-duration`));return o>0?{type:a,duration:o,
easing:n.getPropertyValue("--gp-curve").trim()||"ease"}:null}(e,"tabs",y);let T;const C=(t,{animate:e=!0,delay:a=0}={})=>{p[t]&&(x.isActive()?x.open(t,e?O():null):B(t)||(h(n,t),function(t,e,a){
if(b(t),!e)return;const n=f[a]||f.horizontal;u(t,[{..."slide"!==e.type&&{opacity:0},..."slide"===e.type&&{transform:n("1.5rem")},..."slideFade"===e.type&&{transform:n("0.5rem")}},{
..."slide"!==e.type&&{opacity:1},..."fade"!==e.type&&{transform:"none"}}],e)}(p[t],e?O():null,g),L&&(clearTimeout(T),T=setTimeout(()=>function(t,e){
const a=t.getBoundingClientRect(),{left:n,width:o}=e.getBoundingClientRect();v(t,{left:n+o/2-(a.left+a.width/2)})}(i,s[t]),a))))};if(h(n,Number(i.dataset.currentTab)||0),s.forEach((t,e)=>{
t.addEventListener("click",()=>{x.isActive()&&x.isOpen(e)?x.close(e,O()):C(e)}),t.addEventListener("keydown",t=>((t,e)=>{if(x.isActive())return;const a={[L?"ArrowRight":"ArrowDown"]:(e+1)%s.length,
[L?"ArrowLeft":"ArrowUp"]:(e-1+s.length)%s.length,Home:0,End:s.length-1}[t.key];void 0!==a&&(t.preventDefault(),s[a].focus())})(t,e)),k&&(t.addEventListener("focus",()=>!x.isActive()&&C(e)),
t.addEventListener("mouseenter",()=>!x.isActive()&&C(e,{delay:400})))}),p.forEach((t,e)=>{t.addEventListener(a,()=>C(e,{animate:!1})),function(t,e){"onbeforematch"in t&&(l.add(t),t.hidden&&c(t),
t.addEventListener("beforematch",a=>a.target===t&&e()))}(t,()=>o(t))}),"accordion"===w){const t=()=>{const t="mobile"===e.dataset.dobraDevice
;if(t&&!x.isActive())x.setActive(!0,s.findIndex((t,e)=>B(e)));else if(!t&&x.isActive()){const t=x.getOpen();x.setActive(!1),h(n,Math.max(0,t))}};t(),new window.MutationObserver(t).observe(e,{
attributeFilter:["data-dobra-device"]})}L&&function(t,{list:e,buttons:a}){const n=e.closest(".tabs-list-wrapper"),[o,i]=n?.querySelectorAll(".tabs-scroll-button")||[];if(!o||!i)return;const r=()=>{
n.classList.toggle("has-overflow",e.scrollWidth>e.clientWidth);const t=e.getBoundingClientRect();o.disabled=a[0].getBoundingClientRect().left>=t.left-1,
i.disabled=a[a.length-1].getBoundingClientRect().right<=t.right+1},s=()=>Math.max(200,e.clientWidth/3);o.addEventListener("click",()=>v(e,{left:-s()})),i.addEventListener("click",()=>v(e,{left:s()})),
e.addEventListener("scroll",r);const d=new ResizeObserver(r);[e,...a].forEach(t=>d.observe(t)),r()}(0,n),"sliding"===E&&function(t,e){const a=e=>{e&&t.contains(e)&&Object.entries({x:e.offsetLeft,
y:e.offsetTop+3,width:e.offsetWidth,height:e.offsetHeight-6}).forEach(([e,a])=>t.style.setProperty(`--sliding-${e}`,`${a}px`))},n=()=>a(e.find(t=>"true"===t.getAttribute("aria-selected"))),o=e=>{
"over"!==t.dataset.sliding&&(n(),t.offsetWidth),t.dataset.sliding="over",a(e)},i=()=>{const a=e.find(t=>t.matches(":focus-visible"));a?o(a):(t.dataset.sliding="",n())};e.forEach(t=>{
t.addEventListener("pointerenter",({pointerType:e})=>"mouse"===e&&o(t)),t.addEventListener("focus",()=>t.matches(":focus-visible")&&o(t)),t.addEventListener("blur",()=>setTimeout(i))}),
t.addEventListener("pointerleave",i),new ResizeObserver(i).observe(t);const r=new ResizeObserver(()=>"over"!==t.dataset.sliding&&n());e.forEach(t=>r.observe(t))}(i,s)}function w(){
document.querySelectorAll(".dobra-tabs").forEach(t=>{m.has(t)||(m.add(t),y(t))})}var E;E=()=>{(function(t){const a=()=>{const a=function(){
const{tablet:t,mobile:a}=window.dobraBlocksSettings?.breakpoints||e;return window.innerWidth<=a?"mobile":window.innerWidth<=t?"tablet":"global"}();document.querySelectorAll(t).forEach(t=>{
t.dataset.dobraDevice!==a&&(t.dataset.dobraDevice=a)})};let n;window.addEventListener("resize",()=>{clearTimeout(n),n=setTimeout(a,100)}),a()})(".dobra-tabs"),
!g&&document.querySelector('[data-text-place="blur"]')&&(g=!0,document.addEventListener("click",({target:t})=>{const e=t.closest?.(".accordion-content, .tab-panel, .dobra-toc")
;document.querySelectorAll(`.${p}`).forEach(e=>{e.contains(t)||e.classList.remove(p)}),e?.closest('[data-text-place="blur"]')&&e.classList.add(p)})),w(),i(),
window.dobraBlocksFollowsLinks||(window.dobraBlocksFollowsLinks=!0,window.addEventListener("hashchange",i),document.addEventListener("click",t=>{const e=t.target.closest?.('a[href*="#"]')
;e&&!t.defaultPrevented&&e.href===window.location.href&&i()}))},"loading"===document.readyState?document.addEventListener("DOMContentLoaded",E):E(),window.reinitializeTabs=w})();