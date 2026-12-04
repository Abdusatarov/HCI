// Scripter · Stage 1 — visual-polish component set.
// Safe to rerun: every component family is created only when its root name is absent.
await Promise.all(['Regular','Medium','Semi Bold','Bold','Extra Bold'].map(style=>figma.loadFontAsync({family:'Inter',style})));

const PAGE='02 · Visual polish', ROOT='V2 · Components';
let page=figma.root.children.find(p=>p.type==='PAGE'&&p.name===PAGE);
if(!page){page=figma.createPage();page.name=PAGE;}
await figma.setCurrentPageAsync(page);
const existing=page.findOne(n=>n.name===ROOT);
if(existing){print(JSON.stringify({skipped:true,page:page.id,root:existing.id,reason:'V2 component set already exists'}));}
else{
 const ids={ink:'VariableID:5:183',muted:'VariableID:5:184',brand:'VariableID:5:185',paper:'VariableID:5:186',canvas:'VariableID:5:187',border:'VariableID:5:188',danger:'VariableID:5:189',dangerBg:'VariableID:5:190',warning:'VariableID:5:191',warningBg:'VariableID:5:192',focus:'VariableID:5:193',radius:'VariableID:5:194',space:'VariableID:16bc6f84b6e7e20e4234ef79030ee580ec0f4505/564:258'};
 const v=Object.fromEntries(await Promise.all(Object.entries(ids).map(async([k,id])=>[k,await figma.variables.getVariableByIdAsync(id)])));
 if(Object.values(v).some(x=>!x))throw new Error('Missing project token; run on the original HCI file.');
 const solid=(x)=>figma.variables.setBoundVariableForPaint({type:'SOLID',color:{r:0,g:0,b:0}},'color',x);
 const fill=k=>[solid(v[k])], stroke=k=>[solid(v[k])];
 const root=figma.createFrame();root.name=ROOT;root.layoutMode='VERTICAL';root.primaryAxisSizingMode='AUTO';root.counterAxisSizingMode='FIXED';root.resize(1960,100);root.paddingTop=root.paddingBottom=root.paddingLeft=root.paddingRight=32;root.itemSpacing=48;root.fills=fill('canvas');page.appendChild(root);
 const title=(parent,text,size=16,color='ink')=>{const t=figma.createText();t.name='Label';t.fontName={family:'Inter',style:size>=24?'Bold':'Medium'};t.fontSize=size;t.characters=text;t.fills=fill(color);parent.appendChild(t);return t;};
 const setBox=(name)=>{const f=figma.createFrame();f.name=name;f.layoutMode='VERTICAL';f.primaryAxisSizingMode='AUTO';f.counterAxisSizingMode='AUTO';f.paddingTop=f.paddingBottom=f.paddingLeft=f.paddingRight=20;f.itemSpacing=16;f.fills=fill('paper');f.cornerRadius=16;root.appendChild(f);title(f,name,20);return f;};
 const card=(name,w=320)=>{const c=figma.createComponent();c.name=name;c.layoutMode='HORIZONTAL';c.primaryAxisAlignItems='CENTER';c.counterAxisAlignItems='CENTER';c.primaryAxisSizingMode='AUTO';c.counterAxisSizingMode='FIXED';c.resize(w,48);c.paddingLeft=c.paddingRight=16;c.paddingTop=c.paddingBottom=12;c.itemSpacing=8;c.cornerRadius=16;c.fills=fill('paper');c.strokes=stroke('border');c.strokeWeight=1;return c;};
 const label=(c,txt,color='ink')=>{const t=figma.createText();t.name='Text';t.fontName={family:'Inter',style:'Semi Bold'};t.fontSize=14;t.characters=txt;t.fills=fill(color);c.appendChild(t);return t;};
 const grid=(box,items,cols=5)=>{const g=figma.createFrame();g.name='State grid';g.layoutMode='HORIZONTAL';g.layoutWrap='WRAP';g.primaryAxisSizingMode='FIXED';g.counterAxisSizingMode='AUTO';g.resize(1820,1);g.itemSpacing=16;g.counterAxisSpacing=16;g.fills=[];box.appendChild(g);items.forEach(x=>g.appendChild(x));};
 const states=['Default','Hover','Focus','Pressed','Disabled','Loading'];
 const buttonBox=setBox('Button V2');
 for(const style of ['Primary','Secondary','Link','Chip','Danger']){
  const group=[];
  for(const state of states){const c=card(`Style=${style}, State=${state}`,style==='Link'?180:220);if(style==='Primary'){c.fills=fill('brand');label(c,state==='Loading'?'Загрузка…':'Продолжить','paper');}else if(style==='Danger'){c.fills=fill('dangerBg');c.strokes=stroke('danger');label(c,'Удалить','danger');}else if(style==='Link'){c.fills=[];c.strokes=[];const t=label(c,'Нужна помощь?','brand');t.textDecoration='UNDERLINE';c.resize(180,44);}else if(style==='Chip'){c.fills=fill('canvas');label(c,'Категория','ink');}else{label(c,'Назад','brand');c.strokes=stroke('brand');}
   if(state==='Focus'){c.strokes=stroke('focus');c.strokeWeight=3;}if(state==='Disabled')c.opacity=.45;if(state==='Pressed')c.opacity=.8;group.push(c);}
  grid(buttonBox,group,6);
 }
 const controlBox=setBox('Input, Checkbox, Radio, Select V2');
 const control=(family,state,txt)=>{const c=card(`Component=${family}, State=${state}`,320);c.layoutMode='HORIZONTAL';if(state==='Error'){c.strokes=stroke('danger');c.strokeWeight=2;}if(state==='Focus'){c.strokes=stroke('focus');c.strokeWeight=3;}if(state==='Disabled')c.opacity=.45;
  const mark=figma.createFrame();mark.name='Control mark';mark.resize(20,20);mark.cornerRadius=family==='Radio'?10:4;mark.fills=state==='Checked'||state==='Selected'?fill('brand'):fill('paper');mark.strokes=stroke(state==='Error'?'danger':'border');c.appendChild(mark);
  if(state==='Checked'){const svg=figma.createNodeFromSvg('<svg width="16" height="16" viewBox="0 0 16 16" fill="none"><path d="M3 8l3.1 3L13 4.8" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>');svg.name='Check icon';svg.x=2;svg.y=2;mark.appendChild(svg);svg.findAll(n=>n.type==='VECTOR').forEach(n=>n.strokes=fill('paper'));}label(c,txt,state==='Disabled'?'muted':'ink');return c;};
 grid(controlBox,['Default','Hover','Focus','Disabled','Checked','Error'].map(s=>control('Checkbox',s,'Согласен с условиями')));
 grid(controlBox,['Default','Hover','Focus','Disabled','Selected','Error'].map(s=>control('Radio',s,'Доставка домой')));
 grid(controlBox,['Default','Hover','Focus','Disabled','Selected','Open','Error'].map(s=>control('Select',s,'Город · Алматы')));
 const inputStates=['Default','Focus','Filled','Error','Disabled'].map(s=>{const c=card(`Component=Input, State=${s}`,320);c.layoutMode='VERTICAL';c.counterAxisSizingMode='FIXED';c.resize(320,s==='Error'?76:64);if(s==='Focus'){c.strokes=stroke('focus');c.strokeWeight=3;}if(s==='Error'){c.strokes=stroke('danger');c.strokeWeight=2;}title(c,s==='Filled'||s==='Error'?'ул. Абая, 10':'Название товара',12,s==='Default'?'muted':'ink');if(s==='Error')title(c,'Проверьте улицу и номер дома',12,'danger');if(s==='Disabled')c.opacity=.45;return c;});grid(controlBox,inputStates);
 const patterns=setBox('Reusable V2 patterns');
 const simple=[['Header','✚ АПТЕКА РЯДОМ · Назад'],['ProgressBar','Шаг 2 из 4'],['StatusChip','Проверка данных'],['TimelineItem','● Заказ собирается'],['PriceRow','Товары · 1 200 ₸'],['Total','Итого · 1 700 ₸'],['ProductCard','Парацетамол · 1 200 ₸'],['Alert','Данные и цены демонстрационные'],['Spinner','Проверяем статус…'],['Demo/Switcher','Демо-состояние']];
 grid(patterns,simple.map(([n,txt])=>{const c=card(n,320);label(c,txt,n==='Alert'?'warning':'ink');return c;}));
 root.x=6600;root.y=180;
 const all=root.findAll(n=>n.type==='COMPONENT');
 print(JSON.stringify({page:page.id,root:root.id,components:all.length,componentNames:all.map(n=>n.name),tokensBound:true}));
}

