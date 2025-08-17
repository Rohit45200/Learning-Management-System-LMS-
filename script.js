  
    // --- Demo Data ---
    const defaultCourses = [
      { id: 'c1', title: 'Frontend Crash Course', category: 'Web', desc: 'HTML, CSS, JS from zero to hero with projects.', popular: 98, createdAt: '2025-07-01', modules: [
        { id: 'l1', title: 'Intro to Web & Setup', type: 'video', src: 'https://www.example.com/embed', duration: '12:21' },
        { id: 'l2', title: 'HTML Essentials', type: 'article', content: '<h3>HTML Basics</h3><p>Tags, elements, attributes, semantic HTML.</p>' },
        { id: 'l3', title: 'CSS Essentials', type: 'article', content: '<h3>CSS Basics</h3><ul><li>Selecters</li><li>Flexbox</li><li>Grid</li></ul>' },
        { id: 'l4', title: 'JavaScript Basics', type: 'quiz', quizId: 'q1' },
      ]},
      { id: 'c2', title: 'DSA with Java (Basics)', category: 'Programming', desc: 'Core data structures and algorithms for beginners.', popular: 87, createdAt: '2025-06-15', modules: [
        { id: 'j1', title: 'Arrays & Strings', type: 'article', content: '<p>Static vs dynamic arrays, complexity, patterns.</p>' },
        { id: 'j2', title: 'Stacks & Queues', type: 'article', content: '<p>Push/Pop/Peek; FIFO vs LIFO; applications.</p>' },
        { id: 'j3', title: 'Recursion Basics', type: 'video', src: 'https://www.example.com/embed2', duration: '09:54' },
      ]},
      { id: 'c3', title: 'Aptitude & Reasoning', category: 'Placement', desc: 'Quantitative aptitude, logical reasoning, and verbal.', popular: 73, createdAt: '2025-05-20', modules: [
        { id: 'a1', title: 'Number Systems', type: 'article', content: '<p>Divisibility, remainders, LCM/HCF tricks.</p>' },
        { id: 'a2', title: 'Logical Puzzles', type: 'quiz', quizId: 'q2' },
      ]},
    ];

    const quizzes = {
      q1: [
        { q: 'Which tag wraps the entire HTML document?', options: ['<head>', '<html>', '<body>'], a: 1 },
        { q: 'Flexbox main axis property?', options: ['justify-content', 'align-items', 'gap'], a: 0 },
        { q: 'let vs const — which is reassignable?', options: ['let', 'const', 'both'], a: 0 },
      ],
      q2: [
        { q: 'Odd one out: 2, 3, 5, 9, 11', options: ['9', '2', '11'], a: 0 },
        { q: 'If A>B and B>C then:', options: ['A>C', 'C>A', 'A=C'], a: 0 },
      ]
    }

    // --- State & Helpers ---
    const S = {
      courses: [],
      enrollments: {}, // { courseId: { progress: 0..1, lastLesson: lessonId } }
      assignments: [],
      profile: { name: 'Guest', email: 'guest@example.com', badges: [] },
      lastQuiz: null,
    }

    function save() { localStorage.setItem('scc_lms', JSON.stringify(S)) }
    function load() {
      const raw = localStorage.getItem('scc_lms')
      if (raw) { try { const d = JSON.parse(raw); Object.assign(S, d) } catch(e){} }
      if (!S.courses || !S.courses.length) S.courses = defaultCourses
      if (!S.assignments.length) S.assignments = [
        { id: crypto.randomUUID(), title: 'Build a Landing Page', course: 'c1', due: inDays(3), status: 'Pending' },
        { id: crypto.randomUUID(), title: 'Array Problems Set-1', course: 'c2', due: inDays(5), status: 'Pending' },
      ]
      save()
    }

    const $ = sel => document.querySelector(sel)
    const $$ = sel => [...document.querySelectorAll(sel)]
    const fmtDate = d => new Date(d).toLocaleDateString()
    function inDays(n){ const dt = new Date(); dt.setDate(dt.getDate()+n); return dt.toISOString().slice(0,10) }

    // --- Navigation ---
    function go(page){ $$('.page').forEach(p=>p.classList.remove('active')); $('#'+page).classList.add('active'); $$('#nav a').forEach(a=>a.classList.toggle('active', a.dataset.page===page)) }

    // --- Renderers ---
    function renderDashboard(){
      const total = Object.keys(S.enrollments).length
      const prog = Object.values(S.enrollments).reduce((a,b)=>a+(b.progress||0),0)
      const pct = total? Math.round((prog/total)*100) : 0
      $('#kpiCourses').textContent = total
      $('#progAll').style.width = pct+'%'
      const pend = S.assignments.filter(a=>a.status!=='Submitted')
      $('#kpiDue').textContent = pend.length
      $('#nextDue').textContent = pend[0]? fmtDate(pend[0].due) : '—'
      $('#kpiQuiz').textContent = S.lastQuiz? (S.lastQuiz.score+"/"+S.lastQuiz.total) : '—'
    }

    function courseCard(c){
      const enrolled = !!S.enrollments[c.id]
      return `<div class="card">
        <div class="flex between"><strong>${c.title}</strong><span class="tag">${c.category}</span></div>
        <p class="sub">${c.desc}</p>
        <div class="flex between">
          <span class="sub">Popularity: ${c.popular}★</span>
          ${enrolled ? `<button class="btn small" data-open="${c.id}">Continue</button>` : `<button class="btn small" data-enroll="${c.id}">Enroll</button>`}
        </div>
      </div>`
    }

    function renderCatalog(){
      const cat = $('#filterCategory').value
      const sort = $('#sortBy').value
      let list = [...S.courses]
      if (cat!=='all') list = list.filter(c=>c.category===cat)
      if (sort==='popular') list.sort((a,b)=>b.popular-a.popular)
      else if (sort==='new') list.sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt))
      else list.sort((a,b)=>a.title.localeCompare(b.title))

      $('#catalogGrid').innerHTML = list.map(courseCard).join('') || `<div class="empty">No courses</div>`
    }

    function renderLearning(courseId){
      const course = S.courses.find(c=>c.id===courseId) || S.courses[0]
      if (!course) return
      go('learning')
      // playlist
      $('#playlist').innerHTML = course.modules.map(m=>`<div class="item" data-lesson="${m.id}">${m.title} <span class="sub">• ${m.type}</span></div>`).join('')
      // last or first
      const last = (S.enrollments[course.id]||{}).lastLesson || course.modules[0].id
      openLesson(course.id, last)
    }

    function openLesson(courseId, lessonId){
      const course = S.courses.find(c=>c.id===courseId)
      const m = course.modules.find(x=>x.id===lessonId)
      $$('#playlist .item').forEach(el=>el.classList.toggle('active', el.dataset.lesson===lessonId))
      const stage = $('#stage')
      if (m.type==='video'){
        stage.innerHTML = `<div class="card"><strong>${m.title}</strong><div class="sub">Embedded video placeholder</div><div style="aspect-ratio:16/9; background:#111; border:1px solid rgba(255,255,255,.06); border-radius:12px; display:grid; place-items:center; margin-top:10px">Video Player</div></div>`
      } else if (m.type==='article'){
        stage.innerHTML = `<div class="card"><strong>${m.title}</strong><div class="content-area">${m.content}</div></div>`
      } else if (m.type==='quiz'){
        stage.innerHTML = `<div class="card"><strong>${m.title}</strong><p class="sub">Attempt the quiz to continue.</p><button class="btn" data-start-quiz="${m.quizId}" data-course="${course.id}">Start Quiz</button></div>`
      }
      // save progress
      S.enrollments[course.id] ||= { progress: 0, lastLesson: lessonId }
      S.enrollments[course.id].lastLesson = lessonId
      const idx = course.modules.findIndex(x=>x.id===lessonId)
      S.enrollments[course.id].progress = (idx+1)/course.modules.length
      save(); renderDashboard()
    }

    function renderAssignments(){
      const tbody = $('#tblAssignments tbody');
      if (!S.assignments.length){ tbody.innerHTML = `<tr><td colspan="5" class="sub">No assignments yet</td></tr>`; return }
      tbody.innerHTML = S.assignments.map(a=>`<tr>
        <td>${a.title}</td>
        <td>${a.course}</td>
        <td>${fmtDate(a.due)}</td>
        <td>${a.status}</td>
        <td>${a.status==='Submitted'? '<span class="badge">Done</span>' : `<button class="btn small" data-submit="${a.id}">Submit</button>`}</td>
      </tr>`).join('')
    }

    function renderAnnouncements(){
      const items = [
        { t: 'New Batch Starting 1 Sept', d: 'Enrollments open for Web & Java DSA.', when: 'Today' },
        { t: 'Unit Test Schedule', d: 'Weekly tests every Friday 5 PM.', when: 'Yesterday' },
        { t: 'Scholarship Drive', d: 'Top 5 scorers get fee waiver.', when: 'This Week' },
        { t: 'Holiday Notice', d: 'Center closed on 15 Aug (Independence Day).', when: 'Past' },
      ]
      $('#news').innerHTML = items.map(n=>`<div class="card"><div class="flex between"><strong>${n.t}</strong><span class="badge">${n.when}</span></div><p class="sub">${n.d}</p></div>`).join('')
    }

    function renderSchedule(){
      const blocks = [
        { day: 'Mon', items: ['6-7 PM: HTML Basics (c1)', '7-8 PM: Arrays (c2)'] },
        { day: 'Tue', items: ['6-7 PM: CSS Layouts (c1)', '7-8 PM: Stacks (c2)'] },
        { day: 'Wed', items: ['6-7 PM: JS Fundamentals (c1)'] },
        { day: 'Thu', items: ['6-7 PM: Recursion (c2)'] },
        { day: 'Fri', items: ['5-6 PM: Weekly Test (All)'] },
      ]
      $('#cal').innerHTML = blocks.map(b=>`<div class="card"><div class="flex between"><strong>${b.day}</strong></div><ul class="sub">${b.items.map(i=>`<li>${i}</li>`).join('')}</ul></div>`).join('')
    }

    function renderProfile(){
      $('#p_name').textContent = S.profile.name
      $('#p_email').textContent = S.profile.email
      $('#badges').innerHTML = (S.profile.badges||[]).map(b=>`<span class="badge">${b}</span>`).join('') || '<span class="sub">No badges yet</span>'
    }

    // --- Quiz ---
    function openQuiz(id){
      const qs = quizzes[id]
      const box = $('#quizBox')
      box.innerHTML = qs.map((x,i)=>`<div class="card"><div><strong>Q${i+1}. ${x.q}</strong></div>${x.options.map((o,j)=>`<label style="display:block; margin-top:6px"><input type="radio" name="q${i}" value="${j}"> ${o.replace(/</g,'&lt;')}</label>`).join('')}</div>`).join('')
      $('#quizSubmit').onclick = () => {
        let score = 0
        qs.forEach((x,i)=>{ const v = (document.querySelector(`input[name=q${i}]:checked`)||{}).value; if (Number(v)===x.a) score++ })
        S.lastQuiz = { id, score, total: qs.length, at: new Date().toISOString() }
        save(); renderDashboard(); quizModal.close(); alert(`Score: ${score}/${qs.length}`)
        if (score===qs.length && !S.profile.badges.includes('Quiz Master')){ S.profile.badges.push('Quiz Master'); save(); renderProfile() }
      }
      quizModal.showModal()
    }

    // --- Events ---
    document.addEventListener('click', e=>{
      const t = e.target
      if (t.closest('[data-page]')){ go(t.closest('[data-page]').dataset.page) }
      if (t.matches('[data-enroll]')){
        const id = t.dataset.enroll; S.enrollments[id] = { progress: 0, lastLesson: null }; save(); renderDashboard(); renderCatalog(); alert('Enrolled!')
      }
      if (t.matches('[data-open]')){ renderLearning(t.dataset.open) }
      if (t.matches('[data-submit]')){
        const id = t.dataset.submit; const a = S.assignments.find(x=>x.id===id); if(!a) return; a.status='Submitted'; save(); renderAssignments(); alert('Submitted (demo)')
        if (!S.profile.badges.includes('Assignment Starter')){ S.profile.badges.push('Assignment Starter'); save(); renderProfile() }
      }
      if (t.matches('[data-start-quiz]')){ openQuiz(t.dataset.startQuiz) }
      if (t.matches('#btnAddAssignment')){ addAssignModal.showModal() }
      if (t.matches('#as_save')){ 
        const obj = { id: crypto.randomUUID(), title: $('#as_title').value, course: $('#as_course').value || 'c1', due: $('#as_due').value || inDays(7), status: 'Pending' }
        if (!obj.title) return alert('Title required')
        S.assignments.push(obj); save(); renderAssignments(); addAssignModal.close()
      }
      if (t.matches('#btnLogin')){ loginModal.showModal() }
      if (t.matches('#lg_go')){ S.profile.name = $('#lg_name').value || 'Guest'; S.profile.email = $('#lg_email').value || 'guest@example.com'; save(); renderProfile(); loginModal.close() }
      if (t.matches('#btnTheme')){ document.body.classList.toggle('light'); }
      if (t.matches('#btnExport')){ $('#exportBox').textContent = JSON.stringify(S, null, 2) }
      if (t.matches('#quick-resume')){ const c = Object.keys(S.enrollments)[0]; if (c){ const last = S.enrollments[c].lastLesson || S.courses.find(x=>x.id===c).modules[0].id; openLesson(c,last); go('learning') } else { alert('No enrolled courses') } }
      if (t.matches('#quick-quiz')){ openQuiz('q1') }
      if (t.matches('#quick-clear')){ if (confirm('Reset demo data?')) { localStorage.removeItem('scc_lms'); location.reload() } }
      if (t.matches('[data-jump]')){ go(t.dataset.jump) }
      if (t.matches('#ac_save')){ 
        const t1 = $('#ac_title').value.trim(); const cat = $('#ac_category').value.trim()||'Web'; const desc = $('#ac_desc').value.trim()||'Custom course';
        if (!t1) return alert('Title required')
        const id = 'c'+(Math.random()*10000|0)
        S.courses.push({ id, title: t1, category: cat, desc, popular: 1, createdAt: new Date().toISOString().slice(0,10), modules: [] })
        save(); renderCatalog(); alert('Course added: '+t1)
      }
      if (t.matches('#btnClear')){ $('#globalSearch').value=''; applySearch() }
    })

    // Playlist click
    $('#playlist').addEventListener('click', e=>{
      const item = e.target.closest('.item'); if (!item) return
      const currentCourse = Object.keys(S.enrollments).find(cid=>{ const c = S.courses.find(x=>x.id===cid); return c && c.modules.some(m=>m.id===item.dataset.lesson) })
      const course = S.courses.find(c=>c.id===currentCourse) || S.courses[0]
      openLesson(course.id, item.dataset.lesson)
    })

    // Global search
    $('#globalSearch').addEventListener('input', applySearch)
    function applySearch(){
      const q = $('#globalSearch').value.toLowerCase()
      const grid = $('#catalogGrid')
      if (!grid) return
      const list = S.courses.filter(c=> (c.title+" "+c.desc+" "+c.category).toLowerCase().includes(q))
      grid.innerHTML = list.map(courseCard).join('') || `<div class="empty">No results</div>`
    }

    // Filters
    $('#filterCategory').addEventListener('change', ()=>{ renderCatalog(); applySearch() })
    $('#sortBy').addEventListener('change', ()=>{ renderCatalog(); applySearch() })

    // Theme (optional light)
    const lightCSS = `
      body.light { background: #f4f7fb; color:#0b1220 }
      body.light .topbar, body.light .sidebar, body.light .page, body.light .viewer .playlist, body.light .viewer .stage { background: #ffffffcc; color:#0b1220 }
      body.light .card { background: linear-gradient(180deg, #ffffff, #f7fafc); border-color: #e5e7eb }
      body.light .searchbar, body.light .pill-input { background: #fff; border-color:#e5e7eb; color:#0b1220 }
      body.light .nav a.active, body.light .nav a:hover { background: #eef2ff; border-color:#c7d2fe }
      body.light .sub { color:#475569 }
      body.light .notice { background:#ecfeff }
    `
    const styleEl = document.createElement('style'); styleEl.innerHTML = lightCSS; document.head.appendChild(styleEl)

    // Login Prefill: if not guest encourage modal once
    function maybeAskLogin(){ if (S.profile && S.profile.name==='Guest') setTimeout(()=>loginModal.showModal(), 600) }

    // Init
    load();
    renderDashboard(); renderCatalog(); renderAnnouncements(); renderAssignments(); renderSchedule(); renderProfile()

    // Expose lesson open from course buttons
    document.addEventListener('click', e=>{
      const t = e.target
      if (t.matches('[data-open]')){ renderLearning(t.dataset.open) }
    })

    // Demo: click enroll on dashboard
    document.querySelectorAll('[data-enroll]').forEach(b=>b.addEventListener('click', ()=>{ renderDashboard(); renderCatalog() }))

    // Optionally pop login once for first time users
    // maybeAskLogin()