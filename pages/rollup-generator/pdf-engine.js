/* Local QR matrix and incremental PDF overlay. Static template content is preserved. */
(function(root){'use strict';
const enc = new TextEncoder();
const scale=72/25.4, pageHeight=2000*scale;
const num=n=>Number(n.toFixed(5));
function qrMatrix(link,create){const q=create(0,'Q');q.addData(link);q.make();const n=q.getModuleCount();return Array.from({length:n},(_,r)=>Array.from({length:n},(_,c)=>q.isDark(r,c)));}
function modules(matrix,box){const [x,y,size]=box,n=matrix.length,step=size/(n+8),out=[];for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(matrix[r][c])out.push([x+(c+4)*step,y+(r+4)*step,step]);return out;}
function qrPath(matrix,box){return modules(matrix,box).map(([x,y,s])=>`M${num(x)} ${num(y)}h${num(s)}v${num(s)}h-${num(s)}z`).join('');}
function createPdfBytes(base,meta,matrix){
 if(base.byteLength!==meta.bytes||new TextDecoder().decode(base.slice(0,5))!=='%PDF-')throw Error('Template version mismatch');
 const chunks=[base,enc.encode('\n')];let pos=base.byteLength+1;
 const add=s=>{const b=enc.encode(s);chunks.push(b);pos+=b.length;};
 const pageOffset=pos, pageObject=meta.pageObject.replace(/\/Contents\s+\d+\s+0\s+R/,`/Contents [ ${meta.newId} 0 R ${meta.oldContent} 0 R ${meta.newId+1} 0 R ]`);
 if(pageObject===meta.pageObject)throw Error('Missing content reference');
 add(`${meta.page} 0 obj\n${pageObject}\nendobj\n`);
 const prefixOffset=pos;add(`${meta.newId} 0 obj\n<< /Length 2 >>\nstream\nq\nendstream\nendobj\n`);
 const streamOffset=pos, [x,y,size]=meta.qr;
 // Transform top-left artwork mm into PDF bottom-left points. Quiet zone remains white.
 const stream=`Q\nq\n${num(scale)} 0 0 -${num(scale)} 0 ${num(pageHeight)} cm\n1 1 1 rg\n${x} ${y} ${size} ${size} re f\n0 0 0 rg\n`+modules(matrix,meta.qr).map(([a,b,s])=>`${num(a)} ${num(b)} ${num(s)} ${num(s)} re`).join('\n')+'\nf\nQ\n';
 add(`${meta.newId+1} 0 obj\n<< /Length ${enc.encode(stream).length} >>\nstream\n${stream}endstream\nendobj\n`);
 const xref=pos;const padded=n=>String(n).padStart(10,'0');add(`xref\n${meta.page} 1\n${padded(pageOffset)} 00000 n \n${meta.newId} 2\n${padded(prefixOffset)} 00000 n \n${padded(streamOffset)} 00000 n \ntrailer\n<< /Size ${meta.newId+2} /Root ${meta.root} 0 R /Prev ${meta.prev} >>\nstartxref\n${xref}\n%%EOF\n`);
 const out=new Uint8Array(pos);let offset=0;for(const b of chunks){out.set(b,offset);offset+=b.length;}return out;
}
const api={qrMatrix,qrPath,createPdfBytes};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RollupPDF=api;
})(typeof globalThis!=='undefined'?globalThis:this);
