function e(e){let t=e.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/);return t?t[1]:null}function t(){return document.querySelector(`video.html5-main-video`)}function n(){let n=e(window.location.href);if(!n)return null;let r=document.querySelector(`yt-formatted-string.style-scope.ytd-watch-metadata`),i=document.querySelector(`ytd-channel-name yt-formatted-string a`),a=t();return{videoId:n,title:r?.textContent?.trim()||`Unknown Title`,channelName:i?.textContent?.trim()||`Unknown Channel`,channelId:i?.href?.split(`/`).pop()||``,duration:a?.duration||0,thumbnailUrl:`https://i.ytimg.com/vi/${n}/hqdefault.jpg`}}function r(e){let t=Math.floor(e/3600),n=Math.floor(e%3600/60),r=Math.floor(e%60);return t>0?`${t}:${n.toString().padStart(2,`0`)}:${r.toString().padStart(2,`0`)}`:`${n}:${r.toString().padStart(2,`0`)}`}var i=!1;function a(){return window.location.pathname===`/playlist`||window.location.search.includes(`list=`)}async function o(){!a()||i||(await f(),i=!0,d())}function s(){document.getElementById(`tubevault-playlist-toolbar`)?.remove(),i=!1}function c(){let e=document.querySelectorAll(`ytd-playlist-video-renderer`),t=[];return e.forEach((e,n)=>{let r=e,i=r.querySelector(`#video-title`),a=r.querySelector(`#channel-name a, #channel-name yt-formatted-string`),o=r.querySelector(`span.ytd-thumbnail-overlay-time-status-renderer`),s=r.querySelector(`a#video-title`),c=i?.textContent?.trim()||``,u=a?.textContent?.trim()||``,d=l(o?.textContent?.trim()||`0:00`),f=s?.href&&new URL(s.href).searchParams.get(`v`)||``;t.push({element:r,title:c,channel:u,duration:d,index:n,videoId:f})}),t}function l(e){let t=e.split(`:`).map(e=>parseInt(e.trim(),10));return t.length===3?t[0]*3600+t[1]*60+t[2]:t.length===2?t[0]*60+t[1]:0}function u(e){let t=Math.floor(e/3600),n=Math.floor(e%3600/60);return t>0?`${t}h ${n}m`:`${n}m`}function d(){document.getElementById(`tubevault-playlist-toolbar`)?.remove();let e=document.querySelector(`ytd-playlist-header-renderer, #header-container`);if(!e)return;let t=c(),n=t.reduce((e,t)=>e+t.duration,0),r=document.createElement(`div`);r.id=`tubevault-playlist-toolbar`,r.innerHTML=`
    <div class="tubevault-pl-stats">
      <span>${t.length} videos</span>
      <span>·</span>
      <span>Total: ${u(n)}</span>
    </div>
    <div class="tubevault-pl-controls">
      <div class="tubevault-pl-group">
        <label>Sort:</label>
        <select id="tubevault-pl-sort">
          <option value="default">Default</option>
          <option value="duration-asc">Shortest First</option>
          <option value="duration-desc">Longest First</option>
          <option value="title-asc">Title A→Z</option>
          <option value="title-desc">Title Z→A</option>
        </select>
      </div>
      <div class="tubevault-pl-group">
        <label>Duration:</label>
        <select id="tubevault-pl-duration">
          <option value="all">All</option>
          <option value="short">&lt; 4 min</option>
          <option value="medium">4–20 min</option>
          <option value="long">&gt; 20 min</option>
        </select>
      </div>
      <div class="tubevault-pl-group">
        <label>Status:</label>
        <select id="tubevault-pl-status">
          <option value="all">All</option>
          <option value="watched">Watched</option>
          <option value="unwatched">Unwatched</option>
        </select>
      </div>
      <button id="tubevault-pl-reset" class="tubevault-pl-reset">Reset</button>
    </div>
  `,e.parentElement?.insertBefore(r,e.nextSibling);let i=r.querySelector(`#tubevault-pl-sort`),a=r.querySelector(`#tubevault-pl-duration`),o=r.querySelector(`#tubevault-pl-status`),s=r.querySelector(`#tubevault-pl-reset`),l=()=>{let e=c(),t=[...e],n=a.value;n===`short`?t=t.filter(e=>e.duration<240):n===`medium`?t=t.filter(e=>e.duration>=240&&e.duration<=1200):n===`long`&&(t=t.filter(e=>e.duration>1200));let s=o.value;s===`watched`?t=t.filter(e=>{let t=e.element.querySelector(`#progress`);return t&&t.style.width!==`0%`}):s===`unwatched`&&(t=t.filter(e=>{let t=e.element.querySelector(`#progress`);return!t||t.style.width===`0%`||!t.style.width}));let l=i.value;switch(l){case`duration-asc`:t.sort((e,t)=>e.duration-t.duration);break;case`duration-desc`:t.sort((e,t)=>t.duration-e.duration);break;case`title-asc`:t.sort((e,t)=>e.title.localeCompare(t.title));break;case`title-desc`:t.sort((e,t)=>t.title.localeCompare(e.title));break}let d=e[0]?.element.parentElement;if(!d)return;let f=new Set(t.map(e=>e.videoId));e.forEach(e=>{e.element.style.display=f.has(e.videoId)?``:`none`}),l!==`default`&&t.forEach(e=>d.appendChild(e.element));let p=r.querySelector(`.tubevault-pl-stats`),m=t.reduce((e,t)=>e+t.duration,0);p&&(p.innerHTML=`
        <span>${t.length}/${e.length} videos</span>
        <span>·</span>
        <span>Total: ${u(m)}</span>
      `)};i.addEventListener(`change`,l),a.addEventListener(`change`,l),o.addEventListener(`change`,l),s.addEventListener(`click`,()=>{i.value=`default`,a.value=`all`,o.value=`all`;let e=c();e.forEach(e=>e.element.style.display=``),e.sort((e,t)=>e.index-t.index);let t=e[0]?.element.parentElement;t&&e.forEach(e=>t.appendChild(e.element)),l()})}function f(){return new Promise(e=>{let t=()=>{if(document.querySelectorAll(`ytd-playlist-video-renderer`).length>0){e();return}setTimeout(t,500)};t(),setTimeout(e,1e4)})}var p=null,m=null,h=[];function g(){document.addEventListener(`yt-navigate-finish`,_),setTimeout(_,1e3),chrome.runtime.onMessage.addListener(e=>{e.type===`TRIGGER_ADD_NOTE`&&b()})}function _(){let t=e(window.location.href);t&&t!==p?(p=t,s(),v()):t||(p=null,w()),a()?o():s()}async function v(){await E(`video.html5-main-video`),await E(`#above-the-fold`);let e=n();e&&T({type:`TRACK_VIDEO`,payload:e}),C(),await S(),y(),x()}function y(){document.getElementById(`tubevault-note-btn`)?.remove();let e=document.querySelector(`.ytp-right-controls`);if(!e)return;let t=document.createElement(`button`);t.id=`tubevault-note-btn`,t.className=`ytp-button tubevault-btn`,t.title=`Add note (Alt+N)`,t.innerHTML=`<svg viewBox="0 0 24 24" width="24" height="24" fill="white">
    <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 000-1.41l-2.34-2.34a1 1 0 00-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z"/>
  </svg>`,t.addEventListener(`click`,b),e.prepend(t)}function b(){document.getElementById(`tubevault-note-panel`)?.remove();let e=t();if(!e)return;let i=e.currentTime,a=r(i);e.pause();let o=document.createElement(`div`);o.id=`tubevault-note-panel`,o.innerHTML=`
    <div class="tubevault-note-header">
      <span class="tubevault-note-timestamp">${a}</span>
      <button class="tubevault-note-close">&times;</button>
    </div>
    <textarea class="tubevault-note-input" placeholder="Type your note..." autofocus></textarea>
    <div class="tubevault-note-actions">
      <button class="tubevault-note-save">Save</button>
    </div>
  `;let s=document.querySelector(`#movie_player`);s&&s.appendChild(o),o.addEventListener(`keydown`,e=>e.stopPropagation()),o.addEventListener(`keyup`,e=>e.stopPropagation()),o.addEventListener(`keypress`,e=>e.stopPropagation());let c=o.querySelector(`.tubevault-note-input`),l=o.querySelector(`.tubevault-note-save`),u=o.querySelector(`.tubevault-note-close`);l.addEventListener(`click`,async()=>{let t=c.value.trim();if(!t||!p)return;let r=n();await T({type:`ADD_NOTE`,payload:{videoId:p,videoTitle:r?.title||``,channelName:r?.channelName||``,channelId:r?.channelId||``,timestamp:i,text:t}}),o.remove(),e.play(),await S(),x()}),u.addEventListener(`click`,()=>{o.remove(),e.play()}),c.addEventListener(`keydown`,e=>{e.key===`Enter`&&!e.shiftKey&&(e.preventDefault(),l.click()),e.key===`Escape`&&u.click()}),c.focus()}function x(){document.querySelectorAll(`.tubevault-marker`).forEach(e=>e.remove());let e=document.querySelector(`.ytp-progress-bar`),n=t();if(!(!e||!n||!n.duration))for(let t of h){let i=t.timestamp/n.duration*100,a=document.createElement(`div`);a.className=`tubevault-marker`,a.style.left=`${i}%`,a.title=`${r(t.timestamp)}: ${t.text.substring(0,50)}`,a.addEventListener(`click`,e=>{e.stopPropagation(),n.currentTime=t.timestamp}),e.appendChild(a)}}async function S(){p&&(h=await T({type:`GET_NOTES`,payload:{videoId:p}})||[])}function C(){m&&clearInterval(m),m=setInterval(()=>{let e=t();e&&p&&!e.paused&&T({type:`UPDATE_WATCH_PROGRESS`,payload:{videoId:p,currentTime:e.currentTime}})},1e4)}function w(){m&&=(clearInterval(m),null),document.getElementById(`tubevault-note-btn`)?.remove(),document.getElementById(`tubevault-note-panel`)?.remove(),document.querySelectorAll(`.tubevault-marker`).forEach(e=>e.remove()),h=[]}function T(e){return chrome.runtime.sendMessage(e)}function E(e,t=1e4){return new Promise((n,r)=>{let i=document.querySelector(e);if(i)return n(i);let a=new MutationObserver(()=>{let t=document.querySelector(e);t&&(a.disconnect(),n(t))});a.observe(document.body,{childList:!0,subtree:!0}),setTimeout(()=>{a.disconnect(),r(Error(`Timeout waiting for ${e}`))},t)})}g();