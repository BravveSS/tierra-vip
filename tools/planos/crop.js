const { chromium } = require('playwright');
const [,, src, x, y, w, h, z, outp] = process.argv;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:+w*+z,height:+h*+z}});
await p.goto('http://localhost:8899/'+src);
await p.evaluate(([x,y,w,h,z])=>{const i=document.images[0];document.body.style.margin=0;document.body.innerHTML='';const c=document.createElement('canvas');c.width=w*z;c.height=h*z;document.body.appendChild(c);const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(i,x,y,w,h,0,0,w*z,h*z);
g.fillStyle='#f0f';g.font='11px monospace';for(let a=0;a<=w;a+=10){g.fillRect(a*z,0,1,a%50?4:12);if(a%50==0)g.fillText(x+a,a*z+2,22);}for(let a=0;a<=h;a+=10){g.fillRect(0,a*z,a%50?4:12,1);if(a%50==0)g.fillText(y+a,14,a*z+4);}},[+x,+y,+w,+h,+z]);
await p.screenshot({path:outp});await b.close();})();
