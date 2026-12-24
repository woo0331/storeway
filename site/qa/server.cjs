const fs=require('fs'),http=require('http');
http.createServer((req,res)=>{
 const p=req.url.split('?')[0]
 if(p.startsWith('/api/')){res.setHeader('content-type','application/json');res.end('{"ok":true,"data":[],"items":[],"posts":[],"listings":[],"offers":[]}');return}
 if(!/^\/[a-zA-Z0-9_\/.\-]*$/.test(p)||p.includes('..'))return res.end()
 let f='dist'+(p==='/'?'/index':p)
 if(fs.existsSync(f+'.html')) f+='.html'
 if(!fs.existsSync(f)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({html:'text/html',css:'text/css',js:'application/javascript',svg:'image/svg+xml',xml:'application/xml',woff2:'font/woff2',webp:'image/webp',png:'image/png'})[f.split('.').pop()]||'text/plain')
 res.end(fs.readFileSync(f))
}).listen(8113,'127.0.0.1')
