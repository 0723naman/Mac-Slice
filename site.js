// --- Download modal: email + country, then the download starts ---
let emailModalInitialized = false;
let currentDownloadUrl = '';
let modalReturnFocus = null;

const DOWNLOAD_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="M7 11l5 5 5-5"/><path d="M5 20h14"/></svg>';

function injectEmailModal() {
    if (document.getElementById('emailDownloadModal')) return;

    const modalHTML = `
<div id="emailDownloadModal" class="dl-overlay" aria-hidden="true">
  <div class="dl-modal" role="dialog" aria-modal="true" aria-labelledby="dlTitle" aria-describedby="dlDesc">
    <button type="button" class="dl-close" id="closeEmailModal" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>

    <div class="dl-view" data-view="form">
      <img class="dl-logo" src="/assets/mac_slice_logo.webp" alt="" width="72" height="72">
      <h2 id="dlTitle">Download Mac Slice</h2>
      <p id="dlDesc" class="dl-sub">Free for macOS 13 or later &middot; Apple Silicon and Intel</p>

      <form id="emailDownloadForm" novalidate>
        <label class="dl-field">
          <span>Email</span>
          <input type="email" id="downloadEmail" name="email" placeholder="you@example.com" autocomplete="email" inputmode="email" required>
        </label>
        <label class="dl-field">
          <span>Country</span>
          <span class="dl-select">
            <select id="downloadCountry" name="country" autocomplete="country-name" required>
              <option value="" disabled selected>Choose your country</option>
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
          </span>
        </label>
        <p class="dl-error" id="dlError" role="alert" hidden></p>
        <button type="submit" class="dl-btn">${DOWNLOAD_ICON}<span>Download free</span></button>
      </form>
      <p class="dl-fine">We&rsquo;ll send the occasional tip for keeping your Mac fast. No spam, unsubscribe any time.</p>
    </div>

    <div class="dl-view" data-view="done" hidden>
      <div class="dl-check" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>
      <h2>Your download is starting</h2>
      <p class="dl-sub">Open <b>MacSlice.dmg</b> and drag Mac Slice into Applications.</p>
      <a class="dl-btn dl-btn-quiet" id="dlRetry" href="#">${DOWNLOAD_ICON}<span>Download again</span></a>
      <a class="dl-link" href="/pricing">Unlock Pro features &rarr;</a>
    </div>
  </div>
</div>`;

    document.body.insertAdjacentHTML('beforeend', modalHTML);

    const modal = document.getElementById('emailDownloadModal');
    const form = document.getElementById('emailDownloadForm');
    const email = document.getElementById('downloadEmail');
    const country = document.getElementById('downloadCountry');
    const error = document.getElementById('dlError');
    const btn = form.querySelector('.dl-btn');

    // Preselect the visitor's country from their browser locale when we can.
    try {
        const region = (navigator.language || '').split('-')[1];
        const name = region && new Intl.DisplayNames(['en'], { type: 'region' }).of(region.toUpperCase());
        const match = name && [...country.options].find(o => o.value === name || o.text === name);
        if (match) { country.value = match.value; country.dataset.default = match.value; }
    } catch (e) {}

    document.getElementById('closeEmailModal').addEventListener('click', closeEmailModal);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeEmailModal(); });
    document.addEventListener('keydown', (e) => {
        if (!modal.classList.contains('active')) return;
        if (e.key === 'Escape') closeEmailModal();
        if (e.key === 'Tab') {
            const focusables = [...modal.querySelectorAll('button, a[href], input, select')].filter(el => el.offsetParent);
            const first = focusables[0], last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        }
    });
    [email, country].forEach(el => el.addEventListener('input', () => { el.removeAttribute('aria-invalid'); error.hidden = true; }));

    document.getElementById('dlRetry').addEventListener('click', (e) => {
        e.preventDefault();
        window.location.href = currentDownloadUrl;
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const value = email.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return showError(email, 'Enter a valid email address.');
        if (!country.value) return showError(country, 'Choose your country.');

        btn.disabled = true;
        btn.classList.add('loading');
        try {
            await fetch('/api/capture', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: value, country: country.value })
            });
        } catch (err) {
            console.error('Failed to save email', err);
        }
        trackDownload('app_download');
        window.location.href = currentDownloadUrl;
        btn.disabled = false;
        btn.classList.remove('loading');
        showView('done');
    });

    function showError(field, message) {
        field.setAttribute('aria-invalid', 'true');
        error.textContent = message;
        error.hidden = false;
        field.focus();
    }
}

// Google Analytics events for the download funnel. Never send the email or other personal data.
function trackDownload(name) {
    if (typeof window.gtag === 'function') window.gtag('event', name, { file_name: 'MacSlice.dmg', page_path: location.pathname });
}

function showView(name) {
    document.querySelectorAll('#emailDownloadModal .dl-view').forEach(v => { v.hidden = v.dataset.view !== name; });
    const focusTarget = name === 'done' ? document.getElementById('dlRetry') : document.getElementById('downloadEmail');
    if (focusTarget) focusTarget.focus({ preventScroll: true });
}

function closeEmailModal() {
    const modal = document.getElementById('emailDownloadModal');
    if (!modal) return;
    modal.classList.remove('active');
    modal.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('dl-open');
    if (modalReturnFocus) modalReturnFocus.focus({ preventScroll: true });
}

window.openEmailModal = function(url) {
    if (!emailModalInitialized) {
        injectEmailModal();
        emailModalInitialized = true;
    }
    currentDownloadUrl = url;
    trackDownload('download_open');
    modalReturnFocus = document.activeElement;
    const modal = document.getElementById('emailDownloadModal');
    if (!modal) return;
    document.getElementById('emailDownloadForm').reset();
    const countrySelect = document.getElementById('downloadCountry');
    if (countrySelect.dataset.default) countrySelect.value = countrySelect.dataset.default;
    document.getElementById('dlError').hidden = true;
    modal.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('dl-open');
    // Two frames so the entrance transition runs from the starting state.
    requestAnimationFrame(() => requestAnimationFrame(() => modal.classList.add('active')));
    setTimeout(() => showView('form'), 50);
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
        document.addEventListener('click', e => {
            if (header.classList.contains('menu-open') && !header.contains(e.target)) { header.classList.remove('menu-open'); toggle.setAttribute('aria-expanded', 'false'); }
        });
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
});

document.addEventListener('DOMContentLoaded', () => {
    const b = document.querySelector('.theme-btn');
    if (!b) return;
    b.addEventListener('click', () => {
        const root = document.documentElement;
        const cur = root.getAttribute('data-theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        const next = cur === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        try { localStorage.setItem('theme-v2', next); } catch (e) {}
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

// --- Seasonal snowfall (Dec 1 to Jan 5). Decorative, ignores clicks, off for reduced-motion. ---
(function () {
    var now = new Date(), m = now.getMonth(), d = now.getDate();
    if (!((m === 11) || (m === 0 && d <= 5))) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (document.getElementById('snowCanvas')) return;

    var c = document.createElement('canvas');
    c.id = 'snowCanvas';
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40';
    document.body.appendChild(c);
    var ctx = c.getContext('2d'), w = 0, h = 0, flakes = [], dpr = Math.min(window.devicePixelRatio || 1, 2);

    function size() {
        w = window.innerWidth; h = window.innerHeight;
        c.width = w * dpr; c.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var n = Math.round(Math.min(120, Math.max(35, w / 14)));
        while (flakes.length < n) flakes.push(make(true));
        flakes.length = n;
    }
    function make(anywhere) {
        var r = Math.random() * 2.6 + 0.8;
        return { x: Math.random() * w, y: anywhere ? Math.random() * h : -10, r: r,
                 v: r * 0.35 + 0.35, s: Math.random() * Math.PI * 2, a: Math.random() * 0.012 + 0.004,
                 o: Math.random() * 0.4 + 0.5 };
    }
    function frame() {
        ctx.clearRect(0, 0, w, h);
        var light = document.documentElement.getAttribute('data-theme') === 'light';
        ctx.shadowBlur = light ? 3 : 0;
        ctx.shadowColor = 'rgba(70,110,160,0.55)';
        for (var i = 0; i < flakes.length; i++) {
            var f = flakes[i];
            f.s += f.a; f.y += f.v; f.x += Math.sin(f.s) * 0.5;
            if (f.y > h + 10) { flakes[i] = make(false); continue; }
            if (f.x < -10) f.x = w + 10; else if (f.x > w + 10) f.x = -10;
            ctx.globalAlpha = f.o;
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.2832); ctx.fill();
        }
        ctx.globalAlpha = 1;
        raf = requestAnimationFrame(frame);
    }
    var raf = 0;
    size();
    window.addEventListener('resize', size);
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) { cancelAnimationFrame(raf); } else { raf = requestAnimationFrame(frame); }
    });
    raf = requestAnimationFrame(frame);

    // A thin snow drift at the very end of the page.
    var drift = document.createElement('div');
    drift.setAttribute('aria-hidden', 'true');
    drift.style.cssText = 'height:18px;pointer-events:none;background:radial-gradient(ellipse 60px 18px at 30px 18px,#fff 98%,transparent) 0 0/60px 18px repeat-x;opacity:.9;filter:drop-shadow(0 -1px 2px rgba(70,110,160,.35))';
    document.body.appendChild(drift);
})();

// --- Launch-price banner: scrolling sale line at the top of every page, until the sale ends (Dec 25, 2026). ---
(function () {
    if (Date.now() >= new Date('2026-12-26T00:00:00').getTime()) return;
    if (document.getElementById('saleBanner')) return;

    var st = document.createElement('style');
    st.textContent =
        '#saleBanner{position:relative;z-index:60;overflow:hidden;background:#d4101a;color:#fff;font:600 14px/1 Inter,system-ui,sans-serif;height:38px;display:flex;align-items:center}' +
        '#saleBanner a{color:inherit;text-decoration:none;display:block;width:100%}' +
        '#saleBanner .sb-track{display:flex;width:max-content;animation:sbScroll 38s linear infinite}' +
        '#saleBanner:hover .sb-track{animation-play-state:paused}' +
        '#saleBanner .sb-item{white-space:nowrap;padding:0 28px}' +
        '#saleBanner .sb-item s{opacity:.65;font-weight:500;margin-right:4px}' +
        '#saleBanner .sb-dot{opacity:.6}' +
        '@keyframes sbScroll{to{transform:translateX(-50%)}}' +
        '@media (prefers-reduced-motion:reduce){#saleBanner .sb-track{animation:none;width:100%;justify-content:center}#saleBanner .sb-item:not(:first-child){display:none}}';
    document.head.appendChild(st);

    var items = [
        '❄️ Holiday launch price: Mac Slice Pro <s>$19.99</s> $14.99',
        'Duo (2 Macs) <s>$29.99</s> $24.99',
        'Trio (3 Macs) <s>$49.99</s> $39.99',
        'One-time payment, no subscription',
        'Price rises after Dec 25'
    ];
    var row = items.map(function (t) { return '<span class="sb-item">' + t + '</span><span class="sb-dot" aria-hidden="true">•</span>'; }).join('');
    var b = document.createElement('div');
    b.id = 'saleBanner';
    b.innerHTML = '<a href="/pricing" aria-label="Launch price: Mac Slice Pro from $14.99, one-time payment. Price rises after Dec 25. See pricing."><div class="sb-track" aria-hidden="true">' + row + row + '</div></a>';
    var skip = document.querySelector('.skip');
    if (skip && skip.parentNode === document.body) skip.insertAdjacentElement('afterend', b);
    else document.body.insertBefore(b, document.body.firstChild);
})();
