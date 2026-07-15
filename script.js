/**
 * Physics I & II — Drafting Table
 * script.js - Interactive simulations & blueprint rendering
 */

document.addEventListener('DOMContentLoaded', () => {
  // Global theme settings (Technical Blueprint Colors)
  const COLORS = {
    blueprintBlue: '#0a192f',
    gridLine: 'rgba(74, 144, 226, 0.15)',
    primaryCyan: '#00f2fe',
    accentOrange: '#ff8c00',
    draftWhite: 'rgba(255, 255, 255, 0.85)',
    draftDull: 'rgba(255, 255, 255, 0.4)',
    alertRed: '#ff4d4d',
    gold: '#ffd700'
  };

  // Helper: Draw standard drafting grid on any canvas
  function drawGrid(ctx, width, height, step = 20) {
    ctx.strokeStyle = COLORS.gridLine;
    ctx.lineWidth = 0.5;
    
    // Vertical lines
    for (let x = 0; x < width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    // Horizontal lines
    for (let y = 0; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  }

  // ==========================================
  // 0. HERO SVG ANIMATION
  // ==========================================
  const heroPath = document.getElementById('heroTrajectory');
  const heroBall = document.getElementById('heroBall');
  if (heroPath && heroBall) {
    const pathLength = heroPath.getTotalLength();
    let heroT = 0;
    
    function animateHero() {
      heroT = (heroT + 0.003) % 1.2; // slight pause at end of loop
      const activeT = Math.min(heroT, 1.0);
      
      const point = heroPath.getPointAtLength(activeT * pathLength);
      heroBall.setAttribute('cx', point.x);
      heroBall.setAttribute('cy', point.y);
      
      // Mimic path drawing
      heroPath.style.strokeDasharray = `${pathLength}`;
      heroPath.style.strokeDashoffset = `${pathLength * (1 - activeT)}`;
      
      requestAnimationFrame(animateHero);
    }
    animateHero();
  }


  // ==========================================
  // 1. INSTRUMENT 01: PROJECTILE MOTION
  // ==========================================
  const pCanvas = document.getElementById('projectileCanvas');
  const pCtx = pCanvas.getContext('2d');
  
  // Inputs & Readouts
  const pSpeedInput = document.getElementById('pSpeed');
  const pAngleInput = document.getElementById('pAngle');
  const pGravInput = document.getElementById('pGrav');
  const pFireBtn = document.getElementById('pFire');
  
  const pSpeedOut = document.getElementById('pSpeedOut');
  const pAngleOut = document.getElementById('pAngleOut');
  const pGravOut = document.getElementById('pGravOut');
  
  const pRangeRead = document.getElementById('pRange');
  const pHeightRead = document.getElementById('pHeight');
  const pTimeRead = document.getElementById('pTime');

  let pAnimFrame = null;
  let pTime = 0;
  let pIsAnimating = false;
  let pTrajectoryPoints = [];

  function updateProjectileMath() {
    const v0 = parseFloat(pSpeedInput.value);
    const thetaDeg = parseFloat(pAngleInput.value);
    const theta = (thetaDeg * Math.PI) / 180;
    const g = parseFloat(pGravInput.value);

    // Update Slider Labels
    pSpeedOut.textContent = v0;
    pAngleOut.textContent = thetaDeg;
    pGravOut.textContent = g.toFixed(1);

    // Calculate theoretical formulas
    const range = (v0 * v0 * Math.sin(2 * theta)) / g;
    const maxHeight = (v0 * v0 * Math.sin(theta) * Math.sin(theta)) / (2 * g);
    const totalTime = (2 * v0 * Math.sin(theta)) / g;

    // Update readouts
    pRangeRead.textContent = `${range.toFixed(2)} m`;
    pHeightRead.textContent = `${maxHeight.toFixed(2)} m`;
    pTimeRead.textContent = `${totalTime.toFixed(2)} s`;

    return { v0, theta, g, range, maxHeight, totalTime };
  }

  function drawProjectileState() {
    const { v0, theta, g, range, maxHeight, totalTime } = updateProjectileMath();
    pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
    drawGrid(pCtx, pCanvas.width, pCanvas.height);

    // Set origin at bottom-left with margin
    const originX = 50;
    const originY = pCanvas.height - 50;

    // Scale dynamically so max flight fits on canvas
    // Canvas usable width ~ 540px, usable height ~ 280px
    const scaleX = 540 / Math.max(range, 25);
    const scaleY = 260 / Math.max(maxHeight, 10);
    const scale = Math.min(scaleX, scaleY);

    // Draw Ground Platform
    pCtx.strokeStyle = COLORS.draftDull;
    pCtx.lineWidth = 1;
    pCtx.beginPath();
    pCtx.moveTo(20, originY);
    pCtx.lineTo(pCanvas.width - 20, originY);
    pCtx.stroke();

    // Draw theoretical dotted parabolic path
    pCtx.strokeStyle = 'rgba(0, 242, 254, 0.25)';
    pCtx.setLineDash([4, 4]);
    pCtx.lineWidth = 1.5;
    pCtx.beginPath();
    pCtx.moveTo(originX, originY);
    for (let xPhys = 0; xPhys <= range; xPhys += range / 100) {
      // yPhys = x*tan(theta) - g*x^2 / (2*v0^2*cos^2(theta))
      const yPhys = xPhys * Math.tan(theta) - (g * xPhys * xPhys) / (2 * v0 * v0 * Math.cos(theta) * Math.cos(theta));
      pCtx.lineTo(originX + xPhys * scale, originY - yPhys * scale);
    }
    pCtx.stroke();
    pCtx.setLineDash([]); // Reset line dash

    // Draw vector launch angle helper
    const vectorLength = 60;
    pCtx.strokeStyle = COLORS.accentOrange;
    pCtx.beginPath();
    pCtx.moveTo(originX, originY);
    pCtx.lineTo(originX + vectorLength * Math.cos(theta), originY - vectorLength * Math.sin(theta));
    pCtx.stroke();

    // Draw angle arc
    pCtx.strokeStyle = COLORS.draftDull;
    pCtx.beginPath();
    pCtx.arc(originX, originY, 25, 0, -theta, true);
    pCtx.stroke();

    // Draw historical trail during animation
    if (pTrajectoryPoints.length > 1) {
      pCtx.strokeStyle = COLORS.primaryCyan;
      pCtx.lineWidth = 2;
      pCtx.beginPath();
      pCtx.moveTo(originX + pTrajectoryPoints[0].x * scale, originY - pTrajectoryPoints[0].y * scale);
      for (let i = 1; i < pTrajectoryPoints.length; i++) {
        pCtx.lineTo(originX + pTrajectoryPoints[i].x * scale, originY - pTrajectoryPoints[i].y * scale);
      }
      pCtx.stroke();
    }

    // Draw Projectile Ball
    let ballX = originX;
    let ballY = originY;

    if (pIsAnimating) {
      const curX = v0 * Math.cos(theta) * pTime;
      const curY = v0 * Math.sin(theta) * pTime - 0.5 * g * pTime * pTime;
      
      if (pTime <= totalTime && curY >= 0) {
        ballX = originX + curX * scale;
        ballY = originY - curY * scale;
        pTrajectoryPoints.push({ x: curX, y: curY });
      } else {
        // Animation finished
        pIsAnimating = false;
        pFireBtn.textContent = 'Launch ▸';
        ballX = originX + range * scale;
        ballY = originY;
      }
    }

    pCtx.fillStyle = COLORS.accentOrange;
    pCtx.beginPath();
    pCtx.arc(ballX, ballY, 6, 0, Math.PI * 2);
    pCtx.fill();
    pCtx.strokeStyle = '#fff';
    pCtx.lineWidth = 1;
    pCtx.stroke();
  }

  function fireProjectile() {
    if (pIsAnimating) {
      // Reset
      pIsAnimating = false;
      cancelAnimationFrame(pAnimFrame);
      pFireBtn.textContent = 'Launch ▸';
      pTrajectoryPoints = [];
      pTime = 0;
      drawProjectileState();
    } else {
      pIsAnimating = true;
      pTrajectoryPoints = [];
      pTime = 0;
      pFireBtn.textContent = 'Reset ↺';
      
      const startTime = performance.now();
      const { totalTime } = updateProjectileMath();

      function step(now) {
        if (!pIsAnimating) return;
        pTime = (now - startTime) / 1000 * 1.2; // Accelerated timescale factor (1.2x speed)
        drawProjectileState();
        if (pTime <= totalTime) {
          pAnimFrame = requestAnimationFrame(step);
        } else {
          pIsAnimating = false;
          pFireBtn.textContent = 'Launch ▸';
          drawProjectileState();
        }
      }
      pAnimFrame = requestAnimationFrame(step);
    }
  }

  // Bind inputs
  [pSpeedInput, pAngleInput, pGravInput].forEach(inp => {
    inp.addEventListener('input', () => {
      pIsAnimating = false;
      cancelAnimationFrame(pAnimFrame);
      pFireBtn.textContent = 'Launch ▸';
      pTrajectoryPoints = [];
      pTime = 0;
      drawProjectileState();
    });
  });

  pFireBtn.addEventListener('click', fireProjectile);
  drawProjectileState();


  // ==========================================
  // 2. INSTRUMENT 02: SIMPLE PENDULUM
  // ==========================================
  const pdCanvas = document.getElementById('pendulumCanvas');
  const pdCtx = pdCanvas.getContext('2d');

  const pdLenInput = document.getElementById('pdLen');
  const pdAngInput = document.getElementById('pdAng');
  const pdGravInput = document.getElementById('pdGrav');
  const pdToggleBtn = document.getElementById('pdToggle');

  const pdLenOut = document.getElementById('pdLenOut');
  const pdAngOut = document.getElementById('pdAngOut');
  const pdGravOut = document.getElementById('pdGravOut');

  const pdPeriodRead = document.getElementById('pdPeriod');
  const pdOmegaRead = document.getElementById('pdOmega');
  const pdStateRead = document.getElementById('pdState');

  let pdAnimFrame = null;
  let pdIsRunning = true;
  let pdTime = 0;
  let lastTime = performance.now();

  function updatePendulumMath() {
    const L = parseFloat(pdLenInput.value);
    const theta0Deg = parseFloat(pdAngInput.value);
    const theta0 = (theta0Deg * Math.PI) / 180;
    const g = parseFloat(pdGravInput.value);

    // Update Slider Labels
    pdLenOut.textContent = L.toFixed(1);
    pdAngOut.textContent = theta0Deg;
    pdGravOut.textContent = g.toFixed(1);

    // Small angle calculations
    const omega = Math.sqrt(g / L);
    const period = 2 * Math.PI / omega;

    pdPeriodRead.textContent = `${period.toFixed(2)} s`;
    pdOmegaRead.textContent = `${omega.toFixed(2)} rad/s`;

    return { L, theta0, g, omega };
  }

  function drawPendulumState() {
    const { L, theta0, omega } = updatePendulumMath();
    pdCtx.clearRect(0, 0, pdCanvas.width, pdCanvas.height);
    drawGrid(pdCtx, pdCanvas.width, pdCanvas.height);

    const pivotX = pdCanvas.width / 2;
    const pivotY = 50;
    const scale = 100; // 1 meter = 100 pixels

    // Simple harmonic oscillation
    const currentTheta = theta0 * Math.cos(omega * pdTime);

    const bobX = pivotX + L * scale * Math.sin(currentTheta);
    const bobY = pivotY + L * scale * Math.cos(currentTheta);

    // Draw Pivot Base
    pdCtx.strokeStyle = COLORS.draftWhite;
    pdCtx.lineWidth = 3;
    pdCtx.beginPath();
    pdCtx.moveTo(pivotX - 30, pivotY);
    pdCtx.lineTo(pivotX + 30, pivotY);
    pdCtx.stroke();

    // Draw dashed vertical symmetry centerline
    pdCtx.strokeStyle = COLORS.draftDull;
    pdCtx.setLineDash([6, 4]);
    pdCtx.lineWidth = 0.8;
    pdCtx.beginPath();
    pdCtx.moveTo(pivotX, pivotY);
    pdCtx.lineTo(pivotX, pivotY + L * scale + 30);
    pdCtx.stroke();

    // Draw Trajectory Swing Arc Guide
    pdCtx.beginPath();
    pdCtx.arc(pivotX, pivotY, L * scale, Math.PI / 2 - theta0 - 0.05, Math.PI / 2 + theta0 + 0.05);
    pdCtx.stroke();
    pdCtx.setLineDash([]);

    // Draw Swing String
    pdCtx.strokeStyle = COLORS.primaryCyan;
    pdCtx.lineWidth = 2;
    pdCtx.beginPath();
    pdCtx.moveTo(pivotX, pivotY);
    pdCtx.lineTo(bobX, bobY);
    pdCtx.stroke();

    // Draw Bob Circle
    pdCtx.fillStyle = COLORS.accentOrange;
    pdCtx.beginPath();
    pdCtx.arc(bobX, bobY, 15, 0, Math.PI * 2);
    pdCtx.fill();
    pdCtx.strokeStyle = '#fff';
    pdCtx.lineWidth = 1.5;
    pdCtx.stroke();
  }

  function tickPendulum(timestamp) {
    if (pdIsRunning) {
      const dt = (timestamp - lastTime) / 1000;
      pdTime += dt;
      drawPendulumState();
    }
    lastTime = timestamp;
    pdAnimFrame = requestAnimationFrame(tickPendulum);
  }

  pdToggleBtn.addEventListener('click', () => {
    pdIsRunning = !pdIsRunning;
    pdToggleBtn.textContent = pdIsRunning ? 'Pause ▸' : 'Resume ▶';
    pdStateRead.textContent = pdIsRunning ? 'running' : 'paused';
  });

  [pdLenInput, pdAngInput, pdGravInput].forEach(inp => {
    inp.addEventListener('input', () => {
      if (!pdIsRunning) drawPendulumState();
    });
  });

  // Init loop
  pdAnimFrame = requestAnimationFrame(tickPendulum);


  // ==========================================
  // 3. INSTRUMENT 03: OHM'S LAW CIRCUIT
  // ==========================================
  const cCanvas = document.getElementById('circuitCanvas');
  const cCtx = cCanvas.getContext('2d');

  const cVoltInput = document.getElementById('cVolt');
  const cResInput = document.getElementById('cRes');

  const cVoltOut = document.getElementById('cVoltOut');
  const cResOut = document.getElementById('cResOut');

  const cCurrentRead = document.getElementById('cCurrent');
  const cPowerRead = document.getElementById('cPower');
  const cStatusRead = document.getElementById('cStatus');

  let cElectronOffset = 0;

  function updateCircuitMath() {
    const V = parseFloat(cVoltInput.value);
    const R = parseFloat(cResInput.value);

    cVoltOut.textContent = V.toFixed(1);
    cResOut.textContent = R;

    const I = V / R;
    const P = I * V;

    cCurrentRead.textContent = `${I.toFixed(3)} A`;
    cPowerRead.textContent = `${P.toFixed(2)} W`;

    // Overload safety trigger
    if (I > 1.2) {
      cStatusRead.textContent = 'OVERLOAD 🔥';
      cStatusRead.style.color = COLORS.alertRed;
    } else if (I > 0.6) {
      cStatusRead.textContent = 'WARNING ⚡';
      cStatusRead.style.color = COLORS.gold;
    } else {
      cStatusRead.textContent = 'nominal';
      cStatusRead.style.color = '';
    }

    return { V, R, I, P };
  }

  function drawCircuit() {
    const { V, R, I, P } = updateCircuitMath();
    cCtx.clearRect(0, 0, cCanvas.width, cCanvas.height);
    drawGrid(cCtx, cCanvas.width, cCanvas.height);

    // Circuit schematic diagram dimensions
    const xMin = 140, xMax = 500;
    const yMin = 80, yMax = 300;

    // 1. Draw loop wires
    cCtx.strokeStyle = COLORS.draftWhite;
    cCtx.lineWidth = 2.5;
    if (I > 1.2) {
      cCtx.strokeStyle = COLORS.alertRed; // wires glow red under high stress
    }
    cCtx.strokeRect(xMin, yMin, xMax - xMin, yMax - yMin);

    // 2. Draw Battery Source symbol on the left branch
    cCtx.fillStyle = COLORS.blueprintBlue;
    const midY = (yMin + yMax) / 2;
    cCtx.fillRect(xMin - 15, midY - 25, 30, 50); // clear wire line behind symbol

    cCtx.strokeStyle = '#fff';
    cCtx.lineWidth = 3;
    // Long plate (+) top
    cCtx.beginPath();
    cCtx.moveTo(xMin - 20, midY - 8);
    cCtx.lineTo(xMin + 20, midY - 8);
    // Short plate (-) bottom
    cCtx.moveTo(xMin - 10, midY + 8);
    cCtx.lineTo(xMin + 10, midY + 8);
    cCtx.stroke();

    // Labels for Source
    cCtx.fillStyle = '#fff';
    cCtx.font = '11px "Space Mono", monospace';
    cCtx.fillText('+', xMin + 25, midY - 10);
    cCtx.fillText('-', xMin + 25, midY + 15);
    cCtx.fillText(`${V.toFixed(1)}V`, xMin - 60, midY + 4);

    // 3. Draw Resistor (Lightbulb style) on the right branch
    const bulbX = xMax;
    const bulbY = midY;
    cCtx.fillStyle = COLORS.blueprintBlue;
    cCtx.fillRect(bulbX - 25, bulbY - 25, 50, 50); // clear wire behind

    // Bulb circle housing
    cCtx.strokeStyle = '#fff';
    cCtx.lineWidth = 2;
    cCtx.beginPath();
    cCtx.arc(bulbX, bulbY, 20, 0, Math.PI * 2);
    cCtx.stroke();

    // Glowing filament inside
    const glowRadius = Math.min(25, 3 + P * 2);
    if (glowRadius > 3) {
      let grad = cCtx.createRadialGradient(bulbX, bulbY, 2, bulbX, bulbY, glowRadius);
      grad.addColorStop(0, '#fff');
      grad.addColorStop(0.3, 'rgba(255, 215, 0, 0.8)');
      grad.addColorStop(1, 'rgba(255, 140, 0, 0)');
      cCtx.fillStyle = grad;
      cCtx.beginPath();
      cCtx.arc(bulbX, bulbY, glowRadius, 0, Math.PI * 2);
      cCtx.fill();
    }

    // Loop filament line inside bulb (X mark)
    cCtx.strokeStyle = '#fff';
    cCtx.beginPath();
    cCtx.moveTo(bulbX - 8, bulbY - 8);
    cCtx.lineTo(bulbX + 8, bulbY + 8);
    cCtx.moveTo(bulbX + 8, bulbY - 8);
    cCtx.lineTo(bulbX - 8, bulbY + 8);
    cCtx.stroke();

    cCtx.fillStyle = '#fff';
    cCtx.fillText(`${R}Ω`, bulbX + 30, bulbY + 4);

    // 4. Draw moving electron dots along loop
    if (I > 0.001) {
      cElectronOffset = (cElectronOffset + I * 15) % 40; // speed of dots scales with I
      cCtx.fillStyle = COLORS.primaryCyan;
      
      const dots = [];
      const totalLength = 2 * (xMax - xMin) + 2 * (yMax - yMin);
      
      // Lay out electron dots spaced evenly along circuit box perimeter
      for (let offset = cElectronOffset; offset < totalLength; offset += 40) {
        let lx, ly;
        if (offset < (xMax - xMin)) {
          // Top Wire (flowing right to left, conventional current vs. physical e-)
          lx = xMax - offset;
          ly = yMin;
        } else if (offset < (xMax - xMin) + (yMax - yMin)) {
          // Left Wire (flowing down)
          lx = xMin;
          ly = yMin + (offset - (xMax - xMin));
        } else if (offset < 2 * (xMax - xMin) + (yMax - yMin)) {
          // Bottom Wire (flowing left to right)
          lx = xMin + (offset - (xMax - xMin) - (yMax - yMin));
          ly = yMax;
        } else {
          // Right Wire (flowing up)
          lx = xMax;
          ly = yMax - (offset - 2 * (xMax - xMin) - (yMax - yMin));
        }
        dots.push({ x: lx, y: ly });
      }

      dots.forEach(d => {
        cCtx.beginPath();
        cCtx.arc(d.x, d.y, 4, 0, Math.PI * 2);
        cCtx.fill();
      });
    }

    requestAnimationFrame(drawCircuit);
  }

  // Bind and run
  [cVoltInput, cResInput].forEach(inp => inp.addEventListener('input', updateCircuitMath));
  drawCircuit();


  // ==========================================
  // 4. INSTRUMENT 04: TWO-SOURCE INTERFERENCE
  // ==========================================
  const wCanvas = document.getElementById('waveCanvas');
  const wCtx = wCanvas.getContext('2d');

  // We optimize performance significantly by writing onto a smaller offscreen canvas 
  // and stretching it dynamically onto the 640x380 screen.
  const offX = 160;
  const offY = 95;
  const offCanvas = document.createElement('canvas');
  offCanvas.width = offX;
  offCanvas.height = offY;
  const offCtx = offCanvas.getContext('2d');
  const imgData = offCtx.createImageData(offX, offY);

  const wLambdaIn = document.getElementById('wLambdaIn');
  const wSpacingIn = document.getElementById('wSpacingIn');
  const wPhaseIn = document.getElementById('wPhaseIn');

  const wLambdaOut = document.getElementById('wLambdaOut');
  const wSpacingOut = document.getElementById('wSpacingOut');
  const wPhaseOut = document.getElementById('wPhaseOut');

  const wLambdaRead = document.getElementById('wLambda');
  const wSpacingRead = document.getElementById('wSpacing');
  const wPhaseRead = document.getElementById('wPhase');

  let wTime = 0;

  function updateWaveMath() {
    const lambda = parseInt(wLambdaIn.value);
    const d = parseInt(wSpacingIn.value);
    const phaseOffset = parseFloat(wPhaseIn.value) * Math.PI;

    wLambdaOut.textContent = lambda;
    wSpacingOut.textContent = d;
    wPhaseOut.textContent = parseFloat(wPhaseIn.value).toFixed(1);

    wLambdaRead.textContent = `${lambda} px`;
    wSpacingRead.textContent = `${d} px`;
    wPhaseRead.textContent = `${(phaseOffset / Math.PI).toFixed(1)}π rad`;

    return { lambda, d, phaseOffset };
  }

  function drawWaveInterference() {
    const { lambda, d, phaseOffset } = updateWaveMath();
    wTime += 0.15; // wave motion speed

    const k = (2 * Math.PI) / lambda; // Wave number
    const scaleFactor = wCanvas.width / offX; // Scaling factor down -> up

    // Sources center coordinate system
    const s1X = 30 / scaleFactor;
    const s1Y = (offY / 2) - (d / 2 / scaleFactor);
    const s2X = 30 / scaleFactor;
    const s2Y = (offY / 2) + (d / 2 / scaleFactor);

    // Compute interference patterns inside offscreen buffer
    let dataIdx = 0;
    for (let py = 0; py < offY; py++) {
      for (let px = 0; px < offX; px++) {
        // Distances from both point sources
        const r1 = Math.hypot(px - s1X, py - s1Y) * scaleFactor;
        const r2 = Math.hypot(px - s2X, py - s2Y) * scaleFactor;

        // Wave phase equations
        const amp1 = Math.sin(k * r1 - wTime);
        const amp2 = Math.sin(k * r2 - wTime + phaseOffset);
        
        // Sum amplitude
        const netAmp = (amp1 + amp2) / 2; // Range [-1, 1]
        
        // Map to blueish-cyan monochrome drafting styling
        const intensity = Math.floor((netAmp + 1) * 110); // [0 to 220]
        
        // Tint RGB
        imgData.data[dataIdx + 0] = Math.max(0, intensity - 60);         // Red (low)
        imgData.data[dataIdx + 1] = Math.min(240, intensity + 30);       // Green (high cyan-base)
        imgData.data[dataIdx + 2] = Math.min(255, intensity + 80);       // Blue (dominant blueprint styling)
        imgData.data[dataIdx + 3] = 255;                                 // Alpha
        
        dataIdx += 4;
      }
    }

    offCtx.putImageData(imgData, 0, 0);

    // Draw offscreen stretched representation
    wCtx.clearRect(0, 0, wCanvas.width, wCanvas.height);
    wCtx.imageSmoothingEnabled = true;
    wCtx.drawImage(offCanvas, 0, 0, wCanvas.width, wCanvas.height);

    // Overlay blueprint technical lines (Grid + Sources anchors)
    drawGrid(wCtx, wCanvas.width, wCanvas.height, 40);

    // Visual indicators: Draw two sources targets
    wCtx.fillStyle = COLORS.accentOrange;
    wCtx.strokeStyle = '#fff';
    wCtx.lineWidth = 1.5;

    // Source S1
    wCtx.beginPath();
    wCtx.arc(s1X * scaleFactor, s1Y * scaleFactor, 5, 0, Math.PI * 2);
    wCtx.fill();
    wCtx.stroke();

    // Source S2
    wCtx.beginPath();
    wCtx.arc(s2X * scaleFactor, s2Y * scaleFactor, 5, 0, Math.PI * 2);
    wCtx.fill();
    wCtx.stroke();

    // Labeling sources
    wCtx.fillStyle = '#fff';
    wCtx.font = '10px "Space Mono", monospace';
    wCtx.fillText('S1', (s1X * scaleFactor) - 22, (s1Y * scaleFactor) + 4);
    wCtx.fillText('S2', (s2X * scaleFactor) - 22, (s2Y * scaleFactor) + 4);

    requestAnimationFrame(drawWaveInterference);
  }

  // Bind and run wave interference
  [wLambdaIn, wSpacingIn, wPhaseIn].forEach(inp => inp.addEventListener('input', updateWaveMath));
  drawWaveInterference();
});