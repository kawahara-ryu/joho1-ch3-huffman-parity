/**
 * ハフマン符号とパリティ検品工場 (main.js)
 * 過去問DB根拠：2026進研6月(ハフマン木)・2025第2回共テ(圧縮率)・2025進研9月(1D/2Dパリティ＆オーバーヘッド)・試作問題
 */

const PASSCODE = '頻出は短く符号化して行と列の交点で1ビット訂正するハム';
const sound = new LegoSoundEngine();
let scratchpad = null;
let toraModal = null;
let examModal = null;

const stageDone = { 1: false, 2: false, 3: false, 4: false };

function showScreen(id) {
    document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
    const el = document.getElementById(id);
    if (el) el.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function startLab() {
    sound.playSuccess();
    showScreen('screen-play');
    goStage(1);
}

function restartAll() {
    sound.playClick();
    stageDone[1] = stageDone[2] = stageDone[3] = stageDone[4] = false;
    resetStage1();
    resetStage3();
    p2dRound = 0;
    initStage4Round();
    updateStepper();
    showScreen('screen-title');
}

function goStage(n) {
    sound.playClick();
    document.querySelectorAll('.stage-panel').forEach(p => p.classList.remove('active'));
    const target = document.getElementById(`stage-${n}`);
    if (target) target.classList.add('active');
    document.querySelectorAll('.step-pill').forEach(b => {
        b.classList.toggle('active', Number(b.dataset.st) === n);
    });
    if (n === 2) selectCompressPreset(currentPreset);
    if (n === 4 && !p2dInitialized) initStage4Round();
    updateStepper();
}

function updateStepper() {
    document.querySelectorAll('.step-pill').forEach(b => {
        const s = Number(b.dataset.st);
        b.classList.toggle('done', Boolean(stageDone[s]));
    });
}

function toggleAudio() {
    const btn = document.getElementById('btn-audio');
    sound.toggleMute(btn, 'main');
}

// ==================== STAGE 1: ハフマン木ビルダー ====================
let huffNodes = [];
let huffSelected = [];
let huffMergeCount = 0;
let huffNextId = 10;

function resetStage1() {
    huffNodes = [
        { id: 1, label: 'A', weight: 4, left: null, right: null },
        { id: 2, label: 'B', weight: 2, left: null, right: null },
        { id: 3, label: 'C', weight: 1, left: null, right: null },
        { id: 4, label: 'D', weight: 1, left: null, right: null }
    ];
    huffSelected = [];
    huffMergeCount = 0;
    huffNextId = 10;
    const bar = document.getElementById('st1-clear-bar');
    if (bar) bar.style.display = 'none';
    const msg = document.getElementById('st1-msg');
    if (msg) msg.innerHTML = '文字列 <strong class="mono">AABACABD</strong>（A:4回, B:2回, C:1回, D:1回）を圧縮するハム！<strong>一番小さい2ノード</strong>をタップして合体させて！';
    renderStage1();
}

function renderStage1() {
    const pool = document.getElementById('huff-node-pool');
    const mergeBtn = document.getElementById('btn-huff-merge');
    const stEl = document.getElementById('st1-status');
    if (stEl) stEl.textContent = `合体 ${huffMergeCount} / 3回`;

    if (pool) {
        pool.innerHTML = '';
        huffNodes.forEach(node => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'huff-node-btn' + (huffSelected.includes(node.id) ? ' selected' : '');
            btn.innerHTML = `<span class="nw">${node.weight}回</span><span>${node.label}</span>`;
            btn.disabled = huffNodes.length === 1;
            btn.addEventListener('click', () => {
                sound.playClick();
                if (huffSelected.includes(node.id)) {
                    huffSelected = huffSelected.filter(x => x !== node.id);
                } else if (huffSelected.length < 2) {
                    huffSelected.push(node.id);
                }
                renderStage1();
            });
            pool.appendChild(btn);
        });
    }
    if (mergeBtn) mergeBtn.disabled = huffSelected.length !== 2 || huffNodes.length === 1;

    renderHuffmanSvg();
    renderHuffmanCodeTable();
}

function mergeSelectedNodes() {
    if (huffSelected.length !== 2) return;
    const picked = huffNodes.filter(n => huffSelected.includes(n.id));
    const sortedWeights = huffNodes.map(n => n.weight).sort((a, b) => a - b);
    const minSum = sortedWeights[0] + sortedWeights[1];
    const pickedSum = picked[0].weight + picked[1].weight;
    const msg = document.getElementById('st1-msg');

    if (pickedSum > minSum) {
        sound.playHarisen();
        if (msg) msg.innerHTML = `❌ <strong>惜しいハム！</strong>今は合計が最小（${sortedWeights[0]}＋${sortedWeights[1]}）になる2個を選ぶルールだぞ！大きいノードを先に合体すると木が長くなるハム！`;
        huffSelected = [];
        renderStage1();
        return;
    }

    // 左に大きい（または辞書順先）、右に小さい（2026進研6月スタイル：A=0, B=10, C=110, D=111）
    picked.sort((a, b) => (b.weight - a.weight) || a.label.localeCompare(b.label));
    const merged = {
        id: huffNextId++,
        label: picked[0].label + picked[1].label,
        weight: pickedSum,
        left: picked[0],
        right: picked[1]
    };

    huffNodes = huffNodes.filter(n => !huffSelected.includes(n.id));
    huffNodes.push(merged);
    huffSelected = [];
    huffMergeCount += 1;
    sound.playSuccess();

    if (huffNodes.length === 1) {
        stageDone[1] = true;
        updateStepper();
        if (msg) msg.innerHTML = '🎉 <strong>ハフマン木が完成したハム！</strong>よく出る A(4回) がたった1ビット <code>0</code> になったぞ！';
        const bar = document.getElementById('st1-clear-bar');
        if (bar) bar.style.display = 'flex';
    } else {
        if (msg) msg.innerHTML = `✅ 合体成功！合成ノード <strong>${merged.label}(${merged.weight}回)</strong> が誕生！残りから再び最小の2個を選んでね！`;
    }
    renderStage1();
}

function assignHuffmanCodes(node, prefix = '', out = {}) {
    if (!node) return out;
    if (!node.left && !node.right) {
        out[node.label] = prefix || '0';
        return out;
    }
    assignHuffmanCodes(node.left, prefix + '0', out);
    assignHuffmanCodes(node.right, prefix + '1', out);
    return out;
}

function renderHuffmanSvg() {
    const wrap = document.getElementById('huff-svg-wrap');
    if (!wrap) return;
    const W = 420, H = 240;
    const parts = [];

    const drawTree = (node, x, y, dx) => {
        if (!node) return;
        if (node.left) {
            const lx = x - dx, ly = y + 58;
            parts.push(`<line x1="${x}" y1="${y}" x2="${lx}" y2="${ly}" stroke="#22D3EE" stroke-width="2.5"/>`);
            parts.push(`<text x="${(x + lx) / 2 - 10}" y="${(y + ly) / 2 - 2}" fill="#FACC15" font-size="13" font-weight="900">0</text>`);
            drawTree(node.left, lx, ly, Math.max(36, dx * 0.56));
        }
        if (node.right) {
            const rx = x + dx, ry = y + 58;
            parts.push(`<line x1="${x}" y1="${y}" x2="${rx}" y2="${ry}" stroke="#F43F5E" stroke-width="2.5"/>`);
            parts.push(`<text x="${(x + rx) / 2 + 8}" y="${(y + ry) / 2 - 2}" fill="#FDA4AF" font-size="13" font-weight="900">1</text>`);
            drawTree(node.right, rx, ry, Math.max(36, dx * 0.56));
        }
        const isLeaf = !node.left && !node.right;
        const fill = isLeaf ? '#1E3A5F' : '#2D2048';
        const stroke = isLeaf ? '#22D3EE' : '#FACC15';
        parts.push(`<circle cx="${x}" cy="${y}" r="22" fill="${fill}" stroke="${stroke}" stroke-width="2.5"/>`);
        parts.push(`<text x="${x}" y="${y - 2}" text-anchor="middle" fill="#FFFFFF" font-size="12" font-weight="900">${node.label.length > 3 ? '合体' : node.label}</text>`);
        parts.push(`<text x="${x}" y="${y + 13}" text-anchor="middle" fill="#FACC15" font-size="11" font-weight="800">${node.weight}</text>`);
    };

    if (huffNodes.length === 1) {
        drawTree(huffNodes[0], W / 2, 34, 96);
    } else {
        const gap = W / (huffNodes.length + 1);
        huffNodes.forEach((n, idx) => {
            drawTree(n, gap * (idx + 1), 42, 42);
        });
    }

    wrap.innerHTML = `<svg viewBox="0 0 ${W} ${H}" style="width:100%; max-width:420px; height:auto;">${parts.join('')}</svg>`;
}

function renderHuffmanCodeTable() {
    const wrap = document.getElementById('huff-code-table');
    if (!wrap) return;
    if (huffNodes.length !== 1) {
        wrap.innerHTML = '<div style="font-size:0.78rem; color:#94A3B8;">※ すべてのノードを1本の木に合体すると符号表がここに完成します。</div>';
        return;
    }
    const codes = assignHuffmanCodes(huffNodes[0]);
    const freqs = { A: 4, B: 2, C: 1, D: 1 };
    let totalBits = 0;
    const rows = ['A', 'B', 'C', 'D'].map(ch => {
        const c = codes[ch] || '';
        const b = freqs[ch] * c.length;
        totalBits += b;
        return `<tr><td><strong>${ch}</strong></td><td>${freqs[ch]}回</td><td class="mono" style="color:#FACC15;">${c}</td><td>${c.length} bit</td><td class="mono">${b} bit</td></tr>`;
    }).join('');
    wrap.innerHTML = `
        <table>
            <thead><tr><th>文字</th><th>出現</th><th>符号</th><th>長さ</th><th>小計</th></tr></thead>
            <tbody>${rows}</tbody>
            <tfoot><tr><th colspan="4">ハフマン合計（固定長16bit比 －${16 - totalBits}bit）</th><th class="mono" style="color:#22C55E;">${totalBits} bit</th></tr></tfoot>
        </table>
    `;
}

// ==================== STAGE 2: 圧縮率＆復号 ====================
let currentPreset = 'skew8';
const PRESETS = {
    skew8: {
        title: '文字列 AABACABD（計8文字・固定長2bit＝16bit）',
        items: [
            { ch: 'A', n: 4, code: '0' },
            { ch: 'B', n: 2, code: '10' },
            { ch: 'C', n: 1, code: '110' },
            { ch: 'D', n: 1, code: '111' }
        ],
        note: '出現回数が偏っているので 16bit → 14bit（圧縮率 87.5%・2bit削減）！'
    },
    skew100: {
        title: '画像データ100個（偏り大：66 : 20 : 12 : 2）',
        items: [
            { ch: '値0', n: 66, code: '0' },
            { ch: '値1', n: 20, code: '10' },
            { ch: '値2', n: 12, code: '110' },
            { ch: '値3', n: 2, code: '111' }
        ],
        note: '超偏りデータ！66×1 + 20×2 + 12×3 + 2×3 ＝ 148bit！圧縮率 ＝ 148 ÷ 200 × 100 ＝ 74%（26%削減）！'
    },
    even100: {
        title: '完全均等データ100個（偏りなし：25 : 25 : 25 : 25）',
        items: [
            { ch: '値0', n: 25, code: '00' },
            { ch: '値1', n: 25, code: '01' },
            { ch: '値2', n: 25, code: '10' },
            { ch: '値3', n: 25, code: '11' }
        ],
        note: '🚨 重要罠！出現頻度に偏りがないと全文字2bitになり、ハフマン符号では1ビットも圧縮できない（圧縮率100%）！'
    }
};

function selectCompressPreset(key) {
    currentPreset = key;
    document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
    const map = { skew8: 'pre-skew1', skew100: 'pre-skew100', even100: 'pre-even' };
    const activeBtn = document.getElementById(map[key]);
    if (activeBtn) activeBtn.classList.add('active');

    const p = PRESETS[key];
    const totalChars = p.items.reduce((s, it) => s + it.n, 0);
    const fixedBits = totalChars * 2;
    const huffBits = p.items.reduce((s, it) => s + it.n * it.code.length, 0);
    const ratio = ((huffBits / fixedBits) * 100).toFixed(1).replace(/\.0$/, '');
    const saved = fixedBits - huffBits;

    const box = document.getElementById('compress-compare-box');
    if (box) {
        box.innerHTML = `
            <div style="font-weight:900; color:#22D3EE; margin-bottom:8px;">${p.title}</div>
            <div class="bar-compare-row">
                <div class="bar-compare-head"><span>固定長（全文字2bit）</span><span class="mono">${fixedBits} bit (100%)</span></div>
                <div class="bar-track"><div class="bar-fixed" style="width:100%;"></div></div>
            </div>
            <div class="bar-compare-row">
                <div class="bar-compare-head"><span>ハフマン符号（可変長）</span><span class="mono" style="color:#22C55E;">${huffBits} bit（圧縮率 ${ratio}% ／ ${saved}bit削減）</span></div>
                <div class="bar-track"><div class="bar-huff" style="width:${(huffBits / fixedBits) * 100}%;"></div></div>
            </div>
            <div style="font-size:0.82rem; color:#FEF08A; margin-top:6px;">💡 ${p.note}</div>
        `;
    }
}

function answerDecode(choice, btnEl) {
    const fb = document.getElementById('decode-feedback');
    if (choice === 'ABCAD') {
        sound.playSuccess();
        if (btnEl) btnEl.classList.add('ok');
        if (fb) fb.innerHTML = '<span style="color:#22C55E;">✅ 大正解！ <code>0</code>(A) | <code>10</code>(B) | <code>110</code>(C) | <code>0</code>(A) | <code>111</code>(D) ＝ <strong>ABCAD</strong>！どの符号も他の符号の先頭にならない（接頭語条件）から一意に読めるハム！</span>';
        stageDone[2] = true;
        updateStepper();
        const st = document.getElementById('st2-status');
        if (st) st.textContent = 'クリア済 ✅';
        const bar = document.getElementById('st2-clear-bar');
        if (bar) bar.style.display = 'flex';
    } else {
        sound.playHarisen();
        if (btnEl) btnEl.classList.add('ng');
        if (fb) fb.innerHTML = '<span style="color:#F43F5E;">❌ 違うハム！左から <code>0</code>→A、次の <code>10</code>→B、次の <code>110</code>→C、次の <code>0</code>→A、残り <code>111</code>→D と区切って読んでみて！</span>';
    }
}

// ==================== STAGE 3: 1次元偶数パリティ ====================
const P1D_ORIG = [1, 0, 1, 1, 0, 0, 1, 0]; // 1が4個（偶数）
let p1dBits = P1D_ORIG.slice();
let p1dFlippedIdx = [];
let p1dExpDone = { err1: false, err2: false };

function resetStage3() {
    p1dBits = P1D_ORIG.slice();
    p1dFlippedIdx = [];
    renderStage3();
}

function renderStage3() {
    const wrap = document.getElementById('p1d-cells');
    const sumEl = document.getElementById('p1d-summary');
    const stEl = document.getElementById('st3-status');
    const doneCnt = (p1dExpDone.err1 ? 1 : 0) + (p1dExpDone.err2 ? 1 : 0);
    if (stEl) stEl.textContent = `実験 ${doneCnt} / 2`;

    if (wrap) {
        wrap.innerHTML = '';
        p1dBits.forEach((b, idx) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'p1d-bit' + (idx === 7 ? ' parity-col' : '') + (p1dFlippedIdx.includes(idx) ? ' flipped' : '');
            btn.innerHTML = `<small>${idx === 7 ? 'P(偶)' : `d${idx + 1}`}</small><span>${b}</span>`;
            btn.addEventListener('click', () => {
                sound.playClick();
                p1dBits[idx] = p1dBits[idx] ? 0 : 1;
                renderStage3();
            });
            wrap.appendChild(btn);
        });
    }

    const ones = p1dBits.reduce((s, v) => s + v, 0);
    const isEven = ones % 2 === 0;
    if (sumEl) {
        if (isEven && p1dFlippedIdx.length === 2) {
            sumEl.innerHTML = `<span style="color:#F43F5E;">⚠️ 1の個数＝${ones}個（偶数）→ 受信側判定：<strong>「誤りなし（すり抜け発生!!）」</strong></span>`;
        } else if (isEven) {
            sumEl.innerHTML = `<span style="color:#22C55E;">✅ 1の個数＝${ones}個（偶数）→ 受信側判定：<strong>正常（エラーなし）</strong></span>`;
        } else {
            sumEl.innerHTML = `<span style="color:#F43F5E;">🚨 1の個数＝${ones}個（奇数）→ 受信側判定：<strong>誤り検出！（※でもどの1bitかは特定不可！）</strong></span>`;
        }
    }
}

function trigger1dNoise(count) {
    p1dBits = P1D_ORIG.slice();
    p1dFlippedIdx = count === 1 ? [2] : [1, 5];
    p1dFlippedIdx.forEach(i => { p1dBits[i] = p1dBits[i] ? 0 : 1; });

    const log = document.getElementById('p1d-log');
    if (count === 1) {
        sound.playAlert();
        p1dExpDone.err1 = true;
        if (log) log.innerHTML = '<span style="color:#FACC15;">⚡ 実験①確認！1ビット反転すると1の個数が奇数になり「誤りがあること（検出）」は分かるが、受信側は元のデータを知らないため<strong>どの1ビットが壊れたか訂正できない！</strong></span>';
    } else {
        sound.playHarisen();
        p1dExpDone.err2 = true;
        if (log) log.innerHTML = '<span style="color:#F43F5E;">💥 実験②確認！2ビット同時に反転すると1の個数が偶数のまま変わりなく、<strong>1次元パリティでは「誤りなし」とすり抜けてしまう！</strong></span>';
    }

    if (p1dExpDone.err1 && p1dExpDone.err2) {
        stageDone[3] = true;
        updateStepper();
        const bar = document.getElementById('st3-clear-bar');
        if (bar) bar.style.display = 'flex';
    }
    renderStage3();
}

// ==================== STAGE 4: 2次元水平垂直パリティ訂正 ====================
const P2D_ROUNDS = [
    {
        title: 'Round 1：データ中央に1bit宇宙線ノイズ！',
        data: [
            [1, 0, 1, 0],
            [0, 1, 1, 1],
            [1, 1, 0, 0],
            [0, 0, 1, 1]
        ],
        errR: 1,
        errC: 2
    },
    {
        title: 'Round 2：データ端っこに1bitノイズ！',
        data: [
            [1, 1, 0, 1],
            [1, 0, 0, 1],
            [0, 1, 1, 0],
            [1, 0, 1, 0]
        ],
        errR: 3,
        errC: 0
    },
    {
        title: 'Round 3：パリティビット自体が壊れたケース！',
        data: [
            [0, 1, 0, 1],
            [1, 1, 1, 0],
            [0, 0, 1, 1],
            [1, 0, 0, 1]
        ],
        errR: 2,
        errC: 4
    }
];

let p2dRound = 0;
let p2dGrid = [];
let p2dInitialized = false;
let p2dClearedRounds = 0;

function build2dGridWithParity(data4x4) {
    const g = Array.from({ length: 5 }, () => Array(5).fill(0));
    for (let r = 0; r < 4; r++) {
        let rowSum = 0;
        for (let c = 0; c < 4; c++) {
            g[r][c] = data4x4[r][c];
            rowSum += data4x4[r][c];
        }
        g[r][4] = rowSum % 2;
    }
    for (let c = 0; c < 5; c++) {
        let colSum = 0;
        for (let r = 0; r < 4; r++) colSum += g[r][c];
        g[4][c] = colSum % 2;
    }
    return g;
}

function initStage4Round() {
    p2dInitialized = true;
    const cfg = P2D_ROUNDS[p2dRound] || P2D_ROUNDS[0];
    p2dGrid = build2dGridWithParity(cfg.data);
    p2dGrid[cfg.errR][cfg.errC] = p2dGrid[cfg.errR][cfg.errC] ? 0 : 1;

    const msg = document.getElementById('st4-msg');
    if (msg) msg.innerHTML = `<strong>${cfg.title}</strong> 赤いエラー行 × 赤いエラー列の<strong>交点セル</strong>をタップして修復しよう！`;
    const fb = document.getElementById('p2d-feedback');
    if (fb) fb.textContent = '';
    renderStage4();
}

function renderStage4() {
    const wrap = document.getElementById('p2d-grid-wrap');
    const stats = document.getElementById('p2d-stats');
    const stEl = document.getElementById('st4-status');
    if (stEl) stEl.textContent = `修復 ${p2dClearedRounds} / ${P2D_ROUNDS.length}問`;

    const rowErr = [];
    const colErr = [];
    for (let r = 0; r < 5; r++) {
        const s = p2dGrid[r].reduce((a, b) => a + b, 0);
        rowErr.push(s % 2 !== 0);
    }
    for (let c = 0; c < 5; c++) {
        let s = 0;
        for (let r = 0; r < 5; r++) s += p2dGrid[r][c];
        colErr.push(s % 2 !== 0);
    }

    const totalErrLines = rowErr.filter(Boolean).length + colErr.filter(Boolean).length;

    if (wrap) {
        let html = '<table class="p2d-table"><thead><tr><th></th><th>列1</th><th>列2</th><th>列3</th><th>列4</th><th style="color:#FACC15;">行P</th><th>行検品</th></tr></thead><tbody>';
        for (let r = 0; r < 5; r++) {
            html += `<tr><th style="${r === 4 ? 'color:#FACC15;' : ''}">${r === 4 ? '列P' : `行${r + 1}`}</th>`;
            for (let c = 0; c < 5; c++) {
                const isParity = r === 4 || c === 4;
                const isCross = rowErr[r] && colErr[c];
                const isLine = rowErr[r] || colErr[c];
                let cls = 'p2d-cell-btn';
                if (isParity) cls += ' is-parity';
                if (totalErrLines === 0) cls += ' fixed-ok';
                else if (isCross) cls += ' in-err-cross';
                else if (isLine) cls += ' in-err-line';
                html += `<td><button type="button" class="${cls}" data-r="${r}" data-c="${c}" onclick="toggle2dCell(${r},${c})">${p2dGrid[r][c]}</button></td>`;
            }
            html += `<td><span class="p2d-badge ${rowErr[r] ? 'err' : 'ok'}">${rowErr[r] ? '異常' : 'OK'}</span></td></tr>`;
        }
        html += '<tr><th>列検品</th>';
        for (let c = 0; c < 5; c++) {
            html += `<td><span class="p2d-badge ${colErr[c] ? 'err' : 'ok'}">${colErr[c] ? '異常' : 'OK'}</span></td>`;
        }
        html += '<td></td></tr></tbody></table>';
        wrap.innerHTML = html;
    }

    if (stats) {
        const errRIdx = rowErr.findIndex(Boolean);
        const errCIdx = colErr.findIndex(Boolean);
        stats.innerHTML = `
            <div>データ本体：<strong>16 bit</strong>（4×4）</div>
            <div>パリティ合計：<strong>9 bit</strong>（行4＋列4＋隅1）</div>
            <div>オーバーヘッド：<strong>9 ÷ 25 ＝ 36%</strong></div>
            <div style="margin-top:6px; color:${totalErrLines === 0 ? '#22C55E' : '#F43F5E'}; font-weight:900;">
                ${totalErrLines === 0
                    ? '✅ 全行・全列の偶数パリティ一致！（0エラー）'
                    : `🚨 異常交点：${errRIdx >= 0 ? (errRIdx === 4 ? '列P行' : `行${errRIdx + 1}`) : '複数'} × ${errCIdx >= 0 ? (errCIdx === 4 ? '行P列' : `列${errCIdx + 1}`) : '複数'}`}
            </div>
        `;
    }
}

function toggle2dCell(r, c) {
    if (stageDone[4]) return;
    p2dGrid[r][c] = p2dGrid[r][c] ? 0 : 1;

    let anyErr = false;
    for (let i = 0; i < 5; i++) {
        if (p2dGrid[i].reduce((a, b) => a + b, 0) % 2 !== 0) anyErr = true;
        let cs = 0;
        for (let j = 0; j < 5; j++) cs += p2dGrid[j][i];
        if (cs % 2 !== 0) anyErr = true;
    }

    renderStage4();
    const fb = document.getElementById('p2d-feedback');

    if (!anyErr) {
        sound.playSuccess();
        p2dClearedRounds += 1;
        if (p2dClearedRounds >= P2D_ROUNDS.length) {
            stageDone[4] = true;
            updateStepper();
            if (fb) fb.innerHTML = '<span style="color:#22C55E;">🎉 全3問の1ビット自動訂正に成功！水平垂直パリティを完全制覇したハム！</span>';
            const bar = document.getElementById('st4-clear-bar');
            if (bar) bar.style.display = 'flex';
        } else {
            if (fb) fb.innerHTML = `<span style="color:#22C55E;">✅ 交点訂正ドンピシャ！（${p2dClearedRounds}/${P2D_ROUNDS.length}）次のノイズ検品へ進みます…</span>`;
            p2dRound += 1;
            setTimeout(() => initStage4Round(), 900);
        }
    } else {
        sound.playHarisen();
        if (fb) fb.innerHTML = '<span style="color:#FACC15;">⚠️ まだエラーが残ってるハム！もう一度同じセルを押して戻し、赤く光る行と列の交点を狙って！</span>';
    }
}

function showClearScreen() {
    sound.playFanfare();
    showScreen('screen-clear');
    const allCleared = stageDone[1] && stageDone[2] && stageDone[3] && stageDone[4];
    LegoUI.mountPasscodeBox('passcode-slot', PASSCODE, sound, {
        badges: allCleared ? ['★'] : [],
        badgeDefs: [
            { icon: '★', label: '全4ステージ完全制覇', earned: allCleared }
        ]
    });
}

function openCramPoster() {
    LegoUI.openCramCardModal({
        unitTitle: 'ハフマン符号 ＆ パリティ訂正',
        subtitle: '第3・5章 大穴直前カンペ',
        mascotSrc: './hero_huffman.jpg',
        mascotQuote: '頻出は短く！行と列の交点で1ビット訂正して定時退勤ハム！',
        passcode: PASSCODE,
        rank: 'SSS',
        soundEngine: sound,
        formulas: [
            { head: '① ハフマン木の作り方', body: '出現回数が最小の2ノードから順に合体！頻出文字ほど短い符号になり、接頭語条件で区切り不要。' },
            { head: '② 圧縮率と削減率の罠', body: '圧縮率(%) ＝ 圧縮後 ÷ 圧縮前 × 100（小さいほど高圧縮！）。頻度が均等だと圧縮できない！' },
            { head: '③ 1次元パリティの限界', body: '1bit誤りは検出できるが位置不明で訂正不可。2bit同時誤りは偶奇が戻ってすり抜ける！' },
            { head: '④ 2次元（水平垂直）パリティ', body: '行パリティと列パリティの異常交点から1bitの位置を特定し訂正可能！オーバーヘッド＝P数÷総bit。' }
        ]
    });
}

// ==================== 図表・木図・ビット表読み取り型 共通テスト実戦演習（全6問すべて図表付き！） ====================
const EXAM_QUESTIONS = [
    {
        title: '問1：ハフマン木から符号を読み取りビット削減量を計算（2026進研6月型）',
        text: `4種類の文字（A:4回, I:2回, G:1回, S:1回、計8文字）から作成した下の<strong>ハフマン木</strong>（左枝＝<code>0</code>、右枝＝<code>1</code>）を読み取り、固定長（1文字2bit＝計16bit）と比べた<strong>ビット削減量</strong>を求めよ。<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図1：ハフマン木（左=0 / 右=1）</div><div class="mock-vis-svg-box">
               <svg viewBox="0 0 300 132" style="width:100%; max-width:320px; display:block; margin:8px auto; background:#080C15; border:1px solid #334155; border-radius:8px;">
                 <line x1="120" y1="22" x2="66" y2="54" stroke="#22D3EE" stroke-width="2"/>
                 <line x1="120" y1="22" x2="174" y2="54" stroke="#F43F5E" stroke-width="2"/>
                 <line x1="174" y1="54" x2="132" y2="88" stroke="#22D3EE" stroke-width="2"/>
                 <line x1="174" y1="54" x2="216" y2="88" stroke="#F43F5E" stroke-width="2"/>
                 <line x1="216" y1="88" x2="184" y2="116" stroke="#22D3EE" stroke-width="2"/>
                 <line x1="216" y1="88" x2="248" y2="116" stroke="#F43F5E" stroke-width="2"/>
                 <text x="86" y="34" fill="#FACC15" font-size="10" font-weight="bold">0</text>
                 <text x="150" y="34" fill="#FDA4AF" font-size="10" font-weight="bold">1</text>
                 <text x="144" y="68" fill="#FACC15" font-size="10" font-weight="bold">0</text>
                 <text x="200" y="68" fill="#FDA4AF" font-size="10" font-weight="bold">1</text>
                 <text x="192" y="102" fill="#FACC15" font-size="10" font-weight="bold">0</text>
                 <text x="236" y="102" fill="#FDA4AF" font-size="10" font-weight="bold">1</text>
                 <circle cx="120" cy="22" r="13" fill="#2D2048" stroke="#FACC15" stroke-width="1.8"/><text x="120" y="26" text-anchor="middle" fill="#FFF" font-size="10">8</text>
                 <circle cx="66" cy="54" r="14" fill="#1E3A5F" stroke="#22D3EE" stroke-width="1.8"/><text x="66" y="58" text-anchor="middle" fill="#FFF" font-size="10" font-weight="bold">A:4</text>
                 <circle cx="174" cy="54" r="13" fill="#2D2048" stroke="#FACC15" stroke-width="1.8"/><text x="174" y="58" text-anchor="middle" fill="#FFF" font-size="10">4</text>
                 <circle cx="132" cy="88" r="14" fill="#1E3A5F" stroke="#22D3EE" stroke-width="1.8"/><text x="132" y="92" text-anchor="middle" fill="#FFF" font-size="10" font-weight="bold">I:2</text>
                 <circle cx="216" cy="88" r="13" fill="#2D2048" stroke="#FACC15" stroke-width="1.8"/><text x="216" y="92" text-anchor="middle" fill="#FFF" font-size="10">2</text>
                 <circle cx="184" cy="116" r="13" fill="#1E3A5F" stroke="#22D3EE" stroke-width="1.8"/><text x="184" y="120" text-anchor="middle" fill="#FFF" font-size="9.5" font-weight="bold">G:1</text>
                 <circle cx="248" cy="116" r="13" fill="#1E3A5F" stroke="#22D3EE" stroke-width="1.8"/><text x="248" y="120" text-anchor="middle" fill="#FFF" font-size="9.5" font-weight="bold">S:1</text>
               </svg></div></div>`,
        opts: ['2ビット削減（計14ビット）', '4ビット削減（計12ビット）', '6ビット削減（計10ビット）', '0ビット（変わらない）'],
        ans: 0,
        exp: '木をたどると A=0(1bit), I=10(2bit), G=110(3bit), S=111(3bit)。総データ量 ＝ 4×1 + 2×2 + 1×3 + 1×3 ＝ 14bit。固定長16bit − 14bit ＝ 2ビット削減！'
    },
    {
        title: '問2：出現回数グラフから圧縮率を読み取る（2025第2回共テ型）',
        text: `下図は100個の画像データ（値0〜3）の出現回数グラフと割り当て符号である。固定長（2bit×100＝200bit）に対する<strong>圧縮率（圧縮後 ÷ 圧縮前 × 100）</strong>は？<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図2：出現回数グラフと割り当て符号</div><div class="mock-vis-svg-box">
               <svg viewBox="0 0 320 120" style="width:100%; max-width:340px; display:block; margin:8px auto; background:#080C15; border:1px solid #334155; border-radius:8px;">
                 <line x1="36" y1="96" x2="302" y2="96" stroke="#475569"/>
                 <!-- 値0:66回 -->
                 <rect x="52" y="18" width="44" height="78" fill="#22D3EE" rx="4"/>
                 <text x="74" y="14" text-anchor="middle" fill="#FDE047" font-size="10" font-weight="bold">66回</text>
                 <text x="74" y="110" text-anchor="middle" fill="#E2E8F0" font-size="9.5">値0 (0)</text>
                 <!-- 値1:20回 -->
                 <rect x="118" y="72" width="44" height="24" fill="#22C55E" rx="4"/>
                 <text x="140" y="68" text-anchor="middle" fill="#FDE047" font-size="10" font-weight="bold">20回</text>
                 <text x="140" y="110" text-anchor="middle" fill="#E2E8F0" font-size="9.5">値1 (10)</text>
                 <!-- 値2:12回 -->
                 <rect x="184" y="82" width="44" height="14" fill="#FACC15" rx="4"/>
                 <text x="206" y="78" text-anchor="middle" fill="#FDE047" font-size="10" font-weight="bold">12回</text>
                 <text x="206" y="110" text-anchor="middle" fill="#E2E8F0" font-size="9.5">値2 (110)</text>
                 <!-- 値3:2回 -->
                 <rect x="250" y="92" width="44" height="4" fill="#F43F5E" rx="2"/>
                 <text x="272" y="87" text-anchor="middle" fill="#FDE047" font-size="10" font-weight="bold">2回</text>
                 <text x="272" y="110" text-anchor="middle" fill="#E2E8F0" font-size="9.5">値3 (111)</text>
               </svg></div></div>`,
        opts: ['74%', '26%', '148%', '50%'],
        ans: 0,
        exp: 'グラフより 66×1 + 20×2 + 12×3 + 2×3 ＝ 66+40+36+6 ＝ 148bit。圧縮率 ＝ 148 ÷ 200 × 100 ＝ 74%！26%は削減率の罠！'
    },
    {
        title: '問3：区切りなし受信ビット列を符号表から一意に復号する',
        text: `下の符号表と受信ビット列ブロック（10ビット・区切り記号なし）を読み取り、元の<strong>5文字</strong>へ復号した結果として正しいものはどれか？
               <table style="width:100%; border-collapse:collapse; margin:6px 0; font-size:0.78rem; text-align:center;">
                 <tr style="background:#1E293B; color:#FACC15;"><th style="border:1px solid #475569; padding:3px;">文字</th><th style="border:1px solid #475569;">A</th><th style="border:1px solid #475569;">B</th><th style="border:1px solid #475569;">C</th><th style="border:1px solid #475569;">D</th></tr>
                 <tr><td style="border:1px solid #475569; padding:3px;">符号</td><td style="border:1px solid #475569;"><code>0</code></td><td style="border:1px solid #475569;"><code>10</code></td><td style="border:1px solid #475569;"><code>110</code></td><td style="border:1px solid #475569;"><code>111</code></td></tr>
               </table>
               <div style="display:flex; justify-content:center; gap:3px; margin:8px 0; font-family:monospace; font-weight:900;">
                 <span style="padding:4px 7px; background:#0F172A; border:1.5px solid #22D3EE; border-radius:5px; color:#FDE047;">1</span>
                 <span style="padding:4px 7px; background:#0F172A; border:1.5px solid #22D3EE; border-radius:5px; color:#FDE047;">0</span>
                 <span style="padding:4px 7px; background:#0F172A; border:1.5px solid #22D3EE; border-radius:5px; color:#FDE047;">1</span>
                 <span style="padding:4px 7px; background:#0F172A; border:1.5px solid #22D3EE; border-radius:5px; color:#FDE047;">1</span>
                 <span style="padding:4px 7px; background:#0F172A; border:1.5px solid #22D3EE; border-radius:5px; color:#FDE047;">1</span>
                 <span style="padding:4px 7px; background:#0F172A; border:1.5px solid #22D3EE; border-radius:5px; color:#FDE047;">0</span>
                 <span style="padding:4px 7px; background:#0F172A; border:1.5px solid #22D3EE; border-radius:5px; color:#FDE047;">1</span>
                 <span style="padding:4px 7px; background:#0F172A; border:1.5px solid #22D3EE; border-radius:5px; color:#FDE047;">1</span>
                 <span style="padding:4px 7px; background:#0F172A; border:1.5px solid #22D3EE; border-radius:5px; color:#FDE047;">0</span>
                 <span style="padding:4px 7px; background:#0F172A; border:1.5px solid #22D3EE; border-radius:5px; color:#FDE047;">0</span>
               </div>`,
        opts: ['BDACA', 'BACDA', 'BCDAA', 'DBACA'],
        ans: 0,
        exp: '接頭語条件により左から一意に区切れる！ <code>10</code>(B) | <code>111</code>(D) | <code>0</code>(A) | <code>110</code>(C) | <code>0</code>(A) ＝ <strong>BDACA</strong>！'
    },
    {
        title: '問4：1次元偶数パリティ受信表から誤り検出の成否を判定（試作問題型）',
        text: `下表は「データ7bit＋偶数パリティP」を送信し受信した3つのパケットである（★は通信中に反転したビット）。受信側が<strong>誤りを検出できるパケット</strong>の正しい組み合わせは？
               <table style="width:100%; border-collapse:collapse; margin:8px 0; font-size:0.78rem; text-align:center; font-family:monospace;">
                 <tr style="background:#1E293B; color:#FACC15;"><th style="border:1px solid #475569; padding:4px;">受信</th><th style="border:1px solid #475569;">データ7bit</th><th style="border:1px solid #475569;">P</th><th style="border:1px solid #475569;">実際の反転</th></tr>
                 <tr><td style="border:1px solid #475569; padding:4px; font-weight:900;">X</td><td style="border:1px solid #475569;">1 0 1 1 0 0 1</td><td style="border:1px solid #475569; color:#FACC15;">0</td><td style="border:1px solid #475569;">誤りなし</td></tr>
                 <tr><td style="border:1px solid #475569; padding:4px; font-weight:900;">Y</td><td style="border:1px solid #475569;">1 <span style="color:#FB7185; font-weight:900;">1★</span> 1 1 0 0 1</td><td style="border:1px solid #475569; color:#FACC15;">0</td><td style="border:1px solid #475569;">1bit反転</td></tr>
                 <tr><td style="border:1px solid #475569; padding:4px; font-weight:900;">Z</td><td style="border:1px solid #475569;"><span style="color:#FB7185; font-weight:900;">0★ 1★</span> 1 1 0 0 1</td><td style="border:1px solid #475569; color:#FACC15;">0</td><td style="border:1px solid #475569;">2bit反転</td></tr>
               </table>`,
        opts: [
            'Yのみ検出できる（Zは1の個数が4個＝偶数のままなので検出できない）',
            'YとZの両方を検出し、反転した位置まで訂正できる',
            'YとZの両方を検出できるが、位置の訂正はできない',
            'Zのみ検出できる（Yは1bitなので検出できない）'
        ],
        ans: 0,
        exp: '1の個数を数えると X=4(偶)、<strong>Y=5(奇→誤り検出！ただし位置特定は不可)</strong>、Z=4(偶→2bit反転が相殺してすり抜け！)。偶数個の同時誤りは1次元パリティで見抜けない！'
    },
    {
        title: '問5：2次元（水平垂直）パリティ表から壊れた1ビットを特定',
        conceptCard: {"img": "./card_huffman_parity.jpg", "title": "📍 1コマ図解：2次元パリティは縦横エラーの交点をピン刺し！", "caption": "行エラーと列エラーが交わる1マスだけが反転ビット！自動訂正できるよ！"},
        text: `下表はデータ3×3ビットに<strong>偶数パリティ</strong>（行P・列P）を付与して受信した結果である。表の各行・各列の「1の個数」を数え、1ビットだけ誤りが発生しているセルを特定せよ。
               <table style="width:248px; margin:8px auto; border-collapse:collapse; text-align:center; font-family:monospace; font-size:0.88rem;">
                 <tr style="background:#1E293B; color:#FACC15;"><th style="border:1px solid #475569; padding:4px;"></th><th style="border:1px solid #475569;">列1</th><th style="border:1px solid #475569;">列2</th><th style="border:1px solid #475569;">列3</th><th style="border:1px solid #475569;">行P</th></tr>
                 <tr><th style="border:1px solid #475569; padding:4px;">行1</th><td style="border:1px solid #475569;">1</td><td style="border:1px solid #475569;">0</td><td style="border:1px solid #475569;">1</td><td style="border:1px solid #475569; color:#FACC15;">0</td></tr>
                 <tr><th style="border:1px solid #475569; padding:4px;">行2</th><td style="border:1px solid #475569;">0</td><td style="border:1px solid #475569;">1</td><td style="border:1px solid #475569;">0</td><td style="border:1px solid #475569; color:#FACC15;">0</td></tr>
                 <tr><th style="border:1px solid #475569; padding:4px;">行3</th><td style="border:1px solid #475569;">1</td><td style="border:1px solid #475569;">1</td><td style="border:1px solid #475569;">0</td><td style="border:1px solid #475569; color:#FACC15;">0</td></tr>
                 <tr><th style="border:1px solid #475569; padding:4px; color:#FACC15;">列P</th><td style="border:1px solid #475569; color:#FACC15;">0</td><td style="border:1px solid #475569; color:#FACC15;">1</td><td style="border:1px solid #475569; color:#FACC15;">1</td><td style="border:1px solid #475569;">-</td></tr>
               </table>`,
        opts: ['行2・列2（現在 1 → 正しくは 0）', '行2・列3（現在 0 → 正しくは 1）', '行1・列2（現在 0 → 正しくは 1）', '行3・列2（現在 1 → 正しくは 0）'],
        ans: 0,
        exp: '行の1の個数：行1=2(偶)、<strong>行2=1(奇・異常！)</strong>、行3=2(偶)。列の1の個数：列1=2(偶)、<strong>列2=3(奇・異常！)</strong>、列3=2(偶)。交点の「行2・列2」が誤り！'
    },
    {
        title: '問6：2次元パリティ構造図からオーバーヘッドを計算（2025進研9月型）',
        text: `下図の7×7データブロック＋水平・垂直パリティ（隅なし）において、オーバーヘッドを「<code>パリティビット数 ÷ 総ビット数</code>」と定義するとき、およその値は？（小数第3位四捨五入）<div class="mock-vis-wrap"><div class="mock-vis-cap">📊 図6：7×7データ＋水平垂直パリティ構造</div><div class="mock-vis-svg-box">
               <svg viewBox="0 0 280 124" style="width:100%; max-width:290px; display:block; margin:8px auto; background:#080C15; border:1px solid #334155; border-radius:8px;">
                 <rect x="44" y="14" width="140" height="78" fill="rgba(34,211,238,0.22)" stroke="#22D3EE" stroke-width="2" rx="4"/>
                 <text x="114" y="48" text-anchor="middle" fill="#FFFFFF" font-size="12" font-weight="bold">データ本体</text>
                 <text x="114" y="66" text-anchor="middle" fill="#22D3EE" font-size="11" font-weight="bold">7 × 7 ＝ 49 bit</text>
                 <rect x="190" y="14" width="46" height="78" fill="rgba(250,204,21,0.22)" stroke="#FACC15" stroke-width="2" rx="4"/>
                 <text x="213" y="49" text-anchor="middle" fill="#FDE047" font-size="10" font-weight="bold">行P</text>
                 <text x="213" y="65" text-anchor="middle" fill="#FDE047" font-size="10" font-weight="bold">7 bit</text>
                 <rect x="44" y="96" width="140" height="22" fill="rgba(250,204,21,0.22)" stroke="#FACC15" stroke-width="2" rx="4"/>
                 <text x="114" y="111" text-anchor="middle" fill="#FDE047" font-size="10" font-weight="bold">列P ＝ 7 bit</text>
                 <rect x="190" y="96" width="46" height="22" fill="#0F172A" stroke="#475569" stroke-dasharray="3 2" rx="4"/>
                 <text x="213" y="110" text-anchor="middle" fill="#64748B" font-size="9">隅なし</text>
               </svg></div></div>`,
        opts: ['0.22（約22%）', '0.29（約29%）', '0.14（約14%）', '0.78（約78%）'],
        ans: 0,
        exp: '図よりパリティ合計＝7+7＝14bit、総ビット数＝49+14＝63bit。よって 14 ÷ 63 ＝ 0.2222… ≒ 0.22！分母をデータ本体49にして 14÷49=0.29 にする罠に注意！'
    }
];

document.addEventListener('DOMContentLoaded', () => {
    scratchpad = LegoUI.createScratchpad({ soundEngine: sound });
    toraModal = LegoUI.createToraModal({
        modalId: 'tora-modal',
        title: '📘 ハフマン符号 ＆ パリティ検品 虎の巻',
        soundEngine: sound,
        tabs: [
            {
                label: '🌳 ハフマン符号',
                html: `
                    <ul style="line-height:1.8; padding-left:18px;">
                        <li><strong>原理</strong>：よく出る文字に短い符号、珍しい文字に長い符号を割り当てる<strong>可逆圧縮</strong>。</li>
                        <li><strong>作り方</strong>：出現回数が<strong>最小の2ノード</strong>を選んで合体し、1本の木になるまで繰り返す。</li>
                        <li><strong>接頭語条件</strong>：すべての文字が木の「葉」にあるため、どの符号も他符号の先頭と重ならない → 区切り不要で一意復号！</li>
                        <li><strong>圧縮率(%)</strong>：<code>圧縮後 ÷ 圧縮前 × 100</code>（小さいほど優秀！均等データでは圧縮不可）。</li>
                    </ul>`
            },
            {
                label: '🎯 パリティビット',
                html: `
                    <ul style="line-height:1.8; padding-left:18px;">
                        <li><strong>偶数パリティ</strong>：データ＋パリティの「1の個数」が必ず偶数になるよう 0 または 1 を付与。</li>
                        <li><strong>1次元パリティ</strong>：1bit誤りは<strong>検出可・訂正不可</strong>。2bit同時誤りは偶奇が戻り<strong>検出不可</strong>！</li>
                        <li><strong>2次元（水平垂直）パリティ</strong>：行と列のエラー交点から1bitの位置を特定し<strong>自動訂正可能</strong>！</li>
                        <li><strong>オーバーヘッド</strong>：<code>パリティビット数 ÷ 総ビット数</code>（分母は「データ＋パリティ」の総数！）。</li>
                    </ul>`
            }
        ]
    });
    examModal = LegoUI.createMiniExamModal({
        modalId: 'exam-modal',
        title: '📝 ハフマン＆パリティ 共通テスト実戦演習（図表付き6問）',
        questions: EXAM_QUESTIONS,
        soundEngine: sound
    });

    resetStage1();
    resetStage3();
});
