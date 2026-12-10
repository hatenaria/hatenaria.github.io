
/* 穴うめの ▼ と、すぐ あとの ことば（「と」「に」「所」など）を 同じ 行に おく（共通 0.4.2 の 改行の 決まり） */
(()=>{const glue=b=>{if(b.parentNode&&b.parentNode.classList&&b.parentNode.classList.contains('nbk'))return;const t=b.nextSibling;if(!t||t.nodeType!==3)return;const m=t.textContent.match(/^[^\s\u200b]+/);if(!m)return;
  const w=document.createElement('span');w.className='nbk';b.parentNode.insertBefore(w,b);w.appendChild(b);
  if(m[0].length<t.textContent.length){t.textContent=t.textContent.slice(m[0].length);w.appendChild(document.createTextNode(m[0]));}else{w.appendChild(t);}};
 new MutationObserver(()=>document.querySelectorAll('.qk-fill .qk-blank').forEach(glue)).observe(document.body,{childList:true,subtree:true});})();
