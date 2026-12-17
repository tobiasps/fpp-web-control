import express, { Request, Response, NextFunction } from "express"
import { errorHandler } from './middlewares/errorHandler'
import logger from './lib/logger'
import config from './lib/config'

const app = express()
app.use(express.json())

// Set CORS headers on all responses
// CORS is only required when connecting directly to the server - not via reverse proxy
app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Access-Control-Allow-Origin', `http://localhost:${config.port}`)
    res.setHeader('Access-Control-Allow-Origin', `http://localhost:8080`)
    // res.setHeader('Access-Control-Allow-Origin', `http://10.211.55.2:${PORT}`)
    res.setHeader('Access-Control-Allow-Credentials', 'true') // For cookies
    res.setHeader('Access-Control-Allow-Headers', 'Authorization') // For custom headers

    logger.info(`Request: ${req.method} ${req.url}`)
    next();
})

app.get(`/version`, (req, res) => {
    res.send('FPPWebControl v1.0.0')
})

// Public root page
app.get('/test', (req: Request, res: Response) => {
    res.status(200).send(`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>FPPControl</title>
    <style>
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Fira Sans', 'Droid Sans', 'Helvetica Neue', Arial, sans-serif; margin: 2rem; }
      h1 { margin: 0 0 0.5rem; }
      p { color: #555; }
      .row { margin-top: 1rem; }
      input, button { font-size: 1rem; padding: 0.5rem 0.75rem; }
      input { width: 16rem; }
      #status { margin-top: 0.75rem; color: #444; }
    </style>
  </head>
  <body>
    <h1>FPPControl</h1>
    <p>Welcome to FPPControl.</p>

    <div class="row">
      <label for="seqName">Sequence name:</label>
      <input id="seqName" placeholder="e.g. fire" />
      <button id="startBtn">Start Sequence</button>
    </div>
    <div id="status"></div>

    <script>
      (function() {
        var btn = document.getElementById('startBtn');
        var statusEl = document.getElementById('status');
        var input = document.getElementById('seqName');

        function setStatus(text, isError) {
          statusEl.textContent = text;
          statusEl.style.color = isError ? '#b00020' : '#2e7d32';
        }

        btn.addEventListener('click', function() {
          var name = (input.value || '').trim();
          if (!name) {
            setStatus('Please enter a sequence name.', true);
            return;
          }
          var url = '/api/sequence/' + encodeURIComponent(name) + '/start';
          setStatus('Starting sequence "' + name + '" ...');
          fetch(url, { method: 'POST' }).then(function(resp) {
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            return resp.text();
          }).then(function() {
            setStatus('Sequence "' + name + '" start request sent successfully.');
          }).catch(function(err) {
            setStatus('Failed to start sequence: ' + err.message, true);
            console.error(err);
          });
        });
      })();
    </script>
  </body>
</html>`)
})

// Touch-friendly control page with 3x3 grid of buttons
app.get('/', (req: Request, res: Response) => {
    const configs = config.sequences && Array.isArray(config.sequences) ? config.sequences : []

    // Ensure exactly 8 buttons, falling back to default sequence buttons
    // const sequences = Array.from({ length: 8 }, (_, i) => {
    //     const c = configs[i]
    //     if (c && typeof c.name === 'string') {
    //         return c
    //     }
    //     return { name: `seq${i + 1}`, type: 'sequence' as const }
    // })
    const sequences = configs;

    // Build button HTML
    const buttons = sequences.map((btnCfg, idx) => {
        const seqName = String(btnCfg.name)
        const title = String(btnCfg.title) || seqName
        const type = btnCfg.type || 'sequence'
        const hitAttr = (btnCfg.hit ? ` data-hit="${String(btnCfg.hit)}"` : '') + (btnCfg.outro ? ` data-outro="${String(btnCfg.outro)}"` : '') + (btnCfg.fallback ? ` data-fallback="${String(btnCfg.fallback)}"` : '')
        const nr = type === 'stop' ? '' : `<span class="nr">${idx + 1}</span>`
        const sub = type === 'ableton' ? 'Ableton' : (btnCfg.hit ? `${seqName} · ${btnCfg.hit}` : seqName)
        return `<button class="tile${type === 'ableton' ? ' ableton' : ''}${type === 'stop' ? ' stoptile' : ''}" data-name="${seqName}" data-type="${type}"${btnCfg.color ? ` data-color="${btnCfg.color}"` : ''}${hitAttr}>
    ${nr}<div>${title}</div><div class="seq-name">${sub}</div>
</button>`
    }).join('')

    res.status(200).send(`<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1, user-scalable=no" />
    <title>FPPControl — Control</title>
    <style>
      :root { color-scheme: light dark; }
      html, body { height: 100%; }
      body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Fira Sans', 'Droid Sans', 'Helvetica Neue', Arial, sans-serif; background: #111; color: #eee; }
      .wrap { min-height: 100vh; max-height: 100vh; display: grid; grid-template-rows: 1fr auto auto; }
      .grid { display: grid; grid-template-columns: repeat(6, 1fr); grid-auto-rows: 1fr; gap: 0.6rem; padding: 0.75rem; min-height: 0; }
      .tile { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; width: 100%; border: none; border-radius: 12px; background: var(--bg, #2a2a2a); color: var(--fg, #fff); cursor: pointer; user-select: none; -webkit-tap-highlight-color: rgba(0,0,0,0); touch-action: manipulation; box-shadow: 0 2px 6px rgba(0,0,0,0.4); transition: background-color 80ms ease-out, transform 80ms ease-out; }
      .tile:active { transform: scale(0.98); background: var(--bg-active, #333); }
      .tile div { font-size: clamp(0.9rem, 2.3vw, 1.5rem); font-weight: 600; letter-spacing: 0.5px; text-align: center; padding: 0 0.5rem; }
      .tile div.seq-name { opacity: 0.7; margin-top: 0.3rem; font-size: clamp(0.6rem, 1vw, 0.85rem); font-weight: 300; letter-spacing: 0.5px; text-align: center; padding: 0 0.5rem; }
      .status { padding: 0.5rem; text-align: center; min-height: 2rem; color: #7bd88f; }
      .error { color: #ff7b7b; }
      .tile .nr { position: absolute; top: 0.4rem; left: 0.55rem; font-size: 0.9rem; font-weight: 700; opacity: 0.8; }
      .tile.armed { outline: 6px solid #fff; outline-offset: -6px; }
      .tile.armed::after { content: 'KLAR'; position: absolute; top: 0.4rem; right: 0.55rem; font-size: 0.75rem; font-weight: 800; background: #fff; color: #111; border-radius: 4px; padding: 0.05rem 0.35rem; }
      .tile.running { box-shadow: 0 0 0 5px #7bd88f inset, 0 0 18px rgba(123,216,143,0.6); }
      .tile.running::after { content: 'KØRER'; position: absolute; top: 0.4rem; right: 0.55rem; font-size: 0.75rem; font-weight: 800; background: #7bd88f; color: #111; border-radius: 4px; padding: 0.05rem 0.35rem; }
      .tile.armed.armed-outro { outline-style: dashed; }
      .tile.armed.armed-outro::after { content: 'NÆSTE: OUTRO'; background: #f0c040; }
      .tile.ableton { opacity: 0.45; border: 2px dashed rgba(255,255,255,0.6); cursor: default; }
      .tile.stoptile { background: #3a0d0d !important; border: 2px solid #ff5b5b; }
      .status { font-size: 1.05rem; }
      .bar { display: grid; grid-template-columns: 1fr 1fr 2fr 1fr 0.6fr; gap: 0.75rem; padding: 0 0.75rem 0.75rem; }
      .bar button { border: none; border-radius: 12px; font-size: clamp(1rem, 3vw, 1.6rem); font-weight: 700; padding: 1.1rem; color: #fff; touch-action: manipulation; }
      .bar button:active { filter: brightness(1.3); }
      #goBtn { background: #2e7d32; }
      .bar button small { display: block; font-size: 0.75em; font-weight: 600; margin-top: 0.2rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      #goBtn small { font-size: 0.85em; color: #fff; }
      #hitBtn { background: #555; }
      #outroBtn { background: #6b5a2a; }
      #modeBtn { background: #333; }
      #checkBtn { background: #24425e; }
      @media (orientation: landscape) {
        .grid { gap: 0.6rem; }
        .tile span { font-size: clamp(0.9rem, 3.2vh, 1.6rem); }
      }
    </style>
  </head>
  <body>
    <div class="wrap">
      <main class="grid">
        ${buttons}
<!--        <button class="tile" data-slot="1"><span>Fade Out</span></button>-->
<!--        <button class="tile" data-slot="2"><span>Fade In</span></button>-->
<!--        <button class="tile" data-slot="3"><span>On</span></button>-->
<!--        <button class="tile" data-slot="4"><span>Off</span></button>-->
      </main>
      <div class="bar">
        <button id="hitBtn">Hit</button>
        <button id="outroBtn">Outro → hvid</button>
        <button id="goBtn">GO</button>
        <button id="modeBtn">Tryk = klargør</button>
        <button id="checkBtn">Tjek</button>
      </div>
      <div id="status" class="status" aria-live="polite"></div>
    </div>

    <script>
      var PEDAL = ${JSON.stringify(config.pedal)};
      (function() {
        var statusEl = document.getElementById('status');
        function setStatus(text, isError) {
          statusEl.textContent = text || '';
          if (isError) statusEl.classList.add('error'); else statusEl.classList.remove('error');
        }

        function hashToHue(str) {
          var h = 0;
          for (var i = 0; i < str.length; i++) {
            h = (h * 31 + str.charCodeAt(i)) >>> 0;
          }
          return h % 360;
        }

        function hsl(h, s, l) { return 'hsl(' + h + ' ' + s + '% ' + l + '%)'; }

        function setTileColors(btn) {
            if (btn.hasAttribute('data-color')) {
                btn.style.setProperty('--bg', btn.getAttribute('data-color'));
                return
            }
          var name = btn.getAttribute('data-name') || '';
          var hue = hashToHue(name);
          var sat = 68; // vibrant but not neon
          var light = 46; // middle lightness for good contrast on dark bg
          var bg = hsl(hue, sat, light);
          var bgActive = hsl(hue, sat, Math.max(20, light - 10));
          // Choose foreground color based on background lightness
          var fg = light > 55 ? '#111' : '#fff';
          btn.style.setProperty('--bg', bg);
          btn.style.setProperty('--bg-active', bgActive);
          btn.style.setProperty('--fg', fg);
          // Improve focus visibility on keyboards (not common on iPad, but safe)
          btn.style.outlineColor = fg === '#fff' ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)';
        }

        function handleClick(e) {
          const btn = e.currentTarget;
          const name = btn.getAttribute('data-name');
          const type = btn.getAttribute('data-type') || 'sequence';
          if (!name) return;
          let url;
          if (type === 'effect') {
            // name: effect name, command is 'Play Effect'
            url = '/api/command/' + encodeURIComponent('Effect Start') + '/' + encodeURIComponent(name);
          } else if (type === 'sequence-effect') {
            // name: sequence name, command is 'FSEQ Effect Start'
            url = '/api/command/' + encodeURIComponent('FSEQ Effect Start') + '/' + encodeURIComponent(name);
          } else if (type === 'playlist') {
            url = '/api/playlist/' + encodeURIComponent(name) + '/start';
          } else if (type === 'stop') {
            url = '/api/stop';
          } else {
            url = '/api/sequence/' + encodeURIComponent(name) + '/start';
          }
          setStatus('Starting "' + type + ' ' + name + '" ...');
          btn.disabled = true;
          fetch(url, { method: 'POST' })
            .then(function(resp){ if (!resp.ok) throw new Error('HTTP ' + resp.status); return resp.text(); })
            .then(function(){ showState(); })
            .catch(function(err){ setStatus('Failed: ' + err.message, true); })
            .finally(function(){ btn.disabled = false; });
        }
        function handleCommandClick(e) {
            console.log(e);
          var btn = e.currentTarget;
          var name = btn.getAttribute('data-slot');
          if (!name) return;
          var url = '/api/command-preset/' + encodeURIComponent(name);
          setStatus('Sending command preset slot "' + name + '" ...');
          btn.disabled = true;
          fetch(url, { method: 'POST' })
            .then(function(resp){ if (!resp.ok) throw new Error('HTTP ' + resp.status); return resp.text(); })
            .then(function(){ setStatus('Sent: ' + name); })
            .catch(function(err){ setStatus('Failed: ' + err.message, true); })
            .finally(function(){ btn.disabled = false; });
        }

        // --- Cueliste: højre pedal (GO) går trin for trin gennem sætlisten.
        // Et nummer med outro giver to trin: start loop, derefter outro (→ hvidt pause-logo).
        var tiles = Array.prototype.slice.call(document.querySelectorAll('.tile[data-name]'));
        var running = null, armedCue = null;
        var outroOn = false; // outro kører: logoet er (på vej) over i hvidt pause-logo
        var armMode = true; // true: tryk klargør, false: tryk starter med det samme
        var modeBtn = document.getElementById('modeBtn');

        function type(btn) { return btn.getAttribute('data-type') || 'sequence'; }
        function isCue(btn) { var t = type(btn); return t === 'playlist' || t === 'sequence'; }
        // Byg cuelisten: [{tile, outro:false|true}]
        var cues = [];
        tiles.forEach(function(t) {
          if (isCue(t)) cues.push({ tile: t, outro: false });
          if (t.getAttribute('data-outro') && (isCue(t) || type(t) === 'ableton')) cues.push({ tile: t, outro: true });
        });
        function title(btn) { return btn ? btn.querySelector('div').textContent : '–'; }
        function cueTitle(c) { return c ? title(c.tile) + (c.outro ? ' – outro' : '') : '–'; }
        function arm(c) {
          tiles.forEach(function(t){ t.classList.remove('armed'); t.classList.remove('armed-outro'); });
          armedCue = c || null;
          if (armedCue) { armedCue.tile.classList.add('armed'); if (armedCue.outro) armedCue.tile.classList.add('armed-outro'); }
          showState();
        }
        function showState() {
          var h = ((!outroOn && running && running.getAttribute('data-hit')) || PEDAL.hitEffect) + ((PEDAL.hitVariants || [''])[hitNr % (PEDAL.hitVariants || ['']).length] || '');
          setStatus('Kører: ' + (outroOn ? 'Outro → hvid' : title(running)) + '   •   Klar: ' + cueTitle(armedCue) + '   •   Hit: ' + (h || '–'));
          // Stort på knapperne, så det kan læses fra scenen
          document.getElementById('goBtn').innerHTML = 'GO <small>▸ ' + (armedCue ? cueTitle(armedCue) : 'slut') + '</small>';
          var hv = /_Vinge$/.test(h) ? 'Vingeslag' : (/_Blinder$/.test(h) ? 'Blinder' : 'Shockwave');
          document.getElementById('hitBtn').innerHTML = 'Hit <small>▸ ' + hv + '</small>';
        }
        function setRunning(btn) {
          if (running) running.classList.remove('running');
          running = btn; if (running) running.classList.add('running');
        }
        function fire(btn) {
          handleClick({ currentTarget: btn });
          if (isCue(btn)) { outroOn = false; setRunning(btn); showState(); }
        }
        function fireCue(btn) {
          var same = running && running.getAttribute('data-name') === btn.getAttribute('data-name');
          // Efter en outro kører hvidt allerede: en hvid cue skal ikke genstarte det, kun markeres KØRER
          if (outroOn && btn.getAttribute('data-name') === 'LOOP_Hvid') same = true;
          if (same && isCue(btn)) { outroOn = false; setRunning(btn); showState(); return; }
          fire(btn);
        }
        function startOutro(pl, fromTile) {
          fetch('/api/playlist/' + encodeURIComponent(pl) + '/start', { method: 'POST' })
            .then(function(resp){ if (!resp.ok) throw new Error('HTTP ' + resp.status); })
            .catch(function(err){ setStatus('Outro fejlede: ' + err.message, true); });
          setRunning(fromTile || null); if (running) running.classList.remove('running');
          running = null;
          // FX_Outro_Sort toner ud til sort (fx før Gulvet): så er logoet ikke hvidt bagefter
          outroOn = pl !== 'FX_Outro_Sort';
          showState();
          if (!outroOn) setStatus('Outro → sort   •   Klar: ' + cueTitle(armedCue));
        }
        function nextCue(c) {
          var i = cues.indexOf(c);
          return i >= 0 && i + 1 < cues.length ? cues[i + 1] : null;
        }
        function go() {
          if (!armedCue) { setStatus('Intet klargjort', true); return; }
          var c = armedCue;
          if (c.outro) startOutro(c.tile.getAttribute('data-outro'), c.tile);
          else fireCue(c.tile);
          arm(nextCue(c));
        }
        function hit() {
          // Brug hittet der passer til den loop, der kører; ellers standard-hittet
          var effect = (!outroOn && running && running.getAttribute('data-hit')) || PEDAL.hitEffect;
          if (!effect) return;
          // Skift mellem shockwave, vingeslag og blinder for hvert tryk
          var v = PEDAL.hitVariants || [''];
          effect += v[hitNr++ % v.length];
          showState();
          fetch('/api/command/' + encodeURIComponent('FSEQ Effect Start') + '/' + encodeURIComponent(effect), { method: 'POST' })
            .catch(function(err){ setStatus('Hit fejlede: ' + err.message, true); });
        }
        function outro() {
          // Outro-knappen på skærmen: brug den klargjorte outro, ellers den kørende loops
          if (armedCue && armedCue.outro) { go(); return; }
          if (outroOn || !running || running.getAttribute('data-name') === 'LOOP_Hvid') { setStatus('Logoet er allerede hvidt'); return; }
          var rn = running.getAttribute('data-name') || '';
          var pl = running.getAttribute('data-outro') || (rn.indexOf('LOOP_') === 0 ? 'FX_Outro_' + rn.substring(5) : 'LOOP_Hvid');
          startOutro(pl, running);
        }
        // Nødstart for Ableton-numre: hvis MIDI-triggeren svigter, start en farve-loop i stedet (tryk to gange)
        var hitNr = 0;
        var pendingFallback = null, pendingTimer = null;
        function fallback(btn) {
          var fb = btn.getAttribute('data-fallback');
          if (!fb) { setStatus(title(btn) + ' startes fra Ableton'); return; }
          if (pendingFallback !== btn) {
            pendingFallback = btn; clearTimeout(pendingTimer);
            pendingTimer = setTimeout(function(){ pendingFallback = null; showState(); }, 2500);
            setStatus(title(btn) + ' startes fra Ableton. Tryk igen for nødstart af ' + fb, true);
            return;
          }
          pendingFallback = null; clearTimeout(pendingTimer);
          fetch('/api/playlist/' + encodeURIComponent(fb) + '/start', { method: 'POST' })
            .catch(function(err){ setStatus('Nødstart fejlede: ' + err.message, true); });
          outroOn = false; setRunning(btn);
          // Næste trin: nummerets outro hvis det har en, ellers næste nummer
          var oc = null; cues.forEach(function(c){ if (c.tile === btn && c.outro) oc = c; });
          if (oc) arm(oc);
          else { var i = tiles.indexOf(btn), n = null; cues.forEach(function(c){ if (!n && tiles.indexOf(c.tile) > i) n = c; }); arm(n); }
          setStatus('NØDSTART: ' + fb + ' kører i stedet for ' + title(btn), true);
        }
        // Tjek at alle playlists og sekvenser findes på FPP
        function check() {
          setStatus('Tjekker FPP ...');
          fetch('/api/check').then(function(r){ return r.json(); }).then(function(j) {
            if (j.error) { setStatus('Tjek fejlede: ' + j.error, true); return; }
            var miss = [];
            if (j.missingPlaylists.length) miss.push('Playlists mangler: ' + j.missingPlaylists.join(', '));
            if (j.missingSequences.length) miss.push('Sekvenser (.fseq) mangler: ' + j.missingSequences.join(', '));
            if (miss.length) setStatus(miss.join('   •   '), true);
            else setStatus('Alt OK: ' + j.playlists + ' playlists og ' + j.sequences + ' hits/sekvenser fundet på FPP');
          }).catch(function(err){ setStatus('Tjek fejlede: ' + err.message, true); });
        }

        Array.prototype.forEach.call(document.querySelectorAll('.tile'), function(btn){
            if (btn.hasAttribute('data-slot')) {
              btn.addEventListener('click', handleCommandClick, { passive: true });
            }
            if (btn.hasAttribute('data-name')) {
              setTileColors(btn);
              btn.addEventListener('click', function(e) {
                if (type(btn) === 'ableton') { fallback(btn); return; }
                // Effekter og stop affyres altid med det samme
                if (!isCue(btn)) { fire(btn); return; }
                if (armMode) { var c = null; cues.forEach(function(x){ if (!c && x.tile === btn && !x.outro) c = x; }); arm(c); }
                else fireCue(btn);
              }, { passive: true });
            }
        });
        document.getElementById('goBtn').addEventListener('click', go);
        document.getElementById('hitBtn').addEventListener('click', hit);
        document.getElementById('outroBtn').addEventListener('click', outro);
        document.getElementById('checkBtn').addEventListener('click', check);
        modeBtn.addEventListener('click', function() {
          armMode = !armMode;
          modeBtn.textContent = armMode ? 'Tryk = klargør' : 'Tryk = start';
        });
        // Bluetooth-pedal (sidevender) sender tastetryk
        document.addEventListener('keydown', function(e) {
          if (e.repeat) return;
          if (PEDAL.goKeys.indexOf(e.key) >= 0) { e.preventDefault(); go(); }
          else if (PEDAL.hitKeys.indexOf(e.key) >= 0) { e.preventDefault(); hit(); }
          else if (PEDAL.outroKeys.indexOf(e.key) >= 0) { e.preventDefault(); outro(); }
        });
        arm(cues[0] || null);
      })();
    </script>
  </body>
 </html>`)
})

// Tjek at alle playlists (loops, outroer, nødstarter) og hit-sekvenser findes på FPP
app.get('/api/check', async (req: Request, res: Response) => {
    try {
        const needPl = new Set<string>(['LOOP_Hvid'])
        const needSeq = new Set<string>(config.pedal.hitVariants.map(v => config.pedal.hitEffect + v))
        for (const b of config.sequences) {
            if (b.type === 'playlist') needPl.add(b.name)
            if (b.outro) needPl.add(b.outro)
            if (b.fallback) needPl.add(b.fallback)
            if (b.hit) for (const v of config.pedal.hitVariants) needSeq.add(b.hit + v)
        }
        const get = async (path: string) => {
            const r = await fetch(`${config.FPPUrl}${path}`, { signal: AbortSignal.timeout(5000) })
            if (!r.ok) throw new Error(`${path}: HTTP ${r.status}`)
            return await r.json() as unknown[]
        }
        const pls = (await get('/api/playlists')).map(String)
        const seqs = (await get('/api/sequence')).map(x => String(x).replace(/\.fseq$/i, ''))
        res.json({
            playlists: pls.length, sequences: seqs.length,
            missingPlaylists: [...needPl].filter(n => !pls.includes(n)),
            missingSequences: [...needSeq].filter(n => !seqs.includes(n)),
        })
    } catch (err: any) {
        res.json({ error: err?.message || String(err) })
    }
})

// All requests must be authenticated

async function stopCurrentSequence() {
    const stopUrl = `${config.FPPUrl}/api/sequence/current/stop`
    logger.info(`Proxying current sequence stop to ${stopUrl}`)
    return await fetch(stopUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
    })
}

async function startSequence(name: string) {
    await stopCurrentSequence()
    const startUrl = `${config.FPPUrl}/api/sequence/${encodeURIComponent(name)}/start`
    logger.info(`Proxying sequence start to ${startUrl}`)
    return await fetch(startUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
    })
}

async function startPlaylist(name: string) {
    const loop = 'false'
    const IfNotRunning = 'false'

    const startUrl = `${config.FPPUrl}/api/command/${encodeURIComponent("Start Playlist")}/${encodeURIComponent(name)}/${loop}/${IfNotRunning}`
    logger.info(`Proxying playlist start to ${startUrl}`)
    return await fetch(startUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
    })
}

async function stopPlaylist() {
    const url = `${config.FPPUrl}/api/playlists/stop`
    logger.info(`Proxying playlist stop to ${url}`)
    return await fetch(url, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
    })
}

async function startEffect(name: string) {
    return sendCommand('Play Effect', name)
}

async function sendCommandPreset(slot: string) {
    const command = 'Trigger Command Preset Slot';
    return sendCommand(command, slot)
}

async function sendCommand(command: string, param?: string) {
    let targetUrl = `${config.FPPUrl}/api/command/${encodeURIComponent(command)}${param ? `/${encodeURIComponent(param)}` : ''}`

    switch (command) {
        case 'FSEQ Effect Start':
            targetUrl += '/false/true'
            break;
        case 'Effect Start':
            const StartChannel = 0
            const Loop = 'false'
            const Background = 'false'
            const IfNotRunning = 'false'
            targetUrl += `/${StartChannel}/${Loop}/${Background}/${IfNotRunning}`
            break;
    }
    logger.info(`Proxying to ${targetUrl}`)

    return await fetch(targetUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
    })
}

// Routes
// Start a sequence by name via FPP proxy
app.post('/api/sequence/:name/:action', async (req: Request, res: Response) => {
    try {
        const { name, action } = req.params
        if (!name || !/^[A-Za-z0-9._\s-]+$/.test(name)) {
            res.status(400).json({ error: 'Invalid sequence name' })
            return
        }

        let fppResp;
        if (action === 'start') {
            fppResp = await startSequence(name)
        } else if (action === 'stop') {
            fppResp = await stopCurrentSequence()
        } else {
            res.status(400).json({ error: 'Invalid action' })
            return
        }
        const text = await fppResp.text().catch(() => '')
        if (!fppResp.ok) {
            res.status(502).json({ error: 'FPP responded with error', status: fppResp.status, body: text })
            return
        }
        res.status(200).send(text || 'OK')
    } catch (err: any) {
        logger.error(`Error starting sequence: ${err?.message || err}`)
        const isTimeout = (err && (err.name === 'TimeoutError' || /abort/i.test(err.message)))
        res.status(isTimeout ? 504 : 500).json({ error: 'Failed to reach FPP', message: err?.message || String(err) })
    }
})
// Start a playlist by name via FPP proxy
app.post('/api/playlist/:name/:action', async (req: Request, res: Response) => {
    try {
        const { name, action } = req.params
        if (!name || !/^[A-Za-z0-9._\s-]+$/.test(name)) {
            res.status(400).json({ error: 'Invalid sequence name' })
            return
        }

        let fppResp;
        if (action === 'start') {
            fppResp = await startPlaylist(name)
        } else if (action === 'stop') {
            fppResp = await stopPlaylist()
        } else {
            res.status(400).json({ error: 'Invalid action' })
            return
        }
        const text = await fppResp.text().catch(() => '')
        if (!fppResp.ok) {
            res.status(502).json({ error: 'FPP responded with error', status: fppResp.status, body: text })
            return
        }
        res.status(200).send(text || 'OK')
    } catch (err: any) {
        logger.error(`Error starting sequence: ${err?.message || err}`)
        const isTimeout = (err && (err.name === 'TimeoutError' || /abort/i.test(err.message)))
        res.status(isTimeout ? 504 : 500).json({ error: 'Failed to reach FPP', message: err?.message || String(err) })
    }
})
// Stop all
app.post('/api/stop', async (req: Request, res: Response) => {
    try {

        let fppResp;
        fppResp = await stopPlaylist()
        fppResp = await stopCurrentSequence()
        let text = await fppResp.text().catch(() => '')
        if (!fppResp.ok) {
            res.status(502).json({ error: 'FPP responded with error', status: fppResp.status, body: text })
            return
        }
        res.status(200).send(text || 'OK')
    } catch (err: any) {
        logger.error(`Error starting sequence: ${err?.message || err}`)
        const isTimeout = (err && (err.name === 'TimeoutError' || /abort/i.test(err.message)))
        res.status(isTimeout ? 504 : 500).json({ error: 'Failed to reach FPP', message: err?.message || String(err) })
    }
})
app.post('/api/command-preset/:slot', async (req: Request, res: Response) => {
    try {
        const { slot } = req.params
        if (!slot || !/^[0-9]+$/.test(slot)) {
            res.status(400).json({ error: 'Invalid slot number' })
            return
        }

        let fppResp;
        if (slot === '1') {
            // Fade out
            fppResp = await sendCommandPreset(slot)
            setTimeout(async () => {
                logger.info('Sending stop and on command')
                await stopCurrentSequence()
                await sendCommandPreset('3')
            }, 5000)
        } else {
            fppResp = await sendCommandPreset(slot)
        }

        const text = await fppResp.text().catch(() => '')
        if (!fppResp.ok) {
            res.status(502).json({ error: 'FPP responded with error', status: fppResp.status, body: text })
            return
        }
        res.status(200).send(text || 'OK')
    } catch (err: any) {
        logger.error(`Error starting sequence: ${err?.message || err}`)
        const isTimeout = (err && (err.name === 'TimeoutError' || /abort/i.test(err.message)))
        res.status(isTimeout ? 504 : 500).json({ error: 'Failed to reach FPP', message: err?.message || String(err) })
    }
})
app.post('/api/command/:name/:params', async (req: Request, res: Response) => {
    try {
        const { name, params } = req.params
        if (!name || !/^[A-Za-z0-9._\s-]+$/.test(name)) {
            res.status(400).json({ error: 'Invalid sequence name' })
            return
        }

        const fppResp = await sendCommand(name, params);
        const text = await fppResp.text().catch(() => '')
        if (!fppResp.ok) {
            res.status(502).json({ error: 'FPP responded with error', status: fppResp.status, body: text })
            return
        }
        res.status(200).send(text || 'OK')
    } catch (err: any) {
        logger.error(`Error starting effect: ${err?.message || err}`)
        const isTimeout = (err && (err.name === 'TimeoutError' || /abort/i.test(err.message)))
        res.status(isTimeout ? 504 : 500).json({ error: 'Failed to reach FPP', message: err?.message || String(err) })
    }
})


// Error handling
app.use(errorHandler)

export default app
