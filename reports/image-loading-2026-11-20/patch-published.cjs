const fs=require('fs'),path=require('path'),ts=require(process.argv[4]);
const from=process.argv[2],to=process.argv[3];fs.cpSync(from,to,{recursive:true});
function replaceOnce(s,a,b){if(s.split(a).length!==2)throw Error('Expected exactly one match: '+a.slice(0,100));return s.replace(a,b);}
const indexName='index-BCu10mgK.js',serviceName='app-services-BLD_PDxa.js';
let index=fs.readFileSync(path.join(to,'assets',indexName),'utf8');
const ast=ts.createSourceFile('index.js',index,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);const edits=[];
function walk(n){if(ts.isPropertyAssignment(n)&&n.name.getText(ast)==='placeholderData'&&/get(Products|Collection)Placeholder/.test(n.initializer.getText(ast)))edits.push([n.getStart(ast),n.end+1]);ts.forEachChild(n,walk);}walk(ast);if(edits.length!==2)throw Error('Expected two placeholder functions');for(const [start,end]of edits.sort((a,b)=>b[0]-a[0]))index=index.slice(0,start)+index.slice(end);
index=replaceOnce(index,'T>0&&l>T&&(u(T),v(T,d))},[T,l,d,v]','!E&&!D&&S&&T>0&&l>T&&(u(T),v(T,d))},[E,D,S,T,l,d,v]');
const fallback="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><rect width='300' height='300' fill='%23f5f5f4'/><text x='150' y='150' font-family='sans-serif' font-size='14' fill='%23716d77' text-anchor='middle'>Image unavailable</text></svg>";
index=replaceOnce(index,'[d,f]=(0,K.useState)(l);(0,K.useEffect)(()=>{f(u(e.image,e.name,e.category,e.slug||e.id))},[e.image,e.name,e.category,e.slug,e.id]);let p=t=>{let n=Mt(e.category);d===n?Nt(t,n):f(n)},','[imageFailure,f]=(0,K.useState)(null),d=imageFailure===l?'+JSON.stringify(fallback)+':l;let p=()=>f(l),');
fs.writeFileSync(path.join(to,'assets',indexName),index);
let service=fs.readFileSync(path.join(to,'assets',serviceName),'utf8');const serviceAst=ts.createSourceFile('service.js',service,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);const serviceEdits=[];
function serviceWalk(n){if(ts.isMethodDeclaration(n)&&n.name.getText(serviceAst)==='getCachedCollectionResult'){const synthesized=n.body.statements.find(s=>ts.isIfStatement(s)&&s.expression.getText(serviceAst)==='d'&&s.getText(serviceAst).includes('prod_${e}'));if(!synthesized)throw Error('Missing synthesized cache path');serviceEdits.push([synthesized.getStart(serviceAst),synthesized.end]);}ts.forEachChild(n,serviceWalk);}serviceWalk(serviceAst);if(serviceEdits.length!==1)throw Error('Expected one synthesized cache path');for(const [start,end]of serviceEdits)service=service.slice(0,start)+service.slice(end);
service=service.replaceAll('_v29_','_v31_').replace('var d=`ILOVESURPRISES_QUERY_CACHE_V8`','var d=`ILOVESURPRISES_QUERY_CACHE_V10`').replace('buster:`v8.0`','buster:`v10.0`');
const imageAst=ts.createSourceFile('images.js',service,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
let imageEdits=[];
function imagesWalk(n){if(ts.isFunctionDeclaration(n)&&n.name?.getText(imageAst)==='nt'&&n.getText(imageAst).includes('generic-candle.jpg')){const statements=n.body.statements;const tail=statements.find(st=>st.getText(imageAst).startsWith('let s=(t||'));
if(!tail)throw Error('Missing category image substitution');imageEdits.push([tail.getStart(imageAst),n.body.end-1]);}ts.forEachChild(n,imagesWalk);}imagesWalk(imageAst);
if(imageEdits.length!==1)throw Error('Expected one image resolver');for(const [start,end] of imageEdits)service=service.slice(0,start)+'return '+JSON.stringify(fallback)+';'+service.slice(end);
fs.writeFileSync(path.join(to,'assets',serviceName),service);
// Give the entire module graph new URLs so immutable browser caches cannot mix releases.
const names=fs.readdirSync(path.join(to,'assets')).filter(n=>n.endsWith('.js'));const mapping=names.map(n=>[n,'imagefix-20261120-v2-'+n]);
function remap(s){for(const [old,fresh]of mapping)s=s.replaceAll(old,fresh);return s;}
for(const [name,fresh]of mapping){const s=remap(fs.readFileSync(path.join(to,'assets',name),'utf8'));const parsed=ts.createSourceFile(fresh,s,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);if(parsed.parseDiagnostics.length)throw Error('Invalid JavaScript: '+name);fs.writeFileSync(path.join(to,'assets',fresh),s);}
fs.writeFileSync(path.join(to,'index.html'),remap(fs.readFileSync(path.join(to,'index.html'),'utf8')));
console.log(JSON.stringify({patched:[indexName,serviceName],renamedModules:mapping.length}));
