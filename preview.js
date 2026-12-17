const frame = $('folio');
let cacheKeys = new Set();

function combine(interactive = false) {
    const data = previewData(), art = pickAssets(data);
    if (interactive) cacheKeys = new Set(Object.keys(art));
    const values = {
        __PAGE__: enc(data.info.name + ' · ' + data.info.tabTitle),
        __SUMMARY__: enc(data.info.heading),
        __DATA__: json(data),
        __ART__: json(art),
        '<!--EDIT_HOOK-->': interactive ? '<scr' + 'ipt>' + hook + '</scr' + 'ipt>' : ''
    };
    return template.replace(/__PAGE__|__SUMMARY__|__DATA__|__ART__|<!--EDIT_HOOK-->/g, (k)=>values[k]);
}

function startFrame() {
    frameReady = false;
    frame.onload = ()=>{
        if (typeof frame.contentWindow.applyStudio !== 'function') return;
        frameReady = true;
        fit();
        update(true);
    };
    frame.srcdoc = combine(true);
}

function fit() {
    const stage = $('stage'), mount = $('mount');
    if (!stage.clientWidth) return;
    let compact = innerWidth <= 900, small = compact ? stage.clientWidth < 610 : phone;
    let inset = inPreview && !phone ? 0 : compact ? 10 : Math.max(15, stage.clientWidth * .029);
    let w = stage.clientWidth - inset * 2, h = stage.clientHeight - inset * 2;
    if (small && !compact) {
        w = Math.min(390, w);
        h = Math.min(844, h);
    }
    const landscape = !small && w / h > 1.2;
    const baseW = small ? compact ? w : 390 : inPreview || compact ? w : Math.max(w, landscape ? 1150 : 964);
    const baseH = small ? compact ? h : 844 : inPreview || compact ? h : Math.max(690, Math.min(h / w * baseW, 1080));
    const ratio = Math.min(w / baseW, h / baseH);
    frame.style.width = baseW + 'px';
    frame.style.height = baseH + 'px';
    frame.style.transform = 'scale(' + ratio + ')';
    mount.style.width = baseW * ratio + 'px';
    mount.style.height = baseH * ratio + 'px';
}

function update(go = false, key = '') {
    clearTimeout(refreshTimer);
    fit();
    if (!frameReady) return;
    let payload = {};
    for(const k in assets)if (!cacheKeys.has(k)) {
        cacheKeys.add(k);
        payload[k] = assets[k];
    }
    frame.contentWindow.applyStudio(previewData(), payload, {
        ...sel
    }, go, key, inPreview);
}

function showPose(v) {
    if (!frameReady) return;
    frame.contentWindow.poseStudio(v);
    if (innerWidth <= 900) setScreen('main');
}

function setDevice(v) {
    phone = v;
    $('desktop').classList.toggle('active', !v);
    $('phone').classList.toggle('active', v);
    document.body.classList.toggle('phone', v);
    fit();
    update(true);
}

function watch(v) {
    inPreview = v;
    document.body.classList.toggle('watch', v);
    $('stop').hidden = !v;
    fit();
    update(true);
    if (v) frame.focus();
    else if (innerWidth <= 900) setScreen('main');
}
window.studioPick = (m, c, k, t, f)=>{
    if (inPreview) return;
    const preserve = m === sel.mode && c === sel.cat && k === sel.key && t === sel.tab;
    goto(m, c, k, t, f, preserve);
    if (f && f.startsWith('cap')) {
        sel.focusImg = Number(f.slice(3));
        update(false);
    }
};
window.endStudio = ()=>watch(false);
$('desktop').onclick = ()=>setDevice(false);
$('phone').onclick = ()=>setDevice(true);
$('watch').onclick = ()=>watch(true);
$('stop').onclick = ()=>watch(false);
window.addEventListener('resize', fit);
if (window.ResizeObserver) new ResizeObserver(fit).observe($('stage'));
