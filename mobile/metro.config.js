const {getDefaultConfig}=require('expo/metro-config');
const {readFileSync}=require('node:fs');
const https=require('node:https');
const config=getDefaultConfig(__dirname);

// Optional loopback preview. Only the encrypted POST envelope crosses this relay.
if(process.env.GENIE_DEV_CA){
 const base=process.env.EXPO_PUBLIC_API_BASE_URL;
 if(!/^https:\/\/127\.0\.0\.1:\d{1,5}$/.test(base))throw Error('Expected a loopback Worker');
 const ca=readFileSync(process.env.GENIE_DEV_CA);
 const enhance=config.server.enhanceMiddleware;
 config.server.enhanceMiddleware=(middleware,server)=>{
 const next=enhance?enhance(middleware,server):middleware;
 return (req,res,pass)=>{
 if(req.url!=='/api/')return next(req,res,pass);
 const fail=status=>{if(!res.headersSent)res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end('{"error":"relay_unavailable"}')};
 const host='127.0.0.1:'+req.socket.localPort;
 if(!['127.0.0.1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)||req.headers.host!==host||
 req.headers.origin!=='http://'+host||req.method!=='POST'||req.headers['content-type']!=='application/json')return fail(403);
 const upstream=https.request(base+'/api/',{method:'POST',ca,minVersion:'TLSv1.3',headers:{'Content-Type':'application/json'},timeout:30000},response=>{
 const headers={'Content-Type':'application/json','Cache-Control':'private, no-store'};
 const session=response.headers['x-genie-read-session'];
 if(session)headers['X-Genie-Read-Session']=session;
 res.writeHead(response.statusCode,headers);response.pipe(res);
 });
 upstream.on('error',()=>fail(502));
 upstream.on('timeout',()=>upstream.destroy());
 req.on('aborted',()=>upstream.destroy());
 req.pipe(upstream);
 };
 };
}
module.exports=config;
