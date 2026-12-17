const defaults = baked.defaults || Object.fromEntries([
    'font',
    'headline',
    'body',
    'foreground',
    'bg',
    'canvas',
    'blur',
    'scale',
    'rotate',
    'tilt',
    'angle',
    'spread',
    'motion'
].map((k)=>[
        k,
        info()[k]
    ]));

function editable() {
    return shell[0] + json({
        v: 1,
        data: d,
        art: pickAssets(d),
        sel,
        defaults
    }) + shell[1];
}

function download(text, filename) {
    const file = new Blob([
        text
    ], {
        type: 'text/html;charset=utf-8'
    }), u = URL.createObjectURL(file), a = document.createElement('a');
    a.href = u;
    a.download = filename + '.html';
    a.hidden = true;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(u), 60000);
}

function currentName() {
    return (info().name.trim() || '个人').replace(/[\/\\?%*:|"<>]/g, '');
}

function saveDraft() {
    if (uploading) return toast('请等图片处理完再保存');
    download(editable(), currentName() + '-作品集-可编辑版');
    dirty = false;
    lastAction = '';
    setStatus('已生成可编辑版');
    toast('请在下载文件夹确认保存。下次打开新下载的「可编辑版」继续修改。');
}

function validate() {
    function missing(mode, i, key, tab, field, hint) {
        if (inPreview) watch(false);
        $('q').value = '';
        goto(mode, i, key, tab, field);
        toast(hint);
        return false;
    }
    if (info().mail) {
        const check = document.createElement('input');
        check.type = 'email';
        check.value = info().mail;
        if (!check.validity.valid) return missing('home', 0, '', 0, 'mail', '请填写有效的联系邮箱，或清空邮箱');
    }
    for (const [i, c] of cats().entries()){
        if (!c.name.trim()) return missing('cat', i, '', 1, 'name', '请填写分类标签名称');
        const mode = i === 7 ? 'source' : 'work';
        for (const it of i === 7 ? d.sources : c.works){
            if (!it.name.trim()) return missing(mode, i, it.id, 0, 'name', '有一个标题还没填写');
            for (const [j, l] of it.links.entries()){
                const issue = !legal(l[1]) ? 'link' : !l[0].trim() ? 'label' : '';
                if (issue) return missing(mode, i, it.id, mode === 'work' ? 2 : 1, issue + j, issue === 'link' ? '请补全 https 网址，或移除这条链接' : '请填写链接按钮文字');
            }
        }
    }
    return true;
}

function publish() {
    if (uploading) return toast('请等图片处理完再导出');
    if (!validate()) return;
    download(combine(false), currentName() + '-作品集-展示版');
    toast(dirty ? '已生成展示版。要保留这次修改，请再点「保存可编辑版」。' : '已生成展示版，请到浏览器的下载文件夹查看。');
}
$('draft').onclick = saveDraft;
$('export').onclick = publish;
$('how').onclick = ()=>dialog('编辑这份作品集', '<p><b>改文字</b><br>点预览里的标题、段落或数字，在右侧输入新内容。也可以在左侧搜索作品名，选择作品后切到「文案」。按回车可在作品说明里换行。</p>' + '<p><b>改封面和个人介绍</b><br>「文件袋封面」可改姓名、邮箱、字体、底色和旋转角度。「关于我」可改简介、头像、袋口露出的图片和精选卡片。</p>' + '<p><b>改作品</b><br>点左侧分类可修改标签、配色、封面图及项目顺序。点作品可换图、改图注和链接，在「排版」里调图文位置。图里的字需在原稿修改，再换图。点「作品索引」下的记录可编辑署名、发布平台及跳转目标。</p>' + '<p><b>看效果</b><br>点「完整预览」即可旋转、展开文件袋、打开大图和链接。点「退出预览」继续编辑。窄屏可在底部切换目录、预览和编辑。</p>' + '<p><b>保存和交付</b><br>点「保存可编辑版」（⌘ / Ctrl + S），在下载文件夹里找到新文件，下次从它继续。点「导出展示版」，生成可与他人分享的独立网页。修改在本机完成，关闭前请确认文件已下载，不会自动覆盖原件。</p>' + '<div class="end"><button id="got" class="primary" onclick="dismiss()">开始编辑</button></div>');
addEventListener('keydown', (e)=>{
    if (e.isComposing) return;
    if (e.key === 'Escape') {
        if (!$('mask').hidden) dismiss();
        else if (inPreview) watch(false);
        return;
    }
    if (!e.metaKey && !e.ctrlKey) return;
    const key = e.key.toLowerCase();
    if (key === 's') {
        e.preventDefault();
        saveDraft();
        return;
    }
    if (e.target.matches('input,textarea,select') || !$('mask').hidden || inPreview) return;
    if (key === 'z' || key === 'y') {
        e.preventDefault();
        rewind(e.shiftKey || key === 'y');
    }
});
addEventListener('beforeunload', (e)=>{
    if (dirty || uploading) {
        e.preventDefault();
        e.returnValue = '';
    }
});
async function raster(im, limit, q) {
    const c = document.createElement('canvas'), ctx = c.getContext('2d');
    const ratio = Math.min(1, limit / Math.max(im.naturalWidth, im.naturalHeight));
    c.width = Math.max(1, Math.round(im.naturalWidth * ratio));
    c.height = Math.max(1, Math.round(im.naturalHeight * ratio));
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(im, 0, 0, c.width, c.height);
    let uri = c.toDataURL('image/webp', q);
    if (uri.startsWith('data:image/png') && c.width * c.height > 998400) {
        ctx.globalCompositeOperation = 'destination-over';
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, c.width, c.height);
        uri = c.toDataURL('image/jpeg', q);
    }
    if (uri.length < 40 && c.toBlob) {
        const b = await new Promise((done)=>c.toBlob(done, 'image/png'));
        if (b) uri = await new Promise((resolve, reject)=>{
            const r = new FileReader();
            r.onload = ()=>resolve(r.result);
            r.onerror = reject;
            r.readAsDataURL(b);
        });
    }
    c.width = c.height = 1;
    return uri;
}
async function ingest(files, done) {
    if (uploading || !files.length) return;
    uploading = 1;
    dialog('正在添加图片', '<p id="progress">准备中…</p>');
    $('dismiss').disabled = true;
    const keys = [];
    let bad = 0, raw = 0;
    for (const [i, file] of files.entries()){
        $('progress').textContent = '正在处理第 ' + (i + 1) + ' / ' + files.length + ' 张图片';
        try {
            if (!/\.(png|heic|heif|jpe?g|webp|avif)$/i.test(file.name)) throw Error();
            const uri = await new Promise((resolve, reject)=>{
                const r = new FileReader();
                r.onload = ()=>resolve(r.result);
                r.onerror = reject;
                r.readAsDataURL(file);
            });
            const im = new Image();
            await new Promise((resolve, reject)=>{
                im.onload = resolve;
                im.onerror = reject;
                im.src = uri;
            });
            const k = id();
            let main = '', thumb = '';
            try {
                main = await raster(im, 2160, .91);
                thumb = await raster(im, 384, .84);
            } catch (e) {}
            if (main.length < 40) {
                if (!/^data:image\/(?:jpeg|png|webp);base64,/.test(uri)) throw Error();
                main = uri;
                thumb = uri;
                if (/exif|xmp|iTXt|tEXt|zTXt|photoshop/i.test(atob(uri.split(',')[1]))) raw++;
            }
            assets[k] = main;
            assets['t' + k] = thumb.length > 40 ? thumb : main;
            keys.push(k);
        } catch (e) {
            bad++;
        }
    }
    uploading = 0;
    $('dismiss').disabled = false;
    dismiss();
    function finish() {
        if (keys.length) done(keys);
        toast(bad ? (keys.length ? '已添加 ' + keys.length + ' 张。' : '') + bad + ' 张未能读取，请换用 JPG 或 PNG 图片。' : '已添加 ' + keys.length + ' 张图片');
    }
    if (raw) ask('使用原图？', '当前浏览器无法压缩，有 ' + raw + ' 张图片可能含有拍摄时间、地点等信息。可取消并使用已移除定位的图片，或继续把原图嵌入作品集。', '使用原图', finish);
    else finish();
}

function upload(done, multi = false) {
    if (uploading) return;
    const p = $('picker');
    p.multiple = multi;
    p.value = '';
    p.onchange = ()=>ingest([
            ...p.files
        ], done);
    p.click();
}

function allowDrop() {
    return !inPreview && $('mask').hidden && isWork() && sel.tab === 1;
}
document.addEventListener('dragover', (e)=>{
    if ([
        ...e.dataTransfer.types
    ].includes('Files')) {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        panel.classList.toggle('dropping', allowDrop());
    }
});
document.addEventListener('dragleave', (e)=>{
    if (!e.relatedTarget) panel.classList.remove('dropping');
});
document.addEventListener('drop', (e)=>{
    panel.classList.remove('dropping');
    if (!e.dataTransfer.files.length) return;
    e.preventDefault();
    if (!allowDrop()) {
        toast('先选中作品，再切到「图片」并将图片拖进右侧面板。');
        return;
    }
    const w = object();
    ingest([
        ...e.dataTransfer.files
    ], (keys)=>edit(()=>{
            w.media.push(...keys);
            keys.forEach(()=>w.caps.push(''));
        }));
});
expanded.add(sel.cat);
setScreen('main');
render(true);
startFrame();
