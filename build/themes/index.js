(()=>{"use strict";var e={n:t=>{var o=t&&t.__esModule?()=>t.default:()=>t;return e.d(o,{a:o}),o},d:(t,o)=>{for(var a in o)e.o(o,a)&&!e.o(t,a)&&Object.defineProperty(t,a,{enumerable:!0,get:o[a]})},
o:(e,t)=>Object.prototype.hasOwnProperty.call(e,t)};const t=window.React,o=window.wp.apiFetch;var a=e.n(o)
;const n=window.wp.element,r=window.wp.hooks,l=()=>window.dobraBlocksSettings||{},s=["TypeError","ReferenceError","RangeError","SyntaxError","URIError","InternalError"],[c,i]=document.currentScript?.src.split("?")[0].match(/^.*\/(build\/(?:editor|themes)\/index\.js)$/)||[],m=l().reportErrors,d=Boolean(m&&c),b=/((?:https?|blob):[^\s()]+?):(\d+):\d+\)?$/,h=new Set
;function u(e){const t=function(e){const t="string"==typeof e?.stack?e.stack.split("\n"):[];for(const e of t){const[,t,o]=e.trim().match(b)||[];if(t?.split("?")[0]===c)return Number(o)
;if(t&&!/\/wp-(?:includes|admin)\//.test(t))return}}(e),o=s.includes(e?.name)?e.name:"Error",n=`${o} ${t}`;t&&!h.has(n)&&(h.add(n),a()({path:"/dobra-blocks/v1/errors",method:"POST",data:{version:m,
type:o,file:i,line:t}}).catch(()=>{}))}class p extends n.Component{state={error:null};static getDerivedStateFromError(e){return u(e),{error:{thrown:e}}}render(){
if(this.state.error)throw this.state.error.thrown;return this.props.children}}d&&(window.addEventListener("error",e=>u(e.error)),window.addEventListener("unhandledrejection",e=>u(e.reason)),(0,
r.addAction)("editor.ErrorBoundary.errorLogged","dobra-blocks/errors",u),(0,r.addFilter)("blocks.registerBlockType","dobra-blocks/errors",(e,o)=>{
return e.edit&&/^(?:dobra-blocks\/|core\/(?:accordion|tab))/.test(o)?{...e,edit:(a=e.edit,d?e=>(0,t.createElement)(p,null,(0,t.createElement)(a,{...e})):a)}:e;var a},1e3));const _=window.wp.domReady
;var k=e.n(_);const g=window.wp.i18n,f=window.wp.components,E=window.wp.primitives,w=(e,o,a)=>(0,t.createElement)(e,void 0===a?o:{...o,key:a});var y=w(E.SVG,{xmlns:"http://www.w3.org/2000/svg",
viewBox:"0 0 24 24",children:w(E.Path,{d:"M13 19h-2v-2h2v2zm0-6h-2v-2h2v2zm0-6h-2V5h2v2z"})});window.wp.data;const v=window.wp.blockEditor;const T=(e,t)=>{var o
;return null!==(o=e[t])&&void 0!==o?o:e[`__experimental${t.charAt(0).toUpperCase()}${t.slice(1)}`]},C=(T(f,"BorderBoxControl"),T(f,"BorderControl"),T(f,"BoxControl"),T(f,"DropdownContentWrapper"),
T(f,"Grid"),T(f,"HStack")),S=(T(f,"ToggleGroupControl"),T(f,"ToggleGroupControlOption"),T(f,"ToggleGroupControlOptionIcon"),T(f,"ToolsPanel"),T(f,"ToolsPanelItem"),T(f,"UnitControl"),T(f,"VStack"))
;function x(e,t){const o=[/* translators: %d: Number of pages and posts */
e>0&&(0,g.sprintf)((0,g._n)("%d page","%d pages",e,"dobra-blocks"),e),t>0&&(0,g.sprintf)(/* translators: %d: Number of patterns, templates and widgets */ /* translators: %d: Number of patterns, templates and widgets */
(0,g._n)("%d pattern or template","%d patterns or templates",t,"dobra-blocks"),t)].filter(Boolean)
;return 2===o.length?/* translators: 1: Such as "3 pages", 2: Such as "1 pattern or template" */ /* translators: 1: Such as "3 pages", 2: Such as "1 pattern or template" */
(0,g.sprintf)((0,g.__)("%1$s and %2$s","dobra-blocks"),...o):o[0]||""}function B({title:e,button:o,isDisabled:a,isDestructive:r,onSubmit:l,onClose:s,children:c}){const[i,m]=(0,
n.useState)(!1),[d,b]=(0,n.useState)("");return(0,t.createElement)(f.Modal,{title:e,onRequestClose:s,className:"dobra-blocks-modal"},(0,t.createElement)("form",{onSubmit:async e=>{
if(e.preventDefault(),!i&&!a){m(!0),b("");try{await l(),s()}catch(e){b(e?.message||(0,g.__)("The theme could not be saved.","dobra-blocks")),m(!1)}}}},(0,t.createElement)(S,{spacing:4},d&&(0,
t.createElement)(f.Notice,{status:"error",isDismissible:!1},d),c,(0,t.createElement)(C,{justify:"flex-end"},(0,t.createElement)(f.Button,{variant:"tertiary",onClick:s},(0,
g.__)("Cancel","dobra-blocks")),(0,t.createElement)(f.Button,{type:"submit",variant:"primary",isDestructive:r,isBusy:i,disabled:a},o)))))}async function N(e){try{
if(e.size<=204800)return JSON.parse(await e.text())}catch{}throw new Error((0,g.__)("This file is not a Dobra Blocks theme.","dobra-blocks"))}function D({blockType:e,theme:o}){const a=(0,
n.useRef)(),[r,s]=(0,n.useState)(160),c=new URL(l().previewUrl);c.searchParams.set("block",e),c.searchParams.set("theme",o.name),c.searchParams.set("changed",o.modified||"");const i=()=>{try{
const e=a.current.contentDocument.querySelector(".dobra-blocks-preview");s(Math.min(280,Math.max(60,e.offsetHeight)))}catch{}};return(0,t.createElement)("iframe",{ref:a,
className:"dobra-themes__preview"
/* translators: %s: Theme name */,title:(0,g.sprintf)((0,g.__)("Preview of “%s”","dobra-blocks"),o.label),src:c.href,style:{height:r},loading:"lazy",tabIndex:"-1",onLoad:()=>{i(),setTimeout(i,600)}})}
T(v,"BorderRadiusControl"),T(v,"ColorGradientControl"),T(v,"FontAppearanceControl"),T(v,"FontFamilyControl"),T(v,"LetterSpacingControl"),T(v,"TextDecorationControl"),T(v,"TextTransformControl"),
v.useSettings,v.useSettings;const R="/dobra-blocks/v1",$=(e,{name:t},o="")=>`${R}/themes/${e}/${encodeURIComponent(t)}${o}`,P=e=>({name:"",label:"native"===l().edition&&"toc"!==e?(0,
g.__)("WordPress","dobra-blocks"):(0,g.__)("Default","dobra-blocks"),builtIn:!0});function I({theme:{pageCount:e=0,pages:o=[],shared:a=0}}){const n=x(e,a);if(!n)return(0,t.createElement)("p",{
className:"dobra-themes__usage"},(0,g.__)("Not used yet","dobra-blocks"));
/* translators: %s: Such as "3 pages" */const r=(0,g.sprintf)((0,g.__)("In %s","dobra-blocks"),n);return(0,t.createElement)("p",{className:"dobra-themes__usage"},0===e?r:(0,
t.createElement)(f.Dropdown,{renderToggle:({isOpen:e,onToggle:o})=>(0,t.createElement)(f.Button,{variant:"link",onClick:o,"aria-expanded":e},r),renderContent:()=>(0,t.createElement)("ul",{
className:"dobra-themes__pages"},o.map(({title:e,link:o},a)=>(0,t.createElement)("li",{key:a},o?(0,t.createElement)("a",{href:o},e):e)),e>o.length&&(0,t.createElement)("li",null,(0,
g.sprintf)(/* translators: %d: Number of pages */ /* translators: %d: Number of pages */
(0,g._n)("and %d more","and %d more",e-o.length,"dobra-blocks"),e-o.length)))}))}function O({blockType:e,theme:o,menu:a,onToggle:n}){return(0,t.createElement)("li",{
className:"dobra-themes__card"+(o.hidden?" is-hidden":"")},(0,t.createElement)(D,{blockType:e,theme:o}),(0,t.createElement)("div",{className:"dobra-themes__info"},(0,t.createElement)("div",null,(0,
t.createElement)("h3",null,o.label),""!==o.name&&(0,t.createElement)(I,{theme:o})),a&&(0,t.createElement)(f.DropdownMenu,{icon:y
/* translators: %s: Theme name */,label:(0,g.sprintf)((0,g.__)("Actions for “%s”","dobra-blocks"),o.label),controls:a})),n&&(0,t.createElement)("div",{className:"dobra-themes__toggle"},(0,
t.createElement)(f.ToggleControl,{label:(0,t.createElement)(t.Fragment,null,(0,g.__)("Show in the theme list","dobra-blocks"),(0,t.createElement)(f.VisuallyHidden,null,`: ${o.label}`)),
checked:!o.hidden,onChange:e=>n([o.name],!e),__nextHasNoMarginBottom:!0})))}function U({theme:e,onRename:o,onClose:a}){const[r,l]=(0,n.useState)(e.name);return(0
/* translators: %s: Theme name */,t.createElement)(B,{title:(0,g.sprintf)((0,g.__)("Rename “%s”","dobra-blocks"),e.name),button:(0,g.__)("Rename","dobra-blocks"),
isDisabled:!r.trim()||r.trim()===e.name,onSubmit:()=>o(r.trim()),onClose:a},(0,t.createElement)(f.TextControl,{label:(0,g.__)("Theme name","dobra-blocks"),help:(0,
g.__)("The pages that use the theme keep it.","dobra-blocks"),value:r,onChange:l,autoFocus:!0,maxLength:50,__nextHasNoMarginBottom:!0,__next40pxDefaultSize:!0}))}
function j({blockType:e,theme:o,themes:a,onDelete:r,onClose:l}){const[s,c]=(0,n.useState)(""),i=x(o.pageCount,o.shared);return(0
/* translators: %s: Theme name */,t.createElement)(B,{title:(0,g.sprintf)((0,g.__)("Delete “%s”?","dobra-blocks"),o.name),button:(0,g.__)("Delete","dobra-blocks"),isDestructive:!0,onSubmit:()=>r(s),
onClose:l},(0,t.createElement)("p",{className:"dobra-blocks-modal__text"},(0,t.createElement)("strong",null,i?/* translators: %s: Such as "3 pages" */ /* translators: %s: Such as "3 pages" */
(0,g.sprintf)((0,g.__)("This theme is in %s.","dobra-blocks"),i):(0,g.__)("No page uses this theme.","dobra-blocks"))),i&&(0,t.createElement)(f.SelectControl,{label:(0,
g.__)("Its blocks change to","dobra-blocks"),value:s,options:[P(e),...a.filter(({name:e,hidden:t})=>e!==o.name&&!t)].map(({name:e,label:t})=>({value:e,label:t})),onChange:c,__nextHasNoMarginBottom:!0,
__next40pxDefaultSize:!0}),(0,t.createElement)("p",{className:"dobra-blocks-modal__text"},(0,g.__)("You can recover it for 30 days.","dobra-blocks")))}
function F({blockType:e,themes:o,deleted:a,run:n,openModal:r,setHidden:l}){
const s=o.filter(({builtIn:e})=>!e),c=o.filter(e=>e.builtIn&&!e.gallery&&!e.plain),i=o.filter(e=>e.gallery&&!e.plain),m=t=>l(e,i.map(({name:e})=>e),t),d=(t,o)=>l(e,t,o),b=t=>[[{title:(0,
g.__)("Rename","dobra-blocks"),onClick:()=>r({type:"rename",blockType:e,theme:t})},{title:(0,g.__)("Export","dobra-blocks"),onClick:()=>function(e,{name:t,values:o}){const a={plugin:"dobra-blocks",
format:1,blockType:e,name:t,values:o},n=URL.createObjectURL(new Blob([JSON.stringify(a,null,"\t")],{type:"application/json"})),r=document.createElement("a");r.href=n,
r.download=`dobra-${e}-${t.replace(/\s+/g,"-")}.json`,document.body.append(r),r.click(),r.remove(),setTimeout(()=>URL.revokeObjectURL(n),1e4)}(e,t)},t.previous&&{title:(0,
g.__)("Undo the last update","dobra-blocks"),onClick:()=>n({path:$(e,t),method:"PUT",data:{values:t.previous}},/* translators: %s: Theme name */ /* translators: %s: Theme name */
(0,g.sprintf)((0,g.__)("“%s” looks as it did before.","dobra-blocks"),t.name))}].filter(Boolean),[{title:(0,g.__)("Delete","dobra-blocks"),onClick:()=>r({type:"delete",blockType:e,theme:t})}]]
;return(0,t.createElement)(t.Fragment,null,(0,t.createElement)("h2",null,(0,g.__)("My themes","dobra-blocks")),(0,t.createElement)("p",null,(0,
g.__)("To create a theme, change a block in a page and choose “Save as new theme”.","dobra-blocks")),s.length>0&&(0,t.createElement)("ul",{className:"dobra-themes__grid is-own"},s.map(o=>(0,
t.createElement)(O,{key:o.name,blockType:e,theme:o,menu:b(o)}))),(0,t.createElement)("h2",null,(0,g.__)("Included in the plugin","dobra-blocks")),(0,t.createElement)("p",null,(0,
g.__)("These never change. Use them as they are or as the start of a new theme.","dobra-blocks")),(0,t.createElement)("ul",{className:"dobra-themes__grid"},(0,t.createElement)(O,{blockType:e,
theme:P(e)}),c.map(o=>(0,t.createElement)(O,{key:o.name,blockType:e,theme:o,onToggle:d}))),(0,t.createElement)("h2",null,(0,g.__)("Gallery","dobra-blocks")),(0,t.createElement)("p",null,(0,
g.__)("Bold looks that show how far the options go. Hide the ones you do not want in the theme list of the block: the pages that use them do not change.","dobra-blocks")),(0,t.createElement)("div",{
className:"dobra-themes__all"},(0,t.createElement)(f.Button,{variant:"secondary",size:"compact",disabled:i.every(({hidden:e})=>e),onClick:()=>m(!0)},(0,
g.__)("Hide the whole gallery","dobra-blocks")),(0,t.createElement)(f.Button,{variant:"secondary",size:"compact",disabled:i.every(({hidden:e})=>!e),onClick:()=>m(!1)},(0,
g.__)("Show the whole gallery","dobra-blocks"))),(0,t.createElement)("ul",{className:"dobra-themes__grid is-gallery"},i.map(o=>(0,t.createElement)(O,{key:o.name,blockType:e,theme:o,onToggle:d
}))),a.length>0&&(0,t.createElement)(t.Fragment,null,(0,t.createElement)("h2",null,(0,g.__)("Deleted","dobra-blocks")),(0,t.createElement)("ul",{className:"dobra-themes__deleted"},a.map(o=>(0,
t.createElement)("li",{key:o.name},(0,t.createElement)("span",null,(0,t.createElement)("strong",null,o.name)," ",/* translators: %s: Date */ /* translators: %s: Date */
(0,g.sprintf)((0,g.__)("can be recovered until %s","dobra-blocks"),o.until)),(0,t.createElement)(f.Button,{variant:"secondary",size:"small",onClick:()=>n({path:$(e,o,"/restore"),method:"POST"
},/* translators: %s: Theme name */ /* translators: %s: Theme name */
(0,g.sprintf)((0,g.__)("“%s” is back.","dobra-blocks"),o.name))},(0,g.__)("Recover","dobra-blocks")))))))}function L({theme:e,skipped:t,fonts:o}){
return[/* translators: %s: Theme name */ /* translators: %s: Theme name */
(0,g.sprintf)((0,g.__)("Imported “%s”.","dobra-blocks"),e.name),o.length>0&&(0,g.sprintf)(/* translators: %s: Font names */ /* translators: %s: Font names */
(0,g.__)("This site does not have the font %s, so the theme uses the font of the site.","dobra-blocks"),o.join(", ")),t>0&&(0,
g.sprintf)(/* translators: %d: Number of options */ /* translators: %d: Number of options */
(0,g._n)("%d option was left out because it is not safe or does not exist in this version.","%d options were left out because they are not safe or do not exist in this version.",t,"dobra-blocks"),t)].filter(Boolean).join(" ")
}function M(){const[e,o]=(0,n.useState)(null),[r,l]=(0,n.useState)([]),[s,c]=(0,n.useState)(null),[i,m]=(0,n.useState)({tab:"accordion"}),[d,b]=(0,n.useState)(!1),h=(0,n.useCallback)(async()=>{try{
o(await a()({path:`${R}/theme-screen`}))}catch({message:e}){l([{status:"error",text:e}])}},[]);(0,n.useEffect)(()=>{h()},[h]);const u=async(e,t)=>{await a()(e),l([{status:"success",text:t}]),await h()
},p=(e,t)=>u(e,t).catch(({message:e})=>l([{status:"error",text:e}])),_=async(e,t,n)=>{l([]),o(o=>({...o,[e]:{...o[e],themes:o[e].themes.map(e=>t.includes(e.name)?{...e,hidden:n}:e)}}));try{await a()({
path:`${R}/hidden-themes/${e}`,method:"POST",data:{names:t,hidden:n}})}catch({message:e}){await h(),l([{status:"error",text:e}])}};return(0,t.createElement)("div",{className:"dobra-themes"},(0,
t.createElement)("header",{className:"dobra-themes__header"},(0,t.createElement)("h1",null,(0,g.__)("Dobra themes","dobra-blocks")),(0,t.createElement)(f.FormFileUpload,{
accept:".json,application/json",multiple:!0,onChange:e=>{const t=[...e.target.files];e.target.value="",(async e=>{b(!0);const t=[];for(const o of e)try{const e=await a()({path:`${R}/themes/import`,
method:"POST",data:{file:await N(o)}});t.push({status:e.fonts.length||e.skipped?"warning":"success",text:L(e)}),m({tab:e.blockType,time:Date.now()})}catch({message:e}){t.push({status:"error",
text:`${o.name}: ${e}`})}l(t),await h(),b(!1)})(t)},render:({openFileDialog:e})=>(0,t.createElement)(f.Button,{variant:"secondary",onClick:e,isBusy:d},(0,g.__)("Import themes","dobra-blocks"))
})),r.map(({status:e,text:o})=>(0,t.createElement)(f.Notice,{key:o,status:e,onRemove:()=>l([])},o)),!e&&0===r.length&&(0,t.createElement)(f.Spinner,null),e&&(0,t.createElement)(f.TabPanel,{key:i.time,
initialTabName:i.tab,tabs:[{name:"accordion",title:(0,g.__)("Accordion","dobra-blocks")},{name:"tabs",title:(0,g.__)("Tabs","dobra-blocks")},{name:"toc",title:(0,
g.__)("Table of Contents","dobra-blocks")}]},({name:o})=>(0,t.createElement)(F,{blockType:o,...e[o],run:p,openModal:c,setHidden:_})),"rename"===s?.type&&(0,t.createElement)(U,{theme:s.theme,
onClose:()=>c(null),onRename:e=>u({path:$(s.blockType,s.theme,"/rename"),method:"POST",data:{newName:e}},/* translators: %s: Theme name */ /* translators: %s: Theme name */
(0,g.sprintf)((0,g.__)("The theme is now called “%s”.","dobra-blocks"),e))}),"delete"===s?.type&&(0,t.createElement)(j,{blockType:s.blockType,theme:s.theme,themes:e[s.blockType].themes,
onClose:()=>c(null),onDelete:e=>u({path:$(s.blockType,s.theme),method:"DELETE",data:{replacement:e}},/* translators: %s: Theme name */ /* translators: %s: Theme name */
(0,g.sprintf)((0,g.__)("“%s” was deleted. You can recover it below.","dobra-blocks"),s.theme.name))}))}k()(()=>{const e=document.getElementById("dobra-blocks-themes");e&&(0,n.createRoot)(e).render((0,
t.createElement)(M,null))})})();