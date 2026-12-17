(()=>{
    let selection, watching = false;
    const styles = document.createElement('style');
    document.head.append(styles);
    styles.textContent = `
 html.editing :is(.brand,.ticket,.edition,.all,.mail,.project .detail-copy>*,.detail-title>h1,.detail-title>.part,.detail-title>p,.profile-copy>*,.profile img,.profileNav button,.record,.indexnote,.display img,.legendline,.project-refs a,.sheetlinks button,.draw,.move,#reset):hover{cursor:pointer;outline:2px dashed #467ed7;outline-offset:3px;border-radius:4px}
 html.editing .edition{pointer-events:auto} html.editing .selectedProject{box-shadow:-4px 0 var(--color);padding-left:15px}
 html.editing [data-active-field]{background:#fff4c7;border-radius:4px}`;
    function displayView(s, go, key) {
        selection = s;
        if (!viewer.hidden) exitLight();
        const before = scroller.scrollTop;
        const cover = s.mode === 'home' || s.mode === 'cat' && (s.tab === 1 || s.tab === 2);
        function setPose(v) {
            if (open !== v) toggle(v);
            else homePose();
            pose = v ? 1 : 0;
            yaw = goalYaw;
            pitch = goalPitch;
            roll = rollGoal;
            draw();
        }
        if (cover) {
            reader.hidden = true;
            $('#home').removeAttribute('inert');
            cur = -1;
            detailLock = false;
            if (s.mode === 'cat') {
                setPose(s.cat !== 0 || s.tab === 1);
                hover(s.cat);
            } else if (go || [
                'rotate',
                'tilt',
                'angle',
                'spread'
            ].includes(key)) {
                setPose(key === 'spread');
                hover(-1);
            } else draw();
            return;
        }
        reader.hidden = false;
        $('#home').setAttribute('inert', '');
        detailLock = false;
        paintPage(s.cat, false);
        let active = s.mode === 'work' ? $$('[data-wid]').find((r)=>r.dataset.wid === s.key) : s.mode === 'source' ? $$('[data-sid]').find((r)=>r.dataset.sid === s.key) : null;
        if (active) active.classList.add('selectedProject');
        if (s.cat === 0 && s.tab === 3) active = $('.profileNav');
        if (go && active) {
            scroller.scrollTop = Math.max(0, active.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 14);
        } else if (!go) scroller.scrollTop = before;
        if (s.mode === 'work' && active && s.tab === 1 && s.focusImg > 0) {
            let g = active.querySelector('.gallery'), w = cats[s.cat].works.find((w)=>w.id === s.key);
            if (g && g.querySelector('[data-small="' + s.focusImg + '"]')) {
                gallery(g, w, s.focusImg);
                const b = g.querySelector('.selected');
                if (b) b.parentNode.scrollLeft = Math.max(0, b.offsetLeft - b.parentNode.clientWidth / 2);
            }
        }
    }
    window.applyStudio = (data, art, s, go, key, watch)=>{
        Object.assign(DATA, data);
        cats.splice(0, cats.length, ...data.cats);
        DATA.cats = cats;
        Object.assign(info, data.info);
        DATA.info = info;
        Object.assign(ART, art);
        watching = watch;
        reduce = info.motion === 'off' || info.motion !== 'on' && matchMedia('(prefers-reduced-motion:reduce)').matches;
        document.documentElement.classList.toggle('editing', !watch);
        applyProfile();
        resize();
        if (watch) {
            selection = s;
            if (!viewer.hidden) exitLight();
            reader.hidden = true;
            $('#home').removeAttribute('inert');
            cur = -1;
            detailLock = false;
            toggle(false);
            pose = 0;
            yaw = goalYaw;
            pitch = goalPitch;
            roll = rollGoal;
            draw();
            return;
        }
        displayView(s, go, key);
    };
    window.poseStudio = (v)=>{
        toggle(v);
        hover(selection.cat || -1);
    };
    function pick(mode, cat, key, tab, focus) {
        window.parent.studioPick(mode, cat, key, tab, focus);
    }
    document.addEventListener('click', (e)=>{
        if (watching || !viewer.hidden || blockClick) return;
        const t = e.target.closest('button,a,article,.detail-title,.profile,.indexnote,.ticket,.edition,.move,.legendline,.spreadTip,.barrow,.indexActions') || e.target;
        const target = e.target.closest('.leaf,[data-page]');
        const halt = ()=>{
            e.preventDefault();
            e.stopImmediatePropagation();
        };
        if (t.closest('.brand')) {
            halt();
            pick('home', 0, '', 0, e.target.closest('strong') ? 'en' : 'name');
            return;
        }
        if (e.target === reader) {
            halt();
            pick('home', 0, '', 0);
            return;
        }
        if (target) {
            const i = Number(target.dataset.i ?? target.dataset.page);
            halt();
            if (e.target.closest('.thumbs img')) {
                const list = [
                    ...target.querySelectorAll('.thumbs img')
                ];
                pick('cat', i, '', 2, 'cover' + list.indexOf(e.target));
            } else if (e.target.closest('.tab')) pick('cat', i, '', 1, 'name');
            else pick('cat', i, '', 0, 'title');
            return;
        }
        if (t.closest('.ticket,.edition,.mail,.rearstamp')) {
            halt();
            pick('home', 0, '', 0, t.closest('.mail') ? 'mail' : t.closest('.edition') ? 'area' : e.target.matches('.ticket span') ? 'subtitle' : e.target.matches('.ticket b') ? 'stamp' : 'en');
            return;
        }
        if (t.closest('.move,.spreadTip')) {
            halt();
            pick('home', 0, '', 3, t.closest('.move') ? 'drag' : 'spreadMsg');
            return;
        }
        if (t.closest('#return,#close')) {
            halt();
            pick('home', 0, '', 0);
            return;
        }
        if (t.closest('#next,#prev')) {
            halt();
            pick('cat', (cur + (t.closest('#next') ? 1 : 7)) % 8, '', 0);
            return;
        }
        if (t.closest('.profileNav')) {
            halt();
            pick('cat', 0, '', 3, 'card' + (t.closest('[data-profile]')?.dataset.profile || 0));
            return;
        }
        if (t.closest('.profile')) {
            halt();
            pick('cat', 0, '', 0, e.target.closest('h2') ? 'heading' : e.target.closest('a') ? 'mail' : e.target.closest('.contactline') ? 'loc' : e.target.matches('img') ? 'avatar' : 'bio');
            return;
        }
        if (t.closest('.sheetlinks')) {
            let j = $$('.sheetlinks button').indexOf(t);
            if (j >= 0) {
                halt();
                pick('work', cur, cats[cur].works[j].id, 0, 'name');
                return;
            }
        }
        if (t.closest('.detail-title')) {
            halt();
            let isEn = e.target.closest('.part');
            pick('cat', cur, '', isEn ? 1 : 0, isEn ? 'en' : e.target.closest('p') ? 'desc' : 'title');
            return;
        }
        if (t.closest('.barrow')) {
            halt();
            let b = t.closest('button');
            if (b?.dataset.go) pick('cat', +b.dataset.go, '', 0);
            else pick('home', 0, '', 0);
            return;
        }
        const rec = t.closest('[data-sid]');
        if (rec) {
            halt();
            let l = e.target.closest('a');
            pick('source', 7, rec.dataset.sid, l ? 1 : 0, l ? 'link' + [
                ...rec.querySelectorAll('a')
            ].indexOf(l) : e.target.matches('p') ? 'role' : e.target.matches('small') ? 'note' : 'name');
            return;
        }
        if (t.closest('.indexnote')) {
            halt();
            pick('cat', 7, '', 0, 'instructions');
            return;
        }
        const r = t.closest('[data-wid]');
        if (!r) return;
        halt();
        let tab = 0, k = 'name', el = e.target;
        if (el.closest('.gallery')) {
            tab = 1;
            k = 'cap' + (el.closest('[data-img]')?.dataset.img ?? el.closest('[data-small]')?.dataset.small ?? r.querySelector('.gallery').dataset.start);
        } else if (el.closest('a')) {
            tab = 2;
            k = 'link' + [
                ...r.querySelectorAll('a')
            ].indexOf(el.closest('a'));
        } else if (el.closest('.work-top')) k = 'role';
        else if (el.closest('.metric')) k = 'metric';
        else if (el.closest('.note')) k = 'source';
        else if (el.closest('p')) k = 'desc';
        else if (el.closest('.draw')) k = 'draw';
        pick('work', cur, r.dataset.wid, tab, k);
    }, true);
    document.addEventListener('keydown', (e)=>{
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
            e.preventDefault();
            parent.saveDraft();
            return;
        }
        if (watching && e.key === 'Escape' && cur < 0 && !open) {
            parent.endStudio();
            return;
        }
        if (!watching && e.target.tagName !== 'INPUT' && [
            'ArrowLeft',
            'ArrowRight',
            'Escape'
        ].includes(e.key)) {
            e.stopImmediatePropagation();
            if (e.key === 'Escape') pick('home', 0, '', 0);
            else pick('cat', (Math.max(0, cur) + (e.key === 'ArrowRight' ? 1 : 7)) % 8, '', 0);
        }
    }, true);
})();
