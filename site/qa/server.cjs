const fs=require('fs'),http=require('http');
const {gzipSync}=require('node:zlib')
const headers=require('../../vercel.json').headers[0].headers
http.createServer((req,res)=>{
 for(const {key,value} of headers)res.setHeader(key,value)
 const p=req.url.split('?')[0]
 if(p.startsWith('/api/')){res.setHeader('content-type','application/json');res.end('{"ok":true,"data":[],"items":[],"posts":[],"listings":[],"offers":[]}');return}
 if(!/^\/[a-zA-Z0-9_\/.\-]*$/.test(p)||p.includes('..'))return res.end()
 let f='dist'+(p==='/'?'/index':p)
 if(fs.existsSync(f+'.html')) f+='.html'
 if(!fs.existsSync(f)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({html:'text/html',css:'text/css',js:'application/javascript',svg:'image/svg+xml',xml:'application/xml',woff2:'font/woff2',webp:'image/webp',png:'image/png'})[f.split('.').pop()]||'text/plain')
 const data=fs.readFileSync(f)
 if(process.env.COMPRESS==='1'&&/\.(html|css|js|svg|xml)$/.test(f)&&/\bgzip\b/.test(req.headers['accept-encoding']||'')){
  res.setHeader('Content-Encoding','gzip')
  res.setHeader('Vary','Accept-Encoding')
  return res.end(gzipSync(data))
 }
 res.end(data)
}).listen(Number(process.env.PORT||8114),'127.0.0.1')
