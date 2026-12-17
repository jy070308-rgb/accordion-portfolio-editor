'use strict';
const $ = (q)=>document.querySelector(q), $$ = (q)=>[
        ...document.querySelectorAll(q)
    ];
const el = (tag, cl, root)=>{
    const n = document.createElement(tag);
    n.className = cl;
    if (root) root.appendChild(n);
    return n;
};
const icon = (id, cls = '')=>'<svg class="ico ' + cls + '" aria-hidden="true"><use href="#' + id + '"/></svg>', num = (x)=>String(x).padStart(2, '0');
const esc = (x)=>String(x).replace(/[&<>"']/g, (s)=>({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
        })[s]);
const pic = (k, alt = '', t = false)=>'<img draggable="false" src="' + esc(ART[(t ? 't' : '') + k]) + '" alt="' + esc(alt) + '">';
const desk = $('#desk'), stack = $('#stack'), back = $('#back'), pocket = $('#pocket'), fast = $('#fastener'), strap = $('#strap'), shade = $('#shadow'), paper = $('#paper'), reader = $('#reader'), scroller = $('#scroll'), viewer = $('#lightbox');
const cats = DATA.cats, info = DATA.info;
let reduce = info.motion === 'off' || info.motion !== 'on' && matchMedia('(prefers-reduced-motion:reduce)').matches;
const tint = (node, c)=>{
    node.style.setProperty('--color', c.color);
    node.style.setProperty('--paper', c.paper);
};
let active = -1, open = false, cur = -1, drag = null, blockClick = false, pose = 0, scale = 1, mobile = false, animId = 0, prevFrame = 0, hoverTimer = 0;
let yaw = info.rotate, pitch = info.tilt, roll = info.angle, goalYaw = yaw, goalPitch = pitch, vel = 0, rollGoal = roll, detailLock = false;
let lift = cats.map(()=>0), leaves = [], labels = [];
cats.forEach((c, i)=>{
    const leaf = el('button', 'plane leaf', stack);
    tint(leaf, c);
    leaf.dataset.i = i;
    leaf.setAttribute('aria-label', '打开' + c.name);
    leaf.innerHTML = '<span class="tab" style="left:' + (7 + i * 87.25) + 'px">' + esc(c.name) + '</span><span class="pagehead"><span>' + esc(c.title) + '</span><span class="sheet-id">' + num(i + 1) + ' &nbsp;/&nbsp; ' + esc(c.en) + '</span></span><span class="thumbs">' + c.cover.map((x)=>'<span>' + pic(x, '', true) + '</span>').join('') + '</span>';
    const tag = el('button', '', $('#legend'));
    tag.dataset.page = i;
    tag.textContent = c.name;
    tint(tag, c);
    labels.push(tag);
    leaves.push(leaf);
    function on() {
        if (!drag && cur < 0) hover(i);
    }
    function off() {
        if (!drag && cur < 0) hover(-1);
    }
    for (const n of [
        tag,
        leaf
    ]){
        n.addEventListener('pointerenter', (e)=>{
            if (e.pointerType === 'mouse' && (open || n === tag)) on();
        });
        n.addEventListener('pointerleave', off);
        n.onfocus = ()=>{
            if (n.matches(':focus-visible')) on();
        };
        n.onblur = off;
    }
    leaf.querySelector('.tab').onpointerenter = (e)=>{
        if (e.pointerType === 'mouse') on();
    };
    leaf.querySelector('.tab').onpointerleave = (e)=>{
        if (!open && !leaf.contains(e.relatedTarget)) off();
    };
    leaf.onclick = (e)=>{
        if (blockClick || drag) return;
        if (open || e.target.closest('.tab') || active === i || e.detail === 0) visit(i);
        else toggle(true);
    };
});
$$('[data-page]').forEach((n)=>n.addEventListener('click', ()=>visit(+n.dataset.page)));
const clamp = (a, b, c)=>Math.min(c, Math.max(b, a)), rad = Math.PI / 180, mix = (a, b, t)=>a + (b - a) * t;

function hover(i) {
    clearTimeout(hoverTimer);
    function apply() {
        if (active === i) return;
        active = i;
        leaves.forEach((n, j)=>{
            n.classList.toggle('active', i === j);
            labels[j].classList.toggle('active', i === j);
        });
        kick();
    }
    if (i === -1) hoverTimer = setTimeout(apply, 76);
    else apply();
}

function resize() {
    mobile = innerWidth < 690;
    draw();
}

function draw() {
    const w = desk.clientWidth, h = desk.clientHeight, p = pose;
    let closedS = Math.min(w / (mobile ? 858 : 1455), h / 713, 1.12), opS = Math.min(w / (mobile ? 1080 : 1245), h / 881, 1.01);
    scale = mix(closedS, opS, p) * info.scale / 100;
    stack.style.transform = 'scale(' + scale + ')';
    const A = yaw * rad, B = pitch * rad, C = roll * rad, cs = Math.cos(A), sn = Math.sin(A), ct = Math.cos(B), st = Math.sin(B), cr = Math.cos(C), sr = Math.sin(C), f = 2100;
    const Y = mix(225, 209, p), centerY = mix(2, 31, p);
    function camera(x, y, z) {
        let x1 = x * cs + z * sn, z1 = z * cs - x * sn, y1 = y * ct + z1 * st, z2 = z1 * ct - y * st;
        return [
            x1 * cr - y1 * sr,
            y1 * cr + x1 * sr + centerY,
            z2
        ];
    }
    function pos(o, x = 0, up = 0) {
        return camera(x, Y - up * o.ca, o.z + up * o.sa);
    }
    function panel(z, a) {
        return {
            z,
            sa: Math.sin(a * rad),
            ca: Math.cos(a * rad)
        };
    }
    function point(pt) {
        const d = 1 - pt[2] / f;
        return [
            pt[0] / d,
            pt[1] / d
        ];
    }
    function stamp(n, o, W, H, up = H, idx = 1) {
        const T = pos(o, -W * .5, up), U = pos(o, 1 - W * .5, up), V = pos(o, -W * .5, up - 1);
        const m = [
            U[0] - T[0],
            U[1] - T[1],
            0,
            (T[2] - U[2]) / f,
            V[0] - T[0],
            V[1] - T[1],
            0,
            (T[2] - V[2]) / f,
            0,
            0,
            1,
            0,
            T[0],
            T[1],
            0,
            1 - T[2] / f
        ];
        n.style.width = W + 'px';
        n.style.height = H + 'px';
        n.style.transform = 'matrix3d(' + m.join(',') + ')';
        n.style.zIndex = idx;
    }
    const front = cs >= 0;
    stack.classList.toggle('reverse', !front);
    const spread = mix(25, 188, p);
    const spine = panel(-spread - 8, -p * 31), face = panel(spread + 9, p * 47);
    stamp(back, spine, 742, 456, 456, front ? 1 : 30);
    stamp(pocket, face, 742, 323, 323, front ? 30 : 1);
    back.querySelector('.rearstamp').style.opacity = front ? 0 : 1;
    back.style.cursor = front ? 'grab' : 'pointer';
    stamp(strap, face, 53, 110, 264, front ? 33 : 0);
    strap.style.visibility = front ? 'visible' : 'hidden';
    const fan = [
        31,
        24.2,
        17.6,
        11,
        4,
        -4,
        -13,
        -23
    ];
    const bounds = [
        {
            o: face,
            top: 301
        }
    ];
    leaves.forEach((n, i)=>{
        const a = panel(spread * (1 - 2 * i / 7), fan[i] * p);
        const height = 426 + lift[i] * mix(27, 82 - i * 4, p);
        stamp(n, a, 712, 426, height, front ? 21 - i : 5 + i);
        n.style.pointerEvents = front ? 'auto' : 'none';
        n.querySelector('.tab').style.pointerEvents = front ? 'auto' : 'none';
        bounds.push({
            o: a,
            top: mix(319, 370, p)
        });
    });
    bounds.push({
        o: spine,
        top: 380
    });
    const folds = $('#folds'), side = sn < 0 ? 1 : -1;
    folds.style.zIndex = front ? 25 : 24;
    let paths = '';
    const xyz = (b, x, fraction)=>pos(b.o, (x - (fraction ? 0 : 7)) * side, 13 + (b.top - 18) * fraction);
    for(let i = 0; i < bounds.length - 1; i++){
        const a = bounds[i], b = bounds[i + 1], a0 = xyz(a, 366, 0), a1 = xyz(a, 366, 1), b0 = xyz(b, 366, 0), b1 = xyz(b, 366, 1);
        const mid = (x, y)=>x.map((v, k)=>(v + y[k]) * .5 - (k === 0 ? side * mix(5, 21, p) : 0));
        const m0 = mid(a0, b0), m1 = mid(a1, b1);
        const poly = (q, color, opacity)=>'<polygon points="' + q.map((a)=>point(a).map((x)=>x.toFixed(2)).join(',')).join(' ') + '" fill="' + color + '" fill-opacity="' + opacity + '" stroke="#ffffff" stroke-opacity=".82" stroke-width=".92"/>';
        paths += poly([
            a0,
            m0,
            m1,
            a1
        ], '#d1d6e1', .84) + poly([
            m0,
            b0,
            b1,
            m1
        ], '#f4f5fa', .95);
    }
    folds.innerHTML = paths;
    folds.style.opacity = clamp(0, Math.abs(sn) * 4, 1);
    shade.style.transform = 'translateY(' + scale * mix(236, 265, p) + 'px) rotate(' + (roll - sn * 2) + 'deg) scale(' + scale * (.35 + .79 * Math.abs(cs) + p * .21) + ',' + scale * (1.0 + p * 2.65) + ')';
    pocket.querySelector('.sheen').style.transform = 'translateX(' + sn * 44 + '%)';
}

function runFrame(fn) {
    let done = false;
    const fire = ()=>{
        if (!done) {
            done = true;
            fn(performance.now());
        }
    };
    requestAnimationFrame(fire);
    return setTimeout(fire, 48);
}

function kick() {
    if (!animId) animId = runFrame(tick);
}

function tick(t) {
    const dt = prevFrame ? clamp(.4, (t - prevFrame) / 16.67, 3) : 1;
    prevFrame = t;
    animId = 0;
    let busy = false;
    function toward(a, b, k = .123) {
        const d = b - a;
        if (reduce || Math.abs(d) < .001) return b;
        busy = true;
        return a + d * (1 - Math.pow(1 - k, dt));
    }
    if (!drag && Math.abs(vel) > .03) {
        goalYaw += vel * dt;
        vel *= Math.pow(.86, dt);
        busy = true;
    }
    yaw = toward(yaw, goalYaw, drag ? .55 : .16);
    pitch = toward(pitch, goalPitch, drag ? .55 : .12);
    roll = toward(roll, rollGoal, .1);
    pose = toward(pose, open ? 1 : 0, .104);
    lift = lift.map((x, i)=>toward(x, active === i ? 1 : 0, .195));
    draw();
    if (busy) kick();
    else prevFrame = 0;
}

function homePose() {
    vel = 0;
    goalYaw = (open ? -15 : info.rotate) + Math.round((yaw + (open ? 15 : -info.rotate)) / 360) * 360;
    goalPitch = open ? info.spread : info.tilt;
    rollGoal = open ? 2.1 : info.angle;
    kick();
}

function toggle(v = !open) {
    open = v;
    hover(-1);
    homePose();
    fast.setAttribute('aria-expanded', String(v));
    fast.setAttribute('aria-label', v ? '合上风琴文件袋' : '打开风琴文件袋');
    $('#action span').textContent = v ? info.close : info.snap;
    $('#home').classList.toggle('spread', v);
}

function reset() {
    toggle(false);
}
fast.onclick = ()=>{
    if (!blockClick) toggle();
};
$('#action').onclick = ()=>toggle();
$('#reset').onclick = reset;
back.onclick = pocket.onclick = ()=>{
    if (!blockClick) toggle();
};
desk.addEventListener('pointerdown', (e)=>{
    if (!e.isPrimary || e.button !== 0 || cur >= 0) return;
    blockClick = false;
    drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        t: e.timeStamp,
        u: goalYaw,
        v: goalPitch,
        last: e.clientX,
        moved: false
    };
    vel = 0;
});
window.addEventListener('pointermove', (e)=>{
    if (!drag || drag.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && dx * dx + dy * dy < 25) return;
    if (!drag.moved) {
        try {
            desk.setPointerCapture(e.pointerId);
        } catch (_) {}
        drag.moved = true;
        blockClick = true;
        desk.classList.add('drag');
        hover(-1);
    }
    const speed = mobile ? .62 : .365;
    goalYaw = drag.u + dx * speed;
    goalPitch = clamp(open ? 8 : -47, drag.v + dy * speed * .68, open ? 49 : 56);
    vel = clamp(-5.8, (e.clientX - drag.last) * speed * 15 / Math.max(9, e.timeStamp - drag.t), 5.8);
    drag.last = e.clientX;
    drag.t = e.timeStamp;
    kick();
});

function up(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (e.timeStamp - drag.t > 100) vel = 0;
    drag = null;
    desk.classList.remove('drag');
    if (blockClick) setTimeout(()=>blockClick = false, 130);
    kick();
}
window.addEventListener('pointerup', up);
window.addEventListener('pointercancel', up);
window.addEventListener('resize', resize);
window.addEventListener('blur', ()=>{
    drag = null;
    blockClick = false;
    desk.classList.remove('drag');
});
