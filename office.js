const sections=[
 ['Обзор','home','notes','live','events'],
 ['Контингент','students','teachers','groups','special'],
 ['Учебный процесс','schedule','rooms','journal','plans','plan','hours'],
 ['Аттестация','exam','records','debts'],
 ['Документооборот','tickets','docs','posts'],
 ['Мониторинг','reports','builder','audit']]
const officePages={
 home:['Главная','layout-dashboard',oHome],notes:['Уведомления','bell',()=>panel('Центр уведомлений',notesList(data.notes))],
 live:['Колледж сейчас','radio',oLive],events:['Календарь','calendar-range',oEvents],
 students:['Студенты','users',oPeople],teachers:['Преподаватели','contact',oPeople],groups:['Учебные группы','school',oGroups],
 special:['Специальности','folders',oSpecial],schedule:['Расписание','calendar-days',oSchedule],rooms:['Аудитории','door-open',oRooms],
 journal:['Журналы','book-open',oJournal],plans:['Учебные планы','library',oPlans],plan:['КТП','notebook-tabs',oKtp],hours:['Нагрузка','timer',oHours],
 exam:['Ведомости','file-check',oSheets],records:['Зачётные книжки','book-marked',deanRecords],debts:['Задолженности','circle-alert',oDebts],
 tickets:['Заявления','inbox',oTickets],docs:['Документы','files',oDocs],posts:['Объявления','megaphone',oPosts],
 reports:['Аналитика','chart-column',oAnalytics],builder:['Отчётность','file-spreadsheet',oBuilder],audit:['История действий','history',oAudit],
 profile:['Профиль','circle-user-round',oProfile],settings:['Настройки','settings-2',oSettings]
}
const O={}
let officeTemp=null
function oReset(){for(const key of Object.keys(O))delete O[key];officeTemp=null}
const os=()=>data.office
const cfg=()=>({pins:[],fold:[],widgets:['trend','attention','list','calendar'],...os().settings})
const ob=(title,act,i='',cls='soft')=>button(title,'office:'+act,i,cls)
const oi=(icon,act,label)=>btnIcon(icon,'office:'+act,esc(label))
const opick=(name,title,options,current)=>select('',name,options,current??O[name]??'','aria-label="'+title+'" data-office="'+name+'"')
const oField=(label,key,value='',type='text',extra='')=>'<label>'+label+'<input type="'+type+'" name="'+key+'" value="'+esc(value)+'" '+extra+'></label>'
const oArea=(label,key,value='',max=4000)=>'<label>'+label+'<textarea name="'+key+'" maxlength="'+max+'">'+esc(value)+'</textarea></label>'
const oFlex=(...v)=>'<div class="o-flex">'+v.join('')+'</div>'
const oGrid=(...v)=>'<div class="o-grid">'+v.join('')+'</div>'
const oTop=(title,...v)=>'<div class="between o-top"><h1>'+esc(title)+'</h1>'+oFlex(...v)+'</div>'
const oPanel=(t,h,...tools)=>panel(t,h,oFlex(...tools))
const oRef=(list,id)=>os()[list].find(x=>x.ref===String(id))||{}
const oUsers=role=>data.users.filter(x=>x.role===role).sort((a,b)=>a.name.localeCompare(b.name,'ru'))
const oTeachers=()=>oUsers('teacher')
const oStudents=()=>oUsers('student')
const oGroup=()=>opick('gid','Группа',[['','Все группы'],...groupPairs()])
const oTeacher=()=>opick('teacher','Преподаватель',[['','Все преподаватели'],...oTeachers().map(t=>[t.id,t.name])])
const oStudent=id=>byId(data.users,id)
const oName=id=>oStudent(id)?.name||'—'
const oGname=id=>byId(data.groups,id)?.name||'—'
const oYear=s=>oRef('files',s.id).year||Math.ceil(currentTerm(programsByGroup(s.gid))/2)
const oPrograms=()=>[...new Set(data.programs.map(x=>x.name))].sort()
const oStatus=s=>oRef('files',s.id).status||(s.active?'Обучается':'Отключён')
const oStamp=d=>new Date(d).toLocaleString('ru-RU',{timeZone:'Europe/Moscow',dateStyle:'short',timeStyle:'short'})
const oToday=()=>data.lessons.filter(l=>l.date===data.today)
const oTime=()=>new Date().toLocaleTimeString('ru-RU',{timeZone:'Europe/Moscow',hour12:false})
const oRunning=(l,t=oTime())=>l.date===data.today&&l.time<=t&&endTime(l.time)>t
const oOverdue=l=>!l.closed&&(l.date<data.today||l.date===data.today&&endTime(l.time)<=oTime())
const oMissing=()=>data.lessons.filter(oOverdue)
const oUnpaid=()=>data.results.filter(r=>!isPassed(r))
const oCheck=()=>data.sheets.filter(s=>s.status==='На проверке')
const oWaiting=()=>data.tickets.filter(t=>['Подано','В работе','Назначено'].includes(t.status))
const oMatch=(s,q)=>String(s).toLowerCase().replace(/ё/g,'е').includes((q||'').trim().toLowerCase().replace(/ё/g,'е'))
const oSearch=(title='Поиск по таблице')=>'<input type="search" class="o-search" placeholder="'+title+'" aria-label="'+title+'">'
const oCount=(n,title)=>'<div><b>'+n+'</b><small>'+title+'</small></div>'
const oRow=(title,sub,act,tail='',symbol='chevron-right')=>'<button class="row" data-act="office:'+act+'"><span class="grow">'+esc(title)+'<small>'+esc(sub)+'</small></span>'+tail+icon(symbol)+'</button>'
const oAvatar=s=>s.role==='student'&&oRef('files',s.id).photo?'<img class="o-avatar" alt="" src="'+esc(oRef('files',s.id).photo)+'">':'<i class="o-avatar dj-tone'+s.id%5+'">'+initials(s.name)+'</i>'
const oWho=s=>'<button class="o-who" data-act="office:person_'+s.id+'">'+oAvatar(s)+esc(s.name)+'</button>'
function oNavigate(target,filters={}){
 dialog.close();oReset();Object.assign(O,filters)
 cid=filter='';page=target;selectedDate=data.today
 if(page==='records')resetRecordFilters()
 if(page==='journal')resetJournal()
 render();window.scrollTo(0,0)
}
function oSettingsSave(patch){
 const s=cfg()
 return submit({action:'oSettings',name:s.name||'',mail:s.mail||'',job:s.job||'',...s,...patch})
}
function officeRender(){
 const c=cfg(),[title,,view]=officePages[page]||officePages.home
 const counter={tickets:oWaiting().length,exam:oCheck().length,notes:data.notes.filter(n=>n.id>me.seen).length}
 const navItem=k=>'<div class="o-navitem '+(k===page?'active':'')+'"><button aria-label="'+officePages[k][0]+'" title="'+officePages[k][0]+'" data-act="page:'+k+'">'+icon(officePages[k][1])+'<span>'+officePages[k][0]+'</span>'+(counter[k]?'<b>'+counter[k]+'</b>':'')+'</button>'+oi('star','pin_'+k,c.pins.includes(k)?'Открепить':'В избранное')+'</div>'
 const pins=c.pins.filter(k=>Object.hasOwn(officePages,k))
 const menu=sections.map(([label,...keys],i)=>'<div><button class="o-head" data-act="office:fold_g'+i+'">'+label+icon(c.fold.includes('g'+i)?'chevron-right':'chevron-down')+'</button>'+(!c.mini&&c.fold.includes('g'+i)?'':keys.map(navItem).join(''))+'</div>').join('')
 const body=view()
 app.innerHTML=`<div class="shell office ${c.dark?'night':''} ${c.mini?'compact':''}">
 <aside><div class="o-brand">${logo}${oi(c.mini?'panel-left-open':'panel-left-close','mini',c.mini?'Развернуть меню':'Свернуть меню')}</div>
 <nav>${pins.length?'<div class="o-head">Избранное</div>'+pins.map(navItem).join(''):''}${menu}</nav>
 <div class="bottom">${navItem('profile')}${navItem('settings')}${'<button type="button" data-act="logout" aria-label="Выйти" title="Выйти">'+icon('log-out')+'Выйти</button>'}</div></aside>
 <div class="shade" data-act="menu"></div><main>
 <header>${btnIcon('menu','menu','Меню')}<strong>Деканат</strong>${data.demo?span('Демо','gray'):''}
 <button class="o-find" data-act="office:search">${icon('search')}<span>Поиск по колледжу</span><kbd>Ctrl K</kbd></button>
 <div class="tools">${btnIcon('refresh-cw','refresh','Обновить')}${oi(c.dark?'sun':'moon','dark','Сменить тему')}
 <div class="bell">${btnIcon('bell','page:notes','Уведомления')}${counter.notes?'<b></b>':''}</div>
 <button class="user" data-act="page:profile">${oAvatar(me)}<div>${esc(c.name||me.name)}<small>${esc(c.job||'Сотрудник деканата')}</small></div></button></div></header>
 <div class="content">${body}</div></main></div>`
 icons()
 const current=$('.office nav .active')
 if(current)current.scrollIntoView({block:'nearest'})
 if(page==='schedule')bindScheduleBoard()
 if(page==='home'||page==='live'){
   const tick=()=>{const el=$('.o-time');if(el)el.textContent=oTime();const num=$('.o-now');if(num)num.textContent=oToday().filter(x=>oRunning(x)).length}
   let minute=oTime().slice(0,5)
   tick();deskClock=setInterval(()=>{
     if(page==='live'&&minute!==oTime().slice(0,5)&&!dialog.open&&!busy){minute=oTime().slice(0,5);refresh().catch(e=>toast(e.message))}
     else tick()
   },1000)
 }
 document.querySelectorAll('.o-search').forEach(x=>x.oninput=()=>{
   const area=x.closest('section')||$('.office .content')
   area.querySelectorAll('tbody tr,.o-item').forEach(row=>row.hidden=!oMatch(row.textContent,x.value))
 })
 document.querySelectorAll('.office table').forEach(t=>{
   const labels=[...t.querySelectorAll('th')].map(th=>th.textContent)
   t.querySelectorAll('tbody tr').forEach(row=>[...row.cells].forEach((td,i)=>td.dataset.label=labels[i]))
 })
}
const widgetNames={trend:'Динамика посещаемости',attention:'Требуют внимания',list:'Последние изменения',calendar:'Календарь'}
function oTrend(){
 const dates=[...new Set(data.lessons.filter(l=>l.date<=data.today&&withinPeriod(l.date,O.period)&&data.marks.some(m=>m.lid===l.id)).map(l=>l.date))].slice(-10)
 if(!dates.length)return empty('Нет заполненных занятий')
 const points=dates.map((d,i)=>{
   const ids=new Set(data.lessons.filter(l=>l.date===d).map(l=>l.id))
   const rate=parseInt(performance(data.marks.filter(m=>ids.has(m.lid)))[1])
   return {d,x:30+i*510/Math.max(1,dates.length-1),y:162-rate*1.35,rate}
 })
 const line=points.map(t=>t.x+','+t.y).join(' ')
 return `<svg class="o-trend" role="img" aria-label="Процент присутствующих по дням" viewBox="0 0 570 200"><defs><linearGradient id="tint" x2="0" y2="1"><stop stop-color="#2976ff" stop-opacity=".32"/><stop offset="1" stop-color="#2976ff" stop-opacity=".02"/></linearGradient></defs>
 ${[26,70,115,162].map(y=>'<path d="M22 '+y+'H553" stroke="currentColor" opacity=".1" stroke-dasharray="4 4"/>').join('')}
 <polygon points="30,162 ${line} ${points.at(-1).x},162" fill="url(#tint)"/><polyline points="${line}" fill="none" stroke="#367cff" stroke-width="3"/>
 ${points.map(t=>`<circle cx="${t.x}" cy="${t.y}" r="5" fill="#4886ff" stroke="white" stroke-width="2"/><text x="${t.x}" y="${t.y-12}">${t.rate}%</text><text x="${t.x}" y="187">${t.d.slice(8)}.${t.d.slice(5,7)}</text>`).join('')}</svg>`
}
function oHome(){
 const widgets={trend:oTrend,attention:()=>[['Незаполненные пары',oMissing().length,'missing','book-open'],['Заявления',oWaiting().length,'goto_tickets','inbox'],['Ведомости на проверке',oCheck().length,'goto_exam','file-check'],['Задолженности',oUnpaid().length,'goto_debts','circle-alert']].map(([t,n,k,i],j)=>'<button class="row" data-act="office:'+k+'"><i class="o-tile dj-tone'+[0,1,4,3][j]+'">'+icon(i)+'</i><span class="grow">'+t+'</span><b>'+n+'</b>'+icon('chevron-right')+'</button>').join(''),
 list:()=>os().logs.slice(0,4).map(l=>oRow(l.event,oStamp(l.created)+' · '+oName(l.actor),'goto_audit')).join('')||empty(),
 calendar:()=>oEventList(os().events.filter(e=>e.end>=data.today).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4))+ob('Добавить событие','event','plus')}
 const cards=[['Студенты',fstudents().length,'students','graduation-cap'],['Преподаватели',oTeachers().filter(t=>t.active).length,'teachers','contact'],['Группы',data.groups.length,'groups','users'],['Посещаемость',performance(data.marks)[1],'reports','chart-no-axes-combined']]
 return `<div class="o-hero">${fArt()}<div><div class="f-over">${icon('calendar-days')}${displayDate(data.today,{weekday:'long',day:'numeric',month:'long'})} · <b class="o-time"></b> МСК</div>
 <h1>Управление колледжем</h1>
 <p>Сегодня занятий — ${oToday().length} &nbsp; · &nbsp; Сейчас идёт — <b class="o-now"></b></p>
 ${ob('Колледж сейчас','goto_live','radio','f-light')}${ob('Расписание','goto_schedule','calendar-days','f-glass')}</div></div>
 <div class="f-kpis">${cards.map(([t,v,k,i],j)=>'<button data-act="page:'+k+'"><i class="dj-tone'+[3,4,1,2][j]+'">'+icon(i)+'</i>'+oCount(v,t)+'</button>').join('')}</div>
 <div class="o-dash">${cfg().widgets.filter(k=>Object.hasOwn(widgets,k)).map(k=>oPanel(widgetNames[k],widgets[k](),oi('arrow-up-left','up_'+k,'Переместить выше'),oi('x','hide_'+k,'Скрыть блок'))).join('')}</div>
 ${ob('Настроить главную','goto_settings','sliders-horizontal')}`
}
function oLessonList(list){
 return list.map(l=>oRow(course(l.cid).name+' · '+oGname(course(l.cid).gid),deskDate(l)+' · '+l.time+' · '+oName(course(l.cid).teacher)+' · ауд. '+l.room,'lesson_'+l.id,span(l.closed?'Проведено':oRunning(l)?'Идёт':'Ожидает',l.closed?'green':'blue'))).join('')||empty('Нет занятий')
}
function oLive(){
 const ls=oToday(),active=ls.filter(l=>oRunning(l))
 return oTop('Колледж сейчас','<b class="o-time"></b>',ob('Аудитории','goto_rooms','door-open'))+
 oPanel('Идут занятия · '+active.length,oLessonList(active))+panel('Сегодня · '+ls.length,oLessonList(ls.filter(l=>!active.includes(l))))
}
function oEventList(ls){return ls.map(e=>'<article>'+span(e.type)+' <b>'+esc(e.title)+'</b><small>'+e.date+(e.date===e.end?'':' — '+e.end)+'</small></article>').join('')||empty('Событий пока нет')}
function oEvents(){return oTop('Календарь',ob('Событие','event','plus','primary'))+panel('Учебный год',oEventList(os().events.slice().sort((a,b)=>a.date.localeCompare(b.date))))}
function oSearchDialog(){
 modal('Поиск по колледжу','<input class="o-global" type="search" placeholder="ФИО, группа, предмет или документ"><div class="o-found"></div>')
 const x=$('.o-global')
 x.oninput=()=>{
 const items=[...Object.entries(officePages).map(([k,[t]])=>[t,'Раздел','goto_'+k]),...data.users.filter(u=>['teacher','student'].includes(u.role)).map(u=>[u.name,roles[u.role]+' · '+oGname(u.gid),'person_'+u.id]),...data.groups.map(g=>[g.name,'Учебная группа','group_'+g.id]),...data.courses.map(c=>[c.name,oGname(c.gid),'journal_'+c.id]),...os().documents.map(d=>[d.kind+' № '+d.id,oName(d.student),'doc_'+d.id])]
 $('.o-found').innerHTML=items.filter(i=>oMatch(i.join(' '),x.value)).slice(0,30).map(i=>oRow(...i)).join('')||empty('Нет совпадений');icons()
 };x.oninput();x.focus()
}
document.addEventListener('keydown',e=>{if(me?.role==='dean'&&!dialog.open&&(e.ctrlKey||e.metaKey)&&e.code==='KeyK'){e.preventDefault();oSearchDialog()}})

function oRoster(){
 return oStudents().filter(s=>(!O.gid||s.gid===+O.gid)&&(!O.year||oYear(s)===+O.year)&&(!O.status||oStatus(s)===O.status)&&(!O.program||programsByGroup(s.gid)?.name===O.program)&&(!O.mode||programsByGroup(s.gid)?.mode===O.mode)&&(!O.admission||programsByGroup(s.gid)?.admission===+O.admission))
}
const oPairs=xs=>xs.map(x=>[x,x])
function oPeople(){
 const teacher=page==='teachers'
 const controls=teacher?[ob('Создать аккаунт','teacher','user-plus','primary')]:[ob('Импорт Excel','import_people','sheet'),ob('Действия','move','list-checks'),ob('Зачислить','admit','user-plus','primary')]
 const fields=teacher?'':oFlex(oGroup(),opick('program','Специальность',[['','Все специальности'],...oPairs(oPrograms())]),opick('year','Курс',[['','Все курсы'],...Array.from({length:6},(_,i)=>[i+1,(i+1)+' курс'])]),opick('status','Статус',[['','Все статусы'],...oPairs([...new Set(oStudents().map(oStatus))])]),opick('mode','Форма обучения',[['','Все формы'],...oPairs([...new Set(data.programs.map(p=>p.mode))])]),opick('admission','Год набора',[['','Все наборы'],...oPairs([...new Set(data.programs.map(p=>p.admission))])]))
 const list=teacher?oTeachers():oRoster()
 const rows=list.map(s=>{
   if(teacher){
     const cs=data.courses.filter(c=>c.teacher===s.id),n=oMissing().filter(l=>course(l.cid).teacher===s.id).length
     return [oWho(s),esc(oRef('staff',s.id).position||'Преподаватель'),cs.length,fsummary(cs).done*2,span(n+' пар',n?'orange':'green'),ob('Напомнить','remind_'+s.id,'bell')]
   }
   const r=fsummary(fcourses(s.gid),s.id)
   return ['<input type="checkbox" class="o-check" aria-label="'+esc(s.name)+'" value="'+s.id+'">',oWho(s),group(s.gid),oYear(s),r.avg,r.att,span(oStatus(s),s.active?'green':'orange')]
 })
 return oTop(officePages[page][0],...controls)+oPanel('Всего · '+list.length,fields+table(teacher?['Преподаватель','Должность','Предметы','Часы','Не заполнено','']:['<input type="checkbox" id="o-all" aria-label="Выбрать видимых">','Студент','Группа','Курс','Балл','Посещение','Статус'],rows),oSearch('Поиск по ФИО'))
}
function oPerson(id,tab='info'){
 const s=oStudent(id),t=s.role==='teacher',f=oRef(t?'staff':'files',id),pr=programsByGroup(s.gid)
 const cs=t?data.courses.filter(c=>c.teacher===id):fcourses(s.gid)
 const ls=data.lessons.filter(l=>cs.some(c=>c.id===l.cid))
 const stats=fsummary(cs,t?null:s.id)
 const tabs=t?{info:'Карточка',marks:'Журналы',days:'Расписание',hours:'Нагрузка',exam:'Ведомости'}:{info:'Личное дело',marks:'Успеваемость',days:'Посещение',exam:'Зачётка',docs:'Документы',log:'История'}
 let html=''
 if(tab==='info'){
  const pairs=t?[['Должность',f.position||'Преподаватель'],['Подразделение',f.department],['Квалификация',f.education],['Консультации',f.consult]]:[['Специальность',pr?.name],['Курс',oYear(s)],['Форма',pr?.mode],['Основание',f.basis],['Зачисление',f.entered],['Приказ',f.order],['Почта',f.email],['Телефон',f.phone],['Сведения',f.info]]
  html=pairs.map(([k,v])=>'<div class="o-pair"><small>'+k+'</small><b>'+esc(v||'—')+'</b></div>').join('')+oFlex(ob('Изменить','edit_'+id,'pencil'),t?ob('Напомнить','remind_'+id,'bell'):ob('Изменить статус','move_'+id,'arrow-right-left'),!t?ob('Студенческий','pass_'+id,'contact'):'')
 }
 if(tab==='marks')html=table(['Предмет','Балл','Посещение','Пропуски'],cs.map(c=>{const r=fsummary([c],t?null:s.id);return [ob(c.name+' · '+oGname(c.gid),'journal_'+c.id,'','link'),r.avg,r.att,r.miss]}))+(t?'<h3>Не заполнено</h3>'+oLessonList(oMissing().filter(l=>course(l.cid).teacher===id)):'')
 if(tab==='days')html=t?oLessonList(ls.slice().reverse()):table(['Дата','Дисциплина','Посещение','Балл'],ls.filter(l=>l.date<=data.today).reverse().map(l=>{const r=readCell(l,s.id);return [displayDate(l.date)+' · '+l.time,esc(course(l.cid).name),attendanceLabels[r.attendance],deskGradeLabel(r.grade)||'—']}))
 if(tab==='hours')html=oHourTable(cs)
 if(tab==='exam')html=t?oSheetList(data.sheets.filter(x=>x.teacher===id)):table(['Семестр','Предмет','Итог'],data.results.filter(x=>x.student===id).map(x=>[x.term,esc(course(x.cid).name),span(x.score,isPassed(x)?'green':'orange')]))+ob('Открыть зачётку','book_'+id,'book-marked')
 if(tab==='log')html=os().moves.filter(x=>x.student===id).map(x=>'<article>'+esc(x.detail)+'<small>'+oStamp(x.created)+' · '+studentName(x.actor)+'</small></article>').join('')||empty()
 if(tab==='docs')html=ob('Документ','create_'+id,'plus')+oDocumentList(os().documents.filter(d=>d.student===id))+ticketList(data.tickets.filter(x=>x.student===id))
 modal(s.name,'<div class="o-dossier"><div class="o-id">'+oAvatar(s)+'<div>'+esc(t?roles.teacher:oGname(s.gid)+' · '+oStatus(s))+'<small>'+esc(t?'ID '+id:cardNumber(id))+'</small></div></div><div class="f-numbers">'+oCount(stats.avg,'Балл')+oCount(stats.att,'Посещение')+oCount(t?stats.done*2:stats.miss,t?'Часы':'Пропуски')+'</div>'+oFlex(...Object.entries(tabs).map(([v,k])=>ob(k,'person_'+id+'_'+v,'',tab===v?'primary':'soft')))+html+'</div>')
}
function oGroups(){
 const cards=data.groups.map(g=>{
   const info=oRef('groups',g.id),pr=programsByGroup(g.id),r=fsummary(fcourses(g.id))
   return `<section class="f-group o-item"><div class="between"><h2>${esc(g.name)}</h2>${span(pr?currentTerm(pr)+' семестр':'Нет плана')}</div><p>${esc(pr?.name||'Не указана специальность')}</p>
   <small>Куратор · ${studentName(info.curator)}</small><small>Староста · ${studentName(info.head)}</small>
   <div class="f-numbers">${oCount(fstudents(g.id).length,'Студенты')}${oCount(r.avg,'Балл')}${oCount(r.att,'Посещение')}</div>
   ${oFlex(ob('Открыть','group_'+g.id,'users','primary'),ob('Журнал','summary_'+g.id,'book-open'),oi('calendar-days','timetable_'+g.id,'Расписание группы'),oi('library','curriculum_'+g.id,'Учебный план'),oi('pencil','manage_'+g.id,'Куратор и староста'))}</section>`
 }).join('')
 return oTop('Учебные группы',oSearch('Найти группу'),button('Новая группа','newGroup','plus'))+'<div class="f-cards">'+(cards||empty())+'</div>'
}
function oSpecial(){
 return oTop('Специальности',ob('Назначить программу','program','plus','primary'))+(oPrograms().map(name=>{
   const ps=data.programs.filter(p=>p.name===name)
   return oPanel(name,table(['Группа','Набор','Форма','Семестры','Студенты',''],ps.map(p=>[ob(oGname(p.gid),'group_'+p.gid,'','link'),p.admission,esc(p.mode),p.semesters,fstudents(p.gid).length,oi('pencil','program_'+p.gid,'Изменить программу')])))
 }).join('')||empty())
}
function oJournal(){
 const g=+O.gid||data.groups[0]?.id
 if(!g)return empty()
 const cs=fcourses(g),c=byId(cs,O.subject)
 const head=oTop('Электронные журналы',opick('gid','Группа',groupPairs(),g),opick('subject','Предмет',[['','Сводный журнал'],...cs.map(c=>[c.id,c.name])],c?.id||''))
 const students=fstudents(g)
 const ls=c?flessons(c).filter(l=>l.date<=data.today):[]
 const rows=students.map(s=>{
   const r=fsummary(c?[c]:cs,s.id)
   const cells=c?ls.map(l=>{
     const x=readCell(l,s.id)
     return ob(deskGradeLabel(x.grade||x.attendance)||'—','lesson_'+l.id,'','o-grade')
   }):cs.map(c=>ob(fsummary([c],s.id).avg,'grades_'+s.id+'_'+c.id,'','o-grade'))
   return [oWho(s),...cells,r.avg,r.miss]
 })
 return head+oPanel(c?c.name:'Сводный журнал · '+oGname(g),'<div class="o-matrix">'+table(['Студент',...(c?ls.map(l=>deskDate(l)+'<small>'+l.time+'</small>'):cs.map(c=>esc(c.name))),'Балл','Проп.'],rows)+'</div>',oSearch(),c?ob('Запросить исправление','remind_'+c.teacher,'mail'):'')
}
function oPlans(){
 return oTop('Учебные планы',oGroup(),button('Назначить предмет','newCourse','plus'))+panel('Дисциплины и контроль',table(['Дисциплина','Группа','Преподаватель','Семестр','Контроль','Часы',''],fcourses(+O.gid).map(c=>{
  const r=oRef('official',c.id)
  return [esc(c.name),group(c.gid)+'<small>'+esc(r.subgroup)+'</small>',studentName(c.teacher),r.term||'—',esc(r.control||'—'),r.hours||'—',ob('План','load_'+c.id,'pencil')]
 })))
}
function oHourTable(cs){
 return table(['Предмет','Группа','План','Проведено','Осталось','Выполнение'],cs.map(c=>{
   const total=oRef('official',c.id).hours,done=flessons(c).filter(l=>l.closed).length*2
   return [esc(c.name),group(c.gid),total||'—',done,total?Math.max(total-done,0):'—',total?Math.round(done/total*100)+'%'+fbar(done/total*100):'Нет плана']
 }))
}
function oHours(){
 const cs=data.courses.filter(c=>!O.teacher||c.teacher===+O.teacher)
 return oTop('Нагрузка',oTeacher(),ob('Распределить','goto_plans','settings-2'))+panel('План и факт',oTeachers().filter(t=>cs.some(c=>c.teacher===t.id)).map(t=>{
  const list=cs.filter(c=>c.teacher===t.id),total=list.reduce((n,c)=>n+(oRef('official',c.id).hours||0),0),done=fsummary(list).done*2
  return '<div class="o-meter">'+oWho(t)+fbar(total?done/total*100:0)+'<b>'+done+' / '+(total||'—')+' ч</b></div>'
 }).join('')||empty())+panel('По дисциплинам',oHourTable(cs))
}
function oKtp(){
 const c=course(O.subject)||data.courses[0]
 if(!c)return empty()
 O.subject=String(c.id)
 return oTop('Календарно-тематический план',opick('subject','Дисциплина',coursePairs(),c.id),ob('Excel','export_ktp','download'))+
 panel(c.name+' · '+oGname(c.gid),table(['Дата','Тема','Вид','Задание','Статус'],flessons(c).map(l=>[l.date+' · '+l.time,esc(l.topic),esc(l.kind),esc(l.homework||'—'),span(l.closed?'Проведено':'По плану',l.closed?'green':'blue')])))
}
function oSheetList(ls){
 return ls.map(s=>oRow(course(s.cid).name+' · '+oGname(course(s.cid).gid),oName(s.teacher)+' · '+s.term+' сем. · '+s.date,'sheet_'+s.id,os().locked.some(x=>+x.ref===s.id)?span('Закрыта','gray'):fSheetStatus(s))).join('')||empty()
}
function oSheets(){
 const missing=data.courses.filter(c=>!data.sheets.some(s=>s.cid===c.id&&s.term===currentTerm(programsByGroup(c.gid))))
 return oTop('Ведомости',oTeacher(),opick('state','Состояние',[['','Все состояния'],...oPairs(['Черновик','На проверке','Утверждена','Возвращена','Закрыта'])]))+
 panel('Зарегистрированные',oSheetList(data.sheets.filter(s=>(!O.teacher||s.teacher===+O.teacher)&&(!O.state||O.state===(oRef('locked',s.id).date?'Закрыта':s.status)))))+
 panel('Не созданы за текущий семестр',missing.filter(c=>!O.teacher||+O.teacher===c.teacher).map(c=>oRow(c.name+' · '+oGname(c.gid),oName(c.teacher),'remind_'+c.teacher,'','mail')).join('')||empty('Все ведомости созданы'))
}
function oDebts(){
 const rows=oUnpaid().filter(r=>!O.gid||course(r.cid).gid===+O.gid)
 return oTop('Академические задолженности',oGroup(),ob('Excel','export_debts','download'))+oPanel('По итогам аттестации · '+rows.length,table(['Студент','Группа','Предмет','Семестр','Итог',''],rows.map(r=>[oWho(oStudent(r.student)),group(course(r.cid).gid),esc(course(r.cid).name),r.term,span(r.score,'orange'),ob('Направление','retake_'+r.student+'_'+r.cid,'file')])),oSearch())
}

function oRoomList(){
 const refs=new Set([...data.lessons.map(l=>l.room),...os().rooms.map(x=>x.ref)])
 return [...refs].sort((a,b)=>a.localeCompare(b,'ru',{numeric:true})).map(ref=>({ref,...oRef('rooms',ref)}))
}
const oMins=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5))
const oDates=()=>{
 const start=offset(selectedDate,-((new Date(selectedDate+'T12:00').getDay()+6)%7))
 return Array.from({length:7},(_,i)=>offset(start,i))
}
const oDatePick=()=>'<input type="date" data-office="date" aria-label="Дата" value="'+selectedDate+'">'
function oRooms(){
 const time=O.slot||data.bellTimes[0],rooms=oRoomList()
 const floors=[...new Set(rooms.map(x=>x.floor||'Без этажа'))].sort()
 return oTop('Карта аудиторий',oDatePick(),opick('slot','Время',oPairs([...new Set([...data.bellTimes,...data.lessons.filter(l=>l.date===selectedDate).map(l=>l.time)])].sort()),time),ob('Аудитория','room','plus','primary'))+
 '<p>Схема по этажам · Занятость по опубликованному расписанию на 90 минут</p>'+oFlex(opick('free','Доступность',[['','Все аудитории'],['yes','Свободные'],['pc','Свободные с ПК']]),oSearch('Номер кабинета'))+
 (floors.map(f=>panel(f==='Без этажа'?f:'Этаж '+f,'<div class="o-rooms">'+rooms.map((r,i)=>{
  if((r.floor||'Без этажа')!==f)return ''
  const l=data.lessons.find(l=>l.date===selectedDate&&l.room===r.ref&&Math.abs(oMins(l.time)-oMins(time))<90)
  if(O.free&&l||O.free==='pc'&&!r.pc)return ''
  return '<button class="o-item '+(l?'occupied':'')+'" data-act="office:room_'+i+'">'+icon(r.pc?'monitor':'door-open')+'<b>'+esc(r.ref)+'</b><small>'+esc(l?oGname(course(l.cid).gid):'Свободна')+' · '+(r.capacity||'?')+' мест</small></button>'
 }).join('')+'</div>')).join('')||empty('Добавьте первую аудиторию'))
}
function upcoming(){
 const removed=new Set(os().draft.map(x=>x.original))
 return [...data.lessons.filter(l=>!removed.has(l.id)),...os().draft.filter(x=>!x.cancel)]
}
function oSchedule(){
 const days=oDates(),ls=upcoming(),mode=O.axis||'group'
 const choices=mode==='teacher'?oTeachers().map(t=>[t.id,t.name]):mode==='room'?oRoomList().map(r=>[r.ref,'Ауд. '+r.ref]):groupPairs()
 const key=l=>String(mode==='teacher'?course(l.cid).teacher:mode==='room'?l.room:course(l.cid).gid)
 const day=O.layout==='day'
 const weekNo=Math.floor((Date.parse(days[3])-Date.parse(days[3].slice(0,4)+'-01-01'))/604800000)+1
 const week=weekNo%2?'Нечётная':'Чётная'
 const cols=day?choices.filter(([v])=>!O.item||String(v)===O.item):days.map(d=>[d,fdate(d)])
 const list=ls.filter(l=>(!O.item||key(l)===O.item)&&(day?l.date===selectedDate:days.includes(l.date)))
 const times=[...new Set([...data.bellTimes,...list.map(l=>l.time)])].sort()
 const rows=times.map(t=>['<strong>'+t+'</strong><small>'+endTime(t)+'</small>',...cols.map(([v])=>{
   const date=day?selectedDate:v,items=list.filter(l=>l.date===date&&(!day||key(l)===String(v))&&l.time===t)
   const k=day?String(v):O.item||''
   return '<div class="o-slot" data-slot="'+date+'_'+t+'" data-for="'+esc(k)+'">'+items.map(l=>{
     const c=course(l.cid)
     return `<button type="button" class="o-block ${l.key?'draft':''}" draggable="${!l.closed&&!l.key}" data-lesson="${l.id||0}" data-act="office:${l.key?'preview':l.closed?'lesson_'+l.id:'editPair_'+l.id}"><small>${l.key?'Черновик · ':''}${group(c.gid)} · ${esc(l.room)}</small>${esc(c.name)}<small>${studentName(c.teacher)}</small></button>`
   }).join('')+ob('+','addSlot_'+date+'_'+t.replace(':',''),'','o-add')+'</div>'
 })])
 return oTop('Конструктор расписания',ob('Excel','import_schedule','upload'),ob('Копировать','copyWeek','copy'),ob('Черновик · '+os().draft.length,'preview','layers','primary'))+
 '<section class="o-calendar">'+oFlex(oi('chevron-left','shift_-1','Назад'),oDatePick(),oi('chevron-right','shift_1','Вперёд'),ob('Сегодня','today'),span(week+' неделя · '+weekNo))+
 oFlex(opick('layout','Период',[['week','Неделя'],['day','День']]),opick('axis','Разрез',[['group','По группам'],['teacher','По преподавателям'],['room','По аудиториям']]),opick('item','Фильтр',[['','Все'],...choices]),ob('Новая пара','addSlot','plus'))+
 '<p>Перетащите пару на другое время или нажмите для замены. Изменения видны студентам после публикации.</p>'+table(['Время',...cols.map(x=>esc(x[1]))],rows)+'</section>'
}
function bindScheduleBoard(){
 const rows=$('.o-calendar')
 if(!rows)return
 rows.ondragstart=e=>{const b=e.target.closest('[draggable=true]');if(b)e.dataTransfer.setData('text/plain',b.dataset.lesson)}
 for(const cell of rows.querySelectorAll('.o-slot')){
   cell.ondragover=e=>{e.preventDefault();cell.classList.add('over')}
   cell.ondragleave=()=>cell.classList.remove('over')
   cell.ondrop=e=>{
     e.preventDefault();cell.classList.remove('over')
     const l=byId(data.lessons,e.dataTransfer.getData('text/plain'))
     if(!l||l.closed)return
     const [d,t]=cell.dataset.slot.split('_')
     oPair(l,d,t,cell.dataset.for)
   }
 }
}
function oPair(l,d,t,target){
 const selected=target||O.item
 const choice=O.axis==='room'?null:data.courses.find(c=>String(O.axis==='teacher'?c.teacher:c.gid)===selected)
 const room=O.axis==='room'&&selected?selected:l?.room||''
 if(!data.courses.length)return modal('Нет дисциплин','Сначала назначьте предмет в учебных планах.')
 const fields=hidden('original',l?.id||'')+hidden('version',l?.version||0)+select('Предмет · группа · преподаватель','cid',data.courses.map(c=>[c.id,c.name+' · '+oGname(c.gid)+' · '+oName(c.teacher)]),l&&(!choice||String(O.axis==='teacher'?course(l.cid).teacher:course(l.cid).gid)===selected)?l.cid:choice?.id)+
 oFlex(input('Дата','date','date',d||l?.date||selectedDate),input('Начало','time','time',t||l?.time||'08:30'))+
 oFlex(input('Аудитория','room','text',room,'list="rooms" maxlength="30"'),select('Вид','kind',oPairs(classTypes),l?.kind))+
 '<datalist id="rooms">'+oRoomList().map(r=>'<option value="'+esc(r.ref)+'">').join('')+'</datalist>'+input('Тема','topic','text',l?.topic||'','maxlength="300"')+
 '<label class="o-line"><input type="checkbox" name="pc">Нужен компьютерный класс</label>'
 modal(l?'Перенос или замена':'Новая пара',form('officePair',fields,'В черновик')+(l?ob('Запланировать отмену','cancel_'+l.id,'calendar-x','link'):''))
}
function oPreview(){
 const rows=os().draft
 const warn=data.courses.filter(c=>rows.some(x=>x.cid===c.id)&&oRef('official',c.id).hours<upcoming().filter(l=>l.cid===c.id).length*2)
 modal('Перед публикацией',table(['Изменение','Занятие','Когда',''],rows.map(r=>{
   const l=r.cancel?byId(data.lessons,r.original):r
   return [r.cancel?'Отмена':r.original?'Замена':'Новая',l?esc(course(l.cid).name)+'<small>'+group(course(l.cid).gid)+' · ауд. '+esc(l.room)+'</small>':'Устарело',l?l.date+' · '+l.time:'—',oi('x','drop_'+r.key,'Убрать из черновика')]
 }))+(warn.length?'<p>Превышение плана часов · '+warn.map(x=>esc(x.name)).join(', ')+'</p>':'')+(rows.length?form('oPublish',hidden('keys',rows.map(x=>x.key).join(','))+'<small>Изменения попадут в расписание. Группы и преподаватели получат уведомления.</small>','Опубликовать · '+rows.length):''))
}
function oImport(type){
 const headers=type==='people'?['ФИО','Группа','Логин','Пароль','Приказ']:['Дата','Время','Группа','Предмет','Аудитория','Вид','Тема']
 modal('Импорт из Excel',ob('Шаблон XLSX','sample_'+type,'download')+'<p>Заполните первый лист. '+(type==='people'?'Укажите уникальные логины и временные пароли от 10 символов.':'Формат даты — ГГГГ-ММ-ДД, время — ЧЧ:ММ. Используйте существующие группы и предметы.')+'</p><input class="o-upload" type="file" accept=".xlsx"><div class="o-preview"></div>')
 $('.o-upload').onchange=async e=>{
   const out=$('.o-preview')
   try{
     const [head,...rows]=await oExcel(e.target.files[0])
     if(head?.join('|')!==headers.join('|')||!rows.length||rows.length>500)throw Error('Используйте шаблон и заполните от 1 до 500 строк')
     const values=rows.map((r,i)=>{
       const g=data.groups.find(x=>x.name===r[type==='people'?1:2])
       if(!g)throw Error('Не найдена группа в строке '+(i+2))
       if(type==='people')return {name:r[0],gid:g.id,login:r[2],pass:r[3],order:r[4]}
       const c=fcourses(g.id).find(x=>x.name===r[3])
       if(!c)throw Error('Не найден предмет в строке '+(i+2))
       const date=/^\d+$/.test(r[0])?new Date((+r[0]-25569)*86400000).toISOString().slice(0,10):r[0]
       const time=Number(r[1])<1?new Date(Math.round(+r[1]*1440)*60000).toISOString().slice(11,16):r[1]
       return {date,time,cid:c.id,room:r[4],kind:r[5],topic:r[6]}
     })
     officeTemp=values
     out.innerHTML=table(headers,rows.map(r=>r.map((v,i)=>type==='people'&&i===3?'•••':esc(v))))+form(type==='people'?'oAdmit':'oDraft',hidden('batch','import'),(type==='people'?'Зачислить':'Добавить в черновик')+' · '+rows.length)
   }catch(err){out.textContent=err.message}
 }
}

function oTickets(){
 const states=['Подано','В работе','Назначено','Исполнено','Отклонено','Отозвано']
 const list=data.tickets.filter(t=>!O.status||t.status===O.status)
 return oTop('Заявления',opick('status','Статус',[['','Все статусы'],...oPairs(states)]),ob(O.board?'Список':'Доска','board',O.board?'list':'columns-3'))+
 (O.board?'<div class="o-kanban">'+states.filter(t=>list.some(x=>x.status===t)).map(t=>panel(t,ticketList(list.filter(x=>x.status===t)))).join('')+'</div>':panel('Входящие · '+list.length,ticketList(list)))
}
const templates={
 'Справка об обучении':'Подтверждается, что {ФИО} обучается в Академическом колледже ИМСИТ.\nГруппа {Группа}, {Курс} курс.\nСпециальность — {Программа}.\nФорма обучения — {Форма}.',
 'Выписка из зачётной книжки':'{ФИО} · {Группа}\n{Итоги}',
 'Справка об успеваемости':'{ФИО} · {Группа}\nСредний балл — {Балл}\nПосещаемость — {Посещение}\n{Итоги}',
 'Список группы':'{Группа} · {Программа}\n{Состав}',
 'Аттестационная ведомость':'{Группа} · {Предмет}\n{Ведомость}',
 'Экзаменационная ведомость':'{Группа} · {Предмет}\n{Ведомость}',
 'Направление на пересдачу':'{ФИО} · {Группа}\nДисциплина — {Предмет}\nДата и место пересдачи — ______________',
 'Проект приказа':'В отношении {ФИО}, группа {Группа}\nПРИКАЗЫВАЮ\n______________________\nОснование — ______________________',
 'Студенческий билет':'{ФИО}\nНомер — {Номер}\n{Группа} · {Программа} · {Курс} курс\n{Форма}'
}
const oTemplates=()=>({...templates,...Object.fromEntries(os().templates.map(t=>[t.ref,t.body]))})
const oDocumentList=ls=>ls.map(x=>oRow(x.kind+' № '+x.id,x.created+(me.role==='dean'?' · '+oName(x.student):''),'doc_'+x.id,'','file-text')).join('')||empty('Документов пока нет')
function oDocs(){
 return oTop('Документы',ob('Свой шаблон','template_new','plus'),ob('Сформировать','create','file-plus','primary'))+
 oGrid(panel('Шаблоны',Object.keys(oTemplates()).map((k,i)=>oRow(k,'Редактировать','template_'+i,'','pencil')).join('')),panel('Реестр проектов',oDocumentList(os().documents)))
}
function oDocForm(ids,kind,subject){
 const s=oStudent(ids[0])||oStudents()[0]
 if(!s)return modal('Документы','Добавьте студента')
 const kinds=Object.keys(oTemplates())
 modal('Подготовка документа',form('officeDoc',select('Шаблон','kind',oPairs(kinds),kind)+
 (ids.length>1?hidden('ids',ids.join(','))+'<b>Получателей · '+ids.length+'</b>':select('Студент','sid',oStudents().map(x=>[x.id,x.name+' · '+oGname(x.gid)]),s.id))+
 select('Предмет для ведомости или пересдачи','cid',[['','Не выбран'],...coursePairs()],subject||'')+
 '<small>Сначала откроется предварительный просмотр. Документ без подписи является проектом.</small>','Просмотр'))
}
function oMakeDocs(p){
 const ids=p.ids?p.ids.split(',').map(Number):[+p.sid]
 const c=course(p.cid)
 const template=oTemplates()[p.kind]
 const rows=ids.map(id=>{
   const s=oStudent(id),pr=programsByGroup(s.gid),r=fsummary(fcourses(s.gid),id)
   if(template.includes('{Предмет}')&&(!c||c.gid!==s.gid&&!(p.kind==='Направление на пересдачу'&&oUnpaid().some(r=>r.student===s.id&&r.cid===c.id))))throw Error('Выберите дисциплину группы студента')
   const roster=fstudents(s.gid)
   const values={'ФИО':s.name,'Группа':oGname(s.gid),'Программа':pr?.name||'—','Курс':oYear(s),'Номер':cardNumber(s.id),'Форма':pr?.mode||'—','Балл':r.avg,'Посещение':r.att,'Дата':data.today,
   'Состав':roster.map((x,i)=>(i+1)+'. '+x.name).join('\n'),'Предмет':c?.name||'—',
   'Итоги':data.results.filter(q=>q.student===id).map(q=>q.term+' сем. · '+course(q.cid).name+' · '+q.score).join('\n'),
   'Ведомость':roster.map(x=>x.name+' · '+(data.results.find(q=>q.student===x.id&&q.cid===c?.id)?.score||'—')).join('\n')}
   return {student:id,body:template.replace(/\{([^}]+)\}/g,(m,k)=>Object.hasOwn(values,k)?values[k]:m)}
 })
 officeTemp=rows
 const collective=/Состав|Ведомость/.test(template)
 modal(p.kind,'<div class="o-preview">'+rows.map(x=>'<article><b>'+studentName(x.student)+'</b><p>'+esc(x.body)+'</p></article>').join('')+'</div>'+
 oFlex(ob('Word','word','download'),ob('Печать / PDF','print','printer'))+
 (collective?'<small>Групповые документы доступны для печати в деканате.</small>':form('oDocument',hidden('kind',p.kind)+'<small>Проект появится в кабинете каждого указанного студента.</small>','Выдать проекты · '+rows.length)))
}
function oPosts(){
 return oTop('Объявления',ob('Создать','postNew','plus','primary'))+panel('Публикации',os().posts.map(p=>oRow(p.title,p.start+' · прочитали '+p.opened+' из '+p.audience,'post_'+p.id,span(p.start>data.today?'Запланировано':p.finish&&p.finish<data.today?'Архив':'Опубликовано'),p.pinned?'pin':'chevron-right')).join('')||empty())
}
function oCompose(){
 const choices=[['all','Всем студентам и преподавателям'],['teacher','Преподавателям'],['student','Студентам'],...data.groups.map(g=>['group-'+g.id,'Группа · '+g.name]),...oPrograms().map(n=>['program-'+n,n]),...[1,2,3,4,5,6].map(k=>['year-'+k,k+' курс']),...[...oStudents(),...oTeachers()].filter(x=>x.active).map(x=>['user-'+x.id,x.name+' · '+(x.gid?oGname(x.gid):roles[x.role])])]
 modal('Объявление',form('oPost',select('Получатели','scope',[['','Выберите аудиторию'],...choices],'','required')+input('Заголовок','title')+area('Сообщение','body',6000)+oFlex(input('Публикация','start','date',data.today),oField('Показывать до','finish','','date'))+
 oField('Вложение до 2 МБ','file','','file','accept=".pdf,.docx,.xlsx,.txt,.png,.jpg,.jpeg"')+'<label class="o-line"><input type="checkbox" name="pinned">Закрепить</label><small>Состав получателей определяется при сохранении.</small>','Сохранить публикацию'))
}
function campusFeed(home=false){
 const ls=os().posts,docs=os().documents
 return (ls.length?panel('Объявления',ls.slice(0,home?3:ls.length).map(x=>oRow(x.title,x.start,'post_'+x.id,x.read?span('Ознакомлен','green'):span('Новое'),x.pinned?'pin':'megaphone')).join('')):'')+(!home&&docs.length?panel('Мои документы',oDocumentList(docs)):'')
}
function oAnalytics(){
 cid=''
 fv.period=O.period||''
 const days=['Пн','Вт','Ср','Чт','Пт','Сб','Вс']
 const ls=data.lessons.filter(l=>withinPeriod(l.date,O.period)&&l.date<=data.today)
 const rows=data.groups.map(g=>{
   const stats=fsummary(fcourses(g.id),null,O.period)
   return [ob(g.name,'summary_'+g.id,'','link'),...days.map((_,idx)=>{
     const ids=new Set(ls.filter(l=>course(l.cid).gid===g.id&&(new Date(l.date+'T12:00').getDay()+6)%7===idx).map(l=>l.id))
     const value=performance(data.marks.filter(m=>ids.has(m.lid)))[1]
     const n=parseInt(value)
     return ob(value,'heat_'+g.id+'_'+idx,'','heat dj-tone'+(isNaN(n)?3:n>=90?2:n>=75?1:0))
   }),stats.avg]
 })
 return oTop('Аналитика',journalMonthPicker(O.period||'','officePeriod'),ob('Конструктор отчётов','goto_builder','file-chart-column'))+
 panel('Посещаемость по дням недели',table(['Группа',...days,'Балл'],rows))+
 oGrid(panel('Динамика посещаемости · 10 дней',oTrend()),panel('Состав колледжа',oPrograms().map(n=>{
   const total=fstudents().length,count=fstudents().filter(s=>programsByGroup(s.gid)?.name===n).length
   return '<div class="o-meter"><span>'+esc(n)+'</span>'+fbar(100*count/(total||1))+'<b>'+count+'</b></div>'
 }).join('')||empty()))+
 panel('Изменения контингента',table(['Дата','Студент','Событие'],os().moves.filter(x=>withinPeriod(x.created.slice(0,10),O.period)).map(x=>[oStamp(x.created),studentName(x.student),esc(x.detail)])))+facultyStats().replace(/<div class="fw">[\s\S]*?<div class="f-columns">/,'<div class="fw"><div class="f-columns">')
}
const reportNames={scores:'Успеваемость',attendance:'Посещаемость',load:'Нагрузка',debts:'Задолженности',roster:'Контингент',schedule:'Расписание',ktp:'КТП',exam:'Ведомости',moves:'Движение студентов',journal:'Заполнение журналов'}
function oReport(key=O.report||'scores'){
 const period=d=>(!O.start||d>=O.start)&&(!O.end||d<=O.end)
 const groups=data.groups.filter(g=>(!O.gid||g.id===+O.gid)&&(!O.program||programsByGroup(g.id)?.name===O.program))
 const inside=gid=>groups.some(g=>g.id===gid)
 const courses=data.courses.filter(c=>inside(c.gid)&&(!O.teacher||c.teacher===+O.teacher)&&(key!=='ktp'||!O.subject||+O.subject===c.id))
 const has=id=>courses.some(c=>c.id===id)
 const students=oStudents().filter(s=>inside(s.gid))
 const ls=data.lessons.filter(l=>has(l.cid)&&period(l.date))
 const name=c=>[oGname(c.gid),c.name,oName(c.teacher)]
 const base=['Группа','Дисциплина','Преподаватель']
 if(key==='moves')return [['Дата','Студент','Событие'],...os().moves.filter(x=>period(x.created.slice(0,10))&&inside(oStudent(x.student).gid)).map(x=>[oStamp(x.created),oName(x.student),x.detail])]
 if(key==='roster')return [['ФИО','Группа','Курс','Статус','Специальность'],...students.map(s=>[s.name,oGname(s.gid),oYear(s),oStatus(s),programsByGroup(s.gid)?.name||''])]
 if(key==='exam')return [[...base,'Семестр','Дата','Статус'],...data.sheets.filter(x=>has(x.cid)&&period(x.date)).map(x=>[...name(course(x.cid)),x.term,x.date,oRef('locked',x.id).date?'Закрыта':x.status])]
 if(key==='debts')return [['Студент',...base,'Семестр','Итог'],...oUnpaid().filter(r=>has(r.cid)&&period(r.date)).map(r=>[oName(r.student),...name(course(r.cid)),r.term,r.score])]
 if(key==='load'||key==='journal')return [[...base,'План, ч','Факт, ч','Заполнено пар','Не заполнено'],...courses.map(c=>{const list=ls.filter(l=>l.cid===c.id);const done=list.filter(l=>l.closed).length;return [...name(c),oRef('official',c.id).hours||'—',done*2,done,list.filter(oOverdue).length]})]
 if(key==='ktp'||key==='schedule')return [[...base,'Дата','Время','Аудитория','Вид','Тема','Задание','Часы'],...ls.map(l=>[...name(course(l.cid)),l.date,l.time,l.room,l.kind,l.topic,l.homework||'',2])]
 if(key==='attendance')return [['Студент',...base,'Дата','Время','Посещение','Балл'],...ls.flatMap(l=>data.marks.filter(m=>m.lid===l.id).map(m=>{const v=readCell(l,m.student,m);return [oName(m.student),...name(course(l.cid)),l.date,l.time,attendanceLabels[v.attendance],v.grade]}))]
 return [['Студент',...base,'Балл','Посещение','Пропуски'],...courses.flatMap(c=>{const ids=new Set(ls.filter(l=>l.cid===c.id).map(l=>l.id));return students.filter(s=>s.gid===c.gid).map(s=>[s.name,...name(c),...performance(data.marks.filter(m=>m.student===s.id&&ids.has(m.lid)))])})]
}
function oBuilder(){
 const [headers,...rows]=oReport()
 return oTop('Конструктор отчётов',...['Excel','CSV','Word','PDF'].map(t=>ob(t,'export_'+t,'download')))+
 panel('Параметры',oFlex(opick('report','Отчёт',Object.entries(reportNames)),oGroup(),...(['roster','moves'].includes(O.report)?[]:[oTeacher()]),opick('program','Специальность',[['','Все специальности'],...oPairs(oPrograms())]),...(O.report==='roster'?[]:[oField('С','start',O.start,'date','data-office="start"'),oField('По','end',O.end,'date','data-office="end"')]))+
 '<div class="o-flex">'+headers.map((t,i)=>'<label class="o-line"><input type="checkbox" data-col="'+i+'" checked>'+t+'</label>').join('')+'</div>')+
 '<section class="o-report"><h2>'+reportNames[O.report||'scores']+' · '+rows.length+'</h2><p>'+esc([O.start,O.end,O.gid?oGname(O.gid):'',O.teacher?oName(O.teacher):'',O.program].filter(Boolean).join(' · '))+'</p>'+table(headers,rows.map(r=>r.map(esc)))+'</section>'
}
function oAudit(){return oTop('История действий')+oPanel('Последние 1 000 событий',auditList(os().logs),oSearch())}
function oProfile(){
 const s=cfg()
 return oTop('Профиль сотрудника',ob('Настроить','goto_settings','settings'))+'<div class="f-id">'+oAvatar(me)+'<div><h1>'+esc(s.name||me.name)+'</h1><p>'+esc(s.job||'Сотрудник деканата')+' · '+esc(me.login)+'</p>'+esc(s.mail)+'</div></div>'+panel('Мои действия',auditList(os().logs.filter(x=>x.actor===me.id).slice(0,12)))+(data.demo&&me.id<=4?'':panel('Сменить пароль',form('password',input('Текущий пароль','current','password')+input('Новый пароль','pass','password','','minlength="10"'),'Сменить пароль')))
}
function oSettings(){
 const s=cfg()
 return oTop('Настройки')+oGrid(panel('Профиль и главная',form('oSettings',oField('Отображаемое имя','name',s.name||me.name)+oField('Должность','job',s.job||'Сотрудник деканата')+oField('Почта','mail',s.mail,'email')+
   Object.entries(widgetNames).map(([v,t])=>'<label class="o-line"><input type="checkbox" name="widgets" value="'+v+'" '+(s.widgets.includes(v)?'checked':'')+'>'+t+'</label>').join(''),'Сохранить')),
 panel('Оформление',oFlex(ob(s.dark?'Светлая тема':'Тёмная тема','dark','moon'),ob(s.mini?'Развернуть меню':'Свернуть меню','mini','panel-left'))+'<p>Звёздочка у пункта меню закрепляет его в избранном. Для быстрого поиска используйте Ctrl + K.</p>'))
}
async function officeAction(id,b){
 const [a,n,k]=id.split('_'),v=Number(n),s=oStudent(v),l=byId(data.lessons,v)
 if(a==='post'){
   const post=byId(os().posts,v)
   const readers=me.role==='dean'?os().receipts.filter(x=>x.post===v).map(x=>'<article>'+studentName(x.uid)+' · '+oStamp(x.read)+'</article>').join(''):''
   return modal(post.title,'<small>'+post.start+'</small><p>'+esc(post.body)+'</p>'+(post.filename?ob(post.filename,'download_'+v,'download'):'')+(me.role==='dean'?'<h3>Ознакомились · '+post.opened+' / '+post.audience+'</h3>'+readers:post.read?span('Ознакомлен','green'):form('oRead',hidden('id',v),'Ознакомлен')))
 }
 if(a==='download'){
   const d=await request({action:'oDownload',id:v,actor:me.id})
   return downloadFile(Uint8Array.from(atob(d.file),ch=>ch.charCodeAt(0)),'application/octet-stream',d.name)
 }
 if(a==='doc'){
   const d=byId(os().documents,v)
   officeTemp=[d]
   return modal(d.kind+' № '+d.id,'<small>Проект · '+d.created+'</small><p>'+esc(d.body)+'</p>'+oFlex(ob('Word','word','download'),ob('Печать / PDF','print','printer')))
 }
 if(a==='word')return oExport(officeTemp.map(r=>[r.body]),'ИМСИТ · Проект · '+dialog.querySelector('h2').textContent,true)
 if(a==='print')return window.print()
 if(me.role!=='dean')return
 const pref=cfg()
 const toggle=(key,val)=>oSettingsSave({[key]:pref[key].includes(val)?pref[key].filter(x=>x!==val):[...pref[key],val]})
 switch(a){
   case 'dark':return oSettingsSave({dark:!pref.dark})
   case 'mini':{
     const fromPanel=b.closest('.o-brand')
     await oSettingsSave({mini:!pref.mini})
     if(fromPanel)document.querySelector('.o-brand button')?.focus({preventScroll:true})
     return
   }
   case 'fold':return toggle('fold',n)
   case 'pin':return toggle('pins',n)
   case 'hide':return toggle('widgets',n)
   case 'up':{
     const arr=pref.widgets.slice(),i=arr.indexOf(n)
     arr.splice(i,1);arr.splice(i?i-1:arr.length,0,n)
     return oSettingsSave({widgets:arr})
   }
   case 'goto':return oNavigate(n)
   case 'search':return oSearchDialog()
   case 'lesson':return openLesson(l)
   case 'missing':return modal('Незаполненные занятия',oLessonList(oMissing()))
   case 'event':return modal('Событие',form('oEvent',input('Название','title')+select('Категория','type',oPairs(['Мероприятие','Сессия','Каникулы','Практика','Совещание']))+oFlex(input('Начало','date','date',data.today),input('Окончание','end','date',data.today)),'Добавить в календарь'))
   case 'person':return oPerson(v,k)
   case 'timetable':return oNavigate('schedule',{axis:'group',item:n})
   case 'curriculum':return oNavigate('plans',{gid:n})
   case 'group':return oNavigate('students',{gid:n})
   case 'summary':return oNavigate('journal',{gid:n})
   case 'journal':return oNavigate('journal',{gid:String(course(v).gid),subject:n})
   case 'grades':return modal(s.name+' · '+course(k).name,table(['Дата','Тема','Посещение','Оценка'],flessons(course(k)).filter(l=>l.date<=data.today).map(l=>{const r=readCell(l,s.id);return [deskDate(l),esc(l.topic),esc(attendanceLabels[r.attendance]||'—'),esc(deskGradeLabel(r.grade)||'—')]})))
   case 'book':oNavigate('records');recordGroup=String(s.gid);recordStudent=n;return render()
   case 'program':
     if(!data.groups.length)return modal('Нет групп','Сначала создайте группу.')
     if(!n)return modal('Выберите группу',data.groups.map(g=>oRow(g.name,programsByGroup(g.id)?.name||'Добавить программу','program_'+g.id)).join(''))
     recordGroup=n;return programForm()
   case 'manage':{
     const r=oRef('groups',v)
     return modal(oGname(v),form('oGroup',hidden('gid',v)+select('Куратор','curator',[['','Не назначен'],...oTeachers().filter(t=>t.active).map(x=>[x.id,x.name])],r.curator)+select('Староста','head',[['','Не назначен'],...fstudents(v).map(x=>[x.id,x.name])],r.head),'Сохранить'))
   }
   case 'load':{
     const c=course(v),r=oRef('official',v)
     return modal(c.name,form('oHours',hidden('cid',v)+select('Семестр','term',termOptions(programsByGroup(c.gid)?.semesters||12),r.term||currentTerm(programsByGroup(c.gid)))+input('Объём, ак. часы','hours','number',r.hours||flessons(c).length*2||2,'min="1" max="5000"')+select('Контроль','control',oPairs(['Экзамен','Зачёт','Дифф. зачёт','Практика']),r.control)+oField('Подгруппа','subgroup',r.subgroup),'Утвердить нагрузку'))
   }
   case 'sheet':{
     const sheet=byId(data.sheets,v)
     if(sheet.status==='На проверке')return facultyAction('decision_'+v)
     return modal('Ведомость № '+v,esc(course(sheet.cid).name)+' · '+esc(sheet.kind)+' · '+sheet.date+table(['Студент','Итог'],sheet.rows.map(r=>[studentName(r.student),esc(r.score)]))+(sheet.status==='Утверждена'&&!oRef('locked',v).date?form('oLock',hidden('id',v)+'<p>После закрытия изменения результатов этой дисциплины за семестр блокируются.</p>','Закрыть ведомость'):''))
   }
   case 'teacher':return modal('Новый преподаватель',form('user',hidden('role','teacher')+input('ФИО','name')+input('Логин','login')+input('Пароль','pass','password','','minlength="10"'),'Создать аккаунт'))
   case 'remind':return modal(s.name,form('oRemind',hidden('id',v)+oArea('Сообщение','body',page==='journal'?'Проверьте журнал по дисциплине «'+course(O.subject).name+'» группы '+oGname(course(O.subject).gid)+'.':'Пожалуйста, проверьте заполнение журнала и ведомостей.',500),'Отправить уведомление'))
   case 'edit':{
     const staff=s.role==='teacher',f=oRef(staff?'staff':'files',v)
     return modal(s.name,form(staff?'oStaff':'oFile',hidden('id',v)+(staff?
      input('Должность','position','text',f.position||'Преподаватель')+input('Подразделение','department','text',f.department||'Колледж')+oField('Квалификация','education',f.education)+oField('Консультации','consult',f.consult):
      oField('Фотография','photo','','file','accept="image/jpeg,image/png,image/webp"')+oField('Почта','email',f.email,'email')+oField('Телефон','phone',f.phone,'tel')+input('Основание обучения','basis','text',f.basis||'')+oArea('Сведения','info',f.info||'',300)),'Сохранить'))
   }
   case 'admit':return modal('Зачислить студента',form('oAdmit',input('ФИО','name')+select('Группа','gid',groupPairs(),O.gid,'required')+input('Логин','login')+input('Пароль','pass','password','','minlength="10"')+input('Номер и дата приказа','order'),'Зачислить'))
   case 'move':{
     const ids=n?[v]:[...document.querySelectorAll('tr:not([hidden]) .o-check:checked')].map(x=>+x.value)
     if(!ids.length)return toast('Выберите студентов в списке')
     officeTemp=ids
     modal('Действия · '+ids.length,ob('Сформировать документы','bulkDocs','files')+form('oMove',select('Действие','status',oPairs(['Перевод','Следующий курс','Академический отпуск','Отчислен','Восстановлен']))+select('В какую группу','gid',groupPairs())+input('Номер и дата приказа','order')+'<p class="o-impact"></p>','Подтвердить по приказу'))
     const formEl=dialog.querySelector('form')
     const update=()=>{
       const a=formEl.elements.status.value
       formEl.elements.gid.parentElement.hidden=a!=='Перевод'
       $('.o-impact').textContent=(['Академический отпуск','Отчислен'].includes(a)?'Вход будет отключён. ':'')+ids.map(oName).join(', ')
     }
     formEl.elements.status.onchange=update;update();return
   }
   case 'room':{
     const r=oRoomList()[v]||{}
     return modal('Аудитория',form('oRoom',input('Номер','room','text',r.ref||'',r.ref?'readonly':'')+input('Этаж','floor','text',r.floor||'')+input('Мест','capacity','number',r.capacity||'','min="1"')+'<label class="o-line"><input name="pc" type="checkbox" '+(r.pc?'checked':'')+'>Компьютерный класс</label>','Сохранить'))
   }
   case 'shift':selectedDate=offset(selectedDate,v*(O.layout==='day'?1:7));break
   case 'today':selectedDate=data.today;break
   case 'editPair':return oPair(l)
   case 'addSlot':return oPair(null,n,k?k.slice(0,2)+':'+k.slice(2):null,b.closest('.o-slot')?.dataset.for)
   case 'cancel':return submit({action:'oDraft',rows:[{original:l.id,version:l.version,cancel:true}]})
   case 'preview':return oPreview()
   case 'drop':await submit({action:'oDrop',id:v});return oPreview()
   case 'copyWeek':{
     const days=oDates()
     const list=data.lessons.filter(l=>days.includes(l.date)&&(!O.item||String(O.axis==='teacher'?course(l.cid).teacher:O.axis==='room'?l.room:course(l.cid).gid)===O.item))
     officeTemp=list
     return modal('Копирование недели',list.length?form('officeCopy',input('Начало новой недели','date','date',offset(days[0],7),'step="7"')+oFlex(input('Количество копий','copies','number',1,'min="1" max="24"'),select('Повтор','step',[[7,'Каждую неделю'],[14,'Через неделю']]))+'<p>Опубликованных пар в выбранной неделе с текущим фильтром · '+list.length+'. Оценки не копируются.</p>','Проверить и добавить в черновик'):empty())
   }
   case 'import':return oImport(n)
   case 'sample':return oExport([n==='people'?['ФИО','Группа','Логин','Пароль','Приказ']:['Дата','Время','Группа','Предмет','Аудитория','Вид','Тема']],'Шаблон ИМСИТ')
   case 'board':O.board=!O.board;break
   case 'template':{
     const title=Object.keys(oTemplates())[v]||''
     return modal('Шаблон',form('oTemplate',input('Название','kind','text',title,title?'readonly':'')+oArea('Текст','body',oTemplates()[title]||'',5000)+'<small>Поля для подстановки — {ФИО}, {Номер}, {Группа}, {Программа}, {Курс}, {Форма}, {Дата}, {Предмет}, {Балл}, {Посещение}, {Итоги}, {Состав}, {Ведомость}.</small>','Сохранить'))
   }
   case 'bulkDocs':return oDocForm(officeTemp)
   case 'create':return oDocForm(v?[v]:[])
   case 'pass':return oDocForm([v],'Студенческий билет')
   case 'retake':return oDocForm([v],'Направление на пересдачу',k)
   case 'postNew':return oCompose()
   case 'heat':{
     const ls=data.lessons.filter(l=>l.date<=data.today&&withinPeriod(l.date,O.period)&&course(l.cid).gid===v&&(new Date(l.date+'T12:00').getDay()+6)%7===+k)
     return modal(oGname(v),ls.map(l=>oRow(course(l.cid).name+' · '+deskDate(l)+' '+l.time,'Пропуски · '+(data.marks.filter(m=>m.lid===l.id&&m.attendance!=='П').map(m=>oName(m.student)).join(', ')||'—'),'lesson_'+l.id)).join('')||empty())
   }
   case 'export':{
     const direct=['ktp','debts'].includes(n)
     const cols=[...document.querySelectorAll('[data-col]:checked')].map(x=>+x.dataset.col)
     if(!direct&&!cols.length)return toast('Выберите столбцы')
     const rows=oReport(direct?n:undefined).map(r=>direct?r:r.filter((_,i)=>cols.includes(i)))
     const title=reportNames[direct?n:O.report||'scores']+' '+data.today
     if(n==='PDF')return window.print()
     if(n==='CSV')return downloadRows(rows,title)
     return oExport(rows,title,n==='Word')
   }
 }
 render()
}
async function oForm(p,f){
 if(p.action==='oSettings')Object.assign(p,{...cfg(),name:p.name,mail:p.mail,job:p.job,widgets:new FormData(f).getAll('widgets')})
 if(p.action==='oFile')p.photo=await oFileBlob(p.photo,true)
 if(p.action==='oPost'){p.filename=p.file.name;p.file=await oFileBlob(p.file)}
 if(p.action==='oMove')p.ids=officeTemp
 if(p.action==='officeDoc')return oMakeDocs(p)
 if(p.action==='oDocument'||p.batch==='import')p.rows=officeTemp
 if(p.action==='oAdmit'&&!p.batch)p.rows=[{...p}]
 if(p.action==='officePair')p={action:'oDraft',rows:[p]}
 if(p.action==='officeCopy'){
   const days=oDates()
   if(new Date(p.date+'T12:00').getDay()!==1)throw Error('Выберите понедельник')
   if(officeTemp.length*p.copies>500)throw Error('Разделите копирование на несколько частей, до 500 пар за раз')
   p={action:'oDraft',rows:Array.from({length:+p.copies},(_,i)=>officeTemp.map(l=>({...l,date:offset(p.date,days.indexOf(l.date)+i*p.step)}))).flat()}
 }
 await submit(p)
 officeTemp=null
}
document.addEventListener('change',e=>{
 const x=e.target
 if(me?.role!=='dean')return
 if(x.id==='o-all')document.querySelectorAll('tr:not([hidden]) .o-check').forEach(t=>t.checked=x.checked)
 if(x.dataset.col)document.querySelectorAll('.o-report tr').forEach(r=>{if(r.cells[+x.dataset.col])r.cells[+x.dataset.col].hidden=!x.checked})
 const key=x.dataset.office|| (x.dataset.change==='officePeriod'?'period':'')
 if(!key)return
 if(key==='date'){if(!x.value)return;selectedDate=x.value}
 else O[key]=x.value
 if(key==='axis')O.item=''
 if(key==='report'&&['moves','roster'].includes(x.value))O.teacher=''
 if(key==='report'&&x.value==='roster')O.start=O.end=''
 if(key==='gid')O.subject=''
 render()
})
