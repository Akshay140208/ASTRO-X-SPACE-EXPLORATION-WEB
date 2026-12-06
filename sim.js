(function () {
  function initApp() {
    const canvas = document.getElementById('solarCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const pauseBadge = document.getElementById('pauseBadge');
    const speedButtons = document.querySelectorAll('.speed-btn[data-speed]');
    const labelsToggle = document.getElementById('labelsToggle');

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let isPaused = false;
    let showLabels = true;
    let time = 0;
    let speedMultiplier = 0.38;

    // Cinematic intro pullback state
    let isIntroPlaying = true;
    let introStartTime = null;
    const INTRO_DURATION = 8000; // 8 seconds
    const INTRO_START_ZOOM = 5.2;
    const INTRO_END_ZOOM = 1.0;

    // Smooth zoom & pan state
    let zoom = INTRO_START_ZOOM;
    let targetZoom = INTRO_END_ZOOM;
    let panX = 0;
    let panY = 0;
    let targetPanX = 0;
    let targetPanY = 0;
    let labelOpacity = 0;
    const MIN_ZOOM = 0.35;
    const MAX_ZOOM = 3.5;

    // Drag-to-pan state
    let isDragging = false;
    let hasDragged = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragOriginPanX = 0;
    let dragOriginPanY = 0;

    // Enlarged planet configurations spaced cleanly around the larger Sun
    const planets = [
      { name: 'Mercury', orbitRatio: 0.21, r: 5.5,  speed: 0.0110, angle: 0.5,  color: '#b8a99a', lit: '#ffe6c7' },
      { name: 'Venus',   orbitRatio: 0.28, r: 8.0,  speed: 0.0082, angle: 2.4,  color: '#d9a76a', lit: '#fff0cc' },
      {
        name: 'Earth',
        orbitRatio: 0.36,
        r: 9.5,
        speed: 0.0064,
        angle: 4.1,
        color: '#2563a6',
        lit: '#7cc4ff',
        isEarth: true,
        rotation: 0,
        moon: { orbitMult: 2.35, r: 2.4, speed: 0.048, angle: 0.9 }
      },
      { name: 'Mars',    orbitRatio: 0.44, r: 7.2,  speed: 0.0050, angle: 1.2,  color: '#c4633e', lit: '#ffc4a3' },
      { name: 'Jupiter', orbitRatio: 0.61, r: 21.0, speed: 0.0028, angle: 3.5,  color: '#c89b6e', lit: '#ffebd2', bands: true },
      { name: 'Saturn',  orbitRatio: 0.75, r: 17.5, speed: 0.0020, angle: 0.3,  color: '#d8b985', lit: '#fff3d6', rings: true },
      { name: 'Uranus',  orbitRatio: 0.86, r: 12.5, speed: 0.0014, angle: 5.0,  color: '#78b4c4', lit: '#d9f7ff' },
      { name: 'Neptune', orbitRatio: 0.96, r: 12.0, speed: 0.0010, angle: 2.1,  color: '#3f68b5', lit: '#b5d2ff' }
    ];

    let stars = [];
    let dustParticles = [];

    function clampPan() {
      const maxPanX = width * 0.75 * Math.max(1, targetZoom);
      const maxPanY = height * 0.65 * Math.max(1, targetZoom);
      targetPanX = Math.max(-maxPanX, Math.min(maxPanX, targetPanX));
      targetPanY = Math.max(-maxPanY, Math.min(maxPanY, targetPanY));
    }

    function initScene() {
      stars = Array.from({ length: 280 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 1.4 + 0.3,
        alpha: Math.random() * 0.72 + 0.2,
        twinkleSpeed: Math.random() * 0.022 + 0.006,
        phase: Math.random() * Math.PI * 2
      }));

      dustParticles = Array.from({ length: 1200 }, () => {
        const isBelt = Math.random() < 0.38;
        const orbitRatio = isBelt
          ? 0.49 + Math.random() * 0.05
          : 0.16 + Math.pow(Math.random(), 1.2) * 0.84;

        return {
          orbitRatio,
          angle: Math.random() * Math.PI * 2,
          speed: (0.0016 / Math.sqrt(orbitRatio)) * (0.7 + Math.random() * 0.6),
          size: isBelt ? Math.random() * 1.65 + 0.5 : Math.random() * 1.2 + 0.3,
          alpha: isBelt ? Math.random() * 0.62 + 0.2 : Math.random() * 0.50 + 0.15,
          warmth: Math.random()
        };
      });
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      initScene();
    }

    function projectOrbit(orbitR, angle, sunX, sunY, tiltY, planeRot) {
      const rx = Math.cos(angle) * orbitR;
      const ry = Math.sin(angle) * orbitR * tiltY;
      return {
        x: sunX + rx * Math.cos(planeRot) - ry * Math.sin(planeRot),
        y: sunY + rx * Math.sin(planeRot) + ry * Math.cos(planeRot)
      };
    }

    function drawBackground(sunX, sunY, maxR) {
      ctx.fillStyle = '#040407';
      ctx.fillRect(0, 0, width, height);

      const haze = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, maxR * 1.35);
      haze.addColorStop(0, 'rgba(255, 195, 100, 0.25)');
      haze.addColorStop(0.3, 'rgba(180, 115, 50, 0.10)');
      haze.addColorStop(0.65, 'rgba(70, 45, 25, 0.04)');
      haze.addColorStop(1, 'rgba(4, 4, 7, 0)');
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const flicker = 0.65 + 0.35 * Math.sin(time * s.twinkleSpeed + s.phase);
        ctx.fillStyle = `rgba(255, 245, 230, ${s.alpha * flicker})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawGoldenDisk(sunX, sunY, maxR, tiltY, planeRot) {
      ctx.save();
      ctx.translate(sunX, sunY);
      ctx.rotate(planeRot);
      ctx.scale(1, tiltY);

      const diskGrad = ctx.createRadialGradient(0, 0, maxR * 0.05, 0, 0, maxR * 1.05);
      diskGrad.addColorStop(0, 'rgba(255, 220, 145, 0.35)');
      diskGrad.addColorStop(0.28, 'rgba(215, 155, 85, 0.18)');
      diskGrad.addColorStop(0.6, 'rgba(145, 98, 55, 0.09)');
      diskGrad.addColorStop(0.9, 'rgba(75, 50, 30, 0.03)');
      diskGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = diskGrad;
      ctx.beginPath();
      ctx.arc(0, 0, maxR * 1.05, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < planets.length; i++) {
        const r = planets[i].orbitRatio * maxR;
        ctx.strokeStyle = 'rgba(255, 208, 138, 0.15)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(200, 145, 80, 0.05)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }

    function drawDustParticles(sunX, sunY, maxR, tiltY, planeRot) {
      for (let i = 0; i < dustParticles.length; i++) {
        const d = dustParticles[i];
        if (!isPaused) d.angle += d.speed * (speedMultiplier / 0.38);
        const pos = projectOrbit(d.orbitRatio * maxR, d.angle, sunX, sunY, tiltY, planeRot);

        const proximity = Math.max(0.18, 1 - d.orbitRatio * 0.8);
        const r = 235;
        const g = Math.floor(170 + d.warmth * 55);
        const b = Math.floor(95 + d.warmth * 45);

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${d.alpha * proximity})`;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, d.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function drawLongShadow(px, py, radius, sunX, sunY) {
      const dx = px - sunX;
      const dy = py - sunY;
      const dist = Math.hypot(dx, dy);
      if (dist < 25) return;

      const ux = dx / dist;
      const uy = dy / dist;
      const nx = -uy;
      const ny = ux;

      const shadowLen = radius * 12 + dist * 0.18;
      const startHalfW = radius * 0.85;
      const endHalfW = radius * 2.0;

      const grad = ctx.createLinearGradient(px, py, px + ux * shadowLen, py + uy * shadowLen);
      grad.addColorStop(0, 'rgba(3, 2, 2, 0.80)');
      grad.addColorStop(0.5, 'rgba(5, 3, 2, 0.35)');
      grad.addColorStop(1, 'rgba(5, 3, 2, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(px + nx * startHalfW, py + ny * startHalfW);
      ctx.lineTo(px + ux * shadowLen + nx * endHalfW, py + uy * shadowLen + ny * endHalfW);
      ctx.lineTo(px + ux * shadowLen - nx * endHalfW, py + uy * shadowLen - ny * endHalfW);
      ctx.lineTo(px - nx * startHalfW, py - ny * startHalfW);
      ctx.closePath();
      ctx.fill();
    }

    function drawSaturnRing(px, py, radius, isFront) {
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(-0.22);
      ctx.scale(1, 0.32);

      const startAngle = isFront ? 0 : Math.PI;
      const endAngle = isFront ? Math.PI : Math.PI * 2;

      ctx.strokeStyle = 'rgba(235, 200, 145, 0.65)';
      ctx.lineWidth = radius * 0.35;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 1.9, startAngle, endAngle);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(180, 140, 90, 0.35)';
      ctx.lineWidth = radius * 0.16;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 2.35, startAngle, endAngle);
      ctx.stroke();

      ctx.restore();
    }

    /**
     * Draw Earth's realistic oceans, rotating continents, white clouds, and atmosphere.
     */
    function drawEarthSurface(px, py, r, ux, uy, rotation) {
      const atmo = ctx.createRadialGradient(px, py, r * 0.85, px, py, r * 1.38);
      atmo.addColorStop(0, 'rgba(110, 195, 255, 0.42)');
      atmo.addColorStop(0.6, 'rgba(70, 150, 255, 0.14)');
      atmo.addColorStop(1, 'rgba(70, 150, 255, 0)');
      ctx.fillStyle = atmo;
      ctx.beginPath();
      ctx.arc(px, py, r * 1.38, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.clip();

      const ocean = ctx.createRadialGradient(
        px - ux * r * 0.35,
        py - uy * r * 0.35,
        r * 0.08,
        px,
        py,
        r * 1.1
      );
      ocean.addColorStop(0, '#3a95e8');
      ocean.addColorStop(0.55, '#19549c');
      ocean.addColorStop(1, '#092248');
      ctx.fillStyle = ocean;
      ctx.fillRect(px - r, py - r, r * 2, r * 2);

      const shift = ((rotation % 1) + 1) % 1;
      const landBlobs = [
        { x: 0.15, y: -0.25, rx: 0.42, ry: 0.24, rot: 0.2,   color: '#3f8f4d' },
        { x: 0.25, y: 0.18,  rx: 0.26, ry: 0.34, rot: -0.1,  color: '#4d9c53' },
        { x: 0.68, y: -0.18, rx: 0.48, ry: 0.28, rot: -0.15, color: '#3b8749' },
        { x: 0.78, y: 0.25,  rx: 0.24, ry: 0.18, rot: 0.25,  color: '#7ea653' },
        { x: 0.48, y: 0.05,  rx: 0.22, ry: 0.28, rot: 0.1,   color: '#5fa152' }
      ];

      for (let wrap = -1; wrap <= 1; wrap++) {
        for (let i = 0; i < landBlobs.length; i++) {
          const b = landBlobs[i];
          const cx = px + ((b.x + shift + wrap) * 2 - 1) * r * 1.1;
          const cy = py + b.y * r;
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.ellipse(cx, cy, b.rx * r, b.ry * r, b.rot, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.fillStyle = 'rgba(235, 248, 255, 0.72)';
      ctx.beginPath();
      ctx.ellipse(px, py - r * 0.92, r * 0.55, r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(px, py + r * 0.94, r * 0.48, r * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();

      const cloudShift = ((rotation * 1.35) % 1 + 1) % 1;
      const clouds = [
        { x: 0.10, y: -0.35, rx: 0.45, ry: 0.10, rot: 0.1 },
        { x: 0.55, y: -0.05, rx: 0.50, ry: 0.11, rot: -0.08 },
        { x: 0.30, y: 0.32,  rx: 0.42, ry: 0.09, rot: 0.12 },
        { x: 0.82, y: -0.22, rx: 0.36, ry: 0.09, rot: -0.1 }
      ];

      ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
      for (let wrap = -1; wrap <= 1; wrap++) {
        for (let i = 0; i < clouds.length; i++) {
          const c = clouds[i];
          const cx = px + ((c.x + cloudShift + wrap) * 2 - 1) * r * 1.1;
          const cy = py + c.y * r;
          ctx.beginPath();
          ctx.ellipse(cx, cy, c.rx * r, c.ry * r, c.rot, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const litX = px - ux * r * 0.5;
      const litY = py - uy * r * 0.5;
      const shade = ctx.createRadialGradient(litX, litY, r * 0.15, px, py, r * 1.12);
      shade.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
      shade.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
      shade.addColorStop(0.86, 'rgba(5, 8, 18, 0.68)');
      shade.addColorStop(1, 'rgba(2, 4, 10, 0.90)');
      ctx.fillStyle = shade;
      ctx.fillRect(px - r, py - r, r * 2, r * 2);

      ctx.restore();
    }

    /**
     * Draw Earth's orbiting Moon with subtle craters and directional sunlight shading.
     */
    function drawEarthMoon(mx, my, mr, sunX, sunY) {
      const dx = mx - sunX;
      const dy = my - sunY;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;

      const litX = mx - ux * mr * 0.45;
      const litY = my - uy * mr * 0.45;

      const grad = ctx.createRadialGradient(litX, litY, mr * 0.08, mx, my, mr * 1.15);
      grad.addColorStop(0, '#f3f1eb');
      grad.addColorStop(0.5, '#b8b4aa');
      grad.addColorStop(0.88, '#2c2b29');
      grad.addColorStop(1, '#0b0b0c');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();

      if (mr >= 2.2) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = 'rgba(40, 38, 35, 0.25)';
        ctx.beginPath();
        ctx.arc(mx - mr * 0.25, my - mr * 0.15, mr * 0.22, 0, Math.PI * 2);
        ctx.arc(mx + mr * 0.28, my + mr * 0.22, mr * 0.16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    function drawPlanetLabel(name, px, py, radius, hasRings) {
      if (!showLabels || labelOpacity <= 0.01) return;

      const labelY = py + (hasRings ? radius * 1.15 + 15 : radius + 14);
      ctx.save();
      ctx.globalAlpha = labelOpacity;
      ctx.font = "600 11px 'Inter', 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = '#ffe8c2';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 1;
      if ('letterSpacing' in ctx) {
        ctx.letterSpacing = '1.4px';
      }
      ctx.fillText(name.toUpperCase(), px, labelY);
      ctx.restore();
    }

    function drawPlanet(p, px, py, sunX, sunY, scale) {
      const r = p.r * scale;
      const dx = px - sunX;
      const dy = py - sunY;
      const dist = Math.hypot(dx, dy) || 1;
      const ux = dx / dist;
      const uy = dy / dist;

      let moonPos = null;
      let moonBehind = false;
      if (p.moon) {
        const moonOrbitR = r * p.moon.orbitMult;
        const moonTilt = 0.45;
        const mAngle = p.moon.angle;
        moonPos = {
          x: px + Math.cos(mAngle) * moonOrbitR,
          y: py + Math.sin(mAngle) * moonOrbitR * moonTilt,
          r: Math.max(1.4, p.moon.r * scale)
        };
        moonBehind = Math.sin(mAngle) < 0;

        ctx.save();
        ctx.translate(px, py);
        ctx.scale(1, moonTilt);
        ctx.strokeStyle = 'rgba(200, 225, 255, 0.16)';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(0, 0, moonOrbitR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        if (moonBehind) {
          drawEarthMoon(moonPos.x, moonPos.y, moonPos.r, sunX, sunY);
        }
      }

      if (p.rings) drawSaturnRing(px, py, r, false);

      if (p.isEarth) {
        drawEarthSurface(px, py, r, ux, uy, p.rotation);
      } else {
        const litX = px - ux * r * 0.45;
        const litY = py - uy * r * 0.45;

        const grad = ctx.createRadialGradient(litX, litY, r * 0.08, px, py, r * 1.15);
        grad.addColorStop(0, p.lit);
        grad.addColorStop(0.45, p.color);
        grad.addColorStop(0.85, '#17110d');
        grad.addColorStop(1, '#060505');

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();

        if (p.bands) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(px, py, r, 0, Math.PI * 2);
          ctx.clip();
          ctx.fillStyle = 'rgba(95, 55, 30, 0.28)';
          ctx.fillRect(px - r, py - r * 0.36, r * 2, r * 0.22);
          ctx.fillRect(px - r, py + r * 0.14, r * 2, r * 0.18);
          ctx.fillStyle = 'rgba(255, 232, 200, 0.12)';
          ctx.fillRect(px - r, py - r * 0.10, r * 2, r * 0.14);
          ctx.restore();
        }
      }

      if (p.rings) drawSaturnRing(px, py, r, true);

      if (p.moon && !moonBehind) {
        drawEarthMoon(moonPos.x, moonPos.y, moonPos.r, sunX, sunY);
      }

      drawPlanetLabel(p.name, px, py, r, Boolean(p.rings));
    }

    function drawSun(sunX, sunY, maxR) {
      const pulse = 1 + Math.sin(time * 0.04) * 0.03;
      const sunR = Math.max(12, maxR * 0.105) * pulse;

      const outerGlow = ctx.createRadialGradient(sunX, sunY, sunR * 0.3, sunX, sunY, sunR * 3.6);
      outerGlow.addColorStop(0, 'rgba(255, 242, 195, 0.96)');
      outerGlow.addColorStop(0.25, 'rgba(255, 186, 76, 0.52)');
      outerGlow.addColorStop(0.6, 'rgba(222, 122, 36, 0.14)');
      outerGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = outerGlow;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR * 3.6, 0, Math.PI * 2);
      ctx.fill();

      const core = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, sunR);
      core.addColorStop(0, '#ffffff');
      core.addColorStop(0.54, '#fff6d4');
      core.addColorStop(0.84, '#ffbe55');
      core.addColorStop(1, 'rgba(255, 150, 30, 0)');

      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.fill();
    }

    function animate(timestamp = performance.now()) {
      if (!isPaused) time++;

      if (isIntroPlaying) {
        if (introStartTime === null) introStartTime = timestamp;
        const progress = Math.min((timestamp - introStartTime) / INTRO_DURATION, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        zoom = INTRO_START_ZOOM + (INTRO_END_ZOOM - INTRO_START_ZOOM) * eased;
        targetZoom = zoom;

        labelOpacity = Math.max(0, Math.min(1, (progress - 0.35) / 0.5));

        if (progress >= 1) {
          isIntroPlaying = false;
          targetZoom = INTRO_END_ZOOM;
          labelOpacity = 1;
        }
      } else {
        zoom += (targetZoom - zoom) * 0.12;
        panX += (targetPanX - panX) * 0.14;
        panY += (targetPanY - panY) * 0.14;
        labelOpacity += (1 - labelOpacity) * 0.1;
      }

      const sunX = width * 0.5 + panX;
      const sunY = height * 0.5 + panY;
      const tiltY = 0.38;
      const planeRot = -0.04;
      const maxR = Math.min(width * 0.45, (height * 0.43) / tiltY) * zoom;
      const planetScale = Math.max(0.75, Math.min(1.15, width / 1280)) * zoom;

      drawBackground(sunX, sunY, maxR);
      drawGoldenDisk(sunX, sunY, maxR, tiltY, planeRot);
      drawDustParticles(sunX, sunY, maxR, tiltY, planeRot);

      const renderList = planets.map((p) => {
        if (!isPaused) {
          p.angle += p.speed * speedMultiplier;
          if (p.isEarth) {
            p.rotation += 0.0022 * (speedMultiplier / 0.38);
          }
          if (p.moon) {
            p.moon.angle += p.moon.speed * (speedMultiplier / 0.38);
          }
        }
        const pos = projectOrbit(p.orbitRatio * maxR, p.angle, sunX, sunY, tiltY, planeRot);
        return { planet: p, ...pos };
      });

      renderList.sort((a, b) => a.y - b.y);

      for (let i = 0; i < renderList.length; i++) {
        const item = renderList[i];
        drawLongShadow(item.x, item.y, item.planet.r * planetScale, sunX, sunY);
      }

      const backPlanets = renderList.filter((item) => item.y < sunY);
      const frontPlanets = renderList.filter((item) => item.y >= sunY);

      for (let i = 0; i < backPlanets.length; i++) {
        const item = backPlanets[i];
        drawPlanet(item.planet, item.x, item.y, sunX, sunY, planetScale);
      }

      drawSun(sunX, sunY, maxR);

      for (let i = 0; i < frontPlanets.length; i++) {
        const item = frontPlanets[i];
        drawPlanet(item.planet, item.x, item.y, sunX, sunY, planetScale);
      }

      requestAnimationFrame(animate);
    }

    // Event Listeners
    window.addEventListener('resize', resize);

    canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (isIntroPlaying) {
        isIntroPlaying = false;
        targetZoom = zoom;
      }

      // Horizontal two-finger scroll -> pan left/right
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        targetPanX -= e.deltaX * 1.1;
        clampPan();
      } else {
        // Vertical two-finger scroll -> zoom out (up) / zoom in (down)
        const zoomFactor = Math.exp(e.deltaY * 0.0015);
        targetZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, targetZoom * zoomFactor));
        clampPan();
      }
    }, { passive: false });

    // Click-and-drag to pan in any direction
    canvas.addEventListener('mousedown', (e) => {
      isDragging = true;
      hasDragged = false;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragOriginPanX = targetPanX;
      dragOriginPanY = targetPanY;
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStartX;
      const dy = e.clientY - dragStartY;
      if (Math.hypot(dx, dy) > 5) {
        hasDragged = true;
        if (isIntroPlaying) {
          isIntroPlaying = false;
          targetZoom = zoom;
        }
        targetPanX = dragOriginPanX + dx;
        targetPanY = dragOriginPanY + dy;
        clampPan();
      }
    });

    window.addEventListener('mouseup', () => {
      isDragging = false;
    });

    // Double-click to smoothly recenter and reset zoom
    canvas.addEventListener('dblclick', () => {
      isIntroPlaying = false;
      targetPanX = 0;
      targetPanY = 0;
      targetZoom = 1.0;
    });

    canvas.addEventListener('click', () => {
      if (hasDragged) return; // Don't toggle pause after dragging
      isPaused = !isPaused;
      if (pauseBadge) {
        pauseBadge.classList.toggle('visible', isPaused);
      }
    });

    speedButtons.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        speedMultiplier = parseFloat(btn.dataset.speed);
        speedButtons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      });
    });

    if (labelsToggle) {
      labelsToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        showLabels = !showLabels;
        labelsToggle.textContent = showLabels ? 'Labels: On' : 'Labels: Off';
        labelsToggle.classList.toggle('active', showLabels);
      });
    }

    resize();
    requestAnimationFrame(animate);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();