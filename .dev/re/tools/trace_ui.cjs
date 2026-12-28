// Meet de bediening in het tijdelijke testprofiel. Geen invoer, namen of opslag vastleggen.
const fs=require('node:fs');
module.exports=async page=>{
  const file='/out/routes.jsonl';
  page.on('console',msg=>{
    if(msg.text().startsWith('USM2_TRACE ')) fs.appendFileSync(file,msg.text().slice(11)+'\n');
  });
  await page.evaluateOnNewDocument(()=>{
    const key=e=>e.dataset.action||'tool-'+e.dataset.tool;
    function pane(){
      const modal=document.querySelector('.modal-backdrop > :first-child');
      return [document.body.dataset.screen,modal?.classList[0],document.querySelector('.serra')?.dataset.number].filter(Boolean).join('/');
    }
    function controls(){
      const seen=new Set(),disabled=new Set();
      for(const e of document.querySelectorAll('[data-action],[data-tool]')){
        if(e.closest('[inert]')||!e.getClientRects().length)continue;
        (e.disabled||e.getAttribute('aria-disabled')==='true'?disabled:seen).add(key(e));
      }
      return {seen:[...seen],disabled:[...disabled]};
    }
    function observe(event){
      if(event.type==='keydown' && event.key!=='Escape')return;
      const el=event.target.closest('[data-action],[data-tool]');
      const action=event.type==='keydown'?'Escape':el?key(el):event.target.tagName;
      const record={from:pane(),action,event:event.type,...controls()};
      setTimeout(()=>console.log('USM2_TRACE '+JSON.stringify({...record,to:pane()})));
    }
    for(const type of ['click','contextmenu','keydown']) document.addEventListener(type,observe,true);
  });
};
