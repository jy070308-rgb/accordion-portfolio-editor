const $ = (id)=>document.getElementById(id), all = (q, el = document)=>[
        ...el.querySelectorAll(q)
    ], clone = (x)=>JSON.parse(JSON.stringify(x)), enc = (s)=>String(s ?? '').replace(/[&<>"']/g, (c)=>({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[c]), ico = (k)=>'<svg viewBox="0 0 24 24" class="ic" aria-hidden="true"><use href="#i-' + k + '"/></svg>', json = (x)=>JSON.stringify(x).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026'), id = ()=>'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
const shell = (()=>{
    const node = $('payload'), payload = node.textContent;
    node.textContent = '';
    const raw = '<!doctype html>\n' + document.documentElement.outerHTML;
    node.textContent = payload;
    const start = raw.indexOf('>', raw.indexOf('id="payload"')) + 1;
    return [
        raw.slice(0, start),
        raw.slice(start)
    ];
})();
const baked = JSON.parse($('payload').textContent), assets = baked.art;
let d = baked.data, sel = baked.sel || {
    mode: 'home',
    cat: 0,
    tab: 0
}, expanded = new Set([
    1
]), past = [], future = [], lastAction = '', lastTime = 0, dirty = false, inPreview = false, phone = false, frameReady = false, screen = 'main', alertTimer, uploading = 0, refreshTimer;
const cats = ()=>d.cats, info = ()=>d.info, category = ()=>d.cats[sel.cat], isWork = ()=>sel.mode === 'work', object = ()=>isWork() ? category().works.find((w)=>w.id === sel.key) : sel.mode === 'source' ? d.sources.find((x)=>x.id === sel.key) : sel.mode === 'cat' ? category() : info();

function locate(data, key) {
    for(let c = 1; c <= 6; c++){
        let i = data.cats[c].works.findIndex((w)=>w.id === key);
        if (i >= 0) return {
            cat: c,
            project: i
        };
    }
    return null;
}
const groups = ()=>d.cats.flatMap((c)=>c.works), str = (x)=>String(x ?? ''), n2 = (i)=>String(i).padStart(2, '0');
const legal = (url)=>{
    try {
        return !!url && new URL(url).protocol === 'https:';
    } catch (e) {
        return false;
    }
};

function previewData() {
    const out = clone(d);
    for (const x of out.sources){
        const dest = locate(out, x.target);
        x.cat = dest?.cat ?? (x.topic !== 'c0' ? Number(x.topic.slice(1)) : null);
        x.project = dest?.project ?? null;
    }
    out.info.cards = out.info.cards.flatMap((x)=>{
        let to = locate(out, x.key);
        return to ? [
            {
                ...x,
                ...to
            }
        ] : [];
    });
    for (const x of [
        ...out.sources,
        ...out.cats.flatMap((c)=>c.works)
    ])x.links = x.links.filter((l)=>l[0].trim() && legal(l[1]));
    return out;
}

function pickAssets(data) {
    const bundle = {}, use = (x)=>{
        if (x && assets[x]) {
            bundle[x] = assets[x];
            bundle['t' + x] = assets['t' + x] || assets[x];
        }
    };
    use(data.info.avatar);
    data.info.cards.forEach((c)=>use(c.image));
    data.cats.forEach((c)=>{
        c.cover.forEach(use);
        c.works.forEach((w)=>w.media.forEach(use));
    });
    return bundle;
}

function setStatus(message, changed = false) {
    $('status').textContent = message;
    $('status').classList.toggle('changed', changed);
}

function liveStatus() {
    setStatus('有修改未保存', true);
    $('undo').disabled = !past.length;
    $('redo').disabled = !future.length;
}

function remember(token = '') {
    const now = Date.now();
    if (!token || lastAction !== token || now - lastTime > 1450) {
        past.push(clone({
            d,
            sel
        }));
        if (past.length > 75) past.shift();
    }
    lastTime = now;
    lastAction = token;
    future = [];
    dirty = true;
    liveStatus();
}

function rewind(redo) {
    let from = redo ? future : past, to = redo ? past : future;
    if (!from.length || uploading) return;
    lastAction = '';
    to.push(clone({
        d,
        sel
    }));
    let state = from.pop();
    d = state.d;
    sel = state.sel;
    dirty = true;
    expanded.add(sel.cat);
    liveStatus();
    render(true);
    toast(redo ? '已重做' : '已撤销');
}

function toast(t) {
    clearTimeout(alertTimer);
    $('toast').hidden = false;
    $('toast').textContent = t;
    alertTimer = setTimeout(()=>$('toast').hidden = true, 3300);
}

function dialog(t, html) {
    $('mask').hidden = false;
    $('dialogTitle').textContent = t;
    $('dialogBody').innerHTML = html;
    $('dialogBody').scrollTop = 0;
    $('dismiss').focus({
        preventScroll: true
    });
}

function dismiss() {
    if (uploading) return;
    $('mask').hidden = true;
    $('dialogBody').replaceChildren();
}

function ask(title, desc, yes, fn) {
    dialog(title, '<p>' + enc(desc) + '</p><div class="end"><button data-no>取消</button><button class="primary" data-yes>' + enc(yes) + '</button></div>');
    document.querySelector('[data-yes]').onclick = ()=>{
        dismiss();
        fn();
    };
    document.querySelector('[data-no]').onclick = dismiss;
}

function setScreen(s) {
    screen = s;
    document.body.dataset.screen = s;
    all('[data-screen]', $('mobilebar')).forEach((b)=>b.classList.toggle('active', b.dataset.screen === s));
    fit();
}

function safeColor(v) {
    return /^#[\da-f]{6}$/i.test(v) ? v : '#ffcf36';
}

function palette() {
    const c = category();
    document.documentElement.style.setProperty('--tone', safeColor(c.color));
    document.documentElement.style.setProperty('--wash', safeColor(c.paper) + 'a8');
    $('documentName').textContent = info().en;
}

function goto(mode, cat = 0, key = '', tab = 0, focus = null, fromFrame = false) {
    if (inPreview) return;
    lastAction = '';
    sel = {
        mode,
        cat,
        key,
        tab
    };
    if (mode !== 'home') expanded.add(cat);
    if (innerWidth <= 900) setScreen('panel');
    render(!fromFrame, focus, fromFrame);
}

function rerender(go = false) {
    let pos = $('inspector').scrollTop;
    render(go);
    $('inspector').scrollTop = pos;
}

function edit(fn, go = false) {
    remember();
    fn();
    rerender(go);
}

function move(list, a, b) {
    if (a === b || a < 0 || b < 0 || b >= list.length) return;
    list.splice(b, 0, list.splice(a, 1)[0]);
}

function changeCategory(w, cat) {
    if (cat === sel.cat) return;
    remember();
    let old = category();
    old.works.splice(old.works.indexOf(w), 1);
    d.cats[cat].works.push(w);
    sel.cat = cat;
    expanded.add(cat);
    render(true);
}

function addWork(cat = 1) {
    if (cat < 1 || cat > 6) cat = 1;
    remember();
    const w = {
        id: id(),
        name: '新作品',
        role: '',
        short: '',
        desc: '',
        metric: '',
        source: '',
        media: [],
        caps: [],
        links: [],
        position: 'right',
        height: 50,
        spread: 1,
        special: '',
        draw: '抽一句回答'
    };
    d.cats[cat].works.push(w);
    $('q').value = '';
    goto('work', cat, w.id, 0, 'name');
}

function addSource(target = '') {
    remember();
    const w = groups().find((w)=>w.id === target), x = {
        id: id(),
        target,
        topic: target ? 'c' + locate(d, target).cat : 'c0',
        name: w ? w.name : '新发布记录',
        role: w?.role || '',
        platform: '小红书',
        kind: '笔记',
        note: '',
        aliases: '',
        links: w ? clone(w.links) : []
    };
    d.sources.push(x);
    $('q').value = '';
    goto('source', 7, x.id, 0, 'name');
}

function unlinkMedia(old, next = '') {
    if (groups().some((w)=>w.media.includes(old))) return;
    for (const c of cats())c.cover = c.cover.map((k)=>k === old ? next : k).filter(Boolean);
    for (const card of info().cards){
        if (old === card.image) card.image = next || groups().find((w)=>w.id === card.key)?.media[0] || '';
    }
}

function removeWork(w) {
    const refs = d.sources.filter((s)=>s.target === w.id);
    ask('移除这组作品？', w.name + ' 将从展示页移除。' + (refs.length ? '关联的 ' + refs.length + ' 条署名记录会保留，可在「作品索引」中另行删除。' : '') + '可以撤销。', '移除作品', ()=>{
        remember();
        const c = category();
        c.works.splice(c.works.indexOf(w), 1);
        for (const r of refs){
            r.target = '';
            r.topic = c.id;
        }
        info().cards = info().cards.filter((x)=>x.key !== w.id);
        for (const k of w.media)unlinkMedia(k);
        goto('cat', sel.cat);
    });
}

function turnWork(w, delta) {
    const list = category().works, i = list.indexOf(w);
    edit(()=>move(list, i, i + delta), true);
}
