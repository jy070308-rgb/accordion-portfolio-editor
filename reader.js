
function motion(node, frames, options) {
    const tween = node.animate(frames, options);
    const timer = setTimeout(()=>{
        if (tween.playState === 'running' || tween.pending) {
            try {
                tween.finish();
            } catch (_) {
                tween.cancel();
            }
        }
    }, options.duration + 60);
    const clear = ()=>clearTimeout(timer);
    tween.addEventListener('finish', clear, {
        once: true
    });
    tween.addEventListener('cancel', clear, {
        once: true
    });
    return tween;
}
let lastFocus, lightWork = null, lightID = 0, lightState = {}, points = new Map(), finger = null, pinch = null;
const OS = ()=>reduce ? 'instant' : 'smooth';

function link(pair, cl = 'portfolio-link') {
    return '<a class="' + cl + '" rel="noopener noreferrer" target="_blank" href="' + esc(pair[1]) + '">' + esc(pair[0]) + icon('out') + '</a>';
}

function links(aa) {
    return aa.length ? '<div class="project-refs">' + aa.map((p)=>link(p)).join('') + '</div>' : '';
}

function textCore(q, t) {
    let x = $(q);
    if (!x) return;
    let node = [
        ...x.childNodes
    ].find((n)=>n.nodeType === 3);
    if (node) node.data = t;
    else x.append(document.createTextNode(t));
}

function applyProfile(init = false) {
    const r = document.documentElement.style;
    for (const [key, v] of Object.entries({
        ink: info.foreground,
        canvas: info.canvas,
        base: info.bg,
        heading: info.headline / 100,
        body: info.body + 'px',
        fog: info.blur + 'px',
        font: {
            system: '"Helvetica Neue",Arial,"PingFang SC","Microsoft YaHei",sans-serif',
            serif: '"Songti SC",STSong,"Noto Serif CJK SC",serif',
            round: '"Yuanti SC","YouYuan","PingFang SC",sans-serif'
        }[info.font]
    }))r.setProperty('--' + key, v);
    document.title = info.name + ' · ' + info.tabTitle;
    $('.brand b').textContent = info.name;
    $('.brand strong').textContent = info.en;
    $('.edition').innerHTML = esc(info.area) + '<i></i>' + esc(info.stamp) + ' ' + esc(info.years);
    $('.mail').hidden = !info.mail;
    $('.mail span').textContent = info.mail;
    $('.mail').href = 'mailto:' + info.mail;
    $('.rearstamp b').textContent = $('.ticket div').textContent = info.en;
    $('.rearstamp small').textContent = info.area + '   •   ' + info.years;
    $('.ticket div').style.fontSize = Math.min(33, 242 / Math.max(1, info.en.length)) + 'px';
    $('.ticket b').textContent = info.stamp;
    $('.ticket span').innerHTML = esc(info.name) + '<i></i>' + esc(info.subtitle);
    textCore('.move', info.drag);
    textCore('#reset', info.reset);
    textCore('.all', cats[7].name);
    textCore('#return', info.returnText);
    $('.spreadTip').textContent = info.spreadMsg;
    $('#action span').textContent = open ? info.close : info.snap;
    leaves.forEach((leaf, i)=>{
        let c = cats[i];
        leaf.setAttribute('aria-label', '打开' + c.name);
        tint(leaf, c);
        tint(labels[i], c);
        labels[i].textContent = c.name;
        const tab = leaf.querySelector('.tab');
        tab.textContent = c.name;
        tab.style.fontSize = Math.min(16, 73 / Math.max(1, c.name.length)) + 'px';
        leaf.querySelector('.pagehead > span').textContent = c.title;
        leaf.querySelector('.sheet-id').textContent = num(i + 1) + '  /  ' + c.en;
        if (!init) leaf.querySelector('.thumbs').innerHTML = c.cover.map((x)=>'<span>' + pic(x, '', true) + '</span>').join('');
    });
}

function bio() {
    const pars = info.bio.split(/\n+/).filter(Boolean).map((t)=>'<p>' + esc(t).replace(/(@[\u4e00-\u9fa5a-z0-9_]+)/gi, '<strong>$1</strong>') + '</p>').join('');
    return '<div class="profile' + (!info.avatar ? ' no-face' : '') + '"><div class="profile-copy"><h2>' + esc(info.heading) + '</h2>' + pars + '<div class="contactline">' + (info.mail ? '<a href="mailto:' + esc(info.mail) + '">' + esc(info.mail) + '</a>' : '') + '<span>' + esc(info.loc) + '</span></div></div>' + (info.avatar ? pic(info.avatar, info.name) : '') + '</div><div class="profileNav">' + info.cards.map((a, j)=>'<button data-profile="' + j + '">' + (a.image ? pic(a.image, a.label, true) : '') + '<span>' + esc(a.label) + icon('arrow') + '</span></button>').join('') + '</div>';
}
$('#body').addEventListener('click', (e)=>{
    const b = e.target.closest('[data-profile]');
    if (!b) return;
    const card = info.cards[+b.dataset.profile];
    if (!card) return;
    switchTo(card.cat);
    if (card.project > 0) {
        let row = $('#w' + card.project);
        if (row) scroller.scrollTop = row.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    }
});

function gallery(el1, w, start = 0) {
    const len = w.media.length, spread = w.spread > 1, count = Math.min(w.spread || 1, len);
    let ids = spread ? Array.from({
        length: count
    }, (_, i)=>(i + start) % len) : [
        start
    ];
    const cap = (i)=>w.caps[i] || w.name;
    el1.innerHTML = '<div class="display">' + ids.map((i)=>'<button class="big" aria-label="放大查看' + esc(cap(i)) + '" data-img="' + i + '">' + pic(w.media[i], cap(i)) + '</button>').join('') + '<div class="zoom-ind">' + icon('zoom') + '</div></div>' + (len > count ? '<div class="filmstrip">' + w.media.map((k, i)=>'<button class="' + (i === start ? 'selected' : '') + '" data-small="' + i + '" aria-label="查看第 ' + (i + 1) + ' 张，' + esc(cap(i)) + '">' + pic(k, '', true) + '</button>').join('') + '</div>' : '') + '<div class="legendline"><span>' + esc(count > 1 ? ids.map(cap).join(' · ') : cap(start)) + '</span><span>' + (len > 1 ? count > 1 ? '× ' + num(len) : num(start + 1) + ' / ' + num(len) : '') + '</span></div>';
    el1.dataset.start = start;
    el1.querySelectorAll('[data-img]').forEach((b)=>b.onclick = ()=>light(w, +b.dataset.img));
    el1.querySelectorAll('[data-small]').forEach((b)=>b.onclick = ()=>{
            let k = +b.dataset.small;
            gallery(el1, w, k);
            let newb = el1.querySelector('[data-small="' + k + '"]');
            newb.focus({
                preventScroll: true
            });
            const row = newb.parentElement;
            row.scrollLeft = Math.max(0, newb.offsetLeft - row.clientWidth / 2);
        });
}

function renderWorks(c) {
    const root = $('#body');
    if (c.works.length > 1) {
        const quick = el('div', 'sheetlinks', root.querySelector('.detail-title'));
        c.works.forEach((w, i)=>{
            let q = el('button', '', quick);
            q.innerHTML = esc(w.short || w.name) + icon('arrow');
            q.onclick = ()=>{
                let a = $('#w' + i);
                scroller.scrollTo({
                    top: scroller.scrollTop + a.getBoundingClientRect().top - scroller.getBoundingClientRect().top,
                    behavior: OS()
                });
            };
        });
    }
    c.works.forEach((w, i)=>{
        let row = el('article', 'project' + (!w.media.length ? ' textwork' : ''), root);
        row.id = 'w' + i;
        row.dataset.wid = w.id;
        row.classList.add('place-' + w.position);
        row.style.setProperty('--ih', w.height + 'vh');
        let inf = el('div', 'detail-copy', row);
        inf.innerHTML = '<div class="work-top"><span>' + num(i + 1) + '</span>' + esc(w.role) + '</div><h2>' + esc(w.name) + '</h2>' + (w.desc ? '<p>' + esc(w.desc) + '</p>' : '') + (w.metric ? '<div class="metric">' + esc(w.metric) + '</div>' : '') + (w.source ? '<div class="note">' + esc(w.source) + '</div>' : '');
        if (w.media.length) {
            inf.insertAdjacentHTML('beforeend', links(w.links));
            let g = el('div', 'gallery', row);
            gallery(g, w);
            if (w.special === 'draw' && w.media.length > 1) {
                let b = el('button', 'draw', inf);
                b.innerHTML = icon('resetIcon') + esc(w.draw);
                b.onclick = ()=>{
                    let next = (+g.dataset.start + 1 + Math.floor(Math.random() * (w.media.length - 1))) % w.media.length;
                    gallery(g, w, next);
                    if (g.animate && !reduce) motion(g, [
                        {
                            transform: 'translateY(6px) rotate(-2deg)',
                            opacity: .45
                        },
                        {
                            transform: 'translateY(-6px) rotate(1deg)'
                        },
                        {
                            transform: 'none',
                            opacity: 1
                        }
                    ], {
                        duration: 395,
                        easing: 'ease-out'
                    });
                    if (innerWidth < 680) g.scrollIntoView({
                        block: 'nearest',
                        behavior: OS()
                    });
                };
            }
        } else row.insertAdjacentHTML('beforeend', links(w.links));
    });
}

function renderIndex() {
    const root = $('#body'), filters = info.indexFilters;
    root.insertAdjacentHTML('beforeend', '<div class="indexActions">' + filters.map((s, i)=>'<button data-filter="' + i + '" class="' + (!i ? 'on' : '') + '">' + esc(s) + '</button>').join('') + '<input type="search" aria-label="搜索作品或分工" placeholder="' + esc(info.search) + '"></div><p class="indexnote">' + esc(info.indexes) + '　' + esc(info.signature) + '<br>' + esc(info.instructions) + '</p><div id="rows"></div>');
    let activeFilter = 0;
    const inp = $('.indexActions input');
    function find() {
        const values = inp.value.trim().toLowerCase();
        const set = DATA.sources.filter((it)=>(!activeFilter || it.platform === [
                '',
                '公众号',
                '小红书',
                '转载',
                ''
            ][activeFilter] || activeFilter === 4 && it.kind === '分享') && [
                info.name,
                it.platform === '小红书' ? info.signature : '',
                it.platform,
                it.name,
                it.aliases,
                it.role,
                it.note,
                it.project == null ? '' : cats[it.cat].works[it.project].name,
                it.cat == null ? '故事分享' : cats[it.cat].name,
                ...it.links.map((l)=>l[0])
            ].join(' ').toLowerCase().includes(values));
        const rows = $('#rows');
        rows.innerHTML = set.length ? set.map((x)=>'<article class="record" data-sid="' + esc(x.id) + '"><div class="label" style="--color:' + (x.platform === '公众号' ? '#3ac096' : x.platform === '小红书' ? '#f8646b' : '#9295ad') + '">' + esc(x.platform) + '</div><div><h3>' + esc(x.name) + '</h3><p>' + esc(x.role) + '</p><small>' + esc(x.note) + (x.kind === '分享' ? ' · 故事分享' : '') + '</small></div><div class="refs">' + (x.project == null ? '' : '<button class="extraLink inside" data-target="' + x.cat + '-' + x.project + '">' + esc(info.view) + icon('arrow') + '</button>') + x.links.map((b)=>link(b, 'extraLink')).join('') + '</div></article>').join('') : '<p class="empty">' + esc(info.empty) + '</p>';
    }
    $('#rows').onclick = (e)=>{
        const b = e.target.closest('[data-target]');
        if (!b) return;
        const [cat, work] = b.dataset.target.split('-').map(Number);
        hover(cat);
        paintPage(cat, false);
        const row = $('#w' + work);
        if (row) {
            scroller.scrollTop = row.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
            row.tabIndex = -1;
            row.focus({
                preventScroll: true
            });
        }
    };
    inp.addEventListener('input', find);
    $$('[data-filter]').forEach((b)=>b.onclick = ()=>{
            activeFilter = Number(b.dataset.filter);
            $$('[data-filter]').forEach((btn)=>btn.classList.toggle('on', b === btn));
            find();
        });
    find();
}

function paintPage(i, animate) {
    cur = i;
    const c = cats[i];
    tint(paper, c);
    $('#current').textContent = num(i + 1) + '　' + c.name;
    reader.setAttribute('aria-label', c.title);
    const root = $('#body');
    root.innerHTML = '<div class="detail-title"><div class="part">' + num(i + 1) + ' / ' + esc(c.en) + '</div><h1>' + esc(c.title) + '</h1><p>' + esc(c.desc) + '</p></div>';
    if (i === 0) root.insertAdjacentHTML('beforeend', bio());
    else if (i === 7) renderIndex();
    else renderWorks(c);
    const f = el('div', 'barrow', root);
    f.innerHTML = '<button class="extraLink" data-go="7">' + (i === 7 ? esc(info.backTo) : esc(info.jumpIndex)) + '</button><button class="advance" data-go="' + (i + 1) % 8 + '">' + (i === 7 ? esc(cats[0].name) : esc(info.next) + '　' + esc(cats[i + 1].name)) + icon('arrow') + '</button>';
    if (i === 7) {
        f.firstChild.removeAttribute('data-go');
        f.firstChild.onclick = leave;
    }
    root.querySelectorAll('[data-go]').forEach((b)=>b.onclick = ()=>switchTo(+b.dataset.go));
    scroller.scrollTop = 0;
    if (animate && root.animate && !reduce) motion(root, [
        {
            opacity: .35,
            transform: 'translateX(17px)'
        },
        {
            opacity: 1,
            transform: 'none'
        }
    ], {
        duration: 265,
        easing: 'ease-out'
    });
}

function land(i, backward) {
    if (reduce || !paper.animate) return null;
    const box = leaves[i].getBoundingClientRect(), target = paper.getBoundingClientRect(), x = box.left - target.left, y = box.top - target.top, sx = clamp(.2, box.width / target.width, .96), sy = clamp(.15, box.height / target.height, .88);
    const frames = [
        {
            transform: 'translate(' + x + 'px,' + y + 'px) scale(' + sx + ',' + sy + ') rotate(3deg)',
            opacity: .18,
            borderRadius: '24px',
            offset: 0
        },
        {
            transform: 'translate(' + x * .82 + 'px,' + (y * .67 - 105) + 'px) scale(' + Math.min(.93, sx + .13) + ',' + Math.max(.59, sy + .15) + ') rotate(-2.5deg)',
            opacity: 1,
            offset: .34
        },
        {
            transform: 'translate(0,2px) scale(1.003)',
            opacity: 1,
            offset: .87
        },
        {
            transform: 'none',
            opacity: 1,
            offset: 1
        }
    ];
    return motion(paper, frames, {
        duration: backward ? 350 : 580,
        direction: backward ? 'reverse' : 'normal',
        easing: 'cubic-bezier(.28,.72,.19,1)'
    });
}

function visit(i) {
    if (detailLock || cur >= 0 || blockClick) return;
    if (!open) toggle(true);
    else homePose();
    lastFocus = document.activeElement;
    detailLock = true;
    hover(i);
    let wait = reduce ? 0 : pose < .42 ? 385 : 125;
    setTimeout(()=>{
        reader.hidden = false;
        $('#home').setAttribute('inert', '');
        paintPage(i, false);
        if (!reduce && reader.animate) motion(reader, [
            {
                background: 'rgba(42,48,65,0)',
                backdropFilter: 'blur(0)'
            },
            {
                background: 'rgba(42,48,65,.32)',
                backdropFilter: 'blur(14px)'
            }
        ], {
            duration: 470
        });
        land(i, false);
        $('#close').focus({
            preventScroll: true
        });
        detailLock = false;
    }, wait);
}

function switchTo(i) {
    if (detailLock) return;
    i = (i + 8) % 8;
    hover(i);
    paintPage(i, true);
}

function leave() {
    if (!viewer.hidden) {
        exitLight();
        return;
    }
    if (cur < 0 || detailLock) return;
    detailLock = true;
    paper.getAnimations && paper.getAnimations().forEach((x)=>x.cancel());
    let a = land(cur, true);
    let closed = false;
    function done() {
        if (closed) return;
        closed = true;
        reader.hidden = true;
        $('#home').removeAttribute('inert');
        const idx = cur;
        cur = -1;
        $('#body').replaceChildren();
        hover(-1);
        detailLock = false;
        if (lastFocus && lastFocus !== document.body && lastFocus.isConnected) lastFocus.focus({
            preventScroll: true
        });
        else labels[idx].focus({
            preventScroll: true
        });
    }
    if (a) {
        a.onfinish = done;
        a.oncancel = done;
        setTimeout(done, 450);
        if (reader.animate) motion(reader, [
            {
                opacity: 1
            },
            {
                opacity: 0
            }
        ], {
            duration: 350
        });
    } else done();
}
$('#prev').onclick = ()=>switchTo(cur - 1);
$('#next').onclick = ()=>switchTo(cur + 1);
$('#return').onclick = $('#close').onclick = leave;
reader.onclick = (e)=>{
    if (e.target === reader) leave();
};
const cv = $('#lightCanvas');
let lightFocus;

function light(work, id) {
    lightFocus = document.activeElement;
    lightWork = work;
    viewer.hidden = false;
    reader.setAttribute('inert', '');
    $('#endZoom').focus({
        preventScroll: true
    });
    loadLight(id);
}

function exitLight() {
    viewer.hidden = true;
    reader.removeAttribute('inert');
    cv.replaceChildren();
    lightWork = null;
    points.clear();
    finger = null;
    pinch = null;
    if (lightFocus) lightFocus.focus({
        preventScroll: true
    });
}

function loadLight(i) {
    const a = lightWork.media;
    lightID = (i + a.length) % a.length;
    const note = lightWork.caps[lightID] || '';
    $('#lightName').textContent = lightWork.name;
    $('#lightCount').textContent = num(lightID + 1) + ' / ' + num(a.length);
    $('#lightCaption').textContent = note || info.enlarge;
    $('#lightCaption').hidden = false;
    $('.lightArrow').hidden = $('#lightNext').hidden = a.length < 2;
    const image = new Image();
    image.alt = note || lightWork.name;
    image.draggable = false;
    lightState = {
        zoom: 1,
        x: 0,
        y: 0,
        img: image
    };
    image.onload = ()=>{
        if (lightState.img === image) updateZoom();
    };
    cv.replaceChildren(image);
    image.src = ART[a[lightID]];
}

function updateZoom() {
    let s = lightState;
    if (!s.img || !s.img.naturalWidth || !lightWork) return;
    const W = innerWidth, H = innerHeight;
    let r = Math.min((W - (W < 620 ? 24 : 140)) / s.img.naturalWidth, (H - 139) / s.img.naturalHeight, Math.max(1, 880 / Math.max(s.img.naturalWidth, s.img.naturalHeight)));
    s.w = s.img.naturalWidth * r;
    s.h = s.img.naturalHeight * r;
    s.zoom = clamp(1, s.zoom, 5);
    const mx = Math.max(0, (s.w * s.zoom - W) / 2 + 20), my = Math.max(0, (s.h * s.zoom - H) / 2 + 68);
    s.x = clamp(-mx, s.x, mx);
    s.y = clamp(-my, s.y, my);
    s.img.style.width = s.w + 'px';
    s.img.style.height = s.h + 'px';
    s.img.style.transform = 'translate(-50%,-50%) translate(' + s.x + 'px,' + s.y + 'px) scale(' + s.zoom + ')';
    cv.style.cursor = s.zoom > 1 ? 'grab' : 'zoom-in';
    $('#magnify').style.background = s.zoom > 1 ? '#fff6' : '';
    $('#lightCaption').hidden = s.zoom > 1;
}

function zoomAt(z, x = 0, y = 0) {
    let s = lightState;
    z = clamp(1, z, 5);
    s.x = x - (x - s.x) * z / s.zoom;
    s.y = y - (y - s.y) * z / s.zoom;
    s.zoom = z;
    updateZoom();
}

function magnify(x = 0, y = 0) {
    zoomAt(lightState.zoom > 1 ? 1 : 2.4, x, y);
}
$('#magnify').onclick = ()=>magnify();
$('#lightPrev').onclick = ()=>loadLight(lightID - 1);
$('#lightNext').onclick = ()=>loadLight(lightID + 1);
$('#endZoom').onclick = exitLight;
cv.onwheel = (e)=>{
    e.preventDefault();
    zoomAt(lightState.zoom * Math.exp(-.0022 * e.deltaY), e.clientX - innerWidth / 2, e.clientY - innerHeight / 2);
};
cv.onpointerdown = (e)=>{
    cv.setPointerCapture(e.pointerId);
    points.set(e.pointerId, e);
    finger = {
        x: e.clientX,
        y: e.clientY,
        a: lightState.x,
        b: lightState.y
    };
    if (points.size === 2) {
        const [a, b] = [
            ...points.values()
        ];
        pinch = {
            d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
            z: lightState.zoom
        };
    }
};
cv.onpointermove = (e)=>{
    if (!points.has(e.pointerId)) return;
    points.set(e.pointerId, e);
    if (points.size === 2 && pinch) {
        const [a, b] = [
            ...points.values()
        ];
        zoomAt(pinch.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / Math.max(1, pinch.d));
        return;
    }
    if (!finger || pinch || lightState.zoom === 1) return;
    lightState.x = finger.a + e.clientX - finger.x;
    lightState.y = finger.b + e.clientY - finger.y;
    updateZoom();
};
cv.onpointerup = (e)=>{
    points.delete(e.pointerId);
    if (!pinch && finger) {
        const dx = e.clientX - finger.x, dy = e.clientY - finger.y;
        if (Math.hypot(dx, dy) < 8) magnify(e.clientX - innerWidth / 2, e.clientY - innerHeight / 2);
        else if (lightState.zoom === 1 && Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) loadLight(lightID + (dx < 0 ? 1 : -1));
    }
    if (!points.size) {
        pinch = null;
        finger = null;
    }
};
cv.onpointercancel = ()=>{
    points.clear();
    pinch = null;
    finger = null;
};
window.addEventListener('resize', updateZoom);
window.addEventListener('keydown', (e)=>{
    if (e.key === 'Escape') {
        if (!viewer.hidden) exitLight();
        else if (cur >= 0) leave();
        else reset();
        return;
    }
    if (e.key === 'Tab' && cur >= 0) {
        let container = viewer.hidden ? reader : viewer;
        let fields = [
            ...container.querySelectorAll('a,button,input')
        ].filter((x)=>x.getClientRects().length && !x.disabled), first = fields[0], last = fields[fields.length - 1];
        if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
        }
    }
    if (e.target.tagName === 'INPUT' || e.altKey || e.metaKey || e.ctrlKey) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const forward = e.key === 'ArrowRight' ? 1 : -1;
        if (!viewer.hidden) loadLight(lightID + forward);
        else if (cur >= 0) switchTo(cur + forward);
        else {
            goalYaw += forward * 18;
            kick();
        }
    } else if (!viewer.hidden && [
        '+',
        '=',
        '-'
    ].includes(e.key)) {
        zoomAt(lightState.zoom * (e.key === '-' ? .75 : 1.35));
    } else if (cur === -1 && /^[1-8]$/.test(e.key)) visit(+e.key - 1);
    else if (cur === -1 && !e.target.closest('button,a') && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        toggle();
    }
});
applyProfile(true);
resize();
if (document.fonts) document.fonts.ready.then(resize);
