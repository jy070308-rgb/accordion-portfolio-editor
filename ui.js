const list = $('outline'), panel = $('inspector');
let actions = [], bindings = [], navs = [];

function cmd(label, fn, css = '', title = '', disable = false) {
    let i = actions.push(fn) - 1;
    return '<button type="button" class="' + css + '" data-cmd="' + i + '" ' + (title ? 'title="' + enc(title) + '" aria-label="' + enc(title) + '"' : '') + (disable ? ' disabled' : '') + '>' + label + '</button>';
}

function field(obj, key, label, opts = {}) {
    const n = bindings.push({
        obj,
        key,
        ...opts
    }) - 1, v = obj[key] ?? '';
    const params = ' data-bind="' + n + '" data-key="' + enc(opts.slug ?? key) + '" ' + (opts.limit ? 'maxlength="' + opts.limit + '" ' : '') + 'placeholder="' + enc(opts.ph || '') + '" ';
    const op = (p)=>'<option ' + (String(p[0]) === String(v) ? 'selected ' : '') + 'value="' + enc(p[0]) + '">' + enc(p[1]) + '</option>';
    let content = opts.choices ? '<select' + params + '>' + opts.choices.map(op).join('') + '</select>' : opts.rows ? '<textarea' + params + ' rows="' + opts.rows + '">' + enc(v) + '</textarea>' : opts.range ? '<input type="range" min="' + opts.range[0] + '" max="' + opts.range[1] + '" step="' + (opts.range[2] || 1) + '" value="' + enc(v) + '"' + params + '>' : '<input type="' + (opts.type || 'text') + '" value="' + enc(v) + '"' + params + '>';
    return '<label class="field"><span>' + enc(label) + (opts.range ? '<output class="value">' + enc(v) + (opts.unit || '') + '</output>' : '') + '</span>' + content + (opts.tip ? '<small>' + enc(opts.tip) + '</small>' : '') + '</label>';
}

function head(label, side = '') {
    return '<div class="minihead"><h3>' + enc(label) + '</h3>' + side + '</div>';
}

function pair(a, b) {
    return '<div class="pair">' + a + b + '</div>';
}

function note(s) {
    return '<p class="note">' + enc(s) + '</p>';
}
const cut = '<hr class="cut">';

function order(i, n, fn) {
    return '<div class="row">' + cmd('↑', ()=>fn(i - 1), 'soft', '上移', !i) + cmd('↓', ()=>fn(i + 1), 'soft', '下移', i === n - 1) + '</div>';
}

function image(k) {
    return k && assets[k] ? '<img alt="" src="' + enc(assets['t' + k] || assets[k]) + '">' : '<span class="placeholder"></span>';
}

function zoom(k) {
    if (k && assets[k]) dialog('查看图片', '<img class="photoView" alt="作品图片" src="' + enc(assets[k]) + '">');
}

function assignImage(k, label, replace, remove, uploadOnly = false) {
    return '<div class="thumb">' + cmd(image(k), ()=>zoom(k), '', '放大查看') + '<div><b>' + enc(label) + '</b><div class="row">' + (uploadOnly ? '' : cmd('从图库选', ()=>chooseImage(replace), 'soft')) + cmd(k ? '换图' : '选择图片', ()=>upload((keys)=>replace(keys[0])), 'soft') + (remove ? cmd('移除', remove, 'warn') : '') + '</div></div></div>';
}

function chooseImage(callback) {
    const entries = [], seen = new Set();
    groups().forEach((w)=>w.media.forEach((k, j)=>{
            if (!seen.has(k)) {
                seen.add(k);
                entries.push([
                    k,
                    w.caps[j] || w.name
                ]);
            }
        }));
    cats().forEach((c)=>c.cover.forEach((k)=>{
            if (!seen.has(k)) {
                seen.add(k);
                entries.push([
                    k,
                    c.name
                ]);
            }
        }));
    dialog('选择一张作品图', '<input class="inputbox" id="findpic" type="search" placeholder="搜索项目名或图注"><div class="pickgrid">' + entries.map(([k, title], i)=>'<button title="' + enc(title) + '" data-pick="' + i + '">' + image(k) + '<small>' + enc(title) + '</small></button>').join('') + '</div><div class="end"><button id="local" class="primary">从电脑选择</button></div>');
    const buttons = all('[data-pick]', $('dialogBody'));
    buttons.forEach((b, i)=>b.onclick = ()=>{
            dismiss();
            callback(entries[i][0]);
        });
    $('findpic').oninput = (e)=>buttons.forEach((b)=>b.hidden = !b.title.toLowerCase().includes(e.target.value.toLowerCase().trim()));
    $('local').onclick = ()=>{
        dismiss();
        upload((keys)=>callback(keys[0]));
    };
}

function renderNav() {
    navs = [];
    const q = $('q').value.trim().toLowerCase();
    const make = (fn, html, cls = '', title = '')=>'<button class="' + cls + '" title="' + enc(title) + '" data-nav="' + (navs.push(fn) - 1) + '">' + html + '</button>';
    const row = (active, s, css = '', color = '')=>'<div class="navitem ' + (active ? 'active ' : '') + css + '" ' + (color ? 'style="--wash:' + safeColor(color) + 'b8"' : '') + '>' + s + '</div>';
    const item = (x, cat, j)=>{
        let key = x.id, mode = cat === 7 ? 'source' : 'work', img = x.media?.[0], intro = img ? image(img) : '<i class="blank">' + (cat === 7 ? n2(j + 1) : ico('link')) + '</i>';
        return row(sel.key === key, make(()=>goto(mode, cat, key), intro + '<span>' + enc(x.name || '未命名') + '</span>', '', x.name), 'small', cats()[cat].paper);
    };
    let html = row(sel.mode === 'home', make(()=>goto('home'), ico('folder') + '<b>文件袋封面</b>')) + '<hr>', hits = 0;
    cats().forEach((c, i)=>{
        let items = i === 7 ? d.sources : c.works;
        const visible = items.map((x, j)=>({
                x,
                j
            })).filter(({ x })=>!q || [
                x.name,
                x.short,
                x.desc,
                x.role,
                x.source,
                x.metric,
                x.note,
                x.aliases,
                x.platform,
                x.caps?.join(' '),
                c.name
            ].join(' ').toLowerCase().includes(q));
        if (q && !visible.length && ![
            c.name,
            c.title,
            c.desc,
            i === 0 ? info().bio : ''
        ].join(' ').toLowerCase().includes(q)) return;
        hits++;
        let open = q || expanded.has(i);
        html += row(sel.mode === 'cat' && sel.cat === i, make(()=>{
            goto('cat', i);
        }, '<span class="tag" style="background:' + safeColor(c.color) + '"></span><b>' + enc(c.name || '分类') + '</b>' + (i ? '<span class="num">' + items.length + '</span>' : '')) + (i && !q ? make(()=>{
            if (open) expanded.delete(i);
            else expanded.add(i);
            renderNav();
        }, ico('tri'), 'fold ' + (open ? 'down' : ''), open ? '折叠列表' : '展开列表') : ''), '', c.paper);
        if (open && i) {
            html += visible.map(({ x, j })=>item(x, i, j)).join('');
            if (!q) html += make(()=>i === 7 ? addSource() : addWork(i), ico('plus') + (i === 7 ? '新增记录' : '新增作品'), 'new');
        }
    });
    list.innerHTML = html + (hits ? '' : '<p class="note">未找到匹配内容</p>');
    $('tally').innerHTML = '<span>' + groups().length + ' 组作品</span><span>' + d.sources.length + ' 条发布记录</span>';
}

function homeForm() {
    let a = info(), f = (k, l, o)=>field(a, k, l, o);
    if (!sel.tab) return pair(f('name', '姓名', {
        limit: 8
    }), f('en', '英文名', {
        limit: 18
    })) + f('mail', '联系邮箱', {
        type: 'email',
        ph: '不填则隐藏'
    }) + f('subtitle', '袋身副标题', {
        limit: 24
    }) + pair(f('stamp', '袋身英文标题', {
        limit: 20
    }), f('years', '年份', {
        limit: 14
    })) + f('area', '页眉英文方向', {
        limit: 32
    }) + f('tabTitle', '浏览器标题') + cut + cmd(ico('pen') + '编辑个人简介', ()=>goto('cat', 0), 'border full') + cmd(ico('picture') + '更换封面露出的图片', ()=>goto('cat', 0, '', 2), 'full tiny');
    if (sel.tab === 1) return f('font', '正文字体', {
        choices: [
            [
                'system',
                '系统黑体'
            ],
            [
                'serif',
                '宋体'
            ],
            [
                'round',
                '圆体'
            ]
        ]
    }) + f('headline', '标题大小', {
        range: [
            78,
            125
        ],
        unit: '%'
    }) + f('body', '正文字号', {
        range: [
            13,
            21
        ],
        unit: ' px'
    }) + pair(f('foreground', '标题与界面文字', {
        type: 'color'
    }), f('bg', '详情页底色', {
        type: 'color'
    })) + pair(f('canvas', '首页背景', {
        type: 'color'
    }), f('blur', '磨砂程度', {
        range: [
            0,
            20
        ],
        unit: ' px'
    })) + cut + cmd('恢复默认样式', ()=>resetValues([
            'font',
            'headline',
            'body',
            'foreground',
            'bg',
            'canvas',
            'blur'
        ]), 'border full');
    if (sel.tab === 2) return f('scale', '文件袋大小', {
        range: [
            72,
            114
        ],
        unit: '%'
    }) + f('rotate', '水平角度', {
        range: [
            -50,
            50
        ],
        unit: '°'
    }) + f('tilt', '俯仰角度', {
        range: [
            -25,
            30
        ],
        unit: '°'
    }) + f('angle', '整体倾斜', {
        range: [
            -10,
            10,
            .5
        ],
        unit: '°'
    }) + f('spread', '展开视角', {
        range: [
            15,
            48
        ],
        unit: '°'
    }) + cmd('查看展开效果', ()=>showPose(true), 'soft full') + cut + f('motion', '动画设置', {
        choices: [
            [
                'system',
                '跟随系统'
            ],
            [
                'on',
                '开启动画'
            ],
            [
                'off',
                '减少动态效果'
            ]
        ]
    }) + cmd('恢复默认角度与动画', ()=>resetValues([
            'scale',
            'rotate',
            'tilt',
            'angle',
            'spread',
            'motion'
        ]), 'border full');
    return head('文件袋操作') + pair(f('drag', '拖动提示'), f('snap', '展开提示')) + f('spreadMsg', '展开后的提示') + pair(f('close', '合上提示'), f('reset', '复位按钮')) + head('作品详情页') + pair(f('returnText', '返回按钮'), f('next', '翻页文字')) + f('jumpIndex', '索引入口') + f('backTo', '末页返回按钮') + f('enlarge', '大图缩放提示');
}

function resetValues(keys) {
    let initial = defaults;
    edit(()=>keys.forEach((k)=>info()[k] = initial[k]), true);
}

function catForm(c) {
    const i = sel.cat, a = info(), first = i === 0, last = i === 7;
    let f = (k, l, o)=>field(c, k, l, o);
    if (sel.tab === 0 && first) return f('title', '个人页标题') + f('desc', '身份与方向') + field(a, 'heading', '一句话介绍', {
        rows: 2
    }) + field(a, 'bio', '个人简介', {
        rows: 9,
        tip: '按回车换段，昵称会自动加粗。'
    }) + field(a, 'loc', '城市与机构') + field(a, 'mail', '联系邮箱', {
        type: 'email'
    }) + head('个人照片') + assignImage(a.avatar, '关于我头像', (k)=>edit(()=>a.avatar = k), a.avatar ? ()=>edit(()=>a.avatar = '') : null, true);
    if (sel.tab === 0 && last) return f('title', '索引标题') + f('desc', '副标题') + field(a, 'signature', '署名与账号') + field(a, 'instructions', '索引说明', {
        rows: 4
    }) + field(a, 'indexes', '署名提示') + pair(field(a, 'search', '搜索框提示'), field(a, 'view', '跳转按钮')) + field(a, 'empty', '无结果提示') + cut + head('筛选按钮文字') + a.indexFilters.map((_, j)=>field(a.indexFilters, j, [
            '全部',
            '公众号',
            '小红书',
            '转载',
            '故事分享'
        ][j])).join('') + cmd('＋ 新增发布记录', ()=>addSource(), 'soft full');
    if (sel.tab === 0) return f('title', '分类大标题') + f('desc', '分类导语', {
        rows: 3
    }) + head('项目顺序', cmd('＋ 新增', ()=>addWork(i), 'soft')) + c.works.map((x, j)=>'<div class="box"><div class="minihead">' + cmd(enc(x.name || '未命名'), ()=>goto('work', i, x.id), 'break') + order(j, c.works.length, (k)=>edit(()=>move(c.works, j, k))) + '</div></div>').join('');
    if (sel.tab === 1) return f('name', '标签短名', {
        limit: 5,
        tip: '建议 2～4 个字，同时用于底部导航。'
    }) + f('en', '分类英文名', {
        limit: 34
    }) + pair(f('color', '标签颜色', {
        type: 'color'
    }), f('paper', '内页颜色', {
        type: 'color'
    })) + cmd('查看文件袋展开效果', ()=>showPose(true), 'soft full') + cut + note('更改标签短名后，页内大标题仍可单独设置。');
    if (sel.tab === 2) {
        let limit = first ? 3 : 4;
        return note(first ? '合上文件袋时，选中的图片会从袋口露出来。' : '这里的缩略图会在文件袋展开时出现。可以从其他分类选图。') + c.cover.map((k, j)=>'<div class="box">' + head('第 ' + (j + 1) + ' 张', order(j, c.cover.length, (m)=>edit(()=>move(c.cover, j, m)))) + assignImage(k, '内页缩略图', (x)=>edit(()=>c.cover[j] = x), ()=>edit(()=>c.cover.splice(j, 1))) + '</div>').join('') + (c.cover.length < limit ? cmd('＋ 添加缩略图', ()=>chooseImage((k)=>edit(()=>c.cover.push(k))), 'border full') : '') + cmd(first ? '合上查看' : '展开查看', ()=>showPose(!first), 'soft full');
    }
    if (first) return note('这些卡片出现在个人介绍下方，点击可直接进入相应项目。') + a.cards.map((x, j)=>'<div class="box">' + head('精选 ' + n2(j + 1), order(j, a.cards.length, (k)=>edit(()=>move(a.cards, j, k)))) + field(x, 'label', '卡片文字', {
            slug: 'card' + j
        }) + field(x, 'key', '点击跳转到', {
            choices: workChoices(),
            on: (v)=>{
                const w = groups().find((t)=>t.id === v);
                x.image = w.media[0] || '';
                x.label = w.name;
                rerender();
            }
        }) + assignImage(x.image, '卡片图片', (k)=>edit(()=>x.image = k), ()=>edit(()=>a.cards.splice(j, 1))) + '</div>').join('') + cmd('＋ 新增精选', ()=>{
        let w = groups()[0];
        if (w) edit(()=>a.cards.push({
                key: w.id,
                label: w.name,
                image: w.media[0] || ''
            }));
    }, 'border full', '', !groups().length);
}

function workChoices() {
    return d.cats.flatMap((c)=>c.works.map((w)=>[
                w.id,
                c.name + ' · ' + w.name
            ]));
}

function linkForm(x) {
    let html = x.links.map((l, j)=>'<div class="box">' + head('链接 ' + n2(j + 1), order(j, x.links.length, (k)=>edit(()=>move(x.links, j, k)))) + field(l, 0, '按钮文字', {
            slug: 'label' + j
        }) + field(l, 1, '目标网址', {
            slug: 'link' + j,
            rows: 3,
            ph: 'https://…',
            url: true
        }) + '<div class="end">' + cmd('移除', ()=>edit(()=>x.links.splice(j, 1)), 'warn') + cmd('打开链接 ↗', ()=>legal(l[1]) ? window.open(l[1], '_blank', 'noopener,noreferrer') : toast('请填写完整的 https 网址'), 'soft') + '</div></div>').join('');
    return html + cmd('＋ 添加链接', ()=>{
        edit(()=>x.links.push([
                '查看原作',
                ''
            ]));
        focusField('link' + (x.links.length - 1));
    }, 'border full') + '<p class="muted">相同的原作网址会一并更新。移除按钮只影响当前页面。</p>';
}

function workForm(w) {
    const works = category().works, j = works.indexOf(w), f = (k, l, o)=>field(w, k, l, o);
    if (!sel.tab) return f('name', '作品标题') + f('role', '身份与个人分工') + f('desc', '作品说明', {
        rows: 6,
        ph: '写下这组作品的设计思路和细节'
    }) + f('metric', '数据或亮点', {
        rows: 2,
        ph: '可选，如浏览量、尺寸、奖项'
    }) + f('source', '补充说明与合作署名', {
        rows: 2,
        ph: '可选'
    }) + f('short', '页首快捷入口的短标题', {
        ph: '默认跟随作品标题'
    }) + (w.special === 'draw' ? f('draw', '抽取按钮文字') : '') + cut + head('作品位置', order(j, works.length, (k)=>turnWork(w, k - j))) + field({
        cat: sel.cat
    }, 'cat', '所属分类', {
        choices: cats().slice(1, 7).map((c, k)=>[
                k + 1,
                c.name
            ]),
        special: (v)=>changeCategory(w, Number(v))
    }) + cmd('移除作品', ()=>removeWork(w), 'warn border full');
    if (sel.tab === 1) return '<div class="row">' + cmd(ico('plus') + '添加图片', ()=>upload((keys)=>edit(()=>{
                w.media.push(...keys);
                keys.forEach(()=>w.caps.push(''));
            }), true), 'soft full') + '</div><p class="muted">可多选或拖入 JPG、PNG、WebP。第一张为首图。图片内的文字请在原稿修改后换图。</p>' + w.media.map((k, m)=>'<div class="box" id="media' + m + '">' + head(n2(m + 1) + (m === 0 ? '　首图' : ''), order(m, w.media.length, (n)=>edit(()=>{
                move(w.media, m, n);
                move(w.caps, m, n);
            }))) + assignImage(k, '图片 ' + (m + 1), (next)=>edit(()=>{
                w.media[m] = next;
                unlinkMedia(k, next);
            }), ()=>edit(()=>{
                w.media.splice(m, 1);
                w.caps.splice(m, 1);
                unlinkMedia(k, w.media[0]);
            })) + field(w.caps, m, '图片说明', {
            slug: 'cap' + m,
            ph: '默认显示项目名'
        }) + '</div>').join('') + note('替换或移除项目图片时，会同步更新引用这张图的封面和个人页。图内已经画好的字需要换图修改。');
    if (sel.tab === 2) return linkForm(w) + cut + head('关联的发布记录') + d.sources.filter((x)=>x.target === w.id).map((x)=>cmd(enc(x.name) + ' ↗', ()=>goto('source', 7, x.id), 'soft break')).join('') + cmd('＋ 从作品生成署名记录', ()=>addSource(w.id), 'full tiny');
    if (sel.tab === 3) return f('position', '图片位置', {
        choices: [
            [
                'right',
                '文字在左，图片在右'
            ],
            [
                'left',
                '图片在左，文字在右'
            ],
            [
                'bottom',
                '文字在上，图片在下'
            ]
        ]
    }) + f('spread', '图片展示方式', {
        choices: [
            [
                1,
                '单张大图'
            ],
            [
                2,
                '两张并排'
            ],
            [
                3,
                '三张并排'
            ]
        ],
        number: true
    }) + f('height', '图片最大高度', {
        range: [
            25,
            85
        ],
        unit: '%'
    }) + f('special', '互动方式', {
        choices: [
            [
                '',
                '普通画廊'
            ],
            [
                'draw',
                '随机抽一张'
            ]
        ]
    }) + f('draw', '随机抽取按钮文字') + note('手机上会自动改为上下排版。随机抽取需要至少两张图片。');
}

function sourceForm(x) {
    let f = (k, l, o)=>field(x, k, l, o), j = d.sources.indexOf(x);
    if (sel.tab === 1) return linkForm(x);
    return f('name', '发布标题') + f('role', '署名与分工', {
        rows: 2
    }) + pair(f('platform', '发布平台', {
        choices: [
            '公众号',
            '小红书',
            '转载',
            '视频号',
            '微博',
            '其他'
        ].map((x)=>[
                x,
                x
            ])
    }), f('kind', '内容类别', {
        choices: [
            '文图',
            '分享',
            '作品',
            '笔记',
            '视频'
        ].map((x)=>[
                x,
                x
            ])
    })) + f('note', '出处说明', {
        rows: 2
    }) + f('target', '「看作品」跳转到', {
        choices: [
            [
                '',
                '仅保留外部链接'
            ],
            ...workChoices()
        ]
    }) + f('aliases', '搜索关键词', {
        ph: '可选'
    }) + cut + head('调整记录顺序', order(j, d.sources.length, (k)=>edit(()=>move(d.sources, j, k), true))) + cmd('移除本条记录', ()=>ask('移除发布记录？', '作品详情和其中的链接将保留。', '移除记录', ()=>{
            remember();
            d.sources.splice(j, 1);
            goto('cat', 7);
        }), 'border warn full');
}

function focusField(key) {
    if (!key) return;
    if (key.startsWith('cover')) {
        panel.querySelectorAll('.box')[+key.slice(5)]?.scrollIntoView({
            block: 'nearest'
        });
        return;
    }
    if (key === 'avatar') {
        panel.querySelector('.thumb')?.scrollIntoView({
            block: 'nearest'
        });
        return;
    }
    if (key.startsWith('cap')) document.getElementById('media' + key.slice(3))?.scrollIntoView({
        block: 'nearest'
    });
    let x = all('[data-bind]', panel).find((n)=>n.dataset.key === key);
    if (!x) return;
    x.focus({
        preventScroll: true
    });
    x.scrollIntoView({
        block: 'nearest'
    });
    if ((x.type === 'text' || x.tagName === 'TEXTAREA') && x.select) x.select();
}

function render(go, focus, fromFrame = false) {
    actions = [];
    bindings = [];
    palette();
    renderNav();
    const { mode, cat, key, tab } = sel, c = category(), x = object();
    if (!x) {
        goto('home');
        return;
    }
    let title = {
        home: '文件袋封面',
        cat: c.name,
        work: '作品详情',
        source: '发布记录'
    }[mode];
    let trail = mode === 'home' ? '封面' : c.name;
    $('trail').innerHTML = '<span>' + enc(trail) + '</span>' + ([
        'source',
        'work'
    ].includes(mode) ? ico('tri') + '<span>' + enc(x.name) + '</span>' : '');
    $('panelTitle').innerHTML = ico({
        home: 'folder',
        work: 'pen',
        cat: 'layers',
        source: 'link'
    }[mode]) + '<span>' + enc(title) + '</span>' + (mode === 'work' ? '<span class="scope">' + n2(c.works.indexOf(x) + 1) + ' / ' + n2(c.works.length) + '</span>' : '');
    let tabs = mode === 'home' ? [
        '封面文字',
        '全局样式',
        '旋转动效',
        '按钮提示'
    ] : mode === 'work' ? [
        '文案',
        '图片 ' + x.media.length,
        '链接 ' + x.links.length,
        '排版'
    ] : mode === 'source' ? [
        '文案与分工',
        '链接 ' + x.links.length
    ] : [
        cat === 0 ? '个人介绍' : cat === 7 ? '索引文案' : '内容与顺序',
        '标签配色',
        '封面图',
        ...cat === 0 ? [
            '精选卡片'
        ] : []
    ];
    $('tabs').innerHTML = tabs.map((t, j)=>'<button data-tab="' + j + '" class="' + (tab === j ? 'active' : '') + '">' + t + '</button>').join('');
    panel.innerHTML = mode === 'home' ? homeForm() : mode === 'cat' ? catForm(c) : mode === 'work' ? workForm(x) : sourceForm(x);
    panel.scrollTop = 0;
    if (go) {
        let a = list.querySelector('.active');
        if (a) a.scrollIntoView({
            block: 'nearest'
        });
    }
    if (!fromFrame) update(go);
    focusField(focus);
}
$('tabs').onclick = (e)=>{
    const t = e.target.closest('[data-tab]');
    if (t) {
        sel.tab = +t.dataset.tab;
        lastAction = '';
        render(true);
    }
};
panel.onclick = (e)=>{
    const t = e.target.closest('[data-cmd]');
    if (t && !t.disabled) actions[+t.dataset.cmd]?.();
};
list.onclick = (e)=>{
    const t = e.target.closest('[data-nav]');
    if (t) navs[+t.dataset.nav]?.();
};
$('q').oninput = renderNav;
panel.addEventListener('input', (e)=>{
    const el = e.target;
    if (!el.hasAttribute('data-bind')) return;
    const opt = bindings[+el.dataset.bind], { obj, key } = opt;
    const val = opt.number || opt.range ? Number(el.value) : el.value;
    if (opt.special) {
        opt.special(val);
        return;
    }
    if (obj[key] === val) return;
    remember([
        sel.mode,
        sel.cat,
        sel.key,
        sel.tab,
        el.dataset.bind
    ].join('.'));
    const old = obj[key];
    obj[key] = val;
    if (isWork() && sel.tab === 1) sel.focusImg = Number(key);
    if (opt.range) el.parentNode.querySelector('output').textContent = val + (opt.unit || '');
    if (opt.url) {
        if (!opt.matches) opt.matches = old ? [
            ...d.sources,
            ...groups()
        ].flatMap((x)=>x.links).filter((l)=>l !== obj && l[1] === old) : [];
        for (const l of opt.matches){
            l[1] = val;
            let num = bindings.findIndex((t)=>t.obj === l && t.url);
            let other = panel.querySelector('[data-bind="' + num + '"]');
            if (other) other.value = val;
        }
        el.setAttribute('aria-invalid', !legal(val));
    }
    if (key === 'name' && sel.mode === 'cat') {
        $('panelTitle').querySelector('span').textContent = val;
        $('trail').firstElementChild.textContent = val;
    }
    if (key === 'name' && isWork()) {
        for (const s of d.sources)if (s.target === obj.id && s.name === old) s.name = val;
        for (const a of info().cards)if (a.key === obj.id && a.label === old) a.label = val;
    }
    if ((key === 'name' || key === 'role') && [
        'work',
        'source'
    ].includes(sel.mode)) $('trail').lastElementChild.textContent = object().name;
    if (opt.on) opt.on(val);
    palette();
    renderNav();
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(()=>update(false, key), opt.range ? 16 : 95);
});
panel.addEventListener('focusout', ()=>lastAction = '');
$('plus').onclick = ()=>sel.cat === 7 ? addSource() : addWork(sel.cat);
$('undo').onclick = ()=>rewind(false);
$('redo').onclick = ()=>rewind(true);
$('undo').disabled = $('redo').disabled = true;
$('mask').onclick = (e)=>{
    if (e.target === $('mask') && !uploading) dismiss();
};
$('dismiss').onclick = dismiss;
$('back').onclick = ()=>goto('home');
all('[data-screen]', $('mobilebar')).forEach((b)=>b.onclick = ()=>{
        setScreen(b.dataset.screen);
        if (screen === 'main') update(true);
    });
all('[data-icon]').forEach((b)=>b.insertAdjacentHTML('afterbegin', ico(b.dataset.icon)));
