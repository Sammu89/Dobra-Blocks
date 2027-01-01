(()=>{"use strict";function e(e,t){return Object.fromEntries(Object.entries(e).map(([e,n])=>{const o=t.getAttribute(n.data);if(null===o)return[e,n.default];switch(n.type){case"boolean":
return[e,"true"===o];case"number":return[e,Number(o)];case"numbers":return[e,o.split(",").filter(Boolean).map(Number)];case"array":return[e,o.split(",").filter(Boolean)];default:return[e,o]}}))}
const t={animationType:{data:"data-animation-type",type:"string",default:"slide",alwaysSaved:!0},animationCurve:{data:"data-animation-curve",type:"string",default:"smooth"},backdrop:{
data:"data-backdrop",type:"string",default:"none"},backdropPlace:{data:"data-backdrop-place",type:"string",default:"block"},glassStrength:{data:"data-glass",type:"number",default:100},textPlace:{
data:"data-text-place",type:"string",default:"front"},textReveal:{data:"data-text-reveal",type:"boolean",default:!0}},n={oneAtATime:{data:"data-one-at-a-time",type:"boolean",default:!0,alwaysSaved:!0
},numbering:{data:"data-numbering",type:"string",default:"none"}},o={tablet:782,mobile:480};const a="dobra-blocks-open",r=".dobra-accordion, .tab-panel";function c(e){const t=function(e){
const t=[],n=e.closest(".tab-button")||e.closest(".tab-heading")?.querySelector(".tab-button");n&&t.push(document.getElementById(n.getAttribute("aria-controls")))
;for(let n=e.closest(r);n;n=n.parentElement.closest(r))t.push(n);return t.filter(Boolean)}(e);if(0===t.length)return null;if([...t].reverse().forEach(e=>e.dispatchEvent(new CustomEvent(a))),
e.matches(".tab-panel, .tab-heading")||e.closest(".tab-button")){
const t=e.closest(".tab-button")||e.querySelector(".tab-button")||document.querySelector(`.is-stacked [aria-controls="${CSS.escape(e.id)}"]`)
;return t?.closest(".is-stacked")?t.parentElement:e.closest(".dobra-tabs")}return e.closest(".accordion-title-wrapper")?.parentElement||e}function i(){const e=function(){
let e=window.location.hash.slice(1);try{e=decodeURIComponent(e)}catch(e){}if(!e)return null;const t=CSS.escape(e)
;return document.getElementById(e)||document.querySelector(`[data-tab-link="${t}"], [data-accordion-id="${t}"], [data-tab-id="${t}"]`)}(),t=e&&c(e);if(!t)return
;const n="complete"!==document.readyState,[o]=window.performance.getEntriesByType("navigation");if((!n||!o||"navigate"===o.type)&&(t.scrollIntoView(),
t.querySelector('.accordion-title, .tab-button[aria-selected="true"], .tab-button[aria-expanded="true"]')?.focus({preventScroll:!0}),n)){const e=window.scrollY
;window.addEventListener("load",()=>Math.abs(window.scrollY-e)<2&&t.scrollIntoView(),{once:!0})}}const d=e=>e.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(),s=new Map
;const l=["height","paddingTop","paddingBottom","borderTopWidth","borderBottomWidth"],u=new WeakMap,f=()=>window.matchMedia("(prefers-reduced-motion: reduce)").matches,p=new WeakSet;function m(e){
p.has(e)?e.setAttribute("hidden","until-found"):e.hidden=!0}const h="is-read";let b=!1
;const g="dobra-accordion-group",w=new WeakSet,y=e=>e.querySelector(".accordion-title"),v=e=>e.classList.contains("is-open"),S=e=>[...e.children].filter(e=>e.classList.contains("dobra-accordion")),E=e=>e.parentElement?.classList.contains(g)?e.parentElement:null
;function k(n,o,{animate:a=!0,onDone:r}={}){if(v(n)===o)return;const{animationType:c}=e(t,n);n.classList.toggle("is-open",o),y(n).setAttribute("aria-expanded",String(o)),function(e,t,n,o,a={}){
const r=[...l,...Object.keys(a)],c=()=>{const t=e.ownerDocument.defaultView.getComputedStyle(e);return Object.fromEntries([...r,"opacity"].map(e=>[e,t[e]]))},i={
...Object.fromEntries(l.map(e=>[e,"0px"])),...a,opacity:"0"},d=e.hidden?i:c();(function(e){u.get(e)?.cancel(),u.delete(e)})(e),e.hidden=!1;const s=()=>{t||m(e),o?.()};if(!n)return void s()
;const f=t?c():i,p=[..."fade"===n.type?[]:r,..."slide"===n.type?[]:["opacity"]],h=e=>Object.fromEntries(p.map(t=>[t,e[t]]));!function(e,t,{duration:n,easing:o},a){const r=e.animate(t,{duration:n,
easing:o});u.set(e,r),r.onfinish=()=>{u.delete(e),a?.()}}(e,[h(d),h(f)],n,s)}(n.querySelector(".accordion-content"),o,a?function(e,t,n){if("none"===n||!e.animate||f())return null
;const o=e.ownerDocument.defaultView.getComputedStyle(e),a=(e=>parseFloat(e)*(/\ds$/.test(e.trim())?1e3:1))(o.getPropertyValue(`--${t}-animation-duration`));return a>0?{type:n,duration:a,
easing:o.getPropertyValue("--gp-curve").trim()||"ease"}:null}(n,"accordion",c):null,r)}function L(e){const t=e.querySelector(":scope > .accordion-group-actions > button");if(t){const n=S(e).every(v)
;t.textContent=n?t.dataset.closeText:t.dataset.openText}}function q(t,o){!function(t,o){const a=E(t);a&&e(n,a).oneAtATime&&S(a).filter(e=>e!==t).forEach(e=>k(e,!1,o))}(t,o),k(t,!0,o),E(t)&&L(E(t))}
function x(t){const o=S(t);e(n,t).oneAtATime&&o.filter(v).slice(1).forEach(e=>k(e,!1,{animate:!1})),t.querySelector(":scope > .accordion-group-actions > button")?.addEventListener("click",()=>{
const e=!S(t).every(v);S(t).forEach(t=>k(t,e)),L(t)}),L(t),function(e,t){const n=e.querySelector(":scope > .accordion-group-search");if(!n)return
;const o=n.querySelector("input"),a=n.querySelector('[role="status"]');let r;const c=()=>{const n=d(o.value).split(/\s+/).filter(Boolean),c=t(e);c.forEach((e,t)=>{const o=d(e.textContent)
;e.hidden=!n.every(e=>o.includes(e)),e.style.counterSet=n.length>0?`gp-accordion ${t+1}`:""});const i=c.filter(e=>!e.hidden);!function(e,t){window.CSS?.highlights&&(s.set(e,t),
window.CSS.highlights.set("dobra-blocks-search",new window.Highlight(...[...s.values()].flat())))}(e,n.length>0?i.flatMap(e=>function(e,t){
const n=[],o=document.createTreeWalker(e,window.NodeFilter.SHOW_TEXT);for(;o.nextNode();){const e=o.currentNode;let a="";const r=[];[...e.data].reduce((e,t)=>{const n=d(t);return a+=n,
r.push(...Array(n.length).fill([e,e+t.length])),e+t.length},0),t.forEach(t=>{for(let o=a.indexOf(t);-1!==o;o=a.indexOf(t,o+t.length)){const a=new window.Range;a.setStart(e,r[o][0]),
a.setEnd(e,r[o+t.length-1][1]),n.push(a)}})}return n}(e,n)):[]);const{none:l,one:u,many:f}=a.dataset,p=n.length>0?({0:l,1:u}[i.length]||f).replace("%s",i.length):"";clearTimeout(r),r=setTimeout(()=>{
a.textContent=p},400)};o.addEventListener("input",c),o.value&&c()}(t,S)}function A(e){const t=y(e),n=e.querySelector(".accordion-content");t&&n&&(t.addEventListener("click",()=>function(e){
v(e)?(k(e,!1),E(e)&&L(E(e))):q(e,{onDone:()=>{return E(e)&&void((t=e).getBoundingClientRect().top<0&&t.scrollIntoView({behavior:f()?"auto":"smooth"}));var t}})}(e)),
t.addEventListener("keydown",t=>function(e,t){const n=E(t);if(!n||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;const o=S(n).filter(({hidden:e})=>!e),a=o.indexOf(t),r={ArrowDown:(a+1)%o.length,
ArrowUp:(a-1+o.length)%o.length,Home:0,End:o.length-1}[e.key];void 0!==r&&(e.preventDefault(),y(o[r])?.focus())}(t,e)),e.addEventListener(a,()=>{e.hidden&&function(e){
const t=e.querySelector(":scope > .accordion-group-search input");t?.value&&(t.value="",t.dispatchEvent(new window.Event("input")))}(E(e)),q(e,{animate:!1})}),function(t){
"onbeforematch"in t&&(p.add(t),t.hidden&&m(t),t.addEventListener("beforematch",n=>n.target===t&&c(e)))}(n))}function T(){const e=e=>!w.has(e)&&w.add(e)
;[...document.querySelectorAll(".dobra-accordion")].filter(e).forEach(A),[...document.querySelectorAll(`.${g}`)].filter(e).forEach(x)}var C;C=()=>{(function(e){const t=()=>{const t=function(){
const{tablet:e,mobile:t}=window.dobraBlocksSettings?.breakpoints||o;return window.innerWidth<=t?"mobile":window.innerWidth<=e?"tablet":"global"}();document.querySelectorAll(e).forEach(e=>{
e.dataset.dobraDevice!==t&&(e.dataset.dobraDevice=t)})};let n;window.addEventListener("resize",()=>{clearTimeout(n),n=setTimeout(t,100)}),t()})(".dobra-accordion"),
!b&&document.querySelector('[data-text-place="blur"]')&&(b=!0,document.addEventListener("click",({target:e})=>{const t=e.closest?.(".accordion-content, .tab-panel, .dobra-toc")
;document.querySelectorAll(`.${h}`).forEach(t=>{t.contains(e)||t.classList.remove(h)}),t?.closest('[data-text-place="blur"]')&&t.classList.add(h)})),T(),i(),
window.dobraBlocksFollowsLinks||(window.dobraBlocksFollowsLinks=!0,window.addEventListener("hashchange",i),document.addEventListener("click",e=>{const t=e.target.closest?.('a[href*="#"]')
;t&&!e.defaultPrevented&&t.href===window.location.href&&i()}))},"loading"===document.readyState?document.addEventListener("DOMContentLoaded",C):C(),window.reinitializeAccordions=T})();