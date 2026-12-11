// Runs inside the isolated document for one unlocked backup. No manager or persistent storage is used.
const $ = id => document.getElementById(id);
const storage = new Map();
function GM_getValue(key, fallback) { return storage.has(key) ? structuredClone(storage.get(key)) : fallback; }
function GM_setValue(key, value) { storage.set(key, structuredClone(value)); }
function GM_registerMenuCommand() {}

let snapshot, books, port, playground, selected = 0, route = 'dashboard', term = '';
let summaryView = 'card', detailView = 'card', missingOnly = false;
const compact = matchMedia('(max-width: 760px)');
const size = 100;

function node(tag, text, cls) {
  const element = document.createElement(tag);
  if (text !== undefined && text !== null) element.textContent = text;
  if (cls) element.className = cls;
  return element;
}
function action(text, run, cls = 'control') {
  const control = node('button', text, cls);
  control.type = 'button'; control.addEventListener('click', run);
  return control;
}
function select(label, items, current, change) {
  const input = node('select', null, 'control');
  input.setAttribute('aria-label', label);
  for (const [value,text] of items) input.add(new Option(text, value));
  input.value = current;
  input.onchange = () => change(input.value);
  return input;
}
function labeled(text, control) {
  const label = node('label', text + ' '); label.append(control); return label;
}
function widget(title, id) {
  const panel = node('section', null, 'widget-wrapper');
  if (id) panel.id = id;
  const head = node('div', null, 'CatHeader'), heading = node('h2', title, 'widget-title'), body = node('div', null, 'widget-body');
  head.append(heading); panel.append(head,body); return {panel,body};
}
function setRail(open) {
  document.body.classList.toggle('rail-closed', !open);
  $('menu-toggle').setAttribute('aria-expanded', String(open));
}
function titleOf(book) {
  return book.title.replace(/^\s*(?:P(?:eriod)?[-. ]*)?\d{1,2}[a-z]?\s*[-–]\s*/i,'')
    .replace(/\s*[-–]\s*(?:Fall|Spring|Summer|Year|Semester|Quarter)\b.*$/i,'').trim() || book.title;
}
function periodOf(book) {
  return book.title.match(/^\s*(?:P(?:eriod)?[-. ]*)?(\d{1,2}[a-z]?)\s*[-–]/i)?.[1] || '';
}
function termOf(book) {
  return book.title.match(/[-–]\s*((?:Fall|Spring|Summer|Year|Semester|Quarter)\b.*)$/i)?.[1] || book.term;
}
// Use per-snapshot numbers for Playground's DOM adapter. School and student IDs are never needed.
function bookLink(index) { return 'ap-offline:/student/Widgets/ClassSummary/RedirectToGradebook?GradebookNumber=' + (index+1) + '&Term=T&SC=0'; }
function posted(book) {
  const total = book.totals?.find(r => /^totals?$/i.test(r.name));
  let value = total?.grade || book.dashboardGrade || '', mark = total?.mark || book.dashboardMark || '';
  if (mark && value.startsWith(mark + ' ')) value = value.slice(mark.length).trim();
  return {value,mark};
}
function classCard(book, index) {
  const available = index < snapshot.courses.length;
  const card = node('article', null, available ? 'Card course' : 'Card course summary-only');
  // Aeries exposes names as links, including when only a summary is available.
  const title = node('a', titleOf(book), 'TextHeading');
  title.href = '#gradebook-' + (index+1); title.dataset.offlineBook = bookLink(index);
  title.onclick = event => { event.preventDefault(); go('details', index); };
  const period = periodOf(book), position = node('div', period ? 'Period ' + period : termOf(book), 'Period');
  if (period) position.dataset.period = period;
  const side = node('div', null, 'RightSide'), value = node('div', null, 'Grade');
  const result = posted(book);
  value.append(document.createTextNode(result.mark), node('span', result.value || (result.mark ? '' : '—')));
  side.append(value);
  const info = available ? [period ? termOf(book) : '', book.assignments.length + (book.assignments.length === 1 ? ' assignment' : ' assignments')].filter(Boolean).join(' · ') : 'Assignment details unavailable';
  card.append(title,position,node('span',info,'course-info'),side);
  return card;
}
function tableWith(headers) {
  const table = node('table', null, 'data-table'), head = table.createTHead().insertRow();
  for (const header of headers) {const th=node('th', header); th.scope='col'; head.append(th);}
  return table;
}
function summary() {
  const controls = $('view-controls');
  const terms = new Map(books.map(book => [book.term,termOf(book)]));
  if (terms.size > 1) controls.append(labeled('Term', select('Term', [['','All terms'],...terms], term, value => {term=value; render();})));
  if (route === 'summary') controls.append(select('Gradebook view', [['card','Card View'],['table','Table View']], summaryView, value => {summaryView=value; render();}));
  const {panel,body} = widget(route === 'summary' ? 'Gradebook' : 'Class Summary', 'divClass');
  if(route==='dashboard'){
    const container=node('div',null,'classSummaryContainer widget-class-summary widget-container');
    container.append(panel);$('screen').append(container);
    const toggle=action('▾',()=>{
      body.hidden=!body.hidden;toggle.textContent=body.hidden?'▸':'▾';
      toggle.setAttribute('aria-expanded',String(!body.hidden));playground.scan();
    },'section-toggle');
    toggle.setAttribute('aria-label','Expand or collapse Class Summary');toggle.setAttribute('aria-expanded','true');
    toggle.setAttribute('aria-controls','courses');panel.querySelector('.CatHeader').append(toggle);
  }else $('screen').append(panel);
  const matches = books.map((book,index)=>({book,index})).filter(item=>!term || item.book.term===term);
  if (route === 'dashboard' || summaryView === 'card') {
    body.classList.add('classesSection'); body.id='courses';
    for (const {book,index} of matches) body.append(classCard(book,index));
  } else {
    body.classList.add('table-scroll');
    const table=tableWith(['Details','Name','Term','Per','Percentage / Avg','Current Mark']), rows=table.createTBody();
    for (const {book,index} of matches) {
      const row=rows.insertRow(), result=posted(book);
      row.insertCell().append(action('Details',()=>go('details',index),'row-link'));
      for (const value of [titleOf(book),termOf(book),periodOf(book),result.value,result.mark]) row.insertCell().textContent=value || '—';
    }
    body.append(table);
  }
}
function totals(book) {
  const {panel,body}=widget('Totals','totals');
  body.classList.add('table-scroll');
  if (!book.totals.length) {body.append(node('p','Aeries supplied no category totals.'));return panel;}
  const table=tableWith(['Category','% of Grade','Points Earned','Points Possible','Percentage / Avg','Mark']), tbody=table.createTBody();
  book.totals.forEach((item,i)=>{
    const tr=tbody.insertRow(); tr.id='offline_DataSummary_'+i+'_trSummary';
    if (/^totals?$/i.test(item.name)) tr.className='full-total';
    for (const [key,id] of [['name','tdDESC'],['weight','tdPctOfGrade'],['earned','tdPTS'],['possible','tdMX'],['grade','tdPCT'],['mark','tdMK']]) {
      const cell=tr.insertCell();cell.id='sum'+i+'_'+id;cell.textContent=item[key];
    }
  });
  body.append(table); return panel;
}
function assignmentRows(body, item, index) {
  const id='assignment_'+index, row=body.insertRow();row.className='assignment-info TableView';
  for (const [key,suffix] of [['number',''],['name',''],['category',''],['assigned',''],['due',''],['score','tdScore'],['complete','tdComplete'],['grade','tdPerc'],['graded','']]) {
    const cell=row.insertCell();cell.textContent=item[key];if(suffix)cell.id=id+'_'+suffix;
  }
  const cardRow=body.insertRow();cardRow.className='CardView';
  const cell=cardRow.insertCell();cell.colSpan=9;
  const card=node('div',null,'Card'), left=node('div',null,'LeftSide'), right=node('div',null,'RightSide');
  const title=node('div',[item.number,item.name].filter(Boolean).join(' - '),'TextHeading');
  const facts=node('div',null,'facts');
  for (const [label,value] of [['Date Assigned',item.assigned],['Due Date',item.due],['Grading Complete',item.graded]]) {
    if(value)facts.append(node('span',label+': '+value));
  }
  left.append(title,node('div',item.category,'card-category'),facts);
  const score=node('div');score.id=id+'_scoreData';score.append(node('span','Score '),node('span',item.score,'ScoreCard'));
  const pct=node('span',item.grade);pct.id=id+'_spTransfer';
  right.append(score);
  if(item.complete){const raw=node('div');raw.append(node('span','Complete: '),node('span',item.complete));right.append(raw);}
  right.append(pct);card.append(left,right);cell.append(card);
  return [row,cardRow];
}
function assignments(book) {
  const {panel,body}=widget('Assignments','assignment-panel');
  panel.dataset.view=detailView;body.id='assignments';
  const table=tableWith(['#','Assignment','Category','Date Assigned','Due Date','Score','Complete','Percentage','Grading Complete']);
  table.classList.add('GradebookDetailsTable');table.tHead.classList.add('TableView');
  const tbody=table.createTBody(), paged=[];
  book.assignments.forEach((item,i)=>{
    if (!missingOnly || /\bmissing\b/i.test(item.score)) paged.push(assignmentRows(tbody,item,i));
  });
  const wrap=node('div',null,'table-scroll');
  wrap.append(table);body.append(wrap);
  if (!paged.length) body.append(node('p',missingOnly?'No assignments are marked missing.':'No assignments were listed.','empty'));
  if (paged.length>size) {
    const pager=node('div',null,'pager');
    let offset=0;
    const previous=action('Previous',()=>{offset-=size;page();}), next=action('Next',()=>{offset+=size;page();}), count=node('span');
    function page(){
      paged.forEach((rows,i)=>rows.forEach(row=>{row.hidden=i<offset || i>=offset+size;}));
      count.textContent=(offset+1)+'–'+Math.min(offset+size,paged.length)+' of '+paged.length;
      previous.disabled=offset===0;next.disabled=offset+size>=paged.length;
    }
    pager.append(previous,count,next);body.append(pager);page();
  }
  return panel;
}
function details() {
  const book=books[selected], screen=$('screen'), bar=node('div',null,'controls details-bar');
  const picker=select('Gradebook',books.map((b,i)=>[(i+1)+'_T_0_0',b.title]),(selected+1)+'_T_0_0',
    value=>go('details',Number(value.split('_')[0])-1));
  picker.id='offline_dlGN';
  [...picker.options].forEach((option,i)=>{option.dataset.offlineBook=bookLink(i);});
  const prev=action('‹',()=>go('details',selected-1),'direction'), next=action('›',()=>go('details',selected+1),'direction');
  prev.setAttribute('aria-label','Previous gradebook');next.setAttribute('aria-label','Next gradebook');
  prev.disabled=selected===0;next.disabled=selected===books.length-1;
  bar.append(labeled('Gradebook',picker),prev,next);screen.append(bar);
  if (!book.assignments) {
    const {panel,body}=widget(titleOf(book));
    body.append(node('p','Assignment details unavailable. Posted grade: '+Object.values(posted(book)).filter(Boolean).join(' · ')));
    screen.append(panel);return;
  }
  const mode=select('Assignment view',[['card','Card View'],['table','Table View']],detailView,value=>{
    detailView=value;$('assignment-panel').dataset.view=value;playground.scan();
  });
  const filter=node('input');filter.type='checkbox';filter.checked=missingOnly;filter.id='offline_chkMissingAssignmentOnly';
  filter.onchange=()=>{missingOnly=filter.checked;render();};
  const check=node('label');check.append(filter,document.createTextNode(' Show only missing assignments'));
  const options=node('div',null,'controls detail-options');
  const jump=action('Totals',()=>{$('totals').scrollIntoView();$('totals').querySelector('h2').focus({preventScroll:true});},'row-link');
  options.append(node('span',book.assignments.length+(book.assignments.length===1?' assignment':' assignments')),check,jump);
  $('view-controls').append(mode);
  screen.append(options,assignments(book));
  if(typeof book.legend==='string' && book.legend){const legend=node('p',book.legend);legend.id='offline_lblMinMaxLegend';screen.append(legend);}
  const summary=totals(book);summary.querySelector('h2').tabIndex=-1;screen.append(summary);
}
function render() {
  $('screen').replaceChildren();$('view-controls').replaceChildren();
  $('page-title').textContent={dashboard:'Student Dashboard',summary:'Gradebook',details:'Gradebook Details'}[route];
  for (const button of document.querySelectorAll('[data-route]')) {
    if (button.dataset.route===route) button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  }
  if (route==='details') details();else summary();
  playground?.scan();
}
function go(next, index=selected) {
  if(!Number.isInteger(index) || !books[index]) return;
  if(index!==selected || route!==next) missingOnly=false;
  route=next;selected=index;
  if (compact.matches) setRail(false);
  render();$('page-title').focus();window.scrollTo(0,0);
}
function applyPalette(palette) {
  for (const key of ['top','topText','rail','railText','page','heading','headingText','surface']){
    const value=palette?.[key];
    if(typeof value==='string' && /^rgb\(\d{1,3},\s*\d{1,3},\s*\d{1,3}\)$/.test(value))document.documentElement.style.setProperty('--'+key,value);
  }
  for(const [key,low,high] of [['railWidth',130,330],['topHeight',36,88],['baseSize',11,20],['titleSize',12,32],['cardRadius',0,20],['cardPadX',0,32],['cardPadY',0,32]]){
    const value=palette?.[key];
    if(Number.isFinite(value) && value>=low && value<=high)document.documentElement.style.setProperty('--'+key,value+'px');
  }
  const font=palette?.font;
  if(typeof font==='string' && /^(Segoe UI|Open Sans|Roboto|Arial|Helvetica|Tahoma|Verdana|Inter)$/i.test(font))document.documentElement.style.setProperty('--portalFont','"'+font+'"');
  if(Number.isInteger(palette?.cardColumns) && palette.cardColumns>=1 && palette.cardColumns<=4){
    document.documentElement.style.setProperty('--cardColumns',String(palette.cardColumns));document.body.classList.add('saved-card-layout');
  }
}
function start(data) {
  snapshot=data;books=[...data.courses,...data.unavailable];
  term=books.some(book=>book.term===data.selectedTerm)?data.selectedTerm:'';
  applyPalette(data.palette);
  $('stamp').textContent='Saved '+new Date(data.saved).toLocaleString()+' · Changes clear on lock';
  if(data.unavailable.length){$('missing').hidden=false;$('missing').textContent='Partial backup. Assignment details unavailable: '+data.unavailable.map(b=>b.title).join(', ')+'.';}
  $('menu-toggle').onclick=()=>setRail(document.body.classList.contains('rail-closed'));
  $('grades-nav').onclick=()=>{$('grade-links').hidden=!$('grade-links').hidden;$('grades-nav').setAttribute('aria-expanded',String(!$('grade-links').hidden));};
  $('lock').onclick=()=>port.postMessage('lock');
  $('settings').onclick=()=>{if(compact.matches)setRail(false);playground.openPanel('settings');};
  for(const button of document.querySelectorAll('[data-route]'))button.onclick=()=>go(button.dataset.route);
  compact.addEventListener('change',()=>setRail(!compact.matches));setRail(!compact.matches);
  let lastActivity=0;
  for(const event of ['keydown','pointerdown','wheel','touchstart'])document.addEventListener(event,()=>{
    if(Date.now()-lastActivity>350){port.postMessage('activity');lastActivity=Date.now();}
  },{passive:true,capture:true});
  render();
  playground=startPlayground({settings:data.appearance && typeof data.appearance==='object'?data.appearance:{},courseAppearance(key){
    const id=key.match(/[?&]gradebooknumber=(\d+)/)?.[1];return id?books[Number(id)-1]?.appearance:undefined;
  }});
  port.postMessage('shown');
}
window.addEventListener('message',function receive(event){
  if(event.source!==parent || event.data!=='offline-gradebook-port' || event.ports.length!==1 || port)return;
  window.removeEventListener('message',receive);port=event.ports[0];
  port.onmessage=({data})=>{port.onmessage=null;try{start(data);}catch(error){console.error('Offline gradebook could not start:',error.name);port.postMessage('error');}};
});
