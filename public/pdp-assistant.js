/* PDP Nano Assistant — local Gemini Nano. No cloud calls for answers. */
(()=>{function p(e){return e==null?"":String(e).replace(/\s+/g," ").trim()}function h(e,t=280){let i=p(e);return i.length>t?i.slice(0,t-1).trimEnd()+"\u2026":i}function l(e,t,i,n){let o=h(i);o&&(e.some(a=>a.label.toLowerCase()===t.toLowerCase())||e.push({label:t,value:o,source:n}))}function $(){let e=[],t=[],i=(o,a)=>{let r=o["@type"];return Array.isArray(r)?r.includes(a):r===a};return document.querySelectorAll('script[type="application/ld+json"]').forEach(o=>{let a;try{a=JSON.parse(o.textContent)}catch{return}let r=Array.isArray(a)?[...a]:[a];for(;r.length;){let s=r.shift();!s||typeof s!="object"||(Array.isArray(s["@graph"])&&r.push(...s["@graph"]),i(s,"Product")&&e.push(s),i(s,"BreadcrumbList")&&t.push(s))}}),{products:e,breadcrumbs:t}}function D(e){let t=e&&e.itemListElement;if(!Array.isArray(t))return"";let i=t.slice().sort((n,o)=>(n.position||0)-(o.position||0)).map(n=>p(n&&(n.name||n.item&&n.item.name))).filter(Boolean);return[...new Set(i)].join(" > ")}function M(e,t){l(t,"Name",e.name,"JSON-LD"),l(t,"Brand",e.brand&&(e.brand.name||e.brand),"JSON-LD"),l(t,"Color",e.color,"JSON-LD"),l(t,"Material",e.material,"JSON-LD"),l(t,"SKU",e.sku||e.mpn,"JSON-LD"),l(t,"Description",e.description,"JSON-LD");let i=Array.isArray(e.offers)?e.offers[0]:e.offers;if(i&&typeof i=="object"){let r=i.price||i.priceSpecification&&i.priceSpecification.price,s=i.priceCurrency||i.priceSpecification&&i.priceSpecification.priceCurrency||"";r&&l(t,"Price",p(r)+(s?" "+s:""),"JSON-LD"),i.availability&&l(t,"Availability",String(i.availability).split("/").pop(),"JSON-LD")}let n=e.aggregateRating;n&&n.ratingValue&&l(t,"Rating",`${n.ratingValue}${n.reviewCount?" ("+n.reviewCount+" reviews)":""}`,"JSON-LD"),(Array.isArray(e.review)?e.review:e.review?[e.review]:[]).slice(0,3).forEach((r,s)=>{if(!r)return;let c=p(r.reviewBody||r.description);if(!c)return;let d=r.reviewRating&&(r.reviewRating.ratingValue||r.reviewRating);l(t,`Yorum ${s+1}`,(d?`\u2605${d} \u2013 `:"")+c,"JSON-LD")});let a=e.additionalProperty;Array.isArray(a)&&a.forEach(r=>r&&r.name&&l(t,p(r.name),r.value,"JSON-LD"))}function _(e,t=0){if(!e||typeof e!="object"||t>8)return null;let i=Object.keys(e),n="name"in e||"title"in e||"displayName"in e,o=i.some(a=>/price|sku|code|color|colour/i.test(a));if(n&&o)return e;for(let a of i){let r=_(e[a],t+1);if(r)return r}return null}function O(e){let t=document.getElementById("__NEXT_DATA__");if(!t)return;let i;try{i=JSON.parse(t.textContent)}catch{return}let n=_(i);if(!n)return;l(e,"Name",n.name||n.title||n.displayName,"page-data"),l(e,"Color",n.color||n.colour,"page-data");let o=n.price&&(n.price.value||n.price.amount||n.price.formattedValue||n.price);l(e,"Price",o,"page-data"),l(e,"SKU",n.sku||n.code,"page-data"),l(e,"Description",n.description||n.summary,"page-data")}function E(e){for(let t of e){let i=document.querySelector(t),n=i&&p(i.textContent);if(n)return n}return""}function z(e){l(e,"Name",E(["h1",'[class*="product" i][class*="title" i]','[class*="product" i][class*="name" i]']),"DOM");let t=document.querySelector('nav[aria-label*="breadcrumb" i], ol[itemtype*="BreadcrumbList"], [class*="breadcrumb" i]');if(t){let s=[];t.querySelectorAll("a, li, span").forEach(c=>{if(c.querySelector("a"))return;let d=p(c.textContent);d&&d.length<40&&!s.includes(d)&&s.push(d)}),s.length&&s.length<=8&&l(e,"Category",s.join(" > "),"DOM")}let n=E(['[class*="price" i]','[data-test*="price" i]','[itemprop="price"]']).match(/[\d.]+[.,]?\d*\s*(TL|₺|TRY)/i);n&&l(e,"Price",n[0],"DOM");let o=document.querySelector('meta[property="og:title"]');o&&l(e,"Name",o.content,"meta");let a=document.querySelector('meta[property="og:description"], meta[name="description"]');a&&l(e,"Description",a.content,"meta");let r=0;document.querySelectorAll("table tr").forEach(s=>{if(r>=25)return;let c=s.querySelectorAll("th, td");if(c.length>=2){let d=p(c[0].textContent),f=p(c[1].textContent);d&&f&&d.length<50&&(l(e,d,f,"spec-table"),r++)}}),document.querySelectorAll("dl").forEach(s=>{let c=s.querySelectorAll("dt"),d=s.querySelectorAll("dd");c.forEach((f,v)=>{if(r>=25||!d[v])return;let k=p(f.textContent),S=p(d[v].textContent);k&&S&&(l(e,k,S,"spec-list"),r++)})})}function P(){return(document.body&&document.body.innerText||"").split(/\n+/).map(t=>p(t)).filter(t=>t.length>=8&&t.length<=160)}function I(e,t){let i=t.find(a=>/taksit/i.test(a)&&/\d/.test(a))||t.find(a=>/taksit/i.test(a));i&&l(e,"Taksit",i,"page-text");let n=t.find(a=>/iade/i.test(a)&&/(gün|ücretsiz|kolay|koşul|içinde)/i.test(a));n&&l(e,"\u0130ade",n,"page-text");let o=t.find(a=>/(kargo|teslimat)/i.test(a)&&/(ücretsiz|gün|aynı gün|saat|teslim)/i.test(a));o&&l(e,"Kargo/Teslimat",o,"page-text")}function q(e){if(e.some(n=>/^Yorum /.test(n.label)))return;let t=new Set,i=0;document.querySelectorAll('[itemprop="review"] [itemprop="reviewBody"], [class*="review" i] [class*="text" i], [class*="review" i] [class*="comment" i], [class*="comment" i] p').forEach(n=>{if(i>=3)return;let o=h(p(n.textContent),160);o.length<15||t.has(o)||(t.add(o),i++,l(e,`Yorum ${i}`,o,"DOM"))})}function R(e){let t=document.querySelectorAll('[class*="question" i], [itemprop="question"]'),i=0;t.forEach(n=>{if(i>=3)return;let o=h(p(n.textContent),100);if(!o||!/\?/.test(o))return;let a=n.nextElementSibling&&/answer|cevap/i.test(n.nextElementSibling.className)?n.nextElementSibling:n.parentElement&&n.parentElement.querySelector('[class*="answer" i], [itemprop="acceptedAnswer"]'),r=a?h(p(a.textContent),140):"";r&&(i++,l(e,`Soru-Cevap ${i}`,`S: ${o} C: ${r}`,"DOM"))})}function A(e){return e?typeof e=="string"?e:Array.isArray(e)?A(e[0]):typeof e=="object"&&(e.url||e.contentUrl)||"":""}function B(){let e=null,t=0;return document.querySelectorAll("img").forEach(i=>{let n=i.naturalWidth||i.width||0,o=i.naturalHeight||i.height||0,a=n*o;n<150||o<150||a<=t||!i.src||i.src.startsWith("data:")||(e=i.src,t=a)}),e||""}function J(e){for(let n of e){let o=A(n.image);if(o)return o}let t=document.querySelector('meta[property="og:image"], meta[name="twitter:image"]');if(t&&t.content)return t.content;let i=document.querySelector('link[rel="image_src"]');return i&&i.href?i.href:B()}function y(){let e=[],t="";try{let{products:o,breadcrumbs:a}=$();o.forEach(r=>M(r,e)),t=J(o);for(let r of a){let s=D(r);if(s){l(e,"Category",s,"JSON-LD");break}}}catch(o){console.warn("[pdp-nano] JSON-LD extraction failed",o)}try{O(e)}catch(o){console.warn("[pdp-nano] framework-state extraction failed",o)}try{z(e)}catch(o){console.warn("[pdp-nano] DOM extraction failed",o)}try{let o=P();I(e,o),q(e),R(e)}catch(o){console.warn("[pdp-nano] reviews/policy extraction failed",o)}let i="";for(let o of e){let a=`${o.label}: ${o.value}
`;if(i.length+a.length>5e3)break;i+=a}let n=o=>{let a=e.find(r=>r.label===o);return a?a.value:""};return{facts:e,text:i.trim(),title:n("Name")||document.title,image:t,url:location.href,price:n("Price"),rating:n("Rating"),brand:n("Brand")}}var U=["You are a shopping assistant embedded on a single product page of an online store.","Answer ONLY using the PRODUCT FACTS provided below.","Do not invent specifications, measurements, materials, or features that are not in the facts.","If the facts do not contain the answer, say clearly that the page does not provide this information","and suggest what the shopper could check (e.g. the seller, Q&A, or product manual).","Reply in the SAME language as the user's question (Turkish question -> Turkish answer, English -> English).","Be concise and concrete. When useful, you may make a light, clearly-hedged inference from the facts","(e.g. a 3-seat sofa-bed in the 'living room' category is suitable for a living room),","but never present an inference as a confirmed spec."].join(" ");function L(e){return U+`

=== PRODUCT FACTS (the only source of truth) ===
`+(e&&e.trim()?e.trim():"(no product facts could be extracted from this page)")+`
=== END PRODUCT FACTS ===`}var C=["Bu \xFCr\xFCn hangi renk?","Saklama alan\u0131 var m\u0131?","Ka\xE7 ki\u015Filik?","Oturma odas\u0131 i\xE7in uygun mu?","Almadan \xF6nce neyi kontrol etmeliyim?"];function b(){return typeof LanguageModel<"u"?LanguageModel:typeof window<"u"&&window.ai&&window.ai.languageModel?window.ai.languageModel:null}function F(e){switch(e){case"available":case"readily":return"available";case"downloadable":case"after-download":return"downloadable";case"downloading":return"downloading";default:return"unavailable"}}function x(){return b()!=null}async function w(){let e=b();if(!e)return"unavailable";try{let t=await e.availability();return F(t)}catch(t){return console.warn("[pdp-nano] availability() failed",t),"unavailable"}}var m=class{constructor(){this._session=null,this._systemPrompt=""}get ready(){return this._session!=null}async ensure({systemPrompt:t,onDownloadProgress:i}){if(this._session&&this._systemPrompt===t)return this._session;if(this._session){try{this._session.destroy()}catch{}this._session=null}let n=b();if(!n)throw new Error("LanguageModel API is not available in this browser.");return this._systemPrompt=t,this._session=await n.create({initialPrompts:[{role:"system",content:t}],monitor(o){o.addEventListener("downloadprogress",a=>{i&&i(Math.round((a.loaded||0)*100))})}}),this._session}async*ask(t,i={}){if(!this._session)throw new Error("Session not initialised; call ensure() first.");let n=this._session.promptStreaming(t,{signal:i.signal}),o="";for await(let a of n)if(a.startsWith(o)){let r=a.slice(o.length);o=a,r&&(yield r)}else o+=a,yield a}destroy(){if(this._session){try{this._session.destroy()}catch{}this._session=null}}};var N="pdp-nano-assistant-root",H="https://alperbayram.com",Y=`
  :host { all: initial; }
  * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; }

  /* Launcher: site icon + label pill, bottom-right. */
  .launcher {
    position: fixed; right: 20px; bottom: 20px; z-index: 2147483647;
    display: flex; align-items: center; gap: 9px; height: 54px; padding: 0 18px 0 9px;
    border: none; border-radius: 27px; cursor: pointer;
    background: #1f6f43; color: #fff; box-shadow: 0 6px 22px rgba(0,0,0,.28);
    transition: transform .15s ease;
  }
  .launcher:hover { transform: translateY(-2px); }
  .launcher img { width: 36px; height: 36px; border-radius: 50%; background: #fff; object-fit: contain; padding: 3px; flex: none; }
  .launcher .fallback { width: 36px; height: 36px; border-radius: 50%; background: #fff; color: #1f6f43; display: flex; align-items: center; justify-content: center; font-size: 18px; flex: none; }
  .launcher span { font-weight: 600; font-size: 15px; white-space: nowrap; }

  /* Panel: full-height right sidebar. */
  .panel {
    position: fixed; top: 0; right: 0; bottom: 0; z-index: 2147483647;
    width: 400px; max-width: 100vw; height: 100vh;
    display: none; flex-direction: column; overflow: hidden;
    background: #fff; color: #14181f; box-shadow: -12px 0 40px rgba(0,0,0,.22);
    border-left: 1px solid #e6e8ec;
    transform: translateX(8px); opacity: 0; transition: transform .2s ease, opacity .2s ease;
  }
  .panel.open { display: flex; transform: translateX(0); opacity: 1; }

  .header { padding: 14px 16px; background: #1f6f43; color: #fff; display: flex; align-items: center; gap: 9px; flex: none; }
  .header .ic { width: 26px; height: 26px; border-radius: 50%; background: #fff; object-fit: contain; padding: 2px; flex: none; }
  .header .title { font-weight: 600; font-size: 15px; flex: 1; line-height: 1.2; }
  .header button { background: transparent; border: none; color: #fff; cursor: pointer; font-size: 22px; line-height: 1; }

  /* Product context card. */
  .pcard { display: flex; gap: 12px; padding: 12px 16px; border-bottom: 1px solid #eef0f2; background: #fafbfc; flex: none; }
  .pcard .img { width: 64px; height: 64px; border-radius: 10px; object-fit: cover; background: #eef0f2; flex: none; }
  .pcard .info { min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 3px; }
  .pcard .ptitle { font-size: 13px; font-weight: 600; line-height: 1.3; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
  .pcard .pmeta { display: flex; align-items: center; gap: 10px; font-size: 12.5px; }
  .pcard .price { color: #b00020; font-weight: 700; }
  .pcard .rating { color: #b8860b; }
  .pcard a.plink { font-size: 11px; color: #1f6f43; text-decoration: none; }

  .body { flex: 1; overflow-y: auto; padding: 14px 16px; display: flex; flex-direction: column; gap: 10px; }
  .msg { max-width: 86%; padding: 9px 12px; border-radius: 14px; font-size: 13.5px; line-height: 1.45; white-space: pre-wrap; word-wrap: break-word; }
  .msg.user { align-self: flex-end; background: #1f6f43; color: #fff; border-bottom-right-radius: 4px; }
  .msg.bot { align-self: flex-start; background: #f1f3f5; color: #14181f; border-bottom-left-radius: 4px; }
  .msg .src { margin-top: 6px; font-size: 11px; color: #6b7280; }
  .msg.bot.err { background: #fdecec; color: #8a1c1c; }
  .typing { display: inline-block; }
  .typing::after { content: "\u258B"; animation: blink 1s steps(2) infinite; }
  @keyframes blink { 0%,50% { opacity: 1; } 50.01%,100% { opacity: 0; } }

  .state { margin: auto; text-align: center; color: #4b5563; padding: 20px; font-size: 13px; }
  .state h4 { margin: 0 0 6px; color: #14181f; font-size: 15px; }
  .state code { background: #f1f3f5; padding: 1px 5px; border-radius: 4px; font-size: 12px; }
  .state ol { text-align: left; margin: 10px 0 0; padding-left: 18px; }
  .progress { height: 6px; background: #e6e8ec; border-radius: 99px; overflow: hidden; margin-top: 10px; }
  .progress > span { display: block; height: 100%; background: #1f6f43; width: 0%; transition: width .2s ease; }

  .chips { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 16px 8px; flex: none; }
  .chip { border: 1px solid #d6dae0; background: #fff; color: #1f6f43; border-radius: 99px; padding: 6px 11px; font-size: 12px; cursor: pointer; }
  .chip:hover { background: #f1f7f3; }

  .footer { border-top: 1px solid #eceef1; padding: 10px 12px; display: flex; gap: 8px; flex: none; }
  .footer input { flex: 1; border: 1px solid #d6dae0; border-radius: 10px; padding: 10px 12px; font-size: 13.5px; outline: none; }
  .footer input:focus { border-color: #1f6f43; }
  .footer button { border: none; background: #1f6f43; color: #fff; border-radius: 10px; padding: 0 15px; cursor: pointer; font-size: 15px; }
  .footer button:disabled { opacity: .5; cursor: default; }

  .credit { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 0 14px 10px; font-size: 11px; color: #9aa2ad; flex: none; }
  .credit a { color: #1f6f43; text-decoration: none; font-weight: 600; }
  .credit a:hover { text-decoration: underline; }
`,g=class{constructor({product:t,siteIcon:i,launcherLabel:n,starters:o,onSubmit:a}){this.onSubmit=a,this.product=t||{},this.siteIcon=i||"",this.launcherLabel=n||"Sor",this._build(o||[])}_build(t){let i=document.getElementById(N);i&&i.remove(),this.host=document.createElement("div"),this.host.id=N;let n=this.host.attachShadow({mode:"open"}),o=document.createElement("style");o.textContent=Y,n.appendChild(o);let a=this.product,r=this.siteIcon,s=r?`<img src="${u(r)}" alt="" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'fallback',textContent:'\u{1F4AC}'}))" />`:'<span class="fallback">\u{1F4AC}</span>';n.innerHTML+=`
      <button class="launcher" aria-label="${u(this.launcherLabel)}">
        ${s}<span>${u(this.launcherLabel)}</span>
      </button>
      <section class="panel" role="dialog" aria-label="Product assistant">
        <div class="header">
          ${r?`<img class="ic" src="${u(r)}" alt="" onerror="this.style.display='none'" />`:""}
          <div class="title">${u(this.launcherLabel)}</div>
          <button class="close" aria-label="Kapat">\xD7</button>
        </div>
        <div class="pcard">
          ${a.image?`<img class="img" src="${u(a.image)}" alt="" onerror="this.style.display='none'" />`:""}
          <div class="info">
            <div class="ptitle">${u(a.title||"")}</div>
            <div class="pmeta">
              ${a.price?`<span class="price">${u(a.price)}</span>`:""}
              ${a.rating?`<span class="rating">\u2605 ${u(j(a.rating))}</span>`:""}
            </div>
            ${a.url?`<a class="plink" href="${u(a.url)}" target="_blank" rel="noopener">\xDCr\xFCn sayfas\u0131 \u2197</a>`:""}
          </div>
        </div>
        <div class="body"></div>
        <div class="chips"></div>
        <form class="footer">
          <input type="text" placeholder="Bu \xFCr\xFCn hakk\u0131nda sor\u2026" autocomplete="off" />
          <button type="submit">\u27A4</button>
        </form>
        <div class="credit">
          <span>\u{1F512} Yan\u0131tlar cihaz\u0131nda, Gemini Nano ile</span>
          <span>Powered by <a href="${H}" target="_blank" rel="noopener">alperbayram.com</a></span>
        </div>
      </section>`,this.$=c=>n.querySelector(c),this.panel=this.$(".panel"),this.body=this.$(".body"),this.chips=this.$(".chips"),this.form=this.$(".footer"),this.input=this.$("input"),this.sendBtn=this.$(".footer button"),this.$(".launcher").addEventListener("click",()=>this.toggle()),this.$(".close").addEventListener("click",()=>this.toggle(!1)),this.form.addEventListener("submit",c=>{c.preventDefault();let d=this.input.value.trim();d&&(this.input.value="",this.onSubmit(d))}),this._renderStarters(t),document.body.appendChild(this.host)}_renderStarters(t){this.chips.innerHTML="",t.forEach(i=>{let n=document.createElement("button");n.className="chip",n.type="button",n.textContent=i,n.addEventListener("click",()=>this.onSubmit(i)),this.chips.appendChild(n)})}toggle(t){let i=t??!this.panel.classList.contains("open");this.panel.classList.toggle("open",i),i&&setTimeout(()=>this.input.focus(),50)}open(){this.toggle(!0)}showEmpty(t){this.body.innerHTML=`<div class="state">
      <h4>Merhaba! \u{1F44B}</h4>
      ${t?`<div>${u(t)}</div>`:""}
    </div>`,this._setInputEnabled(!0),this.chips.style.display="flex"}showLoading(t){this.chips.style.display="none",this.body.innerHTML=`<div class="state"><h4>Y\xFCkleniyor\u2026</h4><div>${u(t||"\xDCr\xFCn sayfas\u0131 okunuyor")}</div></div>`,this._setInputEnabled(!1)}showDownloading(t){this.chips.style.display="none",this.body.innerHTML=`<div class="state">
      <h4>Yerel yapay zek\xE2 haz\u0131rlan\u0131yor\u2026</h4>
      <div>Gemini Nano cihaz\u0131na indiriliyor (tek seferlik). A\xE7\u0131k tutabilirsin.</div>
      <div class="progress"><span style="width:${t||0}%"></span></div>
    </div>`,this._setInputEnabled(!1)}updateDownloadProgress(t){let i=this.$(".progress > span");i&&(i.style.width=(t||0)+"%")}showUnsupported(t){this.chips.style.display="none",this._setInputEnabled(!1),this.body.innerHTML=`<div class="state">
      <h4>Yerel yapay zek\xE2 kullan\u0131lam\u0131yor</h4>
      <div>${u(t||"Bu taray\u0131c\u0131 Gemini Nano'yu yerel olarak \xE7al\u0131\u015Ft\u0131ram\u0131yor.")}</div>
      <ol>
        <li>Masa\xFCst\xFC <b>Chrome 138+</b> kullan.</li>
        <li>A\xE7: <code>chrome://flags/#prompt-api-for-gemini-nano</code></li>
        <li>A\xE7: <code>chrome://flags/#optimization-guide-on-device-model</code> \u2192 <i>Enabled BypassPerfRequirement</i></li>
        <li>Chrome'u yeniden ba\u015Flat ve sayfay\u0131 yenile.</li>
      </ol>
    </div>`}_ensureThread(){let t=this.body.querySelector("[data-thread]");return t||(this.body.innerHTML="",t=document.createElement("div"),t.setAttribute("data-thread",""),t.style.display="flex",t.style.flexDirection="column",t.style.gap="10px",this.body.appendChild(t)),t}addUserMessage(t){this.chips.style.display="none";let i=this._ensureThread(),n=document.createElement("div");n.className="msg user",n.textContent=t,i.appendChild(n),this._scroll()}startAssistantMessage(){let t=this._ensureThread(),i=document.createElement("div");i.className="msg bot";let n=document.createElement("span");n.className="typing",i.appendChild(n),t.appendChild(i),this._setInputEnabled(!1),this._scroll();let o={_text:"",status:a=>{o._text||(n.textContent=a)},append:a=>{o._text+=a,n.textContent=o._text,this._scroll()},done:a=>{if(n.className="",n.textContent=o._text,a&&a.length){let r=document.createElement("div");r.className="src",r.textContent="Kaynak: "+a.join(", "),i.appendChild(r)}this._setInputEnabled(!0),this._scroll()},fail:a=>{i.classList.add("err"),n.className="",n.textContent=a||"Bir \u015Feyler ters gitti. L\xFCtfen tekrar dene.",this._setInputEnabled(!0),this._scroll()}};return o}_setInputEnabled(t){this.input.disabled=!t,this.sendBtn.disabled=!t}_scroll(){this.body.scrollTop=this.body.scrollHeight}};function u(e){return String(e??"").replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t])}function j(e){let t=String(e),i=t.match(/[\d]+([.,][\d]+)?/),n=t.match(/\((\d+)/),o=i?Number(i[0].replace(",",".")).toFixed(1):t;return n?`${o} (${n[1]})`:o}async function K(){let e=y(),t=L(e.text),i=new m,n=!1;window.__pdpNano={product:e,session:i,reextract:()=>y()},console.log("[pdp-nano] booted. Extracted facts:",e.facts,`
Inspect with: __pdpNano.product`);let o=new g({product:e,siteIcon:G(),launcherLabel:V(),starters:C,onSubmit:s=>r(s)});window.__pdpNano.ui=o,o.open(),o.showLoading("Reading the product page\u2026");let a=await w();if(!x()||a==="unavailable"){n=!0,o.showUnsupported(x()?"Gemini Nano isn't available on this device yet (it may still be downloading, or the hardware/OS isn't supported).":"This browser doesn't expose the local Prompt API (window LanguageModel).");return}e.text?o.showEmpty():o.showEmpty("Bu sayfadan yap\u0131land\u0131r\u0131lm\u0131\u015F \xFCr\xFCn bilgisi okuyamad\u0131m; yaln\u0131zca ba\u015Fl\u0131ktan yan\u0131tlayabilirim. Yine de sorabilirsin.");async function r(s){if(n)return;o.addUserMessage(s);let c=o.startAssistantMessage();try{if(!i.ready){let f=await w();(f==="downloadable"||f==="downloading")&&c.status("Preparing local AI\u2026")}await i.ensure({systemPrompt:t,onDownloadProgress:f=>c.status(`Downloading Gemini Nano\u2026 ${f}%`)});let d=!1;for await(let f of i.ask(s))c.append(f),d=!0;d||c.append("I couldn't generate an answer. Please try rephrasing."),c.done(X(e.facts,c._text))}catch(d){console.error("[pdp-nano] ask failed",d),c.fail(Q(d))}}}function X(e,t){if(!e||!t)return[];let i=t.toLowerCase(),n=new Set;for(let o of e)String(o.value).toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(r=>r.length>=4).some(r=>i.includes(r))&&n.add(o.label);return[...n].slice(0,5)}function G(){let e=[...document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="shortcut icon"]')];return e.sort((t,i)=>(parseInt(i.sizes)||0)-(parseInt(t.sizes)||0)),e[0]&&e[0].href?e[0].href:location.origin+"/favicon.ico"}function V(){let e=location.hostname.replace(/^www\./,"");if(/koctas/i.test(e))return"Ko\xE7ta\u015F'a sor";let t=e.split(".")[0]||"Ma\u011Faza";return`${t.charAt(0).toUpperCase()+t.slice(1)}'a sor`}function Q(e){let t=e&&e.name;return t==="QuotaExceededError"?"This page has more detail than the local model can hold at once. Try a shorter, more specific question.":t==="NotSupportedError"||/not available/i.test(String(e&&e.message))?"Local AI became unavailable. Check that Gemini Nano is enabled in chrome://flags and try again.":"Something went wrong while answering locally. Please try again."}function T(){Promise.resolve().then(K).catch(e=>console.error("[pdp-nano] boot failed:",e))}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",T,{once:!0}):T();})();
