'use strict';
const links=require('./links');
// Shareable profile page with playable embeds. Discord profile itself cannot
// autoplay audio; a button links here, and music/video plays on this page.
function embedUrl(url){let u;try{u=new URL(String(url));}catch{return null;}
 if(/youtube\.com/.test(u.hostname)){const id=u.searchParams.get('v');
  return id?`https://www.youtube.com/embed/${encodeURIComponent(id)}`:null;}
 if(/youtu\.be/.test(u.hostname)){const id=u.pathname.slice(1);
  return id?`https://www.youtube.com/embed/${encodeURIComponent(id)}`:null;}
 if(/open\.spotify\.com/.test(u.hostname)){const m=u.pathname.match(/\/(track|album|playlist)\/([A-Za-z0-9]+)/);
  return m?`https://open.spotify.com/embed/${m[1]}/${m[2]}`:null;}
 if(/soundcloud\.com/.test(u.hostname))
  return `https://w.soundcloud.com/player/?url=${encodeURIComponent(u.toString())}&auto_play=false`;
 return null;}
function profilePageHtml({name='John',mediaUrl='',gifUrl=''}={}){const embed=embedUrl(mediaUrl);
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 return `<!doctype html><meta charset="utf-8"><title>${esc(name)} — Wicked RP</title>
<body style="margin:0;background:#111214;color:#fff;font-family:Arial;display:flex;justify-content:center;padding:32px">
<div style="width:420px;background:#232428;border-radius:18px;padding:22px;text-align:center">
${gifUrl?`<img src="${esc(gifUrl)}" style="width:180px;height:180px;object-fit:cover;border-radius:16px">`:''}
<h1>${esc(name)}</h1><p style="color:#b5bac1">Tap play — music/video plays right here.</p>
${embed?`<iframe src="${esc(embed)}" width="100%" height="220" frameborder="0" allow="autoplay; encrypted-media" allowfullscreen style="border-radius:12px"></iframe>`
 :mediaUrl?`<a href="${esc(mediaUrl)}" style="color:#00b0f4">▶ Play</a>`:'<p>Add a YouTube, Spotify, or SoundCloud link.</p>'}
</div></body>`;}
function profilePageButton(activity,pageUrl){return links.addLinkButton(activity,'🎵 My Profile + Music',pageUrl);}
function playlistPageHtml({name='John',urls=[]}={}){const embeds=urls.map(embedUrl).filter(Boolean);
 const esc=x=>String(x).replace(/"/g,'');
 return `<!doctype html><meta charset="utf-8"><title>${esc(name)} — playlist</title><body style="margin:0;background:#111214;color:#fff;font-family:Arial;padding:24px"><h1>${esc(name)}'s playlist</h1>`+
 embeds.map(src=>`<iframe src="${esc(src)}" width="100%" height="200" frameborder="0" allow="autoplay; encrypted-media" allowfullscreen style="border-radius:12px;margin:10px 0"></iframe>`).join('')+'</body>';}
module.exports={embedUrl,profilePageHtml,profilePageButton,playlistPageHtml};
