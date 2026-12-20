const $=s=>document.querySelector(s)
const app=$('#app'), dialog=$('#dialog')
const roles={student:'Ученик',teacher:'Преподаватель',dean:'Деканат',admin:'Админ'}
const roleIcons=['graduation-cap','presentation','landmark','shield-check']
const pages={
  groups:['Мои группы','users'],plan:['КТП','notebook-tabs'],hours:['Нагрузка','timer'],exam:['Аттестация','graduation-cap'],
  records:['Зачётки','book-marked'],home:['Главная','layout-dashboard'],schedule:['Расписание','calendar-days'],journal:['Журнал','book-open'],
  tasks:['Задания','clipboard-list'],tickets:['Заявления','files'],reports:['Отчёты','chart-column'],
  people:['Пользователи','users'],courses:['Группы и предметы','library-big'],audit:['История действий','history'],
  profile:['Профиль','circle-user-round'],notes:['Уведомления','bell']
}
const menus={student:['home','profile','schedule','journal','tasks','tickets','reports'],teacher:['home','schedule','journal','groups','tasks','plan','exam','hours','reports'],dean:['home','records','schedule','journal','tasks','tickets','reports'],admin:['home','people','courses','audit']}
let data,me,page='home',selectedDate='',cid='',filter='',busy=false,timer
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const icon=n=>'<i data-lucide="'+n+'"></i>'
const academyMark='<span class="academy-mark" aria-hidden="true"></span>'
const logo='<div class="brand">'+academyMark+'ИМСИТ</div>'
const icons=()=>lucide.createIcons()
const byId=(list,id)=>list.find(x=>x.id===Number(id))
const course=id=>byId(data.courses,id)||byId(data.office?.archivedCourses||[],id)
const studentName=id=>esc(byId(data.users,id)?.name||'—')
const group=id=>esc(byId(data.groups,id)?.name||'—')
const initials=name=>esc(name.split(' ').map(x=>x[0]).join('').slice(0,2))
const displayDate=(s,opts={day:'numeric',month:'long'})=>new Date(s+'T12:00:00').toLocaleDateString('ru-RU',opts)
const offset=(s,n)=>{
  const d=new Date(s+'T12:00:00Z')
  d.setUTCDate(d.getUTCDate()+n)
  return d.toISOString().slice(0,10)
}
const span=(t,color='blue')=>'<span class="badge '+color+'">'+esc(t)+'</span>'
const empty=(text='Пока нет записей')=>'<div class="empty">'+icon('inbox')+esc(text)+'</div>'
const button=(text,action,i='',cls='primary')=>'<button type="button" class="'+cls+'" data-act="'+action+'">'+(i?icon(i):'')+esc(text)+'</button>'
const btnIcon=(i,action,label)=>'<button type="button" data-act="'+action+'" class="icon" aria-label="'+label+'" title="'+label+'">'+icon(i)+'</button>'
const input=(title,name,type='text',value='',extra='')=>'<label>'+title+'<input name="'+name+'" type="'+type+'" value="'+esc(value)+'" required '+extra+'></label>'
const area=(title,name,max=3000,required=true)=>'<label>'+title+'<textarea name="'+name+'" maxlength="'+max+'" '+(required?'required':'')+'></textarea></label>'
const options=(pairs,v)=>pairs.map(([value,label])=>'<option value="'+esc(value)+'" '+(String(value)===String(v)?'selected':'')+'>'+esc(label)+'</option>').join('')
const select=(title,name,pairs,value='',extra='')=>'<label>'+title+'<select name="'+name+'" '+extra+'>'+options(pairs,value)+'</select></label>'
const hidden=(name,value)=>'<input type="hidden" name="'+name+'" value="'+esc(value)+'">'
const form=(action,fields,label)=>'<form data-action="'+action+'">'+fields+'<div class="error" role="alert"></div><button class="primary">'+esc(label)+'</button></form>'
const table=(heads,rows)=>rows.length?'<div class="scroll"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>':empty()
const panel=(title,body,more='')=>'<section><div class="between"><h2>'+esc(title)+'</h2>'+more+'</div>'+body+'</section>'
const heading=(title,extra='')=>'<div class="between title"><h1>'+esc(title)+'</h1>'+extra+'</div>'
const coursePairs=()=>data.courses.map(c=>[c.id,c.name+' · '+byId(data.groups,c.gid)?.name])
const coursesSelect=()=>select('','cid',[['','Все дисциплины'],...coursePairs()],cid,'aria-label="Фильтр дисциплин" data-change="course"')
const matches=x=>!cid||x.cid===Number(cid)
function modal(title,html){
  dialog.classList.remove('book-dialog','pass-dialog')
  dialog.innerHTML='<div class="between"><h2>'+esc(title)+'</h2>'+btnIcon('x','close','Закрыть')+'</div>'+html
  if(!dialog.open)dialog.showModal()
  icons()
}
function toast(text){
  clearTimeout(timer)
  $('#toast').textContent=text
  timer=setTimeout(()=>$('#toast').textContent='',3500)
}
async function request(payload){
  if(window.imsitPreview)return window.imsitPreview(payload)
  const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
  const result=await res.json()
  if(!res.ok){
    if(res.status===401&&me){dialog.close();await refresh()}
    throw Error(result.error)
  }
  return result
}
function login(){
  if(window.imsitPreview)return previewLogin()
  app.innerHTML=`<div class="login">
    <div class="illustration">${logo}<div class="claim"><h1>Цифровой кампус</h1><p>Академический колледж ИМСИТ</p></div><img src="campus.svg" alt="Иллюстрация академии"></div>
    <div class="auth"><div class="box"><h1>Вход в систему</h1><p>Введите данные учётной записи</p>
    <form data-action="login"><label>Логин<div class="field">${icon('user')}<input name="login" placeholder="Ваш логин" autocomplete="username" required></div></label>
    <label>Пароль<div class="field">${icon('lock-keyhole')}<input type="password" name="pass" autocomplete="current-password" placeholder="Ваш пароль" required>${btnIcon('eye','eye','Показать пароль')}</div></label>
    <div class="error" role="alert"></div><button class="primary">Войти ${icon('arrow-right')}</button></form>
    ${data.demo?'<div class="divider">Демо-доступ</div><div class="demo">'+Object.entries(roles).map(([k,v],i)=>'<button data-act="demo:'+k+'"><span class="tile t'+i+'">'+icon(roleIcons[i])+'</span>'+v+'</button>').join('')+'</div>':''}
    </div><small>ИМСИТ Campus · Версия 1.5</small></div></div>`
}
// Theme preferences are scoped to the signed-in user.
const themeLabels={light:'Светлая',dark:'Тёмная',mint:'Мята',lilac:'Лаванда',peach:'Персик',aurora:'Северное сияние'}
function currentTheme(){
 return Object.hasOwn(themeLabels,data?.theme)?data.theme:data?.me?.role==='dean'&&data.office?.settings?.dark?'dark':'light'
}
function paintTheme(name){
 const root=document.documentElement
 if(!name){delete root.dataset.theme;return}
 root.dataset.theme=name
}
function render(){
 paintTheme(data?.me?currentTheme():null)
 renderCampus()
 const tools=app.querySelector('main>header .tools')
 if(tools&&me){
  tools.insertAdjacentHTML('afterbegin',btnIcon('palette','chooseTheme','Выбрать тему'))
  icons()
 }
}
function chooseTheme(){
 const selected=currentTheme()
 const choices=Object.entries(themeLabels).map(([id,title])=>
  '<label class="theme-choice" data-swatch="'+id+'">'+
  '<input type="radio" name="theme" value="'+id+'" '+(id===selected?'checked':'')+'>'+
  '<span class="theme-preview" aria-hidden="true"><i></i><b></b><em></em></span>'+
  '<span>'+title+'</span></label>').join('')
 modal('Тема интерфейса','<form data-action="setTheme"><div class="theme-grid">'+choices+'</div><small>Выберите тему для предпросмотра. Она сохранится для вашей учётной записи'+(window.imsitPreview?' в этом браузере':'')+'.</small><div class="error" role="alert"></div><div class="theme-buttons">'+button('Отмена','close','','soft')+'<button type="submit" class="primary">Применить</button></div></form>')
 const picker=dialog.querySelector('form')
 picker.onchange=()=>paintTheme(picker.elements.theme.value)
 picker.querySelector('input:checked').focus({preventScroll:true})
 dialog.addEventListener('close',()=>paintTheme(data?.me?currentTheme():null),{once:true})
}
async function saveTheme(p,f){
 if(busy)return
 busy=true
 try{
  const updated=await request({action:'setTheme',actor:me.id,theme:p.theme})
  data.theme=updated.theme
  paintTheme(currentTheme())
  dialog.close()
  toast('Тема «'+themeLabels[data.theme]+'» сохранена')
 }catch(e){f.querySelector('.error').textContent=e.message}
 finally{busy=false}
}


function renderCampus(){
  clearInterval(deskClock)
  progressObserver.disconnect()
  document.body.classList.remove('opened')
  me=data.me
  if(!me){adminReset();oReset();resetProgress();resetJournal();resetRecordFilters();resetSchedule();login();icons();return}
  if(!selectedDate)selectedDate=data.today
  if(me.role==='dean')return officeRender()
  if(me.role==='admin')return adminRender()
  const faculty=me.role==='teacher'
  const nav=faculty?facultyNav():menus[me.role].map(k=>button(k==='reports'&&me.role==='student'?'Успеваемость':pages[k][0],'page:'+k,pages[k][1],page===k?'active':'')).join('')
  app.innerHTML=`<div class="shell ${faculty?'faculty f-'+facultyProfile().accent:''}"><aside>${logo}<small>Академический колледж</small><nav>${nav}</nav>
  <div class="bottom">${me.role==='student'?'':button('Профиль','page:profile','circle-user-round',page==='profile'?'active':'')}${button('Выйти','logout','log-out','')}</div></aside>
  <div class="shade" data-act="menu"></div><main><header>${btnIcon('menu','menu','Меню')}<strong>${faculty?facultyTitle(page):page==='reports'&&me.role==='student'?'Успеваемость':pages[page][0]}</strong>${data.demo?span('Демо','gray'):''}
  <div class="tools">${btnIcon('refresh-cw','refresh','Обновить')}<div class="bell">${btnIcon('bell','page:notes','Уведомления')}${(data.notes.some(n=>n.id>me.seen)||data.office.posts.some(x=>!x.read))?'<b></b>':''}</div>
  <button class="user" data-act="page:profile"><span class="avatar">${initials(me.name)}</span><div>${esc(me.name)}<small>${roles[me.role]}${me.gid?' · '+group(me.gid):''}</small></div></button></div></header>
  <div class="content">${faculty&&facultyViews[page]?facultyViews[page]():views[page]()}</div></main></div>`
  icons()
  if(page==='home'&&data.office.posts.length){$('.content').insertAdjacentHTML('beforeend',campusFeed(true));icons()}
  if(faculty)bindFaculty()
  if(page==='schedule')positionTimetable()
  if(page==='journal')activateJournal()
  if(page==='reports'&&me.role==='student')activateProgress()
}
function stats(items){
  return '<div class="stats">'+items.map(([name,value,i,target],n)=>'<button data-act="page:'+target+'"><span class="tile t'+n+'">'+icon(i)+'</span><div><small>'+name+'</small><strong>'+value+'</strong></div></button>').join('')+'</div>'
}
function performance(rows){
  const grades=rows.map(x=>x.grade).filter(Boolean)
  const average=grades.length?(grades.reduce((a,b)=>a+b,0)/grades.length).toFixed(2).replace('.',','):'—'
  const attendance=rows.length?Math.round(rows.filter(x=>x.attendance==='П').length/rows.length*100)+'%':'—'
  return [average,attendance,rows.filter(x=>x.attendance!=='П').length]
}
function dashboard(){
  const greet=me.role==='student'?'Привет, '+me.name.split(' ')[0]+'!':'Здравствуйте, '+me.name.split(' ')[0]+'!'
  let html='<div class="hero"><div><div class="eyebrow">'+icon('calendar-days')+displayDate(data.today,{weekday:'long',day:'numeric',month:'long'})+'</div><h1>'+esc(greet)+'</h1><p>'+roles[me.role]+' · '+(me.gid?'Группа '+group(me.gid):'Академический колледж')+'</p></div><img src="campus.svg" alt=""></div>'
  if(me.role==='admin')return html+stats([['Пользователи',data.users.length,'users','people'],['Группы',data.groups.length,'graduation-cap','courses'],['Дисциплины',data.courses.length,'library','courses'],['События',data.audit.length,'history','audit']])+panel('Последние действия',auditList(data.audit.slice(0,6)),more('audit'))
  if(me.role==='student')html+='<div class="student-links">'+button('Студенческий','pass','contact-round','soft')+button('Зачётка','book','book-marked','soft')+button('Мой профиль','page:profile','circle-user-round','soft')+'</div>'
  if(['dean','teacher'].includes(me.role))html+='<div class="student-links">'+button('Проверить студенческий','verify','scan-line','soft')+'</div>'
  const today=data.lessons.filter(x=>x.date===data.today)
  const [avg,att]=performance(data.marks)
  const tasks=data.tasks.filter(t=>me.role!=='student'||!data.answers.some(a=>a.tid===t.id))
  const pending=data.tickets.filter(t=>['Подано','В работе','Назначено'].includes(t.status))
  const items=[['Пары сегодня',today.length,'calendar-days','schedule']]
  if(me.role==='student')items.push(['Средний балл',avg,'star','journal'],['Посещаемость',att,'chart-no-axes-combined','reports'],['Задания',tasks.length,'clipboard-list','tasks'])
  else items.push(['Дисциплины',data.courses.length,'book-open','journal'],['Посещаемость',att,'chart-no-axes-combined','reports'],['Заявления',pending.length,'files','tickets'])
  return html+stats(items)+'<div class="columns">'+panel('Сегодня',lessonList(today),more('schedule'))+'<div>'+panel(me.role==='dean'?'Заявления':'Задания',me.role==='dean'?ticketList(pending.slice(0,4)):taskList(tasks.slice(0,4)),more(me.role==='dean'?'tickets':'tasks'))+panel('Уведомления',notesList(data.notes.slice(0,2)),more('notes'))+'</div></div>'
}
const more=k=>button('Все','page:'+k,'arrow-right','link')
function lessonList(list){
  return list.map(l=>{
    const c=course(l.cid)
    return '<button class="row lesson" data-act="lesson:'+l.id+'"><div class="time">'+l.time+'<small>'+endTime(l.time)+'</small></div><div class="grow">'+esc(c.name)+'<small>'+esc(l.kind)+' · '+(me.role==='student'?studentName(c.teacher):group(c.gid))+'</small></div>'+span('ауд. '+l.room,'gray')+icon('chevron-right')+'</button>'
  }).join('')||empty('На этот день занятий нет')
}
function markLabel(m){
  if(!m)return '—'
  return span(({П:'Был',Н:'Пропуск',У:'По уваж.'})[m.attendance],m.attendance==='П'?'green':'orange')
}
const markOf=(l,id)=>data.marks.find(m=>m.lid===l.id&&m.student===id)
const canMakeUp=l=>markOf(l,me.id)&&markOf(l,me.id).attendance!=='П'&&!data.tickets.some(t=>t.lid===l.id&&!['Отклонено','Отозвано'].includes(t.status))
function openLesson(l){
  if(me.role==='teacher'&&l.date<=data.today)return teacherLesson(l)
  const c=course(l.cid)
  let html='<p>'+displayDate(l.date)+' · '+l.time+'–'+endTime(l.time)+' · ауд. '+esc(l.room)+' · '+group(c.gid)+'</p><div class="info">'+esc(l.kind)+' · '+esc(l.topic)+'<small>'+studentName(c.teacher)+'</small></div>'
  if(me.role==='student'){
    const m=markOf(l,me.id)
    html+=m?'<p>'+markLabel(m)+(extraFor(l.id,me.id)?.credit?'':' · Оценка: '+(m.grade||'—'))+'</p>':'<p>Результаты ещё не внесены</p>'
    const ex=extraFor(l.id,me.id)
    if(ex?.late)html+=span('Опоздание','orange')
    if(ex?.credit)html+='<p>'+(ex.credit==='ЗЧ'?'Зачёт':'Незачёт')+'</p>'
    if(ex?.comment)html+='<div class="info"><b>Комментарий преподавателя</b><p>'+esc(ex.comment)+'</p></div>'
    if(l.homework)html+='<div class="info"><b>Домашнее задание</b><p>'+esc(l.homework)+'</p></div>'
    if(canMakeUp(l))html+=button('Запросить отработку','makeup:'+l.id,'send')
    else if(m&&m.attendance!=='П'){
      const ticket=makeupTicket(l.id)
      if(ticket)html+=button('Отработка · '+ticket.status,'ticket:'+ticket.id,'files')
    }
    if(page!=='journal')html+=button('Статистика по предмету','subject:'+l.cid,'chart-column','soft')
  }else{
    const list=data.users.filter(x=>x.gid===c.gid&&(x.active||markOf(l,x.id)))
    html+=table(['Ученик','Посещение','Балл'],list.map(x=>{
      const m=markOf(l,x.id)
      return [esc(x.name),markLabel(m),m?.grade||'—']
    }))
  }
  modal(c.name,html)
}
function taskList(tasks){
  return tasks.map(t=>{
    const a=data.answers.find(a=>a.tid===t.id&&a.student===me.id)
    const status=a?(a.grade?'Оценка '+a.grade:'Сдано'):(t.due<data.today?'Срок истёк':'до '+displayDate(t.due))
    return '<button class="row" data-act="task:'+t.id+'"><span class="tile t0">'+icon('notebook-text')+'</span><div class="grow">'+esc(t.title)+'<small>'+esc(course(t.cid).name)+' · '+group(course(t.cid).gid)+'</small></div>'+span(status,a?'green':'gray')+'</button>'
  }).join('')||empty('Заданий нет')
}
function openTask(t){
  let html='<p>'+esc(course(t.cid).name)+' · до '+displayDate(t.due)+'</p><div class="info">'+esc(t.body)+'</div>'
  const answers=data.answers.filter(a=>a.tid===t.id)
  if(me.role==='student'&&!answers.length)html+=t.due<data.today?'<p>Срок сдачи истёк</p>':form('answer',hidden('tid',t.id)+area('Ответ','body',8000),'Сдать задание')
  else {
    html+='<h3>Ответы</h3>'
    html+=answers.map(a=>'<article><b>'+studentName(a.student)+'</b><p>'+esc(a.body)+'</p>'+(a.grade?span('Оценка '+a.grade,'green')+' '+esc(a.feedback):me.role==='teacher'?form('review',hidden('tid',t.id)+hidden('student',a.student)+select('Балл','grade',[2,3,4,5].map(v=>[v,v]))+area('Комментарий','feedback',1000,false)+fReview(t,a.student),'Проверить'):span('На проверке'))+'</article>').join('')||empty('Ответов пока нет')
  }
  modal(t.title,html)
}
function tasks(){
  return studentMaterials()+heading('Задания',me.role==='teacher'?button('Новое задание','newTask','plus'):'')+panel('По сроку сдачи',taskList(data.tasks.filter(matches)),coursesSelect())
}
function ticketList(list){
  return list.map(x=>'<button class="row" data-act="ticket:'+x.id+'"><div class="grow">№ '+x.id+' · '+esc(x.type)+'<small>'+displayDate(x.created)+' · '+studentName(x.student)+'</small></div>'+span(x.status,x.status==='Исполнено'?'green':'blue')+icon('chevron-right')+'</button>').join('')||empty('Заявлений нет')
}
function openTicket(x){
  const l=byId(data.lessons,x.lid)
  let html=span(x.status)+'<p>'+studentName(x.student)+' · '+displayDate(x.created)+'</p>'
  if(l)html+='<b>'+esc(course(l.cid).name)+' · '+displayDate(l.date)+' · '+l.time+'</b>'
  html+='<div class="info">'+esc(x.body)+'</div>'
  if(x.response)html+='<h3>Ответ</h3><p>'+esc(x.response)+'</p>'
  const base=hidden('id',x.id)
  if(me.role==='student'&&x.status==='Подано')html+=form('status',base+hidden('status','Отозвано'),'Отозвать заявление')
  if(me.role==='dean'&&x.status==='Назначено')html+=form('status',base+hidden('status','Исполнено'),'Подтвердить отработку')
  if(me.role==='dean'&&['Подано','В работе'].includes(x.status)){
    const states=[...(x.status==='Подано'?['В работе']:[]),x.lid?'Назначено':'Исполнено','Отклонено']
    html+=form('status',base+select('Решение','status',states.map(v=>[v,v]))+area(x.lid?'Комментарий, дата и место отработки':'Ответ ученику','response',1500),'Передать решение')
  }
  modal('№ '+x.id+' · '+x.type,html)
}
function tickets(){
  return heading('Заявления',me.role==='student'?button('Новое заявление','newTicket','plus'):'')+panel('История',ticketList(data.tickets))
}

function reportRows(){
  const rows=[]
  for(const c of data.courses.filter(c=>!cid||c.id===Number(cid))){
    const lessons=new Set(data.lessons.filter(l=>l.cid===c.id&&l.closed).map(l=>l.id))
    for(const user of data.users.filter(x=>x.gid===c.gid)){
      const marks=data.marks.filter(m=>m.student===user.id&&lessons.has(m.lid))
      rows.push([user.name,byId(data.groups,c.gid).name,c.name,marks.length,...performance(marks)])
    }
  }
  return [['Ученик','Группа','Дисциплина','Записей','Ср. балл','Посещение','Пропуски'],...rows]
}
function reports(){
  if(me.role==='student')return progressPage()
  const [heads,...rows]=reportRows()
  return heading('Успеваемость',button('Скачать CSV','csv','download'))+panel('За всё время',table(heads,rows.map(r=>r.map(esc)))+'<p>Среднее по оценкам за пары. Посещаемость учитывает фактическое присутствие на занятиях, в том числе после отработки.</p>',coursesSelect())
}
function csv(){
  if(me.role==='student')return exportProgress()
  downloadRows(reportRows(),'ИМСИТ-успеваемость-'+data.today)
}
function downloadRows(rows,name){
  const text=rows.map(r=>r.map(cell=>{
    let s=String(cell).replaceAll('"','""')
    if(/^[=+@-]/.test(s))s="'"+s
    return '"'+s+'"'
  }).join(';')).join('\r\n')
  downloadFile('\ufeff'+text,'text/csv;charset=utf-8',name+'.csv')
}
function downloadFile(text,type,name){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([text],{type}))
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function people(){
  const rows=data.users.filter(x=>!filter||x.role===filter).map(x=>[esc(x.name)+'<small>'+esc(x.login)+'</small>',roles[x.role],group(x.gid),x.active?span('Активен','green'):span('Отключён','orange'),x.id===me.id||data.demo&&x.id<=4?'':button(x.active?'Отключить':'Включить','toggle:'+x.id,'','soft')])
  return heading('Пользователи',button('Создать','newUser','user-plus'))+panel('Учётные записи',table(['Имя','Роль','Группа','Доступ',''],rows),select('','filter',[['','Все роли'],...Object.entries(roles)],filter,'data-change="filter" aria-label="Роль"'))
}
function courses(){
  return heading('Учебная структура')+panel('Группы',data.groups.map(g=>span(g.name+' · '+data.users.filter(x=>x.gid===g.id).length+' чел.')).join(' ')||empty(),button('Группа','newGroup','plus'))+panel('Дисциплины',table(['Предмет','Группа','Преподаватель'],data.courses.map(c=>[esc(c.name),group(c.gid),studentName(c.teacher)])),button('Дисциплина','newCourse','plus'))
}
function auditList(items){
  return table(['Дата','Пользователь','Событие'],items.map(x=>[new Date(x.created).toLocaleString('ru-RU'),studentName(x.actor),esc(x.event)+'<small>'+esc(x.detail)+'</small>']))
}
function notesList(list){
  return list.map(x=>'<article>'+esc(x.body)+'<small>'+displayDate(x.created)+'</small></article>').join('')||empty('Уведомлений нет')
}
function accountSettings(){
  return heading('Профиль')+panel(me.name,'<p>'+roles[me.role]+' · '+esc(me.login)+(me.gid?' · '+group(me.gid):'')+'</p>'+button('Выйти из системы','logout','log-out','soft'))+(data.demo&&me.id<=4?'':panel('Сменить пароль',form('password',input('Текущий пароль','current','password')+input('Новый пароль','pass','password','','minlength="10"'),'Сохранить пароль')))
}
const views={records:()=>deanInbox()+deanRecords(),home:dashboard,schedule,journal,tasks,tickets,reports,people,courses,profile,
  audit:()=>heading('История действий')+panel('Последние 150 записей',auditList(data.audit)),
  notes:()=>heading('Уведомления')+campusFeed()+panel('События',notesList(data.notes))}
const groupPairs=()=>data.groups.map(g=>[g.id,g.name])
function newRecord(action,id){
  const courses=select('Дисциплина и группа','cid',coursePairs(),cid,'required')
  if(['newLesson','newTask'].includes(action)&&!data.courses.length)return modal('Нет дисциплин','<p>Администратор должен назначить дисциплину группе и преподавателю.</p>')
  switch(action){
    case 'newGroup':return modal('Новая группа',form('group',input('Название','name'),'Добавить группу'))
    case 'newCourse':return modal('Новая дисциплина',form('course',input('Название','name')+select('Группа','gid',groupPairs(),'','required')+select('Преподаватель','teacher',data.users.filter(x=>x.role==='teacher'&&x.active).map(x=>[x.id,x.name]),'','required'),'Назначить'))
    case 'newUser':return modal('Новый пользователь',form('user',input('Имя и фамилия','name')+input('Логин','login','text','','pattern="[a-zA-Z0-9._\\-]{3,40}"')+input('Пароль от 10 символов','pass','password','','minlength="10"')+select('Роль','role',Object.entries(roles),'','data-change="role"')+select('Группа','gid',groupPairs(),'','required'),'Создать'))
    case 'newTask':return modal('Новое задание',form('task',courses+input('Название','title')+area('Условие и материалы','body',4000)+input('Срок сдачи','due','date',data.today,'min="'+data.today+'"'),'Опубликовать'))
    case 'newLesson':return modal('Добавить пару',form('lesson',scheduleCourseField()+input('Тема','topic')+select('Вид занятия','kind',['Лекция','Практика','Лабораторная','Семинар','Экзамен'].map(x=>[x,x]))+input('Дата','date','date',selectedDate)+input('Начало · длительность 90 минут','time','time',id||'08:30')+input('Аудитория','room'),'Добавить в расписание'))
    case 'newTicket':return modal('Новое заявление',form('ticket',select('Услуга','type',['Справка об обучении','Обращение','Пересдача','Индивидуальный график'].map(x=>[x,x]))+area('Текст заявления','body')+'<small>Отработку можно запросить из карточки пропущенного занятия в журнале.</small>','Подать в деканат'))
    case 'makeup':return modal('Запросить отработку',form('ticket',hidden('type','Отработка')+hidden('lid',id)+area('Предпочтительное время и комментарий','body'),'Подать в деканат'))
    case 'toggle':return modal('Доступ · '+byId(data.users,id).name,form('toggle',hidden('id',id)+'<p>Текущие сеансы пользователя будут завершены.</p>',byId(data.users,id).active?'Отключить доступ':'Включить доступ'))
  }
}
async function refresh(){
  data=await request({action:'state'})
  if(me?.id!==data.me?.id){resetJournal();resetFaculty();page=data.faculty?.start||'home';cid=filter=selectedDate=''}
  render()
}
async function submit(p){
  if(busy)return
  busy=true
  try{
    data=await request({...p,actor:me?.id})
    dialog.close()
    if(['login','logout'].includes(p.action)){
      resetFaculty();resetJournal();resetSchedule()
      page=data.faculty?.start||'home'
      selectedDate=cid=filter=''
    }
    if(p.action==='lesson'){selectedDate=p.date;cid='';clearScheduleFilters()}
    if(['task','facultyMaterial'].includes(p.action)){cid=String(p.cid);page='tasks';fv.tab='course'}
    if(p.action==='user')filter=''
    if(p.action==='ticket')page='tickets'
    render()
    if(!['login','logout','seen'].includes(p.action))toast('Сохранено')
  }finally{busy=false}
}
document.addEventListener('submit',async e=>{
  e.preventDefault()
  const f=e.target
  const p={action:f.dataset.action,...Object.fromEntries(new FormData(f))}
  if(p.action==='setTheme')return saveTheme(p,f)
  if(p.action==='verifyCode'){
    try{
      const info=await request({...p,code:p.code.replaceAll(' ',''),actor:me.id})
      modal('Проверка билета','<div class="info">'+span('Код подтверждён','green')+'<h3>'+esc(info.name)+'</h3>Группа '+esc(info.team)+' · '+cardNumber(info.id)+'</div><p>Код использован. '+(data.demo?'Демонстрационная запись.':'Подтверждена активная учётная запись в Campus.')+'</p>')
    }catch(err){f.querySelector('.error').textContent=err.message}
    return
  }
  try{if(me.role==='dean'&&p.action.startsWith('o'))await oForm(p,f);else await submit(p)}catch(err){f.querySelector('.error').textContent=err.message}
})
document.addEventListener('change',e=>{
  const x=e.target
  if(progressChange(x)||journalChange(x)||scheduleChange(x)||studentChange(x))return
  switch(x.dataset.change){
    case 'role':{
      const group=x.form.elements.gid
      group.disabled=group.parentElement.hidden=x.value!=='student'
      return
    }
    case 'course':cid=x.value;break
    case 'date':if(!x.value)return;selectedDate=x.value;break
    case 'filter':filter=x.value;break
    default:return
  }
  render()
})
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]')
  if(!b||busy)return
  const [action,id]=b.dataset.act.split(':')
  try{
    switch(action){
      case 'chooseTheme':return chooseTheme()
      case 'eye':{
        const x=b.closest('form').elements.pass
        x.type=x.type==='text'?'password':'text'
        b.innerHTML=icon(x.type==='text'?'eye-off':'eye')
        b.title=x.type==='text'?'Скрыть пароль':'Показать пароль'
        icons();return
      }
      case 'adm':return adminAction(id)
      case 'office':return await officeAction(id,b)
      case 'faculty':return facultyAction(id)
      case 'demo':return await submit({action:'login',login:id,pass:'Campus2026'})
      case 'logout':return await submit({action:'logout'})
      case 'menu':document.body.classList.toggle('opened');return
      case 'close':dialog.close();return
      case 'refresh':await refresh();toast('Данные обновлены');return
      case 'page':
        dialog.close()
        resetFaculty()
        if(me.role==='admin')adminReset()
        if(me.role==='dean'){oReset();if(id==='records')resetRecordFilters()}
        if(id==='journal')resetJournal()
        if(id==='reports')resetProgress()
        if(id==='schedule'){
          resetSchedule(b.closest('.stats')?'day':'week')
          selectedDate=data.today
        }
        page=id
        cid=filter=''
        window.scrollTo(0,0)
        if(id==='notes')return await submit({action:'seen'})
        return await refresh()
      case 'day':selectedDate=id;calendarView.mode='day';break
      case 'today':selectedDate=data.today;break
      case 'week':selectedDate=offset(selectedDate,Number(id));break
      case 'lesson':return openLesson(byId(data.lessons,id))
      case 'ticket':return openTicket(byId(data.tickets,id))
      case 'task':return openTask(byId(data.tasks,id))
      case 'csv':return csv()
      default:if(!progressAction(action,id)&&!journalAction(action,id)&&!scheduleAction(action,id)&&!await studentAction(action,id))return newRecord(action,id)
    }
    render()
  }catch(err){if(dialog.open)modal('Не удалось выполнить действие','<p>'+esc(err.message)+'</p>');else toast(err.message)}
})
refresh().catch(e=>toast(e.message))
