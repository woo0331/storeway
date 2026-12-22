'use strict';
(()=>{if(new URLSearchParams(location.search).get('tab')!=='map')return;const app=document.querySelector('#daily-app');if(!app)return;const root=document.createElement('section');root.className='hp-wrap';root.id='hp-map-root';const content=app.querySelector('main')||app;content.prepend(root)})();
