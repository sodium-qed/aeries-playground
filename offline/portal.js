// Runs inside the isolated document for one unlocked backup. No manager or persistent storage is used.
const $ = id => document.getElementById(id);
const storage = new Map();
function GM_getValue(key, fallback) { return storage.has(key) ? structuredClone(storage.get(key)) : fallback; }
function GM_setValue(key, value) { storage.set(key, structuredClone(value)); }
function GM_registerMenuCommand() {}

let snapshot, books, port, playground, selected = 0, route = 'dashboard', term = '';
let summaryView = 'card', detailView = 'card', missingOnly = false, currentClasses = false;
const isCurrent = book => Number.isInteger(book.card?.order);
const compact = matchMedia('(max-width: 767px)');
const collapsed = new Map();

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
function setRail(open) {
  document.body.classList.toggle('rail-closed', !open);
  $('menu-toggle').setAttribute('aria-expanded', String(open));
}
function titleOf(book) {
  return book.card?.course || book.title.replace(/^\s*(?:P(?:eriod)?[-. ]*)?\d{1,2}[a-z]?\s*[-–]\s*/i,'')
    .replace(/\s*[-–]\s*(?:Fall|Spring|Summer|Year|Semester|Quarter)\b.*$/i,'').trim() || book.title;
}
function periodOf(book) {
  return book.card?.period || book.title.match(/^\s*(?:P(?:eriod)?[-. ]*)?(\d{1,2}[a-z]?)\s*[-–]/i)?.[1] || '';
}
function termOf(book) {
  return book.title.match(/[-–]\s*((?:Fall|Spring|Summer|Year|Semester|Quarter)\b.*)$/i)?.[1] || book.term;
}
// Use per-snapshot numbers for Playground's DOM adapter. School and student IDs are never needed.
function bookLink(index) { return 'ap-offline:/student/Widgets/ClassSummary/RedirectToGradebook?GradebookNumber=' + (index+1) + '&Term=T&SC=0'; }
function icon(name) {
  const paths = {
    menu:'M3 5h18M3 12h18M3 19h18', arrow:'M9 5l7 7-7 7', back:'M15 5l-7 7 7 7',
    clock:'M12 7v5H8M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 15v2',
    student:'M8 8a4 4 0 1 0 8 0 4 4 0 1 0-8 0 M4 21v-1a8 6 0 0 1 16 0v1',
    search:'M17 17l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
    bell:'M3 17h18c-5-3 1-13-9-13S8 14 3 17zm6 3q3 3 6 0M12 2v2',
    settings:'M4 6h6m5 0h5M4 12h10m5 0h1M4 18h2m5 0h9M10 4h4v4h-4zM14 10h4v4h-4zM6 16h4v4H6z',
    home:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    mail:'M2 5h20v14H2zM2 6l10 8 10-8',
    attendance:'M3 5h18v16H3zM3 9h18M8 3v4m8-4v4M7 14l3 3 6-5',
    grades:'M3 9l9-5 9 5-9 5zM6 12v5q6 4 12 0v-5M21 10v6',
    classes:'M3 4q6-1 9 2 3-3 9-2v15q-5-2-9 1-4-3-9-1zM12 6v14',
    tests:'M4 21V10h3v11zM11 21V3h3v18zM18 21v-7h3v7z',
    tools:'M14 3h7v7m0-7L10 14M11 5H4v15h15v-7',
    file:'M5 2h10l4 5v15H5zM14 2v6h5M8 12h8M8 16h8'
  };
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('class','ico'); svg.setAttribute('viewBox','0 0 24 24'); svg.setAttribute('aria-hidden','true');
  const path = document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',paths[name]); svg.append(path); return svg;
}

function posted(book) {
  const total = book.totals?.find(r => /^totals?$/i.test(r.name));
  let value = book.dashboardGrade || total?.grade || '', mark = book.dashboardMark || total?.mark || '';
  if (mark && value.startsWith(mark + ' ')) value = value.slice(mark.length).trim();
  return {value:value.replace(/^\((.*)\)$/,'$1'),mark};
}

function classCard(book, index) {
  const meta = book.card || {};
  const card = node('div', null, 'Card course');
  const period = periodOf(book);
  if (period && meta.showPeriod) {
    const tag=node('div',period,'Period'); tag.title='Period '+period;
    card.classList.add('CardWithPeriod'); card.append(tag);
  }
  const side = node('div',null,'RightSide ac'), result=posted(book);
  const grade = node('div', result.mark, 'Grade');
  if (result.value) grade.append(node('span','('+result.value+')'));
  side.append(node('span','Grade','TextSubHeading'),grade);
  const title = node('a', titleOf(book), 'TextHeading');
  if(index!==null){
    title.href = '#gradebook-' + (index+1); title.dataset.offlineBook = bookLink(index); title.title='Go to Gradebook';
    title.onclick = event => { event.preventDefault(); go('details',index); };
  }else title.title='No gradebook linked';
  card.append(side,title,document.createTextNode(meta.teacher || book.teacher || ''),node('span',meta.room,'room TextSubSection'));
  const footer = node('div',null,'footer TextSubSection');
  if (Number.isInteger(meta.slots) && meta.slots>0 && meta.slots<=7) footer.append(node('div','-'.repeat(meta.slots),'RightSide'));
  footer.append(document.createTextNode('Missing Assignments '),node('span',meta.missing || '—','count'));
  card.append(footer);
  for(const [show,cls,label] of [[meta.website,'VisitWebsite','Website'],[meta.meeting,'JoinMeeting','Meeting']]){
    if(!show) continue;
    const line=node('div',null,cls);
    line.append(node('strong',label+': '),node('span',label==='Website'?'Visit Website':'Join Meeting','resource'));
    line.title='Available in Aeries'; card.append(line);
  }
  if(meta.updated){
    const time=node('div',meta.updated,'ClassLastUpdated');time.prepend(icon('clock'));time.title='Last Updated';card.append(time);
  }
  if(index!==null && !book.assignments){card.classList.add('summary-only');card.append(node('div','Assignment details unavailable','unavailable'));}
  return card;
}

function tableWith(headers) {
  const table = node('table', null, 'data-table'), head = table.createTHead().insertRow();
  for (const header of headers) {const th=node('th', header); th.scope='col'; head.append(th);}
  return table;
}

function classTable(entries, dashboard){
  const table=tableWith(dashboard ? ['Per','Course','Teacher','Room','Gradebook','Missing Assignments','Current Mark','% / Avg','Last Updated'] :
    ['Details','Name','Term','Per','Percentage / Avg','Current Mark']);
  const rows=table.createTBody();
  for(const {book,index} of entries){
    const row=rows.insertRow(), result=posted(book), meta=book.card || {};
    const add = value => {row.insertCell().textContent=value || '';};
    if(dashboard){
      for(const value of [periodOf(book),titleOf(book),meta.teacher || book.teacher,meta.room]) add(value);
      row.insertCell().append(index===null?'':action(titleOf(book),()=>go('details',index),'row-link'));
      for(const value of [meta.missing,result.mark,result.value,meta.updated]) add(value);
    }else{
      row.insertCell().append(action('Details',()=>go('details',index),'row-link'));
      for(const value of [titleOf(book),termOf(book),periodOf(book),result.value,result.mark]) add(value);
    }
  }
  return table;
}

function calendar(body,entries){
  const head=node('div',null,'calendar-head'), field=node('input'), results=node('div');
  field.type='date';field.id='calendar-date';field.setAttribute('aria-label','Calendar date');
  field.value=snapshot.day || snapshot.saved.slice(0,10);
  function showDay(){
    results.replaceChildren();
    for(const {book,index} of entries){
      for(const item of book.assignments || []){
        const [m,d,y]=item.due.split('/');
        if(!y || [y,m.padStart(2,'0'),d.padStart(2,'0')].join('-')!==field.value) continue;
        results.append(action((periodOf(book)?'Pd '+periodOf(book):titleOf(book))+' - Due: '+item.name,
          ()=>showAssignment(index,item),'plain calendar-row'));
      }
    }
    if(!results.childElementCount) results.append(node('p','No saved assignments due on this date.','empty'));
  }
  field.onchange=showDay;head.append(field);body.append(head,results);showDay();
}

// At desktop widths retain the dashboard's measured column positions. If a
// widget grows (or is folded), move only the panels directly below it.
let widgetObserver;
function placeWidgets(grid,layout) {
  if(!window.ResizeObserver || !layout.every(w=>Array.isArray(w.box) && w.box.length===4 &&
      w.box.every(n=>Number.isInteger(n) && n>=0 && n<=20000) && w.box[2]>=160 && w.box[2]<=1600)) return;
  const panels=layout.map(({id,box:[x,y,width,height]})=>({el:$(id),x,y,width,height})).sort((a,b)=>a.y-b.y);
  const right=Math.max(...panels.map(p=>p.x+p.width));
  if(right>1610 || panels.some(p=>!p.el))return;
  const style=(el,key,px)=>{
    const value=px===null?'':px+'px';
    if(el.style[key]!==value)el.style[key]=value;
  };
  function update(){
    if(!grid.isConnected)return;
    const fits=!compact.matches && grid.clientWidth+1>=right;
    grid.classList.toggle('placed',fits);
    let bottom=0;
    for(const [index,p] of panels.entries()){
      style(p.el,'left',fits?p.x:null);style(p.el,'width',fits?p.width:null);
      if(!fits){style(p.el,'top',null);continue;}
      let top=null;
      for(const prev of panels.slice(0,index)){
        if(prev.x+prev.width<=p.x+1 || p.x+p.width<=prev.x+1)continue;
        const gap=Math.min(60,Math.max(0,p.y-prev.y-prev.height));
        top=Math.max(top||0,prev.bottom+gap);
      }
      const y=top??Math.min(60,p.y);
      style(p.el,'top',y);
      p.bottom=y+p.el.offsetHeight;
      bottom=Math.max(bottom,p.bottom);
    }
    style(grid,'height',fits?bottom:null);
  }
  update();
  widgetObserver=new ResizeObserver(update);
  widgetObserver.observe(grid.parentElement);
  for(const panel of panels)widgetObserver.observe(panel.el);
}

function summary() {
  const controls=$('view-controls'), dashboard=route==='dashboard';
  const terms=new Map(books.map(book=>[book.term,termOf(book)]));
  const hasCards=dashboard && snapshot.palette?.widgets?.some(w=>w.id==='iClasses') && books.some(isCurrent);
  const current=hasCards && currentClasses;
  if(terms.size>1 || hasCards && !books.every(isCurrent)){
    const choices=[['','All terms'],...terms];
    if(hasCards)choices.unshift(['@current','Current Terms']);
    controls.append(labeled('Term',select('Term',choices,current?'@current':term,value=>{
      if(dashboard)currentClasses=value==='@current';
      if(value!=='@current')term=value;
      render();
    })));
  }
  if(!dashboard) controls.append(select('Gradebook view',[['card','Card View'],['table','Table View']],summaryView,value=>{summaryView=value;render();}));
  const entries=books.map((book,index)=>({book,index})).filter(({book})=>current?isCurrent(book):!term || book.term===term);
  if(dashboard && (current || !term)){
    for(const book of snapshot.unlinked || [])entries.push({book,index:null});
    entries.sort((a,b)=>(a.book.card?.order??Infinity)-(b.book.card?.order??Infinity));
  }
  const container=node('div',null,'WidgetsHolder FullWidthAutoHeight'), grid=node('div',null,'grid grid-stack');
  container.append(grid);$('screen').append(container);
  const names={iClasses:'Classes',iClassesOld:'Class Summary',iParentCalendar:'Calendar',iAttendance:'Attendance Summary',
    iBackpack:'Backpack',iPortalResources:'Resources',iQuickTestScores:'Test Results',iParentMessages:'Notifications and Messages',
    iReportCardHistory:'Report Card History',summary:'Gradebook'};
  const layout=dashboard?snapshot.palette?.widgets || [{id:'iClasses'}]:[{id:'summary'}];
  for(const {id,collapsed:folded} of layout){
    if(!Object.hasOwn(names,id) || $(id)) continue;
    const section=node('section',null,'item'), content=node('div',null,'item-content'), panel=node('div',null,'widget-wrapper');
    const head=node('div',null,'CatHeader widget-head'), body=node('div',null,'widget-body');
    section.id=id;head.append(node('h2',names[id],'widget-title'));
    if(id==='iClasses' || id==='summary' && summaryView==='card'){
      if(dashboard) content.classList.add('Max900');
      panel.id='divClass';body.classList.add('classesSection');body.id='courses';
      for(const {book,index} of entries) body.append(classCard(book,index));
    }else if(id==='iClassesOld' || id==='summary'){
      if(dashboard)content.classList.add('classSummaryContainer');
      body.classList.add('table-scroll');body.append(classTable(entries,dashboard));
    }else if(id==='iParentCalendar') calendar(body,entries);
    else body.append(node('p','Available in Aeries.'));
    if(dashboard){
      if(!body.id)body.id=id+'Body';
      const toggle=action('',()=>{
        body.hidden=!body.hidden;collapsed.set(id,body.hidden);
        toggle.setAttribute('aria-expanded',String(!body.hidden));playground.scan();
      },'section-toggle');
      body.hidden=collapsed.get(id) ?? !!folded;
      toggle.append(icon('arrow'));toggle.setAttribute('aria-label','Expand or collapse '+names[id]);
      toggle.setAttribute('aria-expanded',String(!body.hidden));toggle.setAttribute('aria-controls',body.id);head.append(toggle);
    }
    panel.append(head,body);content.append(panel);section.append(content);grid.append(section);
  }
  if(dashboard)placeWidgets(grid,layout);
}

function totals(book) {
  const panel=node('section',null,'table-scroll');panel.id='totals';
  const heading=node('h2','Totals','SectionHeader');heading.tabIndex=-1;panel.append(heading);
  if(book.totals.length){
    const table=tableWith(['Category','Perc of\nGrade','Points','Max','Perc','Mark']), tbody=table.createTBody();
    book.totals.forEach((item,i)=>{
      const tr=tbody.insertRow();tr.id='offline_DataSummary_'+i+'_trSummary';
      if(/^totals?$/i.test(item.name)) tr.className='full-total';
      for(const [key,id] of [['name','tdDESC'],['weight','tdPctOfGrade'],['earned','tdPTS'],['possible','tdMX'],['grade','tdPCT'],['mark','tdMK']]){
        const cell=tr.insertCell();cell.id='sum'+i+'_'+id;cell.textContent=item[key];if(key!=='name') cell.className='number';
      }
    });
    panel.append(table);
  }else panel.append(node('p','Aeries supplied no category totals.'));
  if(book.legend){const legend=node('p',book.legend);legend.id='offline_lblMinMaxLegend';panel.append(legend);}
  return panel;
}

function category(item){
  const label=node('div',item.category,'TextSubSectionCategory');
  if(item.kind){label.prepend(icon('file'));label.title=item.kind;}
  return label;
}

function fact(label,text){
  const part=node('div',null,'InlineData');
  part.append(node('span',label+': ','TextSubSection'),document.createTextNode(text || ''));
  return part;
}

function assignmentRows(body,item,index,columns) {
  const id='assignment_'+index, cardRow=body.insertRow();cardRow.className='tinymode FullWidth CardView';
  const cell=cardRow.insertCell();cell.colSpan=columns.length;
  const card=node('div',null,'Card'), side=node('div',null,'RightSide ac');
  const score=node('div',null,'gcc-cell');score.id=id+'_scoreData';
  score.append(node('div',item.cardScore || item.score,'FullWidth ScoreCard'));
  side.append(node('div','Score','TextSubSection'),score);
  if(item.complete){
    const raw=node('div');raw.id=id+'_completeData';
    raw.append(node('div','Complete','TextSubSection'),node('div',item.complete,'FullWidth'));side.append(raw);
  }
  const pct=node('span',item.grade);pct.id=id+'_spTransfer';side.append(pct);
  if(item.missing)score.classList.add('missing-score');
  const graded=/^yes$/i.test(item.graded)?'True':/^no$/i.test(item.graded)?'False':item.graded;
  const dates=node('div',null,'FullWidth');dates.append(fact('Date Completed',item.completed),fact('Due Date',item.due));
  const assigned=node('div',null,'FullWidth');assigned.append(fact('Date Assigned',item.assigned),fact('Due Time',item.dueTime));
  card.append(side,node('div',[item.number,item.name].filter(Boolean).join(' - '),'TextHeading'),category(item),dates,
    fact('Grading Complete',graded),assigned);
  cell.append(card);
  const row=body.insertRow();row.className='assignment-info zebra highlight-row normalmode TableView';
  if(index%2)row.classList.add('alternate');
  for(const [key,,suffix] of columns){
    const td=row.insertCell();if(suffix)td.id=id+'_'+suffix;
    if(key==='number'){
      const extra=node('div',null,'assignment-details'), inner=node('div',null,'assignment-details-inner');
      extra.id=id+'_details';extra.hidden=true;
      for(const [label,text] of [['Date Assigned',item.assigned],['Due Time',item.dueTime]]){
        inner.append(node('span',label+': ','details-title'),document.createTextNode(text || ''),node('br'));
      }
      extra.append(inner);
      const toggle=action('',()=>{extra.hidden=!extra.hidden;toggle.setAttribute('aria-expanded',String(!extra.hidden));},'plain row-toggle');
      toggle.append(icon('arrow'));toggle.setAttribute('aria-label','Assignment details '+item.number);
      toggle.setAttribute('aria-controls',extra.id);toggle.setAttribute('aria-expanded','false');
      td.append(toggle,document.createTextNode(item.number),extra);
    }else if(key==='category')td.append(category(item));
    else if(key)td.textContent=item[key] || '';
    if(key==='score'){td.className='score gcc-cell';if(item.missing)td.classList.add('missing-score');}
    if(['score','complete','grade','due','completed'].includes(key))td.classList.add('number');
  }
  return {row,cardRow,item,index};
}

function assignments(book){
  const wrap=node('div',null,'AllAssignments'), body=node('div',null,'assignments-view table-scroll');body.id='assignments';wrap.append(body);
  const columns=[['number','#'],['name','Description'],['category','Category'],['score','Score','tdScore']];
  if(book.correctColumn!==false)columns.push(['complete','# Correct','tdCorrect']);
  if(book.percentColumn!==false)columns.push(['grade','%','tdPerc']);
  columns.push(['','Comment'],['completed','Date Completed'],['due','Due Date'],['graded','Grading Complete'],['','Documents']);
  const table=tableWith(columns.map(c=>c[1]));table.classList.add('GradebookDetailsTable','ResultsTable');
  const head=table.tHead.rows[0];head.className='SubHeaderRow normalmode TableView';
  const tbody=table.createTBody(), pairs=[];
  book.assignments.forEach((item,i)=>{
    if(!missingOnly || item.missing || /\bmissing\b/i.test(item.score))pairs.push(assignmentRows(tbody,item,i,columns));
  });
  const collator=new Intl.Collator('en',{numeric:true,sensitivity:'base'});
  columns.forEach(([key,label],i)=>{
    const th=head.cells[i];
    if(!key){th.title='Excluded from backups';return;}
    const sort=action(label,()=>{
      const asc=th.getAttribute('aria-sort')!=='ascending';
      for(const cell of head.cells)cell.removeAttribute('aria-sort');
      th.setAttribute('aria-sort',asc?'ascending':'descending');
      function value(item){
        const field=item[key] || '';
        if(key==='due'||key==='completed')return String(Date.parse(field) || 0);
        return field;
      }
      pairs.sort((a,b)=>collator.compare(value(a.item),value(b.item))*(asc?1:-1) || a.index-b.index);
      for(const pair of pairs)tbody.append(pair.cardRow,pair.row);
    },'plain sort');
    th.replaceChildren(sort);
    if(key==='number'){
      const toggle=action('',()=>{
        const expand=toggle.getAttribute('aria-expanded')!=='true';
        for(const button of tbody.querySelectorAll('.row-toggle'))if(button.getAttribute('aria-expanded')!==String(expand))button.click();
        toggle.setAttribute('aria-expanded',String(expand));
      },'plain row-toggle');
      toggle.append(icon('arrow'));toggle.setAttribute('aria-label','Expand all details');toggle.setAttribute('aria-expanded','false');th.prepend(toggle);
    }
  });
  body.append(table);
  if(!pairs.length)body.append(node('p',missingOnly?'No assignments are marked missing.':'No assignments were listed.','empty'));
  return wrap;
}

function details(){
  const book=books[selected], panel=node('section',null,'Max1200 FullWidthAutoHeight'), bar=node('div',null,'CatHeader details-bar');
  panel.id='assignment-panel';panel.dataset.view=detailView;panel.append(bar);$('screen').append(panel);
  const picker=select('Gradebook',books.map((b,i)=>[(i+1)+'_T_0_0',b.title]),(selected+1)+'_T_0_0',
    value=>go('details',Number(value.split('_')[0])-1));
  picker.id='offline_dlGN';picker.classList.add('dlGN','ellipsis');
  [...picker.options].forEach((option,i)=>{option.dataset.offlineBook=bookLink(i);});
  const prev=action('‹',()=>go('details',selected-1),'direction'), next=action('›',()=>go('details',selected+1),'direction');
  prev.setAttribute('aria-label','Previous gradebook');next.setAttribute('aria-label','Next gradebook');
  prev.disabled=selected===0;next.disabled=selected===books.length-1;
  bar.append(picker,prev,next);
  if(!book.assignments){
    panel.append(node('p','Assignment details unavailable. '+Object.values(posted(book)).filter(Boolean).join(' · '),'empty'));return;
  }
  const mode=select('Assignment view',[['card','Card View'],['table','Table View']],detailView,value=>{
    detailView=value;panel.dataset.view=value;playground.scan();
  });
  mode.classList.add('ddlTableCard');
  const actions=node('div',null,'CatHeaderActions');actions.append(mode);bar.append(actions);
  const filter=node('input');filter.type='checkbox';filter.checked=missingOnly;filter.id='offline_chkMissingAssignmentOnly';
  filter.onchange=()=>{missingOnly=filter.checked;render();};
  const check=node('label',null,'labelandoption labelmissingassignmentonly');check.append(filter,document.createTextNode(' Show only missing assignments'));
  const options=node('div',null,'Filters controls'), right=node('div',null,'RightSide');
  const jump=action('Totals',()=>{$('totals').scrollIntoView();$('totals').querySelector('h2').focus({preventScroll:true});},'row-link');
  right.append(check,jump);
  const teacher=node('span',book.teacher || book.card?.teacher,'LeftSide');teacher.id='offline_lblTeacherName';
  options.append(node('span','Options:','label'),teacher,right);
  panel.append(options,assignments(book),totals(book));
}

function render() {
  widgetObserver?.disconnect();widgetObserver=null;
  $('screen').replaceChildren();$('view-controls').replaceChildren(); document.body.dataset.route=route;
  const welcome=snapshot.profile?.welcome || 'Welcome to the Aeries Portal';
  $('page-title').textContent={dashboard:welcome,summary:'Gradebook',details:'Gradebook Details'}[route];
  if(route==='dashboard')$('page-title').setAttribute('aria-label','Student Dashboard');else $('page-title').removeAttribute('aria-label');
  for(const button of document.querySelectorAll('button[data-route]')){
    if(button.dataset.route===route) button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
  }
  if(route==='details')details();else summary();
  playground?.scan();
}

function gradesMenu(open){
  $('nav-main').hidden=open;$('grade-links').hidden=!open;
  $('grades-nav').setAttribute('aria-expanded',String(open));
}

function go(next,index=selected){
  if(!Number.isInteger(index) || !books[index])return;
  if(index!==selected || route!==next)missingOnly=false;
  route=next;selected=index;
  gradesMenu(!compact.matches && next!=='dashboard');
  if(compact.matches)setRail(false);
  closePopups();render();$('page-title').focus();window.scrollTo(0,0);
}

function showAssignment(index,item){
  missingOnly=false;go('details',index);
  const id='assignment_'+books[index].assignments.indexOf(item);
  const row=$(id+(compact.matches || detailView==='card'?'_scoreData':'_tdScore'))?.closest('tr');
  if(row){row.tabIndex=-1;row.focus({preventScroll:true});row.scrollIntoView({block:'center'});}
}

function navigation(){
  function link(label,dest,cls='nav-link'){
    const button=action(label,()=>{if(dest)go(dest);},cls);
    if(dest)button.dataset.route=dest;
    else{button.disabled=true;button.title='Available in Aeries';}
    return button;
  }
  for(const [label,symbol,hasMenu] of [['Dashboard','home'],['Communications','mail'],['Student Info','student',true],
    ['Attendance','attendance',true],['Grades','grades',true],['Classes','classes',true],['Test Scores','tests',true],['Third-Party Services','tools',true]]){
    const button=label==='Grades'?action(label,()=>gradesMenu(true),'nav-link'):link(label,label==='Dashboard'?'dashboard':'');
    button.prepend(icon(symbol));if(hasMenu)button.append(icon('arrow'));
    if(label==='Grades'){button.id='grades-nav';button.setAttribute('aria-controls','grade-links');}
    else button.id='NavMain'+label.replaceAll(' ','');
    $('nav-main').append(button);
  }
  const back=action('Grades',()=>{gradesMenu(false);$('grades-nav').focus();},'nav-link NavBack');
  back.prepend(icon('back'));$('grade-links').append(back);
  for(const [name,dest] of [['Gradebook','summary'],['Gradebook Details','details'],['Report Card History'],['Grades'],
    ['Graduation Status'],['Transcripts'],['Standards Based Progress Dashboard']])$('grade-links').append(link(name,dest,'nav-sub'));
  gradesMenu(false);
  $('menu-toggle').onclick=()=>{gradesMenu(false);setRail(document.body.classList.contains('rail-closed'));};
  $('AeriesTextLogo').onclick=e=>{e.preventDefault();go('dashboard');};
  $('lock').onclick=()=>port.postMessage('lock');
  $('settings').onclick=()=>{if(compact.matches)setRail(false);playground.openPanel('settings');};
  const searchInput=$('AeriesFullPageSearchInput');
  const searchLabel=()=>{searchInput.placeholder=compact.matches?'Search':'Search students, pages, classes';};
  searchLabel();
  compact.addEventListener('change',()=>{searchLabel();gradesMenu(!compact.matches && route!=='dashboard');setRail(!compact.matches);});setRail(!compact.matches);
}

function closePopups(){
  $('SearchResults').hidden=true;$('AeriesFullPageSearchInput').setAttribute('aria-expanded','false');
  $('info-popover').hidden=true;$('AeriesAlert').setAttribute('aria-expanded','false');
}

function search(){
  const input=$('AeriesFullPageSearchInput'), results=$('SearchResults');
  function show(){
    closePopups();results.replaceChildren();
    const q=input.value.trim().toLowerCase();
    function group(heading,items){
      if(!items.length)return;
      results.append(node('div',heading,'SearchTextHeading'));
      for(const [title,run] of items)results.append(action(title,()=>{input.value='';run();},'plain result'));
    }
    const match=text=>text.toLowerCase().includes(q);
    group('Pages',[['Dashboard','dashboard'],['Gradebook','summary'],['Gradebook Details','details']]
      .filter(([name])=>match(name)).map(([name,path])=>[name,()=>go(path)]));
    const classes=[],assignments=[];
    books.forEach((book,index)=>{
      if(match([titleOf(book),book.title,book.teacher,book.card?.teacher,book.card?.room].join(' ')))classes.push([book.title,()=>go('details',index)]);
      if(q)for(const item of book.assignments || []){
        if(assignments.length>=40)break;
        if(match(item.name))assignments.push([item.name+' · '+titleOf(book),()=>showAssignment(index,item)]);
      }
    });
    if(snapshot.profile?.name && match(snapshot.profile.name))group('Students',[[snapshot.profile.name,()=>go('dashboard')]]);
    group('Classes',classes);group('Assignments',assignments);
    if(!results.childElementCount)results.append(node('p','Sorry, no results were found.'));
    results.hidden=false;input.setAttribute('aria-expanded','true');
  }
  input.oninput=show;input.onfocus=show;
  input.onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();results.querySelector('button')?.click();}
    if(e.key==='ArrowDown'){e.preventDefault();results.querySelector('button')?.focus();}
  };
  $('AeriesAlert').onclick=()=>{
    const open=$('info-popover').hidden;closePopups();$('info-popover').hidden=!open;
    $('AeriesAlert').setAttribute('aria-expanded',String(open));
  };
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('#AeriesFullPageSearch,#AeriesAlert,#info-popover'))closePopups();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closePopups();});
}

function applyPalette(palette){
  const style=document.documentElement.style;
  for(const key of ['top','topText','rail','railText','page','heading','headingText','surface','stripe','panel','rule',
    'subtle','caption','cardText','navHeader','welcome','navRule','studentColor','schoolColor','searchBg','searchBorder',
    'searchText','filters','filtersText','tableHeader','columnText','tableText','altRow','detailHeading','subtitle','detailText']){
    const value=palette?.[key];
    if(typeof value==='string' && /^rgb\(\d{1,3},\s*\d{1,3},\s*\d{1,3}\)$/.test(value))style.setProperty('--'+key,value);
  }
  for(const [key,low,high] of [['railWidth',130,330],['topHeight',36,100],['baseSize',11,20],['titleSize',12,32],
    ['cardRadius',0,20],['cardPadX',0,32],['cardPadY',0,32],['cardBottom',0,48],['cardMarginX',2,40],['cardMarginY',2,40],
    ['cardSize',11,22],['gradeSize',15,42],['pctSize',9,22],['widgetSize',14,28],['navSize',11,21],['navHeight',30,74],
    ['cardLine',15,34],['cardTitleLine',16,38],['detailSize',11,22],['detailTitle',13,26],['cardWidth',270,480],
    ['widgetWidth',800,920],['assignmentWidth',420,780],['headerLeft',120,350],['studentSize',11,24],['schoolSize',10,20],
    ['searchHeight',24,60],['searchWidth',140,480],['photoSize',24,72],['topBar',0,12],['navStart',0,50],
    ['navGap',0,50],['headingHeight',24,78],['headingPad',0,38],['pageInset',0,60],['avatarRadius',0,60],
    ['gradeLine',14,40],['pctLine',10,26],['titleGap',0,20],['cardLabel',10,20],['footerPad',0,22],
    ['widgetTop',0,35],['detailPad',0,24],['columnSize',10,20],['tableSize',10,20],['cellX',0,20],['cellY',0,20]]){
    const value=palette?.[key];
    if(Number.isFinite(value) && value>=low && value<=high)style.setProperty('--'+key,value+'px');
  }
  // Preserve the measured wrap at the original desktop size. Let the cards
  // reflow if the backup is opened on a different screen.
  const columns=palette?.cardColumns;
  if(Number.isInteger(columns) && columns>0 && columns<=4 && Number.isFinite(palette?.viewportWidth)){
    const wrap=()=>{
      if(Math.abs(innerWidth-palette.viewportWidth)<32 && innerWidth>=768){
        style.setProperty('--courseWrap','calc('+columns+' * (var(--cardWidth) + 2 * var(--cardMarginX)) + 1px)');
      }else style.removeProperty('--courseWrap');
    };
    wrap();window.addEventListener('resize',wrap);
  }
  const font=palette?.font;
  if(typeof font==='string' && /^(Segoe UI|Open Sans|Roboto|Arial|Helvetica|Tahoma|Verdana|Inter)$/i.test(font))style.setProperty('--portalFont','"'+font+'"');
}

function applyImages(){
  const items=[
    [snapshot.images?.mark,'#AeriesTextLogo .icon-aeries','Aeries'],
    [snapshot.images?.wordmark,'#AeriesTextLogoFull','Aeries Student Portal'],
    [snapshot.images?.bell,'#AeriesAlert .ico','Alerts'],
    [snapshot.profile?.photo,'.StudentProfileImage .ico','Student Photo']
  ];
  for(const [asset,selector,label] of items){
    if(!asset) continue;
    const target=document.querySelector(selector), img=node('img');
    img.alt=label;img.width=asset.width;img.height=asset.height;
    img.onload=()=>{
      if(target.id==='AeriesTextLogoFull')target.replaceChildren(img);
      else {img.className=target.getAttribute('class');target.replaceWith(img);}
    };
    img.src=asset.png;
  }
}

function start(data) {
  snapshot=data;books=[...data.courses,...data.unavailable].sort((a,b)=>(a.order??Infinity)-(b.order??Infinity));
  term=books.some(book=>book.term===data.selectedTerm)?data.selectedTerm:'';
  currentClasses=true;
  if(data.palette?.detailView==='table') detailView='table';
  applyPalette(data.palette);
  for(const el of document.querySelectorAll('[data-icon]'))el.prepend(icon(el.dataset.icon));
  const stamp='Saved '+new Date(data.saved).toLocaleString();
  if(data.profile?.name){
    document.querySelector('.StudentName').textContent=data.profile.name;
    const name=action('',()=>playground.openPanel('settings'),'plain');
    name.id='account-name';name.title='Playground settings';
    name.append(node('span',data.profile.name,'ellipsis'),icon('arrow'));
    $('nav-settings').prepend(name);
  }
  $('stamp').textContent=data.profile?.school || stamp;
  $('info-popover').textContent=stamp+' · '+data.courses.length+' gradebooks · Offline changes clear on lock';
  if(data.unavailable.length){$('missing').hidden=false;$('missing').textContent='Partial backup. Assignment details unavailable: '+data.unavailable.map(b=>b.title).join(', ')+'.';}
  applyImages();navigation();search();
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
