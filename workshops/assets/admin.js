(()=>{
'use strict';
const {el,button,sortRows,STAGES,AGES,previewData,mainImage,modelFor,money,setPhoto}=STEM_UI;
const A=STEM_API, root=document.getElementById('adminRoot'), logout=document.getElementById('logout');
const statusLabels={draft:'טיוטה',published:'מאושר לפרסום',archived:'בארכיון',pending:'טרם אומתה',available:'זמין',unavailable:'לא זמין',blank:'עמוד ריק',pending_approval:'ממתין לאישור',missing:'טרם הועלה',approved:'מאושר',true:'כן',false:'לא'};
const ENTITY_NAMES={categories:'תחום STEM',workshops:'סדנה',workshop_variants:'התאמה פדגוגית',products:'דגם תוצר',variant_products:'שיוך דגם לגיל',product_images:'תמונה',internal_product_costs:'עלות פנימית',catalogs:'קטלוג',catalog_workshops:'שיוך לקטלוג'};
const statuses=[['draft','טיוטה'],['published','מאושר לפרסום'],['archived','ארכיון']];const ageOpts=AGES.map(a=>[a,'כיתות '+a]);const allAges=[...ageOpts,['א׳–ו׳','כיתות א׳–ו׳']];const priceUnits=[['סדנה','סדנה'],['כיתה','כיתה'],['תלמיד','תלמיד'],['קבוצה','קבוצה']];const stageOpts=Object.entries(STAGES);const STAGE_SORT={raw:1,intermediate:2,finished:3,demo:4,additional:5,cover:0};
let data=null,view='workshops',activeWorkshop=null,detailTab='general',search='',busy=false,preview=null,notice='',previewCatalog='stem',scienceData=null,scienceTab='tracks',scienceTrackFilter='',scienceItemId=null;let panel,sidebar;
const SCIENCE_ITEM_TYPES=[['course','קורס'],['club','חוג'],['peak_day','יום שיא'],['escape_room','חדר בריחה'],['industry_lecture','הרצאת תעשיין'],['age_section','שכבת גיל'],['camp','קייטנה']];
const SCIENCE_LINK_ROLES=[['supplement','השלמה'],['supplement_meeting_1','השלמה מפגש 1'],['supplement_meeting_2','השלמה מפגש 2'],['prep','הכנה'],['core','ליבה']];
const scienceTypeLabel=t=>SCIENCE_ITEM_TYPES.find(x=>x[0]===t)?.[1]||t||'—';
const q=new URLSearchParams(location.search);if(['preview','share','adopt-class'].includes(q.get('view')))view=q.get('view');const fullPreview=q.get('fullscreen')==='1'&&view==='preview';if(fullPreview)document.body.classList.add('preview-fullscreen');if(q.get('catalog')==='space')previewCatalog='space';
const f=(name,label,type='text',opts={})=>({name,label,type,...opts});
const rows=(entity)=>data?.[entity]||[];const byId=(entity,id)=>rows(entity).find(r=>r.id===id);const by=(entity,key,id)=>rows(entity).filter(r=>r[key]===id);const sort=(entity)=>sortRows(rows(entity));const nameOf=(entity,id)=>{const x=byId(entity,id);return x?.title||x?.name||id||''};const workshopLabel=w=>w.title+' · '+w.image_base;const wkOptions=()=>sort('workshops').map(w=>[w.id,workshopLabel(w)]);const catOptions=()=>sort('categories').map(c=>[c.id,c.name]);const productOptions=w=>sortRows(by('products','workshop_id',w)).map(p=>[p.id,p.id+' · '+(p.model_name&&p.model_name!=='דגם יחיד'?p.model_name:p.name)]);const variantOptions=w=>by('workshop_variants','workshop_id',w).map(v=>[v.id,'כיתות '+v.age_group]);const noteFor=(type,id)=>rows('import_notes').find(r=>r.entity_type===type&&r.entity_id===id);
function flash(message,isError=false){notice=message;const node=document.getElementById('adminFeedback');if(node){node.textContent=message;node.classList.toggle('error',isError)}}
function stateLabel(s){return el('span',{class:'state '+s},statusLabels[s]||s||'—')}
function btn(t,fn,cls='btn',attrs={}){return button(t,fn,cls,attrs)}
function toolbar(...nodes){return el('div',{class:'admin-toolbar'},...nodes)}
function table(headers,records,renderRow){const t=el('table',{},el('thead',{},el('tr',{},headers.map(h=>el('th',{scope:'col'},h)))),el('tbody',{},records.map(r=>el('tr',{},renderRow(r).map(cell=>el('td',{},cell))))));return el('div',{class:'table-scroll'},t)}
function heading(title,subtitle){return el('div',{},el('h1',{},title),el('p',{class:'intro'},subtitle||''))}
function empty(text){return el('div',{class:'empty'},el('strong',{},text))}
function searchField(val,fn,placeholder='חיפוש…'){const input=el('input',{class:'admin-search',type:'search',placeholder,value:val,'aria-label':placeholder});input.addEventListener('input',()=>fn(input.value));return input}
function matches(s,vals){const n=String(s||'').trim().toLowerCase();return !n||vals.some(v=>String(v??'').toLowerCase().includes(n))}
function dialog(title){const d=el('dialog',{class:'dialog admin-editor','aria-label':title});const close=btn('×',()=>d.close(),'dialog-close',{'aria-label':'סגור'});d.append(close,el('h2',{},title));document.body.append(d);d.addEventListener('close',()=>{d.remove();document.body.classList.remove('no-scroll')});d.addEventListener('click',e=>{if(e.target===d)d.close()});return d}
async function reload(){data=await A.adminData();if(!Array.isArray(data.workshops))throw Error('תשובת ניהול לא תקינה')}
function setBusy(on){busy=on;root.classList.toggle('loading',on)}
async function action(fn,success,rerender=true){if(busy)return false;setBusy(true);try{await fn();await reload();notice=success;if(rerender)render();flash(success);return true}catch(e){flash(e.message,true);return false}finally{setBusy(false)}}
function loginScreen(){logout.hidden=true;root.replaceChildren(el('section',{class:'login-card'},el('h1',{},'ניהול קטלוג הסדנאות'),el('p',{},A.dashboardMode?'לא ניתן לאמת הרשאת אדמין. חזרו לדשבורד ופתחו מחדש את ניהול הסדנאות.':'הכניסה לניהול הסדנאות מתבצעת מתוך דשבורד האדמין בלבד.'),A.dashboardMode?btn('ניסיון נוסף',async()=>{try{await reload();app()}catch{loginScreen()}}):el('a',{class:'btn btn-primary',href:'https://taasiyeda2026.github.io/dashboard_system/?route=admin-home'},'כניסה לדשבורד')))}
function app(){logout.hidden=A.dashboardMode;root.replaceChildren();sidebar=el('aside',{class:'admin-sidebar','aria-label':'ניווט ניהול'},el('h2',{},'ניהול קטלוג'));for(const [id,title] of [['workshops','סדנאות והתוכן'],['images','תמונות ותוצרים'],['categories','תחומי STEM'],['catalogs','קטלוגים ושיוכים'],['science','קטלוג מדע וטכנולוגיה'],['preview','תצוגה מקדימה'],['share','הפקה ושיווק'],['adopt-class','אמץ כיתה'],['inquiries','פניות לקוחות']])sidebar.append(btn(title,()=>{view=id;activeWorkshop=null;detailTab='general';search='';notice='';if(id==='science'){scienceTab='tracks';scienceItemId=null;scienceTrackFilter=''}render()},'',{dataset:{view:id}}));panel=el('section',{class:'admin-panel'});root.append(el('div',{class:'wrap admin-shell'},sidebar,panel));render()}
function render(){preview?.destroy();preview=null;for(const b of sidebar.querySelectorAll('button'))b.setAttribute('aria-current',String(b.dataset.view===view));panel.replaceChildren();if(view==='workshops'){if(activeWorkshop)renderWorkshop(activeWorkshop);else renderWorkshops()}else if(view==='images')renderImages();else if(view==='categories')renderCategories();else if(view==='catalogs')renderCatalogs();else if(view==='science')renderScience();else if(view==='preview')renderPreview();else if(view==='share')renderShare();else if(view==='adopt-class')renderAdoptClass();else if(view==='inquiries')renderInquiries();panel.append(el('p',{id:'adminFeedback',class:'feedback','aria-live':'polite'},notice))}
function kpis(){return el('div',{class:'admin-kpis'},...[[rows('workshops').length,'סדנאות'],[rows('workshop_variants').length,'גרסאות גיל'],[rows('products').length,'דגמים'],[rows('workshops').filter(w=>w.status==='published').length,'סדנאות מפורסמות']].map(([v,l])=>el('div',{class:'admin-kpi'},el('b',{},v),el('small',{},l))))}
function fieldConfigs(entity,r){const wid=r.workshop_id||r.id;switch(entity){case 'categories':return [f('id','מזהה תחום','text',{required:true,immutable:true}),f('name','שם התחום','text',{required:true}),f('color','צבע HEX','color',{required:true}),f('icon','מזהה אייקון'),f('description','תיאור','textarea'),f('sort_order','סדר תצוגה','number')];case 'workshops':return [f('id','מזהה סדנה','text',{required:true,immutable:true}),f('image_base','מזהה קבוצת תמונות','text',{required:true,immutable:true,pattern:'[0-9]+'}),f('title','שם שיווקי','text',{required:true}),f('subtitle','כותרת משנה'),f('summary','תקציר שיווקי','textarea'),f('category_id','תחום STEM','select',{options:catOptions(),required:true}),f('age_label','שכבות גיל','select',{options:allAges,required:true}),f('duration_minutes','משך בדקות','number',{min:1,required:true}),f('sort_order','סדר תצוגה','number',{min:0}),f('default_price','מחיר ליחידה (₪)','number',{step:'0.01',min:0}),f('pricing_unit','יחידת תמחור','select',{options:priceUnits}),f('included_students','מספר תלמידים כלול','number',{min:1,step:'1'}),f('additional_student_price','מחיר לתלמיד נוסף (₪)','number',{min:0,step:'0.01'}),f('default_product_id','דגם ברירת מחדל','select',{options:productOptions(r.id)})];case 'workshop_variants':return [f('id','מזהה גרסה','text',{required:true,immutable:true}),f('workshop_id','שיוך סדנה','select',{options:wkOptions(),required:true,immutable:true}),f('age_group','שכבת גיל','select',{options:ageOpts,required:true}),f('duration_minutes','משך בדקות','number',{min:1,required:true}),f('summary','תקציר מותאם גיל','textarea'),f('lesson','על הסדנה','textarea'),f('activity','מה התלמידים יעשו','textarea'),f('concepts','מה התלמידים ילמדו','textarea'),f('product_description','התוצר האישי','textarea'),f('skills','כלים ומיומנויות','textarea'),f('status','אישור תוכן','select',{options:statuses,required:true})];case 'products':return [f('id','מזהה מוצר קבוע','text',{required:true,immutable:true}),f('workshop_id','שיוך סדנה','select',{options:wkOptions(),required:true,immutable:true}),f('image_group','מזהה קבוצת תמונות','text',{required:true,immutable:true,pattern:'[0-9]+'}),f('model_id','מזהה תמונות דגם','text',{required:true,immutable:true,pattern:'[0-9]+(-[0-9]+)?'}),f('name','שם התוצר','text',{required:true}),f('model_name','שם הדגם'),f('description','תיאור התוצר','textarea'),f('age_label','שכבות גיל מתאימות','select',{options:allAges,required:true}),f('complexity','רמת מורכבות'),f('sort_order','סדר תצוגה','number',{min:0}),f('price','מחיר ייחודי לדגם (₪)','number',{min:0,step:'0.01'}),f('pricing_unit','יחידת תמחור','select',{options:priceUnits}),f('availability','זמינות','select',{options:[['pending','טרם אומתה'],['available','זמין'],['unavailable','לא זמין']],required:true}),f('status','סטטוס פרסום הדגם','select',{options:statuses,required:true})];case 'variant_products':return [f('variant_id','התאמת גיל','select',{options:variantOptions(wid),required:true,immutable:true}),f('product_id','דגם תוצר','select',{options:productOptions(wid),required:true,immutable:true}),f('is_default','דגם ברירת מחדל לגיל','checkbox'),f('approved','אישור שיוך לפרסום','checkbox'),f('activity_override','התנסות ייחודית לדגם','textarea'),f('learning_override','מושגים ייחודיים לדגם','textarea'),f('product_override','תיאור תוצר ייחודי לדגם ולגיל','textarea')];case 'product_images':return [f('id','מזהה תמונה','text',{required:true,immutable:true}),f('workshop_id','שיוך סדנה','select',{options:wkOptions(),required:true,immutable:true}),f('product_id','שיוך לדגם (ריק רק לשער סדנה)','select',{options:productOptions(wid)}),f('image_group','מזהה קבוצת תמונות','text',{required:true,immutable:true}),f('filename','שם קובץ מדויק','text',{required:true,immutable:true,pattern:'[0-9]+(-[0-9]+)?(\\.[0-9]+)?\\.webp'}),f('stage','שלב','select',{options:stageOpts,required:true}),f('purpose','ייעוד'),f('title','כותרת תמונה'),f('description','תיאור','textarea'),f('sort_order','סדר תצוגה','number',{min:0}),f('is_primary','תמונה ראשית','checkbox'),f('approved','אישור להצגה ציבורית','checkbox',{disabled:!r.storage_path||r.source_status==='blank'}),f('canva_page','עמוד Canva'),f('previous_filename','שם קובץ קודם')];case 'internal_product_costs':return [f('product_id','דגם','text',{immutable:true,required:true}),f('internal_cost','עלות פנימית (₪)','number',{min:0,step:'0.01'}),f('notes','הערות תמחור / אימות פנימיות','textarea')];case 'catalogs':return [f('id','מזהה קטלוג','text',{immutable:true,required:true,pattern:'[a-zA-Z0-9-]+'}),f('name','שם קטלוג','text',{required:true}),f('status','סטטוס','select',{options:statuses,required:true})];case 'catalog_workshops':return [f('catalog_id','קטלוג','select',{options:sort('catalogs').map(c=>[c.id,c.name]),immutable:true,required:true}),f('workshop_id','סדנה','select',{options:wkOptions(),immutable:true,required:true}),f('sort_order','סדר תצוגה','number'),f('approved','אישור שיוך לציבור','checkbox')];default:return []}}
function inputFor(field,value,existing){const a={required:!!field.required,disabled:!!field.disabled||!!(existing&&field.immutable)};let input;if(field.type==='select'){const options=field.options||[];const match=options.some(([v])=>String(v)===String(value));input=el('select',a,el('option',{value:''},'— לא הוגדר —'),...(value!=null&&value!==''&&!match?[el('option',{value:String(value)},String(value))]:[]),...options.map(([v,l])=>el('option',{value:v},l)));input.value=value??''}else if(field.type==='textarea'){input=el('textarea',a);input.value=value??''}else if(field.type==='checkbox'){input=el('input',{...a,type:'checkbox',checked:!!value})}else{input=el('input',{...a,type:field.type,min:field.min,step:field.step,pattern:field.pattern,autocomplete:'off'});input.value=value??(field.type==='color'?'#3978e9':'')}return input}
function validateRecord(entity,r){if(entity==='workshops'){if(!/^\d+$/.test(r.image_base))throw Error('מזהה תמונה חייב להישמר כמחרוזת ספרות');if(r.default_price!=null&&!r.pricing_unit)throw Error('יש להגדיר יחידת תמחור');if(r.included_students!=null||r.additional_student_price!=null){if(!Number.isInteger(r.included_students)||r.included_students<1||r.additional_student_price==null||!Number.isFinite(r.additional_student_price)||r.additional_student_price<0||r.default_price==null||!['סדנה','כיתה','קבוצה'].includes(r.pricing_unit))throw Error('יש למלא מחיר בסיס, יחידת תמחור לסדנה/כיתה/קבוצה, מספר תלמידים כלול ומחיר לתלמיד נוסף יחד.');}if(r.default_product_id&&!productOptions(r.id).some(x=>x[0]===r.default_product_id))throw Error('הדגם אינו שייך לסדנה')}if(entity==='products'){const w=byId('workshops',r.workshop_id);if(!w||r.image_group!==w.image_base||!(r.model_id===w.image_base||r.model_id.startsWith(w.image_base+'-')))throw Error('מזהה הדגם אינו תואם לקבוצת התמונות של הסדנה');if(r.price!=null&&!r.pricing_unit&&!w.pricing_unit)throw Error('יש להגדיר יחידת תמחור')}if(entity==='workshop_variants'&&r.status==='published'){if(!r.summary||!r.lesson||!r.activity||!r.concepts||!r.product_description||!r.skills)throw Error('יש להשלים ולאמת את כל שדות התוכן לפני אישור')}if(entity==='variant_products'){const v=byId('workshop_variants',r.variant_id),p=byId('products',r.product_id);if(!v||!p||v.workshop_id!==p.workshop_id||v.workshop_id!==r.workshop_id)throw Error('השיוך אינו שייך לאותה סדנה');if(p.age_label!==v.age_group&&p.age_label!=='א׳–ו׳')throw Error('הדגם אינו מתאים לשכבת הגיל')}if(entity==='product_images'){const w=byId('workshops',r.workshop_id);if(!w||r.image_group!==w.image_base)throw Error('קבוצת התמונות אינה תואמת לסדנה');if(!/^\d+(?:-\d+)?(?:\.\d+)?\.webp$/.test(r.filename))throw Error('שם קובץ אינו תואם לתקן');if(r.product_id&&!by('products','workshop_id',r.workshop_id).some(p=>p.id===r.product_id))throw Error('הדגם אינו שייך לסדנה');if(!r.product_id&&r.stage!=='cover')throw Error('תמונה ללא דגם חייבת להיות תמונת שער');if(r.approved&&(!r.storage_path||r.source_status==='blank'))throw Error('אין תמונה תקינה לאישור')}}
function edit(entity,initial,existing=true,onSaved){const r={...initial};const d=dialog((existing?'עריכת ':'הוספת ')+ENTITY_NAMES[entity]);const form=el('form');const controls=new Map();const grid=el('div',{class:'editor-grid'});if(entity==='product_images'&&r.storage_path){const media=el('div',{class:'admin-img-preview wide-field',style:{display:'grid',placeItems:'center'}});grid.append(media);queueMicrotask(()=>setPhoto(media,r.storage_path,r.title||r.filename,true));const imgStyle=el('p',{class:'editor-note wide-field'},'בדקו שהתמונה נאמנה לתוצר ולשלב לפני סימון אישור פרסום.');grid.append(imgStyle)}for(const field of fieldConfigs(entity,r)){const input=inputFor(field,r[field.name],existing);controls.set(field.name,{input,field});const label=el('label',{class:'form-label'+(field.type==='textarea'?' wide-field':'')},field.label,input);grid.append(label)}const type=({workshops:'workshop',workshop_variants:'variant',products:'product',product_images:'image',categories:'category'})[entity];const note=type&&noteFor(type,r.id);if(note?.source_status||note?.note)grid.append(el('div',{class:'notice wide-field'},el('strong',{},'הערות המקור – פנימי בלבד'),el('p',{class:'editor-note'},[note.source_status,note.note].filter(Boolean).join('\n'))));const fb=el('p',{class:'feedback','aria-live':'polite'});const submit=el('button',{type:'submit',class:'btn btn-primary'},'שמירה');form.append(grid,el('div',{class:'editor-actions'},btn('ביטול',()=>d.close()),submit),fb);form.addEventListener('submit',async e=>{e.preventDefault();submit.disabled=true;fb.textContent='שומר…';fb.classList.remove('error');try{const next={...r};for(const [k,{input,field}] of controls){if(input.disabled)continue;next[k]=field.type==='checkbox'?input.checked:field.type==='number'?(input.value===''?null:Number(input.value)):(input.value.trim()||null)}if(entity==='variant_products')next.workshop_id=byId('workshop_variants',next.variant_id)?.workshop_id||r.workshop_id;validateRecord(entity,next);if(!existing){const key=entity==='variant_products'?'variant_id':entity==='catalog_workshops'?'catalog_id':entity==='internal_product_costs'?'product_id':'id';const duplicate=rows(entity).some(x=>x[key]===next[key]&&(entity!=='variant_products'||x.product_id===next.product_id)&&(entity!=='catalog_workshops'||x.workshop_id===next.workshop_id));if(duplicate)throw Error('המזהה או השיוך כבר קיים. יש לערוך את הרשומה הקיימת.')}if(entity==='workshops'&&r.status==='published'){if(!confirm('שינוי תוכן בסדנה מפורסמת מחזיר אותה לטיוטה. לאשר ולשמור?')){fb.textContent='לא נשמר';return}next.status='draft'}if(entity==='workshop_variants'&&next.status==='published'&&!confirm('אישור כי תוכן הגרסה נבדק פדגוגית ומוכן לפרסום?')){fb.textContent='לא נשמר';return}if(entity==='products'&&next.status==='published'&&!confirm('אישור כי פרטי הדגם וזמינותו נבדקו ומאושרים לפרסום?')){fb.textContent='לא נשמר';return}if(entity==='product_images'&&next.approved&&!confirm('אישור כי זו תמונת התוצר האמיתי, בשלב ובדגם הנכונים?')){fb.textContent='לא נשמר';return}await A.save(entity,next);await reload();notice='נשמר בהצלחה';d.close();if(onSaved)onSaved(next);render()}catch(err){fb.textContent=err.message;fb.classList.add('error')}finally{submit.disabled=false}});d.append(form);d.showModal();document.body.classList.add('no-scroll')}
function newWorkshop(){const ids=rows('workshops').map(w=>Number(w.image_base)).filter(Number.isFinite);const base=String(Math.max(999,...ids)+1);edit('workshops',{id:'',image_base:base,title:'',subtitle:null,summary:null,category_id:'',duration_minutes:45,age_label:'א׳–ו׳',sort_order:rows('workshops').length+1,default_price:null,pricing_unit:null,included_students:null,additional_student_price:null,default_product_id:null,status:'draft'},false,next=>{activeWorkshop=next.id;detailTab='general'})}
function renderWorkshops(){panel.append(heading('סדנאות STEM','נהל את הסדנאות, גרסאות התוכן, דגמי התוצרים ופרסום הקטלוג.'),kpis());const tableRoot=el('div');function draw(){const list=sort('workshops').filter(w=>matches(search,[w.id,w.title,w.image_base,nameOf('categories',w.category_id),statusLabels[w.status]]));tableRoot.replaceChildren(list.length?table(['מזהה','שם הסדנה','תחום','גיל','גרסאות','דגמים','סטטוס','פעולה'],list,w=>[w.image_base,w.title,nameOf('categories',w.category_id),w.age_label,String(by('workshop_variants','workshop_id',w.id).length),String(by('products','workshop_id',w.id).length),stateLabel(w.status),btn('ניהול',()=>{activeWorkshop=w.id;detailTab='general';render()})]):empty('לא נמצאו סדנאות'))}panel.append(toolbar(searchField(search,v=>{search=v;draw()},'חיפוש לפי שם, מזהה או תחום'),btn('＋ סדנה חדשה',newWorkshop,'btn btn-primary')),tableRoot);draw()}
function newVariant(w){const existing=by('workshop_variants','workshop_id',w.id);const a=AGES.find(a=>!existing.some(v=>v.age_group===a))||AGES[0];edit('workshop_variants',{id:w.id+'-'+(a===AGES[0]?'A':'B'),workshop_id:w.id,age_group:a,duration_minutes:w.duration_minutes||45,summary:null,lesson:null,activity:null,concepts:null,product_description:null,skills:null,status:'draft'},false)}
function newProduct(w){const existing=by('products','workshop_id',w.id);let n=1;while(existing.some(p=>p.model_id===w.image_base+'-'+n))n++;const model=existing.length?w.image_base+'-'+n:w.image_base;edit('products',{id:model,workshop_id:w.id,image_group:w.image_base,model_id:model,name:w.title,model_name:existing.length?'דגם '+n:'דגם יחיד',description:null,age_label:w.age_label,complexity:null,sort_order:existing.length+1,price:null,pricing_unit:null,availability:'pending',status:'draft'},false)}
function newLink(w){edit('variant_products',{variant_id:'',product_id:'',workshop_id:w.id,is_default:false,approved:false,activity_override:null,learning_override:null,product_override:null},false)}
function newImage(w){const p=byId('products',w.default_product_id)||by('products','workshop_id',w.id)[0];edit('product_images',{id:'',workshop_id:w.id,product_id:p?.id||null,image_group:w.image_base,filename:'',stage:p?'finished':'cover',purpose:p?'תמונת דגם':'שער סדנה',title:null,description:null,sort_order:3,is_primary:false,canva_page:null,previous_filename:null,source_status:'missing',storage_path:null,approved:false},false)}
function renderWorkshop(id){const w=byId('workshops',id);if(!w){activeWorkshop=null;return renderWorkshops()}panel.append(toolbar(btn('→ כל הסדנאות',()=>{activeWorkshop=null;render()}),stateLabel(w.status)),heading(w.title,'מזהה: '+w.id+' · קבוצת תמונות '+w.image_base+' · '+nameOf('categories',w.category_id)));const tabs=[['general','פרטי סדנה'],['variants','תוכן לפי גיל'],['products','דגמי תוצרים'],['links','שיוך דגמים לגיל'],['images','תמונות'],['publish','פרסום']];panel.append(el('div',{class:'admin-detail-tabs'},tabs.map(([k,l])=>btn(l,()=>{detailTab=k;render()},'',{'aria-pressed':String(k===detailTab)}))));if(detailTab==='general'){panel.append(el('h2',{},'פרטים שיווקיים'),el('p',{class:'intro'},w.subtitle||''),el('p',{},w.summary||'לא הוגדר תקציר'),el('div',{class:'notice'},'כיתות '+w.age_label+' · '+w.duration_minutes+' דקות · '+(money(w,null)||'מחיר טרם הוגדר')),toolbar(btn('עריכת פרטי הסדנה',()=>edit('workshops',w),'btn btn-primary')));const n=noteFor('workshop',w.id);if(n?.note)panel.append(el('div',{class:'notice'},el('strong',{},'הערת אימות פנימית'),el('p',{},n.note)))}else if(detailTab==='variants'){const list=by('workshop_variants','workshop_id',id);panel.append(toolbar(btn('＋ גרסת גיל',()=>newVariant(w),'btn btn-primary')),list.length?table(['מזהה','שכבת גיל','תקציר','סטטוס','פעולה'],list,v=>[v.id,v.age_group,(v.summary||'').slice(0,110),stateLabel(v.status),btn('עריכה ואימות',()=>edit('workshop_variants',v))]):empty('אין גרסאות גיל'))}else if(detailTab==='products'){const list=sortRows(by('products','workshop_id',id));panel.append(toolbar(btn('＋ דגם חדש',()=>newProduct(w),'btn btn-primary')),list.length?table(['מזהה','דגם','גיל','זמינות','סטטוס','מחיר','פעולות'],list,p=>[p.id,p.model_name||p.name,p.age_label,stateLabel(p.availability),stateLabel(p.status),money(w,p)||'—',el('div',{class:'admin-toolbar'},btn('עריכה',()=>edit('products',p)),btn('עלות פנימית',()=>edit('internal_product_costs',rows('internal_product_costs').find(c=>c.product_id===p.id)||{product_id:p.id,internal_cost:null,notes:null},true)))]):empty('אין דגמים'))}else if(detailTab==='links'){const list=by('variant_products','workshop_id',id);panel.append(el('p',{class:'intro'},'ניתן לשייך מספר דגמים לאותה התאמת גיל. סמנו שיוך מאושר ודגם ברירת מחדל.'),toolbar(btn('＋ שיוך דגם',()=>newLink(w),'btn btn-primary')),list.length?table(['שכבת גיל','דגם','ברירת מחדל','אושר','פעולה'],list,p=>[byId('workshop_variants',p.variant_id)?.age_group||p.variant_id,p.product_id,p.is_default?'כן':'—',stateLabel(p.approved?'approved':'draft'),btn('עריכה',()=>edit('variant_products',p))]):empty('אין שיוכי דגמים'))}else if(detailTab==='images'){renderImageTable(w)}else if(detailTab==='publish'){renderPublish(w)}}
function renderPublish(w){const variants=by('workshop_variants','workshop_id',w.id);const models=by('products','workshop_id',w.id);const links=by('variant_products','workshop_id',w.id);const selected=new Set(by('catalog_workshops','workshop_id',w.id).filter(c=>w.status!=='published'||c.approved).map(c=>c.catalog_id));if(!selected.size)selected.add('stem');const checks=el('div',{class:'approval-list'});for(const c of sort('catalogs')){const ch=el('input',{type:'checkbox',checked:selected.has(c.id)});ch.onchange=()=>ch.checked?selected.add(c.id):selected.delete(c.id);checks.append(el('label',{},ch,c.name))}const approved=variants.filter(v=>v.status==='published');const ready=approved.length>0&&approved.every(v=>links.some(l=>l.variant_id===v.id&&l.approved&&models.some(p=>p.id===l.product_id&&p.status==='published'&&p.availability==='available')));panel.append(el('div',{class:'publish-box'},el('strong',{},'מוכנות לפרסום'),el('p',{class:'intro'},'יש לאמת את התוכן והדגמים ולוודא זמינות ושיוך מאושר. תמונות חסרות אינן חוסמות פרסום.'),el('p',{},'גרסאות תוכן מאושרות: '+approved.length+' / '+variants.length),el('p',{},'דגמים זמינים ומאושרים: '+models.filter(p=>p.status==='published'&&p.availability==='available').length+' / '+models.length),el('p',{},'שיוכי דגמים מאושרים: '+links.filter(l=>l.approved).length+' / '+links.length),el('p',{},ready?'✓ התוכן והדגמים עומדים בדרישות הפרסום':'יש להשלים אישור תוכן, זמינות דגם ושיוך גיל.'),el('p',{class:'selector-label'},'קטלוגים שבהם תוצג הסדנה'),checks,toolbar(btn(w.status==='published'?'עדכון פרסום':'פרסום הסדנה',async()=>{if(!confirm('לאשר פרסום של התוכן והדגמים המאושרים בקטלוגים שנבחרו?'))return;await action(()=>A.publish(w.id,[...selected],true),'הסדנה פורסמה בקטלוגים שנבחרו.')},'btn btn-primary',{disabled:!ready}),btn('החזרה לטיוטה',()=>action(()=>A.publish(w.id,[],false),'הסדנה הוחזרה לטיוטה.'),'btn',{disabled:w.status!=='published'}),btn('ארכוב סדנה',async()=>{if(confirm('לארכב את הסדנה ולהסירה מהקטלוג הציבורי?'))await action(async()=>{await A.publish(w.id,[],false);await A.save('workshops',{...w,status:'archived'})},'הסדנה הועברה לארכיון')},'btn'))))}
function renderCategories(){panel.append(heading('תחומי STEM','ניהול שמות התחומים, צבעים, תיאור וסדר תצוגה.'),toolbar(btn('＋ תחום חדש',()=>edit('categories',{id:'',name:'',color:'#3978e9',icon:null,description:null,sort_order:rows('categories').length+1},false),'btn btn-primary')),table(['מזהה','תחום','צבע','סדנאות','פעולה'],sort('categories'),c=>[c.id,c.name,el('span',{style:{display:'inline-block',width:'20px',height:'20px',borderRadius:'5px',background:STEM_UI.safeColor(c.color)}},''),String(by('workshops','category_id',c.id).length),btn('עריכה',()=>edit('categories',c))]))}
function renderCatalogs(){panel.append(heading('קטלוגים ושיוכים','אותו מאגר מרכזי מאפשר להציג סדנה אחת במספר קטלוגים ללא כפילות.'),toolbar(btn('＋ קטלוג',()=>edit('catalogs',{id:'',name:'',status:'draft'},false),'btn btn-primary'),btn('＋ שיוך סדנה',()=>edit('catalog_workshops',{catalog_id:'',workshop_id:'',sort_order:null,approved:false},false))),el('div',{class:'admin-catalog-covers'},...sort('catalogs').map(c=>{const known=['stem','space'].includes(c.id);return el('article',{class:'admin-catalog-cover'},known?el('img',{src:'/workshops/assets/catalog-'+c.id+'-cover.webp',alt:c.name}):null,el('div',{class:'admin-catalog-cover-info'},el('h2',{},c.name),el('p',{},c.id+' · '+by('catalog_workshops','catalog_id',c.id).length+' סדנאות'),stateLabel(c.status),toolbar(btn('עריכה',()=>edit('catalogs',c)),known?el('a',{class:'btn',href:location.pathname+'?view=preview&fullscreen=1&catalog='+c.id},'תצוגה מקדימה'):null,known?el('a',{class:'btn',href:'/workshops/'+(c.id==='space'?'space/':''),target:'_blank',rel:'noopener'},'קטלוג ציבורי ↗'):null)))})));const t=el('div');function draw(){const list=rows('catalog_workshops').filter(c=>matches(search,[c.catalog_id,nameOf('workshops',c.workshop_id),c.workshop_id]));t.replaceChildren(table(['קטלוג','סדנה','מאושר','סדר','פעולה'],list,c=>[nameOf('catalogs',c.catalog_id),nameOf('workshops',c.workshop_id),stateLabel(c.approved?'approved':'draft'),c.sort_order??'—',btn('עריכה',()=>edit('catalog_workshops',c))]))}panel.append(toolbar(searchField(search,v=>{search=v;draw()},'חיפוש שיוך סדנה')),t);draw()}
function renderPreview(){panel.append(heading('תצוגה מקדימה','צפייה במאגר האמיתי כולל טיוטות ותמונות שממתינות לאישור, למנהל בלבד.'),toolbar(...(fullPreview?[el('a',{class:'btn',href:location.pathname},'חזרה לניהול ←')]:[]),...['stem','space'].map(id=>btn(id==='stem'?'כלל סדנאות STEM':'סדנאות חלל',()=>{previewCatalog=id;render()},'btn'+(previewCatalog===id?' btn-primary':''),{'aria-pressed':String(previewCatalog===id)})),btn('פתיחה במסך מלא ↗',()=>location.assign(location.pathname+'?view=preview&fullscreen=1&catalog='+previewCatalog),'btn')));const target=el('div',{class:'admin-preview-root'});panel.append(el('div',{class:'preview-banner'},'תצוגת ניהול בלבד · טיוטות אינן מוצגות ללקוחות.'),target);preview=STEM_UI.mount(target,previewData(data),{mode:'preview',catalog:previewCatalog})}
function imageThumb(i){const target=el('div',{style:{width:'64px',height:'52px',borderRadius:'7px',overflow:'hidden',background:'#fff',border:'1px solid #dbe4ea'}});if(i.storage_path)queueMicrotask(()=>setPhoto(target,i.storage_path,i.title||i.filename,true));else target.append(el('span',{style:{display:'block',fontSize:'10px',textAlign:'center',padding:'10px 4px',color:'#788a99'}},i.source_status==='blank'?'עמוד ריק':'חסר'));return target}
function renderImages(){panel.append(heading('תמונות ותוצרים','העלאה מרוכזת לפי מזהים קבועים, שיוך אוטומטי ואישור תמונות. עמודים ריקים נשמרים ולא מוצגים ללקוחות.'));renderImageTable(null)}
function renderImageTable(w){const upload=el('input',{type:'file',accept:'.webp,image/webp',multiple:true});const progress=el('p',{class:'feedback','aria-live':'polite'});const submit=btn('העלאה ושיוך',()=>uploadBatch(upload.files,progress,submit),'btn btn-primary');panel.append(el('div',{class:'upload-zone'},el('p',{},'בחרו קובצי WEBP לפי תקן השמות (למשל 1000.webp, 1015-1.2.webp). כל החלפה מחזירה את התמונה לאישור מחדש.'),upload,toolbar(submit,...(w?[btn('＋ רשומת תמונה ידנית',()=>newImage(w))]:[])),progress));let filter='';const t=el('div');function draw(){const list=sortRows(w?by('product_images','workshop_id',w.id):rows('product_images')).filter(i=>(!filter||(filter==='blank'?i.source_status==='blank':filter==='approved'?i.approved:filter==='pending'?!!i.storage_path&&!i.approved:!i.storage_path&&i.source_status!=='blank'))&&matches(search,[i.filename,i.image_group,nameOf('workshops',i.workshop_id),i.product_id,i.title]));t.replaceChildren(list.length?table(['תמונה','שם קובץ','סדנה / דגם','שלב','סטטוס','סדר','פעולה'],list,i=>[imageThumb(i),i.filename,nameOf('workshops',i.workshop_id)+(i.product_id?' · '+i.product_id:''),STAGES[i.stage]||i.stage,stateLabel(i.approved?'approved':i.source_status||'missing'),i.sort_order??'—',btn('עריכה ואישור',()=>edit('product_images',i))]):empty('אין תמונות מתאימות'))}const status=el('select',{class:'filter-select','aria-label':'סטטוס תמונות'},el('option',{value:''},'כל התמונות'),el('option',{value:'pending'},'ממתינות לאישור'),el('option',{value:'approved'},'מאושרות'),el('option',{value:'blank'},'ריקות'),el('option',{value:'missing'},'חסרות'));status.onchange=()=>{filter=status.value;draw()};panel.append(toolbar(searchField(search,v=>{search=v;draw()},'חיפוש שם קובץ, סדנה או דגם'),status),t);draw()}
async function checkWebP(file){const buffer=await file.arrayBuffer();const bytes=new Uint8Array(buffer);if(bytes.length<12||String.fromCharCode(...bytes.slice(0,4))!=='RIFF'||String.fromCharCode(...bytes.slice(8,12))!=='WEBP')throw Error('קובץ אינו WebP תקין');const bmp=await createImageBitmap(file);const canvas=document.createElement('canvas');canvas.width=Math.min(128,bmp.width);canvas.height=Math.min(128,bmp.height);const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close();const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;let variation=false,opaque=false;for(let k=0;k<pixels.length;k+=4){if(pixels[k+3])opaque=true;if(k>0&&(pixels[k]!==pixels[0]||pixels[k+1]!==pixels[1]||pixels[k+2]!==pixels[2]||pixels[k+3]!==pixels[3]))variation=true}return {blank:!opaque||!variation}}
function autoImage(filename){const old=rows('product_images').find(i=>i.filename===filename);if(old)return {...old};const m=filename.match(/^([0-9]+)(?:-([0-9]+))?(?:\.([0-9]+))?\.webp$/);if(!m)return null;const [,base,model,stage]=m;const w=rows('workshops').find(w=>w.image_base===base);if(!w)return null;const products=by('products','workshop_id',w.id);const p=products.find(p=>p.model_id===base+(model?'-'+model:''));const cover=!model&&!stage&&!p&&products.length>1;if(!p&&!cover)return null;const st=cover?'cover':stage==='1'?'intermediate':stage==='2'?'raw':stage==='3'?'demo':stage?'additional':'finished';return {id:filename.slice(0,-5),workshop_id:w.id,product_id:p?.id||null,image_group:base,filename,stage:st,purpose:cover?'שער סדנה':'תמונת דגם',title:STAGES[st],description:null,sort_order:STAGE_SORT[st],is_primary:false,canva_page:null,previous_filename:null,source_status:'missing',storage_path:null,approved:false}}
async function uploadBatch(files,feedback,submit){if(!files?.length){feedback.textContent='יש לבחור קבצים';return}if(!confirm('להעלות '+files.length+' קבצים? תמונות מוחלפות יוחזרו לסטטוס ממתין לאישור.'))return;submit.disabled=true;feedback.textContent='מעלה ובודק שמות…';const failed=[];let ok=0,blank=0;const seen=new Set();try{for(const file of files){try{if(seen.has(file.name))throw Error('שם כפול בהעלאה');seen.add(file.name);const r=autoImage(file.name);if(!r)throw Error('לא נמצא שיוך חד-משמעי; נדרשת רשומה ידנית');const info=await checkWebP(file);const old={...r};if(rows('product_images').some(i=>i.id===r.id)&&r.approved)await A.save('product_images',{...r,approved:false});await A.uploadImage(file);const next={...old,storage_path:info.blank?null:'private:'+file.name,source_status:info.blank?'blank':'pending_approval',approved:false};await A.save('product_images',next);ok++;if(info.blank)blank++;feedback.textContent='הועלו '+ok+' / '+files.length}catch(e){failed.push(file.name+' – '+e.message)}}A.clearImageCache();await reload();notice='הועלו '+ok+' קבצים, מתוכם '+blank+' ריקים. '+(failed.length?failed.length+' דורשים טיפול.':'כולם שויכו.');render();flash(notice);if(failed.length){const f=el('div',{class:'notice'},el('strong',{},'קבצים שלא שויכו'),...failed.map(t=>el('p',{},t)));panel.append(f)}}finally{submit.disabled=false}}
function renderInquiries(){panel.append(heading('פניות לקוחות','כל הפניות שנשלחו מהקטלוג, כולל פניות שנשמרו אך לא נשלחו בהצלחה בדוא״ל.'),toolbar(btn('רענון',()=>render(),'btn')));const area=el('div',{class:'inquiry-admin-list'},el('p',{class:'intro'},'טוען פניות…'));panel.append(area);A.listInquiries().then(items=>{if(!area.isConnected)return;area.replaceChildren();if(!items?.length){area.append(empty('טרם התקבלו פניות'));return}const filter=el('select',{class:'filter-select','aria-label':'סינון לפי משווקת'},el('option',{value:''},'כל המשווקות'),el('option',{value:'general'},'ללא משווקת'),...[...new Set(items.map(x=>x.marketing_name).filter(Boolean))].sort().map(n=>el('option',{value:n},n)));const cards=el('div');area.append(filter,cards);function drawInquiries(){cards.replaceChildren();const visible=items.filter(x=>!filter.value||(filter.value==='general'?!x.marketing_name:x.marketing_name===filter.value));if(!visible.length)cards.append(empty('אין פניות בסינון זה'));for(const item of visible){const sent=item.email_status==='sent';const status=sent?'נשלחה למייל':item.email_status==='failed'?'נשמרה – שליחת המייל נכשלה':'נשמרה – ממתינה לעדכון';const when=new Date(item.created_at).toLocaleString('he-IL',{timeZone:'Asia/Jerusalem'});const details=el('details',{class:'inquiry-admin-card'},el('summary',{},el('strong',{},item.organization+' · '+item.contact_name),el('span',{class:'inquiry-admin-meta'},when+' · '+status+' · '+(item.marketing_name||'כללי'))),el('div',{class:'inquiry-admin-details'},el('p',{},'איש קשר: '+item.contact_name),el('p',{},'ארגון: '+item.organization),el('p',{},'טלפון: ',el('a',{href:'tel:'+item.phone,dir:'ltr'},item.phone)),el('p',{},'מייל: ',el('a',{href:'mailto:'+item.email,dir:'ltr'},item.email)),el('p',{},'קטלוג: '+(item.catalog==='space'?'חלל':'STEM')),el('p',{},'משווקת: '+(item.marketing_name||'ללא משווקת')),el('h3',{},'סדנאות שנבחרו'),el('ul',{},(item.selections||[]).map(x=>el('li',{},x.title+' · כיתות '+x.age+(x.model&&x.model!=='דגם יחיד'?' · '+x.model:'')))),item.notes?el('p',{class:'inquiry-admin-notes'},'הערות: '+item.notes):null,el('p',{class:'note',dir:'ltr'},item.id)));cards.append(details)}}filter.onchange=drawInquiries;drawInquiries()}).catch(()=>{if(area.isConnected)area.replaceChildren(empty('לא ניתן לטעון פניות. נסו לרענן.'))})}
function renderShare(){STEM_PRODUCTION.mount(panel,{flash,printCatalog})}

function renderAdoptClass(){
 const file='/workshops/assets/adopt-class-final.eml',base='https://taasiyeda.work/adopt-class/';
 const profiles={yael:{name:'יעל אביב',email:'yael_aviv@think.org.il'},esraa:{name:'איסראא אבו-ראס',email:'esraas@think.org.il'}};
 let raw='',html='',plain='',jpg64='',button64='',imageBytes=null,selected='';
 const choice=el('select',{class:'filter-select','aria-label':'בחירת משווקת'},el('option',{value:''},'ללא שיווק'),el('option',{value:'yael'},'יעל'),el('option',{value:'esraa'},'איסראא'));
 const route=()=>selected?base+'?marketing='+selected:base;
 const profile=()=>profiles[selected]||null;
 const contactText=()=>profile()?'לפרטים נוספים: '+profile().name+' | '+profile().email:'';
 const waMessage=()=>'*הצטרפו ליוזמת ״אמץ כיתה״*\nליצירת קשר ולהשארת פרטים:\n'+route()+(profile()?'\n'+contactText():'')+'\nתעשיידע – תעשייה למען חינוך מתקדם ע"ר';
 const downloadFile=(blob,name)=>{const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)};
 const b64=text=>{const bytes=new TextEncoder().encode(text);let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(binary).match(/.{1,76}/g).join('\r\n')};
 const decode64=text=>new TextDecoder().decode(Uint8Array.from(atob(text.replace(/\s/g,'')),c=>c.charCodeAt(0)));
 const mimeParts=value=>value.split(/(\r?\n--=+[^\r\n]+(?:\r?\n|$))/);
 const isPart=(part,type)=>new RegExp('^Content-Type: '+type+'(?:;|\\r?$)','mi').test(part.split(/\r?\n\r?\n/)[0]);
 const readPart=(value,type)=>{const p=mimeParts(value).find(x=>isPart(x,type));if(!p)throw Error('Missing MIME part');return p.slice(p.search(/\r?\n\r?\n/)).replace(/^\r?\n\r?\n/,'').trim()};
 const updatePart=(value,type,body)=>mimeParts(value).map(p=>{if(!isPart(p,type))return p;const header=p.slice(0,p.search(/\r?\n\r?\n/)).replace(/^Content-Transfer-Encoding:.*$/mi,'Content-Transfer-Encoding: base64');return header+'\r\n\r\n'+b64(body)+'\r\n'}).join('');
 function personalizedHtml(){if(!profile())return html;const line='<tr><td align="center" dir="rtl" style="background:#073953;color:#ffffff;font-family:Arial,sans-serif;font-size:14px;padding:0 12px 12px;">לפרטים נוספים: '+profile().name+' | <a style="color:#ffffff;text-decoration:none;" href="mailto:'+profile().email+'">'+profile().email+'</a></td></tr>';const result=html.split(base).join(route());const marker=result.lastIndexOf('</table></td></tr></table><!--[if mso]>');
 if(marker<0)throw Error('Template layout changed');return result.slice(0,marker)+line+result.slice(marker);}
 panel.append(heading('אמץ כיתה','הפקת מייל ווואטסאפ לפי שיוך שיווקי.'));
 const routeInfo=el('p',{class:'note','aria-live':'polite'});
 panel.append(el('div',{class:'notice'},el('label',{class:'form-label'},'שיוך שיווקי',choice),routeInfo));
 const download=btn('הפקת מייל ל-Outlook',()=>{try{if(!raw)throw Error('תבנית טרם נטענה');const result=profile()?updatePart(updatePart(raw,'text/html',personalizedHtml()),'text/plain',plain.split(base).join(route())+'\n\n'+contactText()):raw;downloadFile(new Blob([result],{type:'message/rfc822'}),'adopt-class-'+(selected||'general')+'.eml')}catch(e){flash('לא ניתן להפיק את המייל: '+e.message,true)}},'btn btn-primary',{disabled:true});
 const direct=btn('שמירת טיוטה ב-Outlook',()=>{
  if(!A.dashboardMode){flash('יש לפתוח את ניהול הקטלוג מתוך הדשבורד כדי לשמור טיוטה.',true);return}
  const nonce=Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('');
  const origin='https://taasiyeda2026.github.io';
  const draftMarketing=selected;
  direct.disabled=true;choice.disabled=true;direct.textContent='שומר טיוטה…';draftLink.hidden=true;draftStatus.textContent='שומר טיוטה ב-Outlook…';draftStatus.style.color='';
  let timer;
  const finish=()=>{clearTimeout(timer);window.removeEventListener('message',receive);direct.disabled=false;choice.disabled=false;direct.textContent='שמירת טיוטה ב-Outlook'};
  const fail=message=>{finish();if(direct.isConnected){draftStatus.textContent=message;draftStatus.style.color='#a32727'}};
  function receive(event){
   if(event.origin!==origin||event.source!==window.parent||event.data?.type!=='workshops:adopt-class-draft-result'||event.data?.nonce!==nonce)return;
   if(event.data.error){fail(event.data.error);return}
   let u;try{u=new URL(event.data.url);if(u.origin!=='https://outlook.office.com'||!u.pathname.startsWith('/mail/deeplink/compose/'))throw Error()}catch{fail('הטיוטה נוצרה אך לא התקבל קישור תקין. בדקו את הטיוטות ב-Outlook.');return}
   finish();
   if(!direct.isConnected)return;
   draftLink.href=u.href;draftLink.hidden=false;
   draftStatus.textContent='הטיוטה נשמרה בהצלחה'+(profiles[draftMarketing]?' עבור '+profiles[draftMarketing].name:' ללא שיוך שיווקי')+'.';draftStatus.style.color='#14795f';
  }
  window.addEventListener('message',receive);
  timer=setTimeout(()=>fail('לא התקבל אישור לשמירה. בדקו את תיקיית הטיוטות ב-Outlook לפני ניסיון נוסף.'),120000);
  window.parent.postMessage({type:'workshops:adopt-class-draft-request',nonce,marketing:draftMarketing},origin);
 },'btn btn-primary',{disabled:!A.dashboardMode});
 const draftLink=el('a',{class:'btn',target:'_blank',rel:'noopener noreferrer',hidden:true},'פתיחת הטיוטה ב-Outlook ↗');
 const draftStatus=el('p',{class:'note',role:'status','aria-live':'polite'});
 download.textContent='הורדת קובץ EML';download.className='btn';
 const publicForm=el('a',{class:'btn',href:base,target:'_blank',rel:'noopener noreferrer'},'פתיחת טופס יצירת קשר ↗');
 panel.append(toolbar(direct,draftLink,download,publicForm),draftStatus,el('div',{class:'notice'},el('strong',{},'נושא המייל: אמץ כיתה | משקיעים היום בדור העתיד של התעשייה הישראלית'),el('p',{},'שמרו טיוטה. לפתיחתה, להוספת נמענים ולשליחה השתמשו בכפתור הנפרד. הורדת EML זמינה כגיבוי.')));
 const status=el('p',{class:'feedback',role:'status'},'טוען תצוגה מקדימה…');
 const frame=el('iframe',{title:'תצוגה מקדימה של המייל אמץ כיתה',style:{width:'100%',height:'560px',border:'1px solid #dbe3ec',borderRadius:'10px',background:'#f0f4f8',display:'block'},hidden:true});frame.setAttribute('sandbox','');
 const waImage=btn('הורדת המכתב כתמונה',()=>{if(imageBytes)downloadFile(new Blob([imageBytes],{type:'image/jpeg'}),'adopt-class.jpg')},'btn btn-primary',{disabled:true});
 const waText=el('textarea',{readonly:true,rows:5,'aria-label':'הודעה מוכנה לוואטסאפ',style:{width:'100%',boxSizing:'border-box',resize:'vertical',font:'inherit',padding:'10px',border:'1px solid #dbe3ec',borderRadius:'8px'}});
 const copy=btn('העתקת הודעה',async()=>{try{if(!navigator.clipboard)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(waText.value);flash('ההודעה הועתקה בהצלחה.')}catch{waText.focus();waText.select();try{if(document.execCommand('copy')){flash('ההודעה הועתקה בהצלחה.');return}}catch{}flash('ההודעה מסומנת. לחצו Ctrl+C להעתקה.',true)}});
 const waOpen=el('a',{class:'btn',target:'_blank',rel:'noopener noreferrer'},'פתיחה בוואטסאפ ↗');
 panel.append(el('div',{style:{border:'1px solid #dbe3ec',borderRadius:'10px',padding:'14px',margin:'16px 0',background:'#f7fbf9'}},el('h2',{},'הפצה בוואטסאפ'),toolbar(waImage,copy,waOpen),waText,el('p',{class:'note'},'הורידו את התמונה וצרפו אותה להודעה בוואטסאפ. השליחה מתבצעת ידנית.')));
 panel.append(el('h2',{},'תצוגה מקדימה'),status,frame);
 function refresh(){selected=choice.value;routeInfo.textContent='פניות יישלחו אל office@think.org.il'+(profile()?' וגם אל '+profile().name+' ('+profile().email+')':' בלבד');publicForm.href=route();waText.value=waMessage();waOpen.href='https://wa.me/?text='+encodeURIComponent(waText.value);if(html&&jpg64&&button64){try{frame.srcdoc=personalizedHtml().replace('src="cid:adopt-class-contact-button@think.org.il"','src="data:image/png;base64,'+button64+'"').replace(/src="cid:[^"]+"/,'src="data:image/jpeg;base64,'+jpg64+'"');frame.hidden=false;status.hidden=true;download.disabled=false}catch(e){frame.hidden=true;status.hidden=false;status.textContent='לא ניתן להפיק תבנית מותאמת.';download.disabled=true}}}
 choice.onchange=()=>{draftLink.hidden=true;draftLink.removeAttribute('href');draftStatus.textContent='';refresh()};refresh();
 fetch(file,{cache:'no-cache',credentials:'omit'}).then(r=>{if(!r.ok)throw Error('Template unavailable');return r.text()}).then(value=>{
  raw=value;const encoded=readPart(raw,'text/html').replace(/=\r?\n/g,'').replace(/=([0-9a-f]{2})/gi,(_,hex)=>String.fromCharCode(parseInt(hex,16)));
  html=new TextDecoder().decode(Uint8Array.from(encoded,c=>c.charCodeAt(0)));plain=decode64(readPart(raw,'text/plain'));jpg64=readPart(raw,'image/jpeg').replace(/\s/g,'');button64=readPart(raw,'image/png').replace(/\s/g,'');
  if(!html.includes(base)||!html.includes('cid:'))throw Error('Unexpected template');
  imageBytes=Uint8Array.from(atob(jpg64),c=>c.charCodeAt(0));if(!frame.isConnected)return;waImage.disabled=false;refresh();
 }).catch(()=>{if(status.isConnected)status.textContent='לא ניתן לטעון את תבנית המייל. נסו לרענן.'});
}

async function printCatalog(items,age,catalog,marketing,isCurrent){
  const fragment=document.createDocumentFragment();
  fragment.append(el('h1',{},catalog==='space'?'קטלוג סדנאות SPACE':'קטלוג סדנאות STEM'),
    el('p',{class:'print-meta'},items.length+' סדנאות'+(age?' · כיתות '+age:'')));
  const articles=await Promise.all(items.map(async w=>{
    const variants=age?w.variants.filter(v=>v.age_group===age):w.variants;
    const model=modelFor(variants[0],w);
    const image=mainImage(model);
    const article=el('article',{},el('h2',{},w.title),el('p',{class:'print-meta'},nameOf('categories',w.category_id)),
      ...variants.map(v=>el('section',{},el('h3',{},'כיתות '+v.age_group+' · '+v.duration_minutes+' דקות'),
        money(w,modelFor(v,w))?el('p',{class:'print-meta'},money(w,modelFor(v,w))):null,
        el('p',{},v.summary||w.summary||''),el('p',{},v.product_description||''))));
    if(image?.storage_path){
      try{
        const src=await A.imageUrl(image.storage_path);
        if(src){
          const img=el('img',{src,alt:w.title});
          article.prepend(img);
          await img.decode();
        }
      }catch{}
    }
    return article;
  }));
  fragment.append(...articles);
  const footer=el('footer',{class:'print-catalog-footer'});
  if(marketing){
    const profile=await A.marketingContact(marketing);
    if(!profile?.name)throw Error('איש הקשר אינו זמין להדפסה');
    const line=el('div',{class:'marketing-footer-line'});
    STEM_UI.appendMarketingLine(line,profile);
    footer.append(line);
  }
  footer.append(el('div',{class:'footer-copyright'},'© כל הזכויות שמורות לתעשיידע – תעשייה למען חינוך מתקדם (ע״ר)'));
  fragment.append(footer);
  if(!isCurrent())return;
  document.getElementById('printRoot').replaceChildren(fragment);
  window.print();
}
async function reloadScience(){scienceData=await A.scienceAdmin();if(!Array.isArray(scienceData?.tracks))throw Error('תשובת מדע וטכנולוגיה לא תקינה')}
async function scienceAction(fn,success,rerender=true){if(busy)return false;setBusy(true);try{await fn();await reloadScience();notice=success;if(rerender)render();flash(success);return true}catch(e){flash(e.message,true);return false}finally{setBusy(false)}}
function sciRows(entity){return scienceData?.[entity]||[]}
function sciTrackName(id){return sciRows('tracks').find(t=>t.id===id)?.title||id||'—'}
function sciItemName(id){return sciRows('items').find(i=>i.id===id)?.display_title||id||'—'}
function sciWorkshopName(id){const w=byId('workshops',id);return w?workshopLabel(w):id}
function renderScience(){
  panel.append(heading('קטלוג מדע וטכנולוגיה','ניהול Facade של מסלולים, פריטים, שיוכי השלמה, תצוגה מקדימה והפקה לשיתוף.'));
  const tabs=[['tracks','תכולת מסלולים'],['items','פריטים'],['links','שיוכי השלמה'],['preview','תצוגה מקדימה']];
  panel.append(el('div',{class:'admin-detail-tabs'},tabs.map(([k,l])=>btn(l,()=>{scienceTab=k;scienceItemId=null;search='';notice='';render()},'',{'aria-pressed':String(k===scienceTab)}))));
  const body=el('div',{class:'science-admin-body'},el('p',{class:'intro'},'טוען נתוני מדע וטכנולוגיה…'));
  panel.append(body);
  const paint=()=>{
    if(!body.isConnected)return;
    body.replaceChildren();
    if(scienceTab==='tracks')renderScienceTracks(body);
    else if(scienceTab==='items')renderScienceItems(body);
    else if(scienceTab==='links')renderScienceLinks(body);
    else if(scienceTab==='preview')renderSciencePreview(body);
  };
  (scienceData?Promise.resolve():reloadScience()).then(paint).catch(e=>{if(body.isConnected)body.replaceChildren(el('p',{class:'feedback error'},e.message),btn('ניסיון נוסף',()=>render()))});
}
function editScienceTrack(initial,existing=true){
  const r={...initial};
  const d=dialog((existing?'עריכת מסלול: ':'מסלול חדש: ')+(r.title||r.id||''));
  const form=el('form'),grid=el('div',{class:'editor-grid'}),controls=new Map();
  const fields=[f('id','מזהה מסלול','text',{required:true,immutable:true}),f('title','כותרת','text',{required:true}),f('subtitle','כותרת משנה'),f('description','תיאור','textarea'),f('image_path','נתיב תמונה'),f('sort_order','סדר תצוגה','number',{min:0}),f('status','סטטוס','select',{options:statuses,required:true})];
  for(const field of fields){const input=inputFor(field,r[field.name],existing);controls.set(field.name,{input,field});grid.append(el('label',{class:'form-label'+(field.type==='textarea'?' wide-field':'')},field.label,input))}
  const fb=el('p',{class:'feedback','aria-live':'polite'});
  const submit=el('button',{type:'submit',class:'btn btn-primary'},'שמירה');
  form.append(grid,el('div',{class:'editor-actions'},btn('ביטול',()=>d.close()),submit),fb);
  form.addEventListener('submit',async e=>{
    e.preventDefault();submit.disabled=true;fb.textContent='שומר…';fb.classList.remove('error');
    try{
      const next={...r};
      for(const [k,{input,field}] of controls){if(input.disabled)continue;next[k]=field.type==='number'?(input.value===''?null:Number(input.value)):(input.value.trim()||null)}
      await A.scienceSave('tracks',next);await reloadScience();notice='המסלול נשמר';d.close();render();
    }catch(err){fb.textContent=err.message;fb.classList.add('error')}finally{submit.disabled=false}
  });
  d.append(form);d.showModal();document.body.classList.add('no-scroll');
}
function renderScienceTracks(body){
  const list=sortRows(sciRows('tracks'));
  body.append(
    el('p',{class:'intro'},'עריכת כותרת, תיאור, תמונה, סטטוס וסדר תצוגה של מסלולי הקטלוג.'),
    toolbar(btn('רענון',()=>scienceAction(async()=>{},'עודכן'),'btn')),
    list.length?table(['מזהה','כותרת','כותרת משנה','סטטוס','סדר','פעולה'],list,t=>[
      t.id,t.title||'—',t.subtitle||'—',stateLabel(t.status),t.sort_order??'—',
      btn('עריכה',()=>editScienceTrack(t))
    ]):empty('אין מסלולים')
  );
}
function editScienceItem(initial){
  const r={...initial};
  const mkt=typeof r.marketing==='object'&&r.marketing&&!Array.isArray(r.marketing)?{...r.marketing}:{};
  const d=dialog('עריכת פריט: '+(r.display_title||r.id));
  const form=el('form'),grid=el('div',{class:'editor-grid'}),controls=new Map();
  const trackOpts=sortRows(sciRows('tracks')).map(t=>[t.id,t.title||t.id]);
  const parentOpts=sciRows('items').filter(i=>i.item_type==='age_section').map(i=>[i.id,i.display_title+' ('+i.id+')']);
  const fields=[
    f('id','מזהה','text',{immutable:true,required:true}),
    f('track_id','מסלול','select',{options:trackOpts,required:true}),
    f('item_type','סוג','select',{options:SCIENCE_ITEM_TYPES,required:true}),
    f('parent_id','שכבת־אב','select',{options:parentOpts}),
    f('display_title','כותרת תצוגה','text',{required:true}),
    f('display_subtitle','כותרת משנה'),
    f('description','תיאור','textarea'),
    f('age_label','תווית גיל'),
    f('meetings','מפגשים','number',{min:0}),
    f('hours','שעות','number',{min:0,step:'0.5'}),
    f('meeting_minutes','דקות למפגש','number',{min:0}),
    f('core_meetings','מפגשי ליבה','number',{min:0}),
    f('supplement_meetings','מפגשי השלמה','number',{min:0}),
    f('sort_order','סדר תצוגה','number',{min:0}),
    f('status','סטטוס','select',{options:statuses,required:true})
  ];
  for(const field of fields){const input=inputFor(field,r[field.name],true);controls.set(field.name,{input,field});grid.append(el('label',{class:'form-label'+(field.type==='textarea'?' wide-field':'')},field.label,input))}
  grid.append(el('div',{class:'notice wide-field'},el('strong',{},'מקור (לקריאה בלבד)'),el('p',{},'סוג מקור: '+(r.source_kind||'—')+' · מזהה מקור: '+(r.source_id||'—'))));
  const mktFields=[['tagline','שורת שיווק'],['highlight','הדגשה'],['note','הערת שיווק']];
  const mktControls=new Map();
  for(const [key,label] of mktFields){const input=el('input',{type:'text',value:mkt[key]!=null?String(mkt[key]):'',autocomplete:'off'});mktControls.set(key,input);grid.append(el('label',{class:'form-label'},label,input))}
  const fb=el('p',{class:'feedback','aria-live':'polite'});
  const submit=el('button',{type:'submit',class:'btn btn-primary'},'שמירה');
  form.append(grid,el('div',{class:'editor-actions'},btn('ביטול',()=>d.close()),submit),fb);
  form.addEventListener('submit',async e=>{
    e.preventDefault();submit.disabled=true;fb.textContent='שומר…';fb.classList.remove('error');
    try{
      const next={...r};
      for(const [k,{input,field}] of controls){if(input.disabled)continue;next[k]=field.type==='number'?(input.value===''?null:Number(input.value)):(input.value.trim()||null)}
      const marketing={...mkt};
      for(const [key,input] of mktControls){const v=input.value.trim();if(v)marketing[key]=v;else delete marketing[key]}
      next.marketing=marketing;
      next.source_kind=r.source_kind;next.source_id=r.source_id;next.meta=r.meta||{};
      await A.scienceSave('items',next);await reloadScience();notice='הפריט נשמר';d.close();render();
    }catch(err){fb.textContent=err.message;fb.classList.add('error')}finally{submit.disabled=false}
  });
  d.append(form);d.showModal();document.body.classList.add('no-scroll');
}
function renderScienceItems(body){
  const tracks=sortRows(sciRows('tracks'));
  const trackSelect=el('select',{class:'filter-select','aria-label':'סינון לפי מסלול'},el('option',{value:''},'כל המסלולים'),...tracks.map(t=>el('option',{value:t.id},t.title||t.id)));
  trackSelect.value=scienceTrackFilter;
  const listRoot=el('div');
  function draw(){
    const list=sortRows(sciRows('items')).filter(i=>(!scienceTrackFilter||i.track_id===scienceTrackFilter)&&matches(search,[i.id,i.display_title,i.item_type,i.status,sciTrackName(i.track_id)]));
    listRoot.replaceChildren(list.length?table(['מזהה','סוג','כותרת','מסלול','מפגשים','סטטוס','פעולות'],list,i=>{
      const actions=el('div',{class:'admin-toolbar'},
        btn('עריכה',()=>editScienceItem(i)),
        btn(i.status==='published'?'הסתרה':'פרסום',()=>scienceAction(()=>A.scienceSetStatus(i.id,i.status==='published'?'draft':'published'),i.status==='published'?'הפריט הוסתר (טיוטה)':'הפריט פורסם'),'btn')
      );
      return [i.id,scienceTypeLabel(i.item_type),i.display_title,sciTrackName(i.track_id),i.meetings??'—',stateLabel(i.status),actions];
    }):empty('אין פריטים בסינון זה'));
  }
  trackSelect.onchange=()=>{scienceTrackFilter=trackSelect.value;draw()};
  body.append(
    el('p',{class:'intro'},'סינון לפי מסלול, עריכת שדות תצוגה ומפגשים, ופרסום/הסתרה.'),
    toolbar(searchField(search,v=>{search=v;draw()},'חיפוש פריט…'),trackSelect,btn('רענון',()=>scienceAction(async()=>{},'עודכן'))),
    listRoot
  );
  draw();
}
function editScienceLink(initial,existing=false){
  const r={linked_kind:'workshop',...initial};
  const d=dialog(existing?'עריכת שיוך השלמה':'הוספת שיוך השלמה');
  const form=el('form'),grid=el('div',{class:'editor-grid'});
  const courseOpts=sciRows('items').filter(i=>i.item_type==='course').map(i=>[i.id,i.display_title+' ('+i.id+')']);
  const wkOpts=sort('workshops').map(w=>[w.id,workshopLabel(w)]);
  const fields=[
    f('item_id','קורס','select',{options:courseOpts,required:true,immutable:existing}),
    f('linked_id','סדנת השלמה','select',{options:wkOpts,required:true,immutable:existing}),
    f('link_role','תפקיד שיוך','select',{options:SCIENCE_LINK_ROLES,required:true,immutable:existing}),
    f('sort_order','סדר','number',{min:0}),
    f('sequence_note','הערת רצף','textarea')
  ];
  const controls=new Map();
  for(const field of fields){const input=inputFor(field,r[field.name],existing);controls.set(field.name,{input,field});grid.append(el('label',{class:'form-label'+(field.type==='textarea'?' wide-field':'')},field.label,input))}
  const fb=el('p',{class:'feedback','aria-live':'polite'});
  const submit=el('button',{type:'submit',class:'btn btn-primary'},'שמירה');
  form.append(grid,el('div',{class:'editor-actions'},btn('ביטול',()=>d.close()),submit),fb);
  form.addEventListener('submit',async e=>{
    e.preventDefault();submit.disabled=true;fb.textContent='שומר…';fb.classList.remove('error');
    try{
      const next={linked_kind:'workshop',...r};
      for(const [k,{input,field}] of controls){if(input.disabled)continue;next[k]=field.type==='number'?(input.value===''?null:Number(input.value)):(input.value.trim()||null)}
      await A.scienceSave('item_links',next);await reloadScience();notice='השיוך נשמר';d.close();render();
    }catch(err){fb.textContent=err.message;fb.classList.add('error')}finally{submit.disabled=false}
  });
  d.append(form);d.showModal();document.body.classList.add('no-scroll');
}
function renderScienceLinks(body){
  const links=sciRows('item_links').filter(l=>!scienceItemId||l.item_id===scienceItemId);
  const courseFilter=el('select',{class:'filter-select','aria-label':'סינון לפי קורס'},el('option',{value:''},'כל הקורסים'),...sciRows('items').filter(i=>i.item_type==='course').map(i=>el('option',{value:i.id},i.display_title)));
  courseFilter.value=scienceItemId||'';
  courseFilter.onchange=()=>{scienceItemId=courseFilter.value||null;render()};
  body.append(
    el('p',{class:'intro'},'שיוכי סדנאות השלמה לפריטי קורס (item_links) — הוספה והסרה.'),
    toolbar(courseFilter,btn('＋ שיוך חדש',()=>editScienceLink({item_id:scienceItemId||'',linked_id:'',link_role:'supplement',sort_order:1,sequence_note:null}),'btn btn-primary'),btn('רענון',()=>scienceAction(async()=>{},'עודכן'))),
    links.length?table(['קורס','סדנה','תפקיד','סדר','הערה','פעולות'],links,l=>{
      const actions=el('div',{class:'admin-toolbar'},
        btn('עריכה',()=>editScienceLink(l,true)),
        btn('הסרה',async()=>{if(!confirm('להסיר את שיוך ההשלמה?'))return;await scienceAction(()=>A.scienceDeleteLink(l),'השיוך הוסר')},'btn')
      );
      return [sciItemName(l.item_id),sciWorkshopName(l.linked_id),l.link_role,l.sort_order??'—',(l.sequence_note||'').slice(0,80),actions];
    }):empty('אין שיוכי השלמה')
  );
}
function renderSciencePreview(body){
  body.append(
    el('h2',{},'תצוגה מקדימה'),
    el('p',{class:'intro'},'תצוגת ניהול כולל טיוטות. התצוגה הציבורית מציגה פריטים מפורסמים בלבד.'),
    toolbar(
      el('a',{class:'btn',href:'/stem/?preview=1',target:'_blank',rel:'noopener'},'פתיחת /stem/?preview=1 ↗'),
      el('a',{class:'btn',href:'/stem/',target:'_blank',rel:'noopener'},'קטלוג ציבורי ↗'),
      btn('רענון נתוני אדמין',()=>scienceAction(async()=>{},'עודכן'),'btn btn-primary')
    ),
    el('div',{class:'preview-banner'},'טיוטות מוצגות כאן בלבד · לקוחות רואים רק פריטים מפורסמים.')
  );
  const list=sortRows(sciRows('items'));
  const byTrack=new Map();
  for(const t of sortRows(sciRows('tracks')))byTrack.set(t.id,{track:t,items:[]});
  for(const i of list){if(!byTrack.has(i.track_id))byTrack.set(i.track_id,{track:{id:i.track_id,title:i.track_id},items:[]});byTrack.get(i.track_id).items.push(i)}
  for(const {track,items} of byTrack.values()){
    body.append(el('h2',{},track.title||track.id),items.length?table(['סטטוס','סוג','כותרת','גיל','מפגשים'],items,i=>[stateLabel(i.status),scienceTypeLabel(i.item_type),i.display_title,i.age_label||'—',i.meetings??'—']):empty('אין פריטים במסלול'));
  }
}
logout.addEventListener('click',async()=>{await A.logout();data=null;scienceData=null;root.classList.remove('loading');document.body.classList.remove('preview-fullscreen');loginScreen()});(async()=>{if(A.dashboardMode){try{await reload();app();return}catch{}}loginScreen()})();
})();
