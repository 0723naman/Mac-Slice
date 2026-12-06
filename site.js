// --- Email Capture Download Modal ---
let emailModalInitialized = false;
let currentDownloadUrl = '';

function injectEmailModal() {
    if (document.getElementById('emailDownloadModal')) return;

    const modalHTML = `
        <div id="emailDownloadModal" class="email-modal-overlay">
            <div class="email-modal">
                <button class="email-modal-close" id="closeEmailModal">&times;</button>
                <div class="email-modal-icon">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                        <polyline points="7 10 12 15 17 10"></polyline>
                        <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                </div>
                <h2>Download Mac Slice</h2>
                <p>Enter your email to get the free version. We'll send you occasional tips on keeping your Mac fast.</p>
                <form id="emailDownloadForm">
                    <input type="email" id="downloadEmail" placeholder="your@email.com" required>
                    <select id="downloadCountry" class="email-modal-select" required>
<option value="" disabled selected>Select your country</option>
                        <option value="Afghanistan">Afghanistan</option>
                        <option value="Albania">Albania</option>
                        <option value="Algeria">Algeria</option>
                        <option value="Andorra">Andorra</option>
                        <option value="Angola">Angola</option>
                        <option value="Antigua and Barbuda">Antigua and Barbuda</option>
                        <option value="Argentina">Argentina</option>
                        <option value="Armenia">Armenia</option>
                        <option value="Australia">Australia</option>
                        <option value="Austria">Austria</option>
                        <option value="Azerbaijan">Azerbaijan</option>
                        <option value="Bahamas">Bahamas</option>
                        <option value="Bahrain">Bahrain</option>
                        <option value="Bangladesh">Bangladesh</option>
                        <option value="Barbados">Barbados</option>
                        <option value="Belarus">Belarus</option>
                        <option value="Belgium">Belgium</option>
                        <option value="Belize">Belize</option>
                        <option value="Benin">Benin</option>
                        <option value="Bhutan">Bhutan</option>
                        <option value="Bolivia">Bolivia</option>
                        <option value="Bosnia and Herzegovina">Bosnia and Herzegovina</option>
                        <option value="Botswana">Botswana</option>
                        <option value="Brazil">Brazil</option>
                        <option value="Brunei">Brunei</option>
                        <option value="Bulgaria">Bulgaria</option>
                        <option value="Burkina Faso">Burkina Faso</option>
                        <option value="Burundi">Burundi</option>
                        <option value="Cabo Verde">Cabo Verde</option>
                        <option value="Cambodia">Cambodia</option>
                        <option value="Cameroon">Cameroon</option>
                        <option value="Canada">Canada</option>
                        <option value="Central African Republic">Central African Republic</option>
                        <option value="Chad">Chad</option>
                        <option value="Chile">Chile</option>
                        <option value="China">China</option>
                        <option value="Colombia">Colombia</option>
                        <option value="Comoros">Comoros</option>
                        <option value="Congo (Congo-Brazzaville)">Congo (Congo-Brazzaville)</option>
                        <option value="Costa Rica">Costa Rica</option>
                        <option value="Croatia">Croatia</option>
                        <option value="Cuba">Cuba</option>
                        <option value="Cyprus">Cyprus</option>
                        <option value="Czechia">Czechia</option>
                        <option value="Democratic Republic of the Congo">Democratic Republic of the Congo</option>
                        <option value="Denmark">Denmark</option>
                        <option value="Djibouti">Djibouti</option>
                        <option value="Dominica">Dominica</option>
                        <option value="Dominican Republic">Dominican Republic</option>
                        <option value="Ecuador">Ecuador</option>
                        <option value="Egypt">Egypt</option>
                        <option value="El Salvador">El Salvador</option>
                        <option value="Equatorial Guinea">Equatorial Guinea</option>
                        <option value="Eritrea">Eritrea</option>
                        <option value="Estonia">Estonia</option>
                        <option value="Eswatini">Eswatini</option>
                        <option value="Ethiopia">Ethiopia</option>
                        <option value="Fiji">Fiji</option>
                        <option value="Finland">Finland</option>
                        <option value="France">France</option>
                        <option value="Gabon">Gabon</option>
                        <option value="Gambia">Gambia</option>
                        <option value="Georgia">Georgia</option>
                        <option value="Germany">Germany</option>
                        <option value="Ghana">Ghana</option>
                        <option value="Greece">Greece</option>
                        <option value="Grenada">Grenada</option>
                        <option value="Guatemala">Guatemala</option>
                        <option value="Guinea">Guinea</option>
                        <option value="Guinea-Bissau">Guinea-Bissau</option>
                        <option value="Guyana">Guyana</option>
                        <option value="Haiti">Haiti</option>
                        <option value="Holy See">Holy See</option>
                        <option value="Honduras">Honduras</option>
                        <option value="Hungary">Hungary</option>
                        <option value="Iceland">Iceland</option>
                        <option value="India">India</option>
                        <option value="Indonesia">Indonesia</option>
                        <option value="Iran">Iran</option>
                        <option value="Iraq">Iraq</option>
                        <option value="Ireland">Ireland</option>
                        <option value="Israel">Israel</option>
                        <option value="Italy">Italy</option>
                        <option value="Jamaica">Jamaica</option>
                        <option value="Japan">Japan</option>
                        <option value="Jordan">Jordan</option>
                        <option value="Kazakhstan">Kazakhstan</option>
                        <option value="Kenya">Kenya</option>
                        <option value="Kiribati">Kiribati</option>
                        <option value="Kuwait">Kuwait</option>
                        <option value="Kyrgyzstan">Kyrgyzstan</option>
                        <option value="Laos">Laos</option>
                        <option value="Latvia">Latvia</option>
                        <option value="Lebanon">Lebanon</option>
                        <option value="Lesotho">Lesotho</option>
                        <option value="Liberia">Liberia</option>
                        <option value="Libya">Libya</option>
                        <option value="Liechtenstein">Liechtenstein</option>
                        <option value="Lithuania">Lithuania</option>
                        <option value="Luxembourg">Luxembourg</option>
                        <option value="Madagascar">Madagascar</option>
                        <option value="Malawi">Malawi</option>
                        <option value="Malaysia">Malaysia</option>
                        <option value="Maldives">Maldives</option>
                        <option value="Mali">Mali</option>
                        <option value="Malta">Malta</option>
                        <option value="Marshall Islands">Marshall Islands</option>
                        <option value="Mauritania">Mauritania</option>
                        <option value="Mauritius">Mauritius</option>
                        <option value="Mexico">Mexico</option>
                        <option value="Micronesia">Micronesia</option>
                        <option value="Moldova">Moldova</option>
                        <option value="Monaco">Monaco</option>
                        <option value="Mongolia">Mongolia</option>
                        <option value="Montenegro">Montenegro</option>
                        <option value="Morocco">Morocco</option>
                        <option value="Mozambique">Mozambique</option>
                        <option value="Myanmar">Myanmar</option>
                        <option value="Namibia">Namibia</option>
                        <option value="Nauru">Nauru</option>
                        <option value="Nepal">Nepal</option>
                        <option value="Netherlands">Netherlands</option>
                        <option value="New Zealand">New Zealand</option>
                        <option value="Nicaragua">Nicaragua</option>
                        <option value="Niger">Niger</option>
                        <option value="Nigeria">Nigeria</option>
                        <option value="North Korea">North Korea</option>
                        <option value="North Macedonia">North Macedonia</option>
                        <option value="Norway">Norway</option>
                        <option value="Oman">Oman</option>
                        <option value="Pakistan">Pakistan</option>
                        <option value="Palau">Palau</option>
                        <option value="Palestine State">Palestine State</option>
                        <option value="Panama">Panama</option>
                        <option value="Papua New Guinea">Papua New Guinea</option>
                        <option value="Paraguay">Paraguay</option>
                        <option value="Peru">Peru</option>
                        <option value="Philippines">Philippines</option>
                        <option value="Poland">Poland</option>
                        <option value="Portugal">Portugal</option>
                        <option value="Qatar">Qatar</option>
                        <option value="Romania">Romania</option>
                        <option value="Russia">Russia</option>
                        <option value="Rwanda">Rwanda</option>
                        <option value="Saint Kitts and Nevis">Saint Kitts and Nevis</option>
                        <option value="Saint Lucia">Saint Lucia</option>
                        <option value="Saint Vincent and the Grenadines">Saint Vincent and the Grenadines</option>
                        <option value="Samoa">Samoa</option>
                        <option value="San Marino">San Marino</option>
                        <option value="Sao Tome and Principe">Sao Tome and Principe</option>
                        <option value="Saudi Arabia">Saudi Arabia</option>
                        <option value="Senegal">Senegal</option>
                        <option value="Serbia">Serbia</option>
                        <option value="Seychelles">Seychelles</option>
                        <option value="Sierra Leone">Sierra Leone</option>
                        <option value="Singapore">Singapore</option>
                        <option value="Slovakia">Slovakia</option>
                        <option value="Slovenia">Slovenia</option>
                        <option value="Solomon Islands">Solomon Islands</option>
                        <option value="Somalia">Somalia</option>
                        <option value="South Africa">South Africa</option>
                        <option value="South Korea">South Korea</option>
                        <option value="South Sudan">South Sudan</option>
                        <option value="Spain">Spain</option>
                        <option value="Sri Lanka">Sri Lanka</option>
                        <option value="Sudan">Sudan</option>
                        <option value="Suriname">Suriname</option>
                        <option value="Sweden">Sweden</option>
                        <option value="Switzerland">Switzerland</option>
                        <option value="Syria">Syria</option>
                        <option value="Tajikistan">Tajikistan</option>
                        <option value="Tanzania">Tanzania</option>
                        <option value="Thailand">Thailand</option>
                        <option value="Timor-Leste">Timor-Leste</option>
                        <option value="Togo">Togo</option>
                        <option value="Tonga">Tonga</option>
                        <option value="Trinidad and Tobago">Trinidad and Tobago</option>
                        <option value="Tunisia">Tunisia</option>
                        <option value="Turkey">Turkey</option>
                        <option value="Turkmenistan">Turkmenistan</option>
                        <option value="Tuvalu">Tuvalu</option>
                        <option value="Uganda">Uganda</option>
                        <option value="Ukraine">Ukraine</option>
                        <option value="United Arab Emirates">United Arab Emirates</option>
                        <option value="United Kingdom">United Kingdom</option>
                        <option value="United States">United States</option>
                        <option value="Uruguay">Uruguay</option>
                        <option value="Uzbekistan">Uzbekistan</option>
                        <option value="Vanuatu">Vanuatu</option>
                        <option value="Venezuela">Venezuela</option>
                        <option value="Vietnam">Vietnam</option>
                        <option value="Yemen">Yemen</option>
                        <option value="Zambia">Zambia</option>
                        <option value="Zimbabwe">Zimbabwe</option>
                    </select>
                    <button type="submit" class="panel-btn solid" style="width: 100%; margin-top: 16px;">Download Free</button>
                </form>
            </div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', modalHTML);

    const modal = document.getElementById('emailDownloadModal');
    const closeBtn = document.getElementById('closeEmailModal');
    const form = document.getElementById('emailDownloadForm');

    closeBtn.addEventListener('click', () => {
        modal.classList.remove('active');
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.classList.remove('active');
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('downloadEmail').value;
        const country = document.getElementById('downloadCountry').value;
        const btn = form.querySelector('button');
        
        if (email && email.includes('@')) {
            const originalText = btn.innerText;
            btn.innerText = "Starting...";
            btn.style.opacity = "0.8";

            try {
                await fetch('/api/capture', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, country })
                });
            } catch (err) {
                console.error("Failed to save email", err);
            }

            window.location.href = currentDownloadUrl;
            
            setTimeout(() => {
                modal.classList.remove('active');
                btn.innerText = originalText;
                btn.style.opacity = "1";
                form.reset();
            }, 1000);
        }
    });
}

window.openEmailModal = function(url) {
    if (!emailModalInitialized) {
        injectEmailModal();
        emailModalInitialized = true;
    }
    
    currentDownloadUrl = url;
    const modal = document.getElementById('emailDownloadModal');
    if (modal) {
        modal.classList.add('active');
        setTimeout(() => {
            const emailInput = document.getElementById('downloadEmail');
            if(emailInput) emailInput.focus();
        }, 100);
    }
};


// ---- Site chrome: mobile nav, scroll state, reveal-on-scroll ----
document.addEventListener('DOMContentLoaded', () => {
    const header = document.querySelector('.site-header');
    const toggle = document.querySelector('.nav-toggle');
    if (header && toggle) {
        toggle.addEventListener('click', () => {
            const open = header.classList.toggle('menu-open');
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        header.querySelectorAll('.nav-links a').forEach(a =>
            a.addEventListener('click', () => header.classList.remove('menu-open')));
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') header.classList.remove('menu-open');
        });
    }
    if (header) {
        const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
    }

    const els = document.querySelectorAll('[data-reveal]');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
        els.forEach(el => el.classList.add('in'));
    } else {
        const io = new IntersectionObserver(entries => {
            entries.forEach(en => {
                if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
        els.forEach(el => io.observe(el));
    }

    // Escape closes the download modal
    document.addEventListener('keydown', e => {
        const m = document.getElementById('emailDownloadModal');
        if (e.key === 'Escape' && m) m.classList.remove('active');
    });
});

document.addEventListener('DOMContentLoaded', () => {
    const b = document.querySelector('.theme-btn');
    if (!b) return;
    b.addEventListener('click', () => {
        const root = document.documentElement;
        const cur = root.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        const next = cur === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        try { localStorage.setItem('theme', next); } catch (e) {}
    });
});

// ---- v2 motion: tilt, parallax, count-up, sticky showcase, spotlight ----
document.addEventListener('DOMContentLoaded', () => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

    // Scene parallax (pointer + scroll)
    document.querySelectorAll('.scene').forEach(scene => {
        if (reduce) return;
        if (fine) scene.addEventListener('pointermove', e => {
            const r = scene.getBoundingClientRect();
            scene.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3));
            scene.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3));
        });
    });
    if (!reduce) {
        const sc = document.querySelector('.hero.scene');
        if (sc) window.addEventListener('scroll', () => {
            if (window.scrollY < 1400) sc.style.setProperty('--sy', window.scrollY);
        }, { passive: true });
    }

    // 3D tilt on the hero window
    const tilt = document.querySelector('.tilt');
    if (tilt && fine && !reduce) {
        const stage = tilt.parentElement;
        stage.addEventListener('pointermove', e => {
            const r = stage.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
            tilt.style.setProperty('--ry', (x * 7).toFixed(2) + 'deg');
            tilt.style.setProperty('--rx', (-y * 5).toFixed(2) + 'deg');
        });
        stage.addEventListener('pointerleave', () => { tilt.style.setProperty('--rx', '0deg'); tilt.style.setProperty('--ry', '0deg'); });
    }

    // Count-up
    const counters = document.querySelectorAll('[data-count]');
    const run = el => {
        const end = parseFloat(el.dataset.count), dec = parseInt(el.dataset.dec || '0', 10);
        if (reduce) { el.textContent = end.toFixed(dec); return; }
        const t0 = performance.now(), dur = 1400;
        const tick = t => {
            const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
            el.textContent = (end * e).toFixed(dec);
            if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
    };
    if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { run(en.target); io.unobserve(en.target); } }), { threshold: .6 });
        counters.forEach(c => io.observe(c));
    }

    // Sticky showcase: scroll steps swap the screenshot
    const steps = document.querySelectorAll('.sf-step');
    const shots = document.querySelectorAll('.sf-stage .window');
    if (steps.length && 'IntersectionObserver' in window) {
        const so = new IntersectionObserver(es => es.forEach(en => {
            if (!en.isIntersecting) return;
            const i = +en.target.dataset.i;
            steps.forEach((s, k) => s.classList.toggle('active', k === i));
            shots.forEach((s, k) => s.classList.toggle('active', k === i));
        }), { rootMargin: '-45% 0px -45% 0px' });
        steps.forEach(s => so.observe(s));
    }

    // Spotlight cards
    document.querySelectorAll('.spot').forEach(c => c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        c.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
});

// category rows: tap to open on touch devices
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.cat').forEach(c => c.addEventListener('click', () => {
        document.querySelectorAll('.cat.open').forEach(o => { if (o !== c) o.classList.remove('open'); });
        c.classList.toggle('open');
    }));
});

/* Snowfall: flakes fall over the whole page, settle into drifts on the top edges and corners of sections and
   cards, and the rest keep falling to a snow bank at the bottom of the page. Off for "reduce motion". */
(function () {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:45';
    document.body.appendChild(cv);
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), COL = 4;
    function size() { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener('resize', size);
    var N = W < 700 ? 55 : 110, flakes = [];
    function spawn(f, anywhere) { f.x = Math.random() * W; f.y = anywhere ? Math.random() * H : -8; f.r = .8 + Math.random() * 2.4; f.vy = .35 + f.r * .28; f.ph = Math.random() * 6.28; f.sw = .3 + Math.random() * .7; return f; }
    for (var i = 0; i < N; i++) flakes.push(spawn({}, true));
    var SEL = 'section:not(.axhero), .hcard, .cards > *, .how-cards > *, .ax-glass, .faq details, .site-footer, .cta .btn';
    var piles = new WeakMap(), ledges = [], lastScan = 0;
    function pile(el, w) { var p = piles.get(el); var n = Math.max(2, Math.ceil(w / COL)); if (!p || p.h.length !== n) { p = { h: new Float32Array(n), max: 7 + Math.min(8, w / 120) }; piles.set(el, p); } return p; }
    function scan() {
        ledges = [];
        document.querySelectorAll(SEL).forEach(function (el) {
            var r = el.getBoundingClientRect();
            if (r.width < 100 || r.bottom < 0 || r.top > H + 40 || r.top < 40) return;
            ledges.push({ el: el, l: r.left, r: r.right, t: r.top, p: pile(el, r.width) });
        });
    }
    function add(p, i, amt) {
        for (var k = -3; k <= 3; k++) { var j = i + k; if (j < 0 || j >= p.h.length) continue; var edge = Math.min(j, p.h.length - 1 - j), cap = p.max * (edge < 3 ? 1.25 : 1); p.h[j] = Math.min(cap, p.h[j] + amt * (1 - Math.abs(k) / 4)); }
    }
    var ground = new Float32Array(Math.ceil(2600 / COL)), GMAX = 26;
    function docBottom() { return document.documentElement.scrollHeight - scrollY; }
    function drawPile(h, x0, yTop, taper) {
        ctx.beginPath(); ctx.moveTo(x0, yTop + 1);
        for (var j = 0; j < h.length; j++) { var f = taper ? Math.min(1, Math.min(j, h.length - 1 - j) / 2 + .35) : 1; ctx.lineTo(x0 + j * COL, yTop - h[j] * f); }
        ctx.lineTo(x0 + (h.length - 1) * COL, yTop + 1); ctx.closePath();
        ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.fill(); ctx.strokeStyle = 'rgba(110,140,190,.45)'; ctx.lineWidth = 1; ctx.stroke();
    }
    var tm = 0, last = 0;
    function frame(ts) {
        requestAnimationFrame(frame);
        if (document.hidden || ts - last < 30) return; last = ts; tm += .03;
        if (ts - lastScan > 250) { lastScan = ts; scan(); }
        else ledges.forEach(function (g) { var r = g.el.getBoundingClientRect(); g.t = r.top; g.l = r.left; g.r = r.right; });
        ctx.clearRect(0, 0, W, H);
        var gy = docBottom() - 2, groundVisible = gy < H + GMAX;
        for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i], py = f.y; f.y += f.vy * 2; f.x += Math.sin(tm * f.sw + f.ph) * .6;
            var landed = false;
            for (var k = 0; k < ledges.length; k++) {
                var g = ledges[k]; if (f.y >= g.t - 1 && py <= g.t + 2 && f.x > g.l && f.x < g.r && Math.random() < .5) {
                    add(g.p, Math.floor((f.x - g.l) / COL), .55 + f.r * .12); landed = true; break;
                }
            }
            if (!landed && groundVisible && f.y >= gy - ground[Math.min(ground.length - 1, Math.floor(f.x / COL))]) {
                var gi = Math.min(ground.length - 1, Math.floor(f.x / COL));
                for (var q = -4; q <= 4; q++) { var gj = gi + q; if (gj >= 0 && gj < ground.length) ground[gj] = Math.min(GMAX * (.7 + .3 * Math.sin(gj * .09)), ground[gj] + 1.6 * (1 - Math.abs(q) / 5)); }
                landed = true;
            }
            if (landed || f.y > H + 6) { spawn(f, false); continue; }
            ctx.globalAlpha = .28; ctx.fillStyle = '#7fa3d6'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r + 1, 0, 6.283); ctx.fill();
            ctx.globalAlpha = .95; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
        }
        ctx.globalAlpha = 1;
        ledges.forEach(function (g) { var any = false, h = g.p.h; for (var j = 0; j < h.length; j++) if (h[j] > .4) { any = true; break; } if (any) drawPile(h, g.l, g.t, true); });
        if (groundVisible) drawPile(ground.subarray(0, Math.ceil(W / COL) + 1), 0, gy + 1, false);
    }
    requestAnimationFrame(frame);
})();
