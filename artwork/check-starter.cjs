const fs=require('fs'),ts=require('typescript'),assert=require('node:assert/strict'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const js=require.extensions['.js'];
require.extensions['.css']=()=>{};
require.extensions['.jsx']=require.extensions['.js']=(m,f)=>{
  if(!f.includes("/app/"))return js(m,f);
  const out=ts.transpileModule(fs.readFileSync(f,'utf8'),{fileName:f,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}});
  m._compile(out.outputText,f);
}
const {starter}=require('../app/lab/starter.js');
const Lab=require('../app/lab/page.jsx').default;
assert.equal(Object.keys(starter).length,7);
const orig=React.useState;
for(let [category,items] of Object.entries(starter)){
  React.useState=(x)=>orig(x==='Body Finish'?category:x);
  const html=renderToStaticMarkup(React.createElement(Lab));
  const menu=html.split('<nav>')[1].split('</nav>')[0];
  assert.equal(menu.match(/<button/g).length,7);
  const choices=html.split('class="choices">')[1].split('</div>')[0];
  assert.equal(choices.match(/<button/g).length,6);
  assert.equal(new Set(items.map(i=>i.name)).size,6);
  for(let item of items)assert.ok(choices.includes(item.name));
  console.log(category,items.map(i=>i.name).join(', '));
}
