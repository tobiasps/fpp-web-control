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

        function post(url, onSuccess, onError) {
          var xhr = new XMLHttpRequest();
          xhr.open('POST', url, true);
          xhr.onreadystatechange = function() {
            if (xhr.readyState === 4) {
              if (xhr.status >= 200 && xhr.status < 300) {
                if (onSuccess) onSuccess(xhr.responseText);
              } else {
                if (onError) onError(new Error('HTTP ' + xhr.status));
              }
            }
          };
          try { xhr.send(null); } catch (e) { if (onError) onError(e); }
        }

        btn.addEventListener('click', function() {
          var name = (input.value || '').trim();
          if (!name) {
            setStatus('Please enter a sequence name.', true);
            return;
          }
          var url = '/api/sequence/' + encodeURIComponent(name) + '/start';
          setStatus('Starting sequence "' + name + '" ...');
          post(url, function() {
            setStatus('Sequence "' + name + '" start request sent successfully.');
          }, function(err) {
            setStatus('Failed to start sequence: ' + (err && err.message ? err.message : String(err)), true);
            try { console.error(err); } catch (_e) {}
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
        const hitAttr = btnCfg.hit ? ` data-hit="${String(btnCfg.hit)}"` : ''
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
      html, body { height: 100%; }
      body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Fira Sans', 'Droid Sans', 'Helvetica Neue', Arial, sans-serif; background: #111; color: #eee; -webkit-text-size-adjust: 100%; }
      .wrap { min-height: 100vh; max-height: 100vh; display: -webkit-flex; display: flex; -webkit-flex-direction: column; flex-direction: column; }
      .grid { display: -webkit-flex; display: flex; -webkit-flex-wrap: wrap; flex-wrap: wrap; -webkit-align-content: flex-start; align-content: flex-start; padding: 0.45rem; -webkit-flex: 1; flex: 1; }
      .tile { position: relative; display: -webkit-flex; display: flex; -webkit-flex-direction: column; flex-direction: column; -webkit-align-items: center; align-items: center; -webkit-justify-content: center; justify-content: center; width: calc(16.666% - 0.6rem); height: calc((100vh - 10.5rem) / 4); margin: 0.3rem; border: none; border-radius: 12px; background: #2a2a2a; color: #fff; cursor: pointer; -webkit-user-select: none; user-select: none; -webkit-appearance: none; -webkit-box-sizing: border-box; box-sizing: border-box; -webkit-tap-highlight-color: rgba(0,0,0,0); touch-action: manipulation; box-shadow: 0 2px 6px rgba(0,0,0,0.4); -webkit-transition: -webkit-transform 80ms ease-out; transition: transform 80ms ease-out; }
      .tile:active { -webkit-transform: scale(0.98); transform: scale(0.98); }
      .tile div { font-size: 2.2vw; font-weight: 600; letter-spacing: 0.5px; text-align: center; padding: 0 0.5rem; }
      .tile div.seq-name { opacity: 0.7; margin-top: 0.3rem; font-size: 1.1vw; font-weight: 300; letter-spacing: 0.5px; text-align: center; padding: 0 0.5rem; }
      .status { padding: 0.5rem; text-align: center; min-height: 2rem; color: #7bd88f; }
      .error { color: #ff7b7b; }
      .tile .nr { position: absolute; top: 0.4rem; left: 0.55rem; font-size: 0.9rem; font-weight: 700; opacity: 0.8; }
      .tile.armed { outline: 6px solid #fff; outline-offset: -6px; }
      .tile.armed::after { content: 'KLAR'; position: absolute; top: 0.4rem; right: 0.55rem; font-size: 0.75rem; font-weight: 800; background: #fff; color: #111; border-radius: 4px; padding: 0.05rem 0.35rem; }
      .tile.running { box-shadow: 0 0 0 5px #7bd88f inset, 0 0 18px rgba(123,216,143,0.6); }
      .tile.running::after { content: 'KØRER'; position: absolute; top: 0.4rem; right: 0.55rem; font-size: 0.75rem; font-weight: 800; background: #7bd88f; color: #111; border-radius: 4px; padding: 0.05rem 0.35rem; }
      .tile.ableton { opacity: 0.45; border: 2px dashed rgba(255,255,255,0.6); cursor: default; }
      .tile.stoptile { background: #3a0d0d !important; border: 2px solid #ff5b5b; }
      .status { font-size: 1.05rem; }
      .bar { display: -webkit-flex; display: flex; padding: 0 0.45rem 0.45rem; }
      .bar button { -webkit-flex: 1; flex: 1; margin: 0 0.3rem; -webkit-appearance: none; }
      .bar #goBtn { -webkit-flex: 2; flex: 2; }
      .bar button { border: none; border-radius: 12px; font-size: 3vw; font-weight: 700; padding: 1.1rem; color: #fff; touch-action: manipulation; }
      .bar button:active { -webkit-filter: brightness(1.3); filter: brightness(1.3); }
      #goBtn { background: #2e7d32; }
      #hitBtn { background: #555; }
      #modeBtn { background: #333; }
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
        <button id="goBtn">GO</button>
        <button id="modeBtn">Tryk = klargør</button>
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
                btn.style.background = btn.getAttribute('data-color');
                btn.style.color = '#fff';
                return;
            }
          var name = btn.getAttribute('data-name') || '';
          var hue = hashToHue(name);
          var sat = 68; // vibrant but not neon
          var light = 46; // middle lightness for good contrast on dark bg
          var bg = hsl(hue, sat, light);
          var bgActive = hsl(hue, sat, Math.max(20, light - 10));
          // Choose foreground color based on background lightness
          var fg = light > 55 ? '#111' : '#fff';
          btn.style.background = bg;
          btn.style.color = fg;
          // Improve focus visibility on keyboards (not common on iPad, but safe)
          btn.style.outlineColor = fg === '#fff' ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)';
        }

        // iOS 9: ingen fetch, så brug XMLHttpRequest
        function post(url, onDone) {
          var xhr = new XMLHttpRequest();
          xhr.open('POST', url, true);
          xhr.onreadystatechange = function() {
            if (xhr.readyState === 4) onDone(xhr.status >= 200 && xhr.status < 300, xhr);
          };
          try { xhr.send(null); } catch (_e) { onDone(false, { status: 0 }); }
        }

        function handleClick(e) {
          var btn = e.currentTarget;
          var name = btn.getAttribute('data-name');
          var type = btn.getAttribute('data-type') || 'sequence';
          if (!name) return;
          var url;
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
          post(url, function(ok, xhr){
            if (ok) showState(); else setStatus('Failed: HTTP ' + (xhr && xhr.status), true);
            btn.disabled = false;
          });
        }
        function handleCommandClick(e) {
          var btn = e.currentTarget;
          var name = btn.getAttribute('data-slot');
          if (!name) return;
          var url = '/api/command-preset/' + encodeURIComponent(name);
          setStatus('Sending command preset slot "' + name + '" ...');
          btn.disabled = true;
          post(url, function(ok, xhr){
            if (ok) setStatus('Sent: ' + name); else setStatus('Failed: HTTP ' + (xhr && xhr.status), true);
            btn.disabled = false;
          });
        }

        // --- Cueliste: tryk på en knap for at klargøre den, GO (pedal) starter den ---
        var tiles = Array.prototype.slice.call(document.querySelectorAll('.tile[data-name]'));
        var armed = null, running = null;
        var armMode = true; // true: tryk klargør, false: tryk starter med det samme
        var modeBtn = document.getElementById('modeBtn');

        function isCue(btn) {
          var t = btn.getAttribute('data-type') || 'sequence';
          return t === 'playlist' || t === 'sequence';
        }
        function arm(btn) {
          if (armed) armed.classList.remove('armed');
          armed = btn;
          if (armed) armed.classList.add('armed');
          showState();
        }
        function title(btn) { return btn ? btn.querySelector('div').textContent : '–'; }
        function showState() {
          var h = (running && running.getAttribute('data-hit')) || PEDAL.hitEffect;
          setStatus('Kører: ' + title(running) + '   •   Klar: ' + title(armed) + '   •   Hit: ' + (h || '–'));
        }
        function fire(btn) {
          handleClick({ currentTarget: btn });
          if (isCue(btn)) {
            if (running) running.classList.remove('running');
            running = btn; running.classList.add('running');
            showState();
          }
        }
        function fireCue(btn) {
          // Samme loop kører allerede (fx hvid → hvid): genstart ikke, flyt bare markeringen
          if (running && isCue(btn) && running.getAttribute('data-name') === btn.getAttribute('data-name')) {
            running.classList.remove('running');
            running = btn; running.classList.add('running');
            showState();
            return;
          }
          fire(btn);
        }
        function go() {
          if (!armed) { setStatus('Intet klargjort', true); return; }
          var btn = armed;
          fireCue(btn);
          // Klargør næste cue i listen automatisk
          var i = tiles.indexOf(btn), next = null;
          for (var j = i + 1; j < tiles.length; j++) { if (isCue(tiles[j])) { next = tiles[j]; break; } }
          arm(next);
        }
        function hit() {
          // Brug hittet der passer til den loop, der kører; ellers standard-hittet
          var effect = (running && running.getAttribute('data-hit')) || PEDAL.hitEffect;
          if (!effect) return;
          post('/api/command/' + encodeURIComponent('FSEQ Effect Start') + '/' + encodeURIComponent(effect), function(ok, xhr){
            if (!ok) setStatus('Hit fejlede: HTTP ' + (xhr && xhr.status), true);
          });
        }

        Array.prototype.forEach.call(document.querySelectorAll('.tile'), function(btn){
            if (btn.hasAttribute('data-slot')) {
              btn.addEventListener('click', handleCommandClick, false);
            }
            if (btn.hasAttribute('data-name')) {
              setTileColors(btn);
              btn.addEventListener('click', function(e) {
                if (btn.getAttribute('data-type') === 'ableton') { setStatus(title(btn) + ' startes fra Ableton'); return; }
                // Effekter og stop affyres altid med det samme
                if (armMode && isCue(btn)) arm(btn); else if (isCue(btn)) fireCue(btn); else fire(btn);
              }, false);
            }
        });
        document.getElementById('goBtn').addEventListener('click', go, false);
        document.getElementById('hitBtn').addEventListener('click', hit, false);
        modeBtn.addEventListener('click', function() {
          armMode = !armMode;
          modeBtn.textContent = armMode ? 'Tryk = klargør' : 'Tryk = start';
        }, false);
        // Bluetooth-pedal (sidevender) sender tastetryk.
        // iOS 9 kender ikke e.key, så oversæt keyCode til samme navne
        var KEYCODES = { 13: 'Enter', 32: ' ', 33: 'PageUp', 34: 'PageDown', 37: 'ArrowLeft', 38: 'ArrowUp', 39: 'ArrowRight', 40: 'ArrowDown', 70: 'f', 74: 'j' };
        var OLDNAMES = { Left: 'ArrowLeft', Right: 'ArrowRight', Up: 'ArrowUp', Down: 'ArrowDown', Spacebar: ' ' };
        function keyName(e) {
          var k = e.key;
          if (k && k !== 'Unidentified') return OLDNAMES[k] || k;
          return KEYCODES[e.keyCode || e.which] || '';
        }
        document.addEventListener('keydown', function(e) {
          if (e.repeat) return;
          var k = keyName(e);
          if (PEDAL.goKeys.indexOf(k) >= 0) { e.preventDefault(); go(); }
          else if (PEDAL.hitKeys.indexOf(k) >= 0) { e.preventDefault(); hit(); }
        }, false);
        arm(tiles.filter(isCue)[0] || null);
      })();
    </script>
  </body>
 </html>`)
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
