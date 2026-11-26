(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const current = decodeURIComponent(location.pathname.split('/').pop() || 'index.html');
  const readJourney = () => {
    try {
      const data = JSON.parse(localStorage.getItem('yuhe-journey') || '{}');
      if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
      if (typeof data.starName !== 'string') delete data.starName;
      if (typeof data.poem !== 'string') delete data.poem;
      const validPoints = Array.isArray(data.points) && data.points.length > 0 &&
        data.points.every(point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite));
      if (validPoints) {
        data.points = data.points.map(point => point.map(value => Math.max(0, Math.min(1, value))));
        data.connections = Array.isArray(data.connections) ? data.connections.filter(pair =>
          Array.isArray(pair) && pair.length === 2 &&
          pair.every(index => Number.isInteger(index) && index >= 0 && index < data.points.length) &&
          pair[0] !== pair[1]) : [];
      } else {
        delete data.points;
        delete data.connections;
      }
      return data;
    } catch (_) { return {}; }
  };
  const saveJourney = patch => {
    try { localStorage.setItem('yuhe-journey', JSON.stringify({...readJourney(), ...patch})); }
    catch (_) {}
  };
  const journey = readJourney();
  const visited = Array.isArray(journey.visited) ? journey.visited : [];
  if (!visited.includes(current)) saveJourney({visited: [...visited, current]});
  const names = {'雨夜.html':'雨夜','欲何-月夜.html':'月夜','星图.html':'星图','诗集.html':'诗集','关于.html':'关于','终章.html':'终章','index.html':'门厅'};
  const veil = document.createElement('div');
  veil.className = 'yh-transition';
  veil.setAttribute('aria-hidden', 'true');
  veil.innerHTML = '<div class="yh-transition-art"><i></i><i></i><i></i></div><div class="yh-transition-copy"><span class="yh-transition-route"></span><strong class="yh-transition-title"></strong><span class="yh-transition-caption"></span></div>';
  document.body.append(veil);
  const captions = {'雨夜':'听雨落下，等云散开','月夜':'越过山影，月光正在升起','星图':'把散落的星子连成航路','诗集':'翻开一张夜里的诗笺','关于':'走近这座夜间展馆','终章':'将这一夜留在纸上','门厅':'循着星光，回到门厅'};
  const prepareVeil = (from, destination) => {
    veil.dataset.scene = destination;
    veil.dataset.from = names[from] || ''; 
    veil.querySelector('.yh-transition-route').textContent = (names[from] || '夜间展厅') + '  /  ' + destination;
    veil.querySelector('.yh-transition-title').textContent = destination;
    veil.querySelector('.yh-transition-caption').textContent = captions[destination] || '';
  };
  let arrival;
  let arrivalTimer;
  let moving = false;
  try {
    arrival = JSON.parse(sessionStorage.getItem('yh-transition') || 'null');
    sessionStorage.removeItem('yh-transition');
  } catch (_) {}
  if (arrival && !reduced) {
    prepareVeil(arrival.from, arrival.scene);
    veil.style.transition = 'none';
    veil.classList.add('active');
    delete document.documentElement.dataset.yhArrival;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      veil.style.transition = '';
      if (!moving) arrivalTimer = setTimeout(() => veil.classList.remove('active'), 300);
    }));
  } else {
    delete document.documentElement.dataset.yhArrival;
  }
  window.yuheNavigate = target => {
    const url = new URL(target, location.href);
    const destination = names[decodeURIComponent(url.pathname.split('/').pop())];
    if (!destination || url.origin !== location.origin) {
      location.href = url.href;
      return;
    }
    if (moving) return;
    moving = true;
    clearTimeout(arrivalTimer);
    if (reduced) {
      location.href = url.href;
      return;
    }
    prepareVeil(current, destination);
    veil.classList.add('active');
    try { sessionStorage.setItem('yh-transition', JSON.stringify({from:current, scene:destination})); } catch (_) {}
    setTimeout(() => { location.href = url.href; }, 1500);
  };
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute('download')) return;
    const url = new URL(link.href, location.href);
    const target = decodeURIComponent(url.pathname.split('/').pop());
    if (url.origin !== location.origin || !names[target] || url.pathname === location.pathname) return;
    event.preventDefault();
    window.yuheNavigate(url.href);
  });
  addEventListener('pageshow', event => {
    moving = false;
    if (event.persisted) {
      veil.classList.remove('active');
      delete document.documentElement.dataset.yhArrival;
    }
  });
  if (current === 'index.html' && !reduced) {
    let seen = false;
    try { seen = sessionStorage.getItem('yh-splash-seen') === '1'; } catch (_) {}
    if (!seen) {
      const splash = document.createElement('div');
      splash.className = 'yh-splash';
      splash.innerHTML = '<div class="yh-splash-inner"><div class="yh-splash-star">✦</div><h2>欲何</h2><p>来路漫漫 · 所欲为何</p></div><button type="button">跳过</button>';
      document.body.append(splash);
      const close = () => { splash.classList.add('done'); try { sessionStorage.setItem('yh-splash-seen','1'); } catch (_) {} setTimeout(() => splash.remove(), 850); };
      splash.querySelector('button').addEventListener('click', close, {once:true});
      setTimeout(close, 2600);
    }
  }
  if (current === 'index.html') {
    const descriptions = ['听雨落下，等待云开','穿过山影，走向月光','为散落的星子连线','展开一张夜里的诗笺','走近这座夜间展馆'];
    const gallery = document.querySelector('.gallery');
    const preview = document.createElement('div');
    preview.className = 'yh-preview';
    gallery.append(preview);
    document.querySelectorAll('.nav a').forEach((link, index) => {
      const show = () => { preview.textContent = descriptions[index]; preview.dataset.scene = String(index); preview.classList.add('show'); gallery.dataset.preview = String(index); };
      const hide = () => { preview.classList.remove('show'); delete gallery.dataset.preview; };
      link.addEventListener('mouseenter', show); link.addEventListener('focus', show);
      link.addEventListener('mouseleave', hide); link.addEventListener('blur', hide);
    });
  }
  if (current === '诗集.html') {
    const tools = document.createElement('div');
    tools.className = 'yh-poem-tools';
    tools.innerHTML = '<button class="yh-extra" type="button">随机打开一首 ✦</button> <a class="yh-extra" href="关于.html">关于欲何 ↗</a> <a class="yh-extra" href="终章.html">前往旅程终章 ↗</a>';
    document.querySelector('header').append(tools);
    tools.querySelector('button').addEventListener('click', () => {
      const tags = document.querySelectorAll('.tag');
      tags[Math.floor(Math.random() * tags.length)].click();
    });
    document.querySelectorAll('.tag').forEach(tag => {
      tag.tabIndex = 0; tag.setAttribute('role','button');
      tag.setAttribute('aria-label', '展开诗笺：' + tag.textContent.trim());
      tag.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); tag.click(); } });
    });
    document.querySelectorAll('.tag').forEach(tag => tag.addEventListener('click', () => {
      saveJourney({poem: tag.textContent.trim()});
    }));
    const card = document.querySelector('#boxCard');
    const nav = document.createElement('div');
    nav.className = 'yh-poem-nav';
    nav.innerHTML = '<button class="yh-extra" type="button">上一首</button><button class="yh-extra" type="button">下一首</button>';
    card.insertBefore(nav, document.querySelector('#boxClose'));
    const changePoem = direction => {
      const tags = Array.from(document.querySelectorAll('.tag'));
      const index = tags.findIndex(tag => tag.textContent.trim() === document.querySelector('#boxText').textContent);
      tags[(index + direction + tags.length) % tags.length].click();
    };
    nav.querySelectorAll('button').forEach((button, index) => {
      button.addEventListener('click', () => changePoem(index ? 1 : -1));
    });
    document.addEventListener('keydown', event => {
      if (!document.querySelector('#box').classList.contains('on')) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        changePoem(event.key === 'ArrowRight' ? 1 : -1);
      }
    });
    let touchStart = null;
    card.addEventListener('touchstart', event => {
      touchStart = {x: event.changedTouches[0].clientX, y: event.changedTouches[0].clientY};
    }, {passive: true});
    card.addEventListener('touchend', event => {
      if (!touchStart) return;
      const dx = event.changedTouches[0].clientX - touchStart.x;
      const dy = event.changedTouches[0].clientY - touchStart.y;
      touchStart = null;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) changePoem(dx < 0 ? 1 : -1);
    }, {passive: true});
  }
  if (current === '雨夜.html') {
    const mist = document.createElement('div');
    mist.className = 'yh-rain-glass';
    mist.setAttribute('aria-hidden', 'true');
    document.body.append(mist);
    let mistTimer;
    document.querySelector('#clickLayer').addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' && !event.buttons) return;
      mist.style.setProperty('--wipe-x', event.clientX + 'px');
      mist.style.setProperty('--wipe-y', event.clientY + 'px');
      mist.classList.add('wiping');
      clearTimeout(mistTimer);
      mistTimer = setTimeout(() => mist.classList.remove('wiping'), 900);
    });

    const sound = document.createElement('button');
    sound.className = 'yh-rain-sound yh-extra';
    sound.type = 'button';
    sound.textContent = '开启雨声';
    sound.setAttribute('aria-pressed', 'false');
    document.body.append(sound);
    let audio, source;
    const resetSound = () => {
      audio = null;
      source = null;
      sound.textContent = '开启雨声';
      sound.setAttribute('aria-pressed', 'false');
    };
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      sound.textContent = '此浏览器不支持雨声';
      sound.disabled = true;
    }
    sound.addEventListener('click', async () => {
      sound.disabled = true;
      try {
        if (audio) {
          source.stop();
          await audio.close();
          resetSound();
          return;
        }
        const playingAudio = new AudioContext();
        audio = playingAudio;
        const buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
        source = audio.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const filter = audio.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1100;
        const gain = audio.createGain();
        gain.gain.value = .065;
        source.connect(filter).connect(gain).connect(audio.destination);
        source.start();
        await playingAudio.resume();
        if (audio !== playingAudio) return;
        sound.textContent = '关闭雨声';
        sound.setAttribute('aria-pressed', 'true');
      } catch (_) {
        if (audio && audio.state !== 'closed') await audio.close();
        resetSound();
        sound.textContent = '雨声未能开启，点击重试';
      } finally {
        sound.disabled = false;
      }
    });
    addEventListener('pagehide', () => {
      if (audio && audio.state !== 'closed') audio.close();
      resetSound();
    });
  }
  if (current === '欲何-月夜.html') {
    const skip = document.createElement('a');
    skip.className = 'yh-moon-skip yh-extra';
    skip.href = '星图.html';
    skip.textContent = '前往星图 ↗';
    document.body.append(skip);
  }
  if (current === '星图.html') {
    const actions = document.querySelector('.actions');
    const name = document.createElement('input');
    name.className = 'yh-star-name';
    name.maxLength = 20;
    name.placeholder = '为星图命名';
    name.setAttribute('aria-label', '为星图命名');
    name.value = readJourney().starName || '';
    actions.prepend(name);
    name.addEventListener('input', () => saveJourney({starName: name.value.trim()}));

    const saved = readJourney();
    if (Array.isArray(saved.points) && saved.points.length &&
        saved.points.every(point => Array.isArray(point) && point.length === 2 && point.every(Number.isFinite))) {
      stars = saved.points.map(([x, y]) => ({
        x: x * W, y: y * H, r: R(.7, 2.35), a: R(.35, .95),
        phase: R(TAU), speed: R(.5, 1.35), dx: R(-.012, .012), dy: R(-.009, .009)
      }));
      links = Array.isArray(saved.connections) ? saved.connections
        .filter(pair => Array.isArray(pair) && pair.length === 2 && pair.every(index => Number.isInteger(index) && index >= 0 && index < stars.length))
        .map(([a, b]) => ({a, b, start: performance.now() - 1000, seed: Math.random()})) : [];
      selected = -1;
      updateCount();
    }
    const persistStars = () => {
      const points = stars.map(star => [star.x / W, star.y / H]);
      const connections = links.map(link => [link.a, link.b]);
      saveJourney({points, connections});
    };
    document.querySelector('#sky').addEventListener('pointerdown', persistStars);
    document.querySelector('#sky').addEventListener('dblclick', persistStars);
    document.querySelector('#reset').addEventListener('click', persistStars);
    addEventListener('pagehide', persistStars);

    const button = document.createElement('button');
    button.className = 'action';
    button.type = 'button';
    button.textContent = '保存星图';
    actions.insertBefore(button, actions.querySelector('#reset'));
    button.addEventListener('click', () => {
      persistStars();
      const source = document.querySelector('#sky');
      const output = document.createElement('canvas');
      output.width = source.width;
      output.height = source.height;
      const context = output.getContext('2d');
      context.drawImage(source, 0, 0);
      context.fillStyle = '#eee8db';
      context.font = Math.max(18, output.width / 45) + 'px serif';
      context.fillText(name.value.trim() || '欲何 · 星图', output.width * .06, output.height * .1, output.width * .85);
      const link = document.createElement('a');
      link.download = '欲何-星图.png';
      link.href = output.toDataURL('image/png');
      link.click();
    });
  }
  if (current === '终章.html') {
    const data = readJourney();
    const canvas = document.querySelector('#memory');
    const context = canvas.getContext('2d');
    const width = canvas.width, height = canvas.height;
    const background = context.createRadialGradient(width / 2, height * .36, 0, width / 2, height * .36, width * .8);
    background.addColorStop(0, '#373044');
    background.addColorStop(1, '#090a10');
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
    context.strokeStyle = 'rgba(201,168,108,.6)';
    context.strokeRect(28, 28, width - 56, height - 56);
    const points = Array.isArray(data.points) && data.points.length ? data.points : [[.2,.3],[.35,.18],[.48,.35],[.65,.22],[.8,.36]];
    const connections = Array.isArray(data.connections) ? data.connections : [[0,1],[1,2],[2,3],[3,4]];
    context.save();
    context.translate(0, height * .10);
    context.strokeStyle = 'rgba(225,210,179,.5)';
    connections.forEach(([a,b]) => {
      if (!points[a] || !points[b]) return;
      context.beginPath();
      context.moveTo(points[a][0] * width, points[a][1] * height * .48);
      context.lineTo(points[b][0] * width, points[b][1] * height * .48);
      context.stroke();
    });
    context.fillStyle = '#f5ead2';
    points.forEach(([x,y]) => {
      context.beginPath();
      context.arc(x * width, y * height * .48, 2, 0, Math.PI * 2);
      context.fill();
    });
    context.restore();
    context.textAlign = 'center';
    context.fillStyle = '#d9bd84';
    context.font = '22px serif';
    context.fillText(data.starName || '欲何 · 旅程纪念', width / 2, height * .66, width * .8);
    context.fillStyle = '#eee8db';
    context.font = '20px serif';
    const poem = data.poem || '把浪漫交给执行，把星光交给时间。';
    const lines = poem.match(/.{1,18}/gu) || [poem];
    lines.forEach((line, index) => context.fillText(line, width / 2, height * .76 + index * 32, width * .8));
    document.querySelector('#save-memory').addEventListener('click', () => {
      const link = document.createElement('a');
      link.download = '欲何-旅程纪念.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    });
  }
})();
