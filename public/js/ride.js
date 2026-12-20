// The bike ride on Vancouver's card. Seattle to Vancouver, 184 miles over two days, the way
// the RSVP ride goes. Day one ends in Bellingham (105 mi), day two crosses at the Peace Arch
// (151 mi). Drawn in SVG and moved with one requestAnimationFrame loop that runs only while
// the scene is on screen. It plays once when scrolled to, and the scene is a button that pauses,
// plays and starts it again. With reduced motion it is a still picture of the finish.

  const NS = 'http://www.w3.org/2000/svg';
  const TOTAL_MILES = 184;
  const DESCRIPTION = 'Seattle to Vancouver by bike, 184 miles. Day one ends in Bellingham after 105 miles. Day two crosses the border at the Peace Arch and rolls into Vancouver.';
  const BELL = 105 / TOTAL_MILES;   // ~0.5707
  const BORDER = 151 / TOTAL_MILES; // ~0.8207

  // Animation timeline (ms)
  const T_D1 = 3600;
  const T_NIGHT = 1200;
  const T_D2 = 2800;
  const T_END = T_D1 + T_NIGHT + T_D2;

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const gauss = (x, mu, sig) => Math.exp(-(((x - mu) / sig) ** 2));
  const f1 = (n) => n.toFixed(1);
  const f2 = (n) => n.toFixed(2);

  // Smooth tapered anatomical capsule between two circles (p1,r1) -> (p2,r2)
  function limbPath(p1, p2, r1, r2) {
    const dx = p2[0] - p1[0];
    const dy = p2[1] - p1[1];
    const d = Math.hypot(dx, dy);
    if (d < 0.05) {
      const r = Math.max(r1, r2);
      return `M${f2(p1[0] - r)} ${f2(p1[1])}a${f2(r)} ${f2(r)} 0 1 0 ${f2(2 * r)} 0a${f2(r)} ${f2(r)} 0 1 0 ${f2(-2 * r)} 0Z`;
    }
    const ux = dx / d;
    const uy = dy / d;
    const nx = -uy;
    const ny = ux;
    const sinA = clamp((r1 - r2) / d, -0.92, 0.92);
    const cosA = Math.sqrt(1 - sinA * sinA);
    const ax = nx * cosA + ux * sinA;
    const ay = ny * cosA + uy * sinA;
    const bx = -nx * cosA + ux * sinA;
    const by = -ny * cosA + uy * sinA;
    const p1a = [p1[0] + r1 * ax, p1[1] + r1 * ay];
    const p2a = [p2[0] + r2 * ax, p2[1] + r2 * ay];
    const p2b = [p2[0] + r2 * bx, p2[1] + r2 * by];
    const p1b = [p1[0] + r1 * bx, p1[1] + r1 * by];
    const la2 = r2 > r1 ? 1 : 0;
    const la1 = r1 > r2 ? 1 : 0;
    return (
      `M${f2(p1a[0])} ${f2(p1a[1])}` +
      `L${f2(p2a[0])} ${f2(p2a[1])}` +
      `A${f2(r2)} ${f2(r2)} 0 ${la2} 0 ${f2(p2b[0])} ${f2(p2b[1])}` +
      `L${f2(p1b[0])} ${f2(p1b[1])}` +
      `A${f2(r1)} ${f2(r1)} 0 ${la1} 0 ${f2(p1a[0])} ${f2(p1a[1])}Z`
    );
  }

  // Two-bone inverse kinematics
  // bendDir = -1 bends forward/up (knee), +1 bends downward/back (elbow)
  function solveIK(p0, p2, L1, L2, bendDir) {
    const dx = p2[0] - p0[0];
    const dy = p2[1] - p0[1];
    const maxD = L1 + L2 - 0.05;
    const minD = Math.abs(L1 - L2) + 0.05;
    const d = clamp(Math.hypot(dx, dy), minD, maxD);
    const a = Math.atan2(dy, dx);
    const cosB = clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1);
    const b = Math.acos(cosB);
    const ang = a + bendDir * b;
    return [p0[0] + L1 * Math.cos(ang), p0[1] + L1 * Math.sin(ang)];
  }

  // Cycling shoe path anchored at pedal spindle (fx, fy) oriented by ankling angle
  function shoePath(fx, fy, ang) {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const pt = (lx, ly) => `${f2(fx + lx * c - ly * s)} ${f2(fy + lx * s + ly * c)}`;
    // Local coords: spindle at (0,0), heel at (-3.9, -0.4), toe at (+3.5, +0.9)
    return (
      `M${pt(-3.9, 0.7)}` +
      `L${pt(3.1, 1.0)}` +
      `Q${pt(4.1, 0.8)} ${pt(3.5, -0.3)}` +
      `Q${pt(1.5, -1.2)} ${pt(-0.8, -1.7)}` +
      `L${pt(-3.5, -1.6)}` +
      `Q${pt(-4.3, -0.6)} ${pt(-3.9, 0.7)}Z`
    );
  }

  // Natural Douglas fir silhouette path at base (x, y), height h
  function coniferPath(x, y, h, w) {
    const hw = w * 0.5;
    return (
      `M${f1(x)} ${f1(y - h)}` +
      `L${f1(x + hw * 0.38)} ${f1(y - h * 0.68)}` +
      `L${f1(x + hw * 0.22)} ${f1(y - h * 0.68)}` +
      `L${f1(x + hw * 0.68)} ${f1(y - h * 0.36)}` +
      `L${f1(x + hw * 0.44)} ${f1(y - h * 0.36)}` +
      `L${f1(x + hw)} ${f1(y - h * 0.08)}` +
      `L${f1(x + hw * 0.16)} ${f1(y - h * 0.08)}` +
      `L${f1(x + hw * 0.16)} ${f1(y)}` +
      `L${f1(x - hw * 0.16)} ${f1(y)}` +
      `L${f1(x - hw * 0.16)} ${f1(y - h * 0.08)}` +
      `L${f1(x - hw)} ${f1(y - h * 0.08)}` +
      `L${f1(x - hw * 0.44)} ${f1(y - h * 0.36)}` +
      `L${f1(x - hw * 0.68)} ${f1(y - h * 0.36)}` +
      `L${f1(x - hw * 0.22)} ${f1(y - h * 0.68)}` +
      `L${f1(x - hw * 0.38)} ${f1(y - h * 0.68)}Z`
    );
  }

  // Deterministic pseudo-random helper for stars & conifers
  function hash(i) {
    const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

export function mountRide(host) {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    const still = Boolean(reduced && reduced.matches);
    let uid = 'r' + Math.floor(Math.random() * 1e6).toString(36);
    let state = {
      W: 0,
      H: 158,
      raf: 0,
      running: false,
      visible: true,
      hasAutoPlayed: false,
      pausedAt: null,
      held: null,
      t0: 0,
      s: 0,
      destroyed: false,
    };

    host.classList.add('ride-host');

    // Elevation profile & scene builder (rebuilt cleanly if width changes)
    let scene = null;

    function buildScene() {
      const rawW = Math.round(host.clientWidth || 360);
      const W = Math.max(256, rawW);
      const compact = W < 360;
      // A full-width row on a big screen gets a taller scene and a bigger rider
      const H = compact ? 148 : Math.round(clamp(W * 0.2, 162, 220));
      state.W = W;
      state.H = H;

      const riderScale = compact ? 0.86 : clamp(W / 620, 0.96, 1.3);
      // The ride stops with the whole bike in view, front wheel and raised arm included
      const x0 = compact ? 22 : 30;
      const x1 = W - Math.round(40 * riderScale);
      const span = x1 - x0;
      const roadBase = H - 20;
      const ampScale = clamp(span / 390, 0.72, 1.5);

      const X = (t) => x0 + span * t;

      // Real RSVP-inspired elevation profile:
      // Snohomish rollers -> flat Skagit Valley -> Chuckanut Drive climb & coastal descent ->
      // Bellingham Bay waterfront -> Whatcom hills -> Peace Arch coastal dip -> White Rock bump -> Vancouver flat
      const elev = (t) => {
        const snohomish = 6.2 * gauss(t, 0.10, 0.052) + 3.4 * gauss(t, 0.18, 0.042);
        const skagit = 0.8 * Math.sin(t * 36) * gauss(t, 0.30, 0.095);
        const chuckanut = 11.4 * gauss(t, 0.462, 0.056);
        const whatcom = 8.4 * gauss(t, 0.688, 0.052) + 4.0 * gauss(t, 0.752, 0.036);
        const whiterock = 5.4 * gauss(t, 0.888, 0.038);
        return (1.8 + snohomish + skagit + chuckanut + whatcom + whiterock) * ampScale;
      };
      const Y = (t) => roadBase - elev(t);

      // Slope dy/dx in mathematical sign (+ = climbing uphill, - = descending downhill)
      const slopeAt = (t) => {
        const dt = 0.004;
        const tA = clamp(t - dt, 0, 1);
        const tB = clamp(t + dt, 0, 1);
        const dx = X(tB) - X(tA);
        const dy = Y(tA) - Y(tB); // positive when Y decreases (uphill)
        return dy / Math.max(0.1, dx);
      };

      // Road SVG path (140 samples)
      const N = 140;
      const roadPts = [];
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        roadPts.push([X(t), Y(t)]);
      }
      const roadD = 'M' + roadPts.map((p) => `${f1(p[0])} ${f1(p[1])}`).join('L');
      const groundD =
        `M0 ${f1(Y(0) + 1)}L${f1(x0)} ${f1(Y(0))}` +
        roadPts.slice(1).map((p) => `L${f1(p[0])} ${f1(p[1])}`).join('') +
        `L${W} ${f1(Y(1) + 1)}V${H}H0Z`;

      // Precompute physics-driven progress tables for Day 1 (0 -> BELL) and Day 2 (BELL -> 1)
      // Speed slows realistically on climbs and accelerates on descents
      function buildLegTable(sStart, sEnd, steps) {
        const sArr = new Float64Array(steps + 1);
        const tArr = new Float64Array(steps + 1);
        const crankArr = new Float64Array(steps + 1);
        const wheelArr = new Float64Array(steps + 1);
        const coastArr = new Float64Array(steps + 1);

        let accumT = 0;
        let accumCrank = 0;
        let accumWheel = 0;
        const R = 11.5 * riderScale;

        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const s = lerp(sStart, sEnd, u);
          sArr[i] = s;
          if (i > 0) {
            const sPrev = sArr[i - 1];
            const sMid = (s + sPrev) * 0.5;
            const slp = slopeAt(sMid);
            // Smooth start/end ease envelope
            const edgeEase =
              smoothstep(0, 0.08, u) * smoothstep(0, 0.09, 1 - u);
            const cruiseEase = 0.28 + 0.72 * edgeEase;
            // Grade speed factor: slow down on climbs, speed up on descents
            const gradeSpeed = clamp(1 - slp * 2.15, 0.54, 1.48);
            const speed = cruiseEase * gradeSpeed;
            const ds = s - sPrev;
            const dt = ds / speed;
            accumT += dt;

            // Exact rolling distance along road
            const dpx = Math.hypot(X(s) - X(sPrev), Y(s) - Y(sPrev));
            accumWheel += (dpx / R) * (180 / Math.PI);

            // Coasting on steeper descents (Chuckanut & Whatcom downhills)
            const coast = smoothstep(-0.08, -0.15, slp);
            coastArr[i] = coast;
            // Virtual gearing: climbing uses slightly higher pedal turns per distance
            const gearRatio = slp > 0.04 ? 1 + slp * 2.4 : 1;
            accumCrank += (dpx / R) * 0.42 * gearRatio * (1 - 0.88 * coast);
          }
          tArr[i] = accumT;
          crankArr[i] = accumCrank;
          wheelArr[i] = accumWheel;
        }
        // Normalize tArr to 0..1
        const totalT = tArr[steps] || 1;
        for (let i = 0; i <= steps; i++) tArr[i] /= totalT;
        return { sArr, tArr, crankArr, wheelArr, coastArr, steps };
      }

      const leg1 = buildLegTable(0, BELL, 320);
      const leg2 = buildLegTable(BELL, 1, 260);

      function sampleLeg(leg, uTime) {
        const u = clamp(uTime, 0, 1);
        const { tArr, sArr, crankArr, wheelArr, coastArr, steps } = leg;
        // Binary search u in tArr
        let lo = 0;
        let hi = steps;
        while (lo < hi - 1) {
          const mid = (lo + hi) >> 1;
          if (tArr[mid] <= u) lo = mid;
          else hi = mid;
        }
        const spanT = tArr[hi] - tArr[lo] || 1e-6;
        const f = clamp((u - tArr[lo]) / spanT, 0, 1);
        return {
          s: lerp(sArr[lo], sArr[hi], f),
          crank: lerp(crankArr[lo], crankArr[hi], f),
          wheel: lerp(wheelArr[lo], wheelArr[hi], f),
          coast: lerp(coastArr[lo], coastArr[hi], f),
        };
      }

      // ── Landscape vector paths (oversized horizontally for smooth parallax) ──
      const mx = (t) => x0 + span * t;

      // Far Cascades ridge (layered organic mountain forms, Mount Baker prominent at t ~ 0.62)
      const bakerX = mx(0.625);
      const bakerY = H * 0.24;
      const farBackMtn =
        `M-40 ${H} L-40 ${f1(H * 0.64)}` +
        `Q${f1(mx(0.08))} ${f1(H * 0.49)} ${f1(mx(0.17))} ${f1(H * 0.56)}` +
        `Q${f1(mx(0.28))} ${f1(H * 0.44)} ${f1(mx(0.39))} ${f1(H * 0.55)}` +
        `Q${f1(mx(0.49))} ${f1(H * 0.46)} ${f1(mx(0.56))} ${f1(H * 0.52)}` +
        `L${f1(mx(0.75))} ${f1(H * 0.48)}` +
        `Q${f1(mx(0.84))} ${f1(H * 0.40)} ${f1(mx(0.91))} ${f1(H * 0.45)}` +
        `Q${f1(mx(0.97))} ${f1(H * 0.36)} ${f1(W + 40)} ${f1(H * 0.48)}` +
        `V${H}Z`;

      // Main Cascade range with Mount Baker (Kulshan) + North Shore peaks (The Lions)
      const mainMtn =
        `M-40 ${H} L-40 ${f1(H * 0.68)}` +
        `L${f1(mx(0.05))} ${f1(H * 0.60)} L${f1(mx(0.13))} ${f1(H * 0.65)}` +
        `L${f1(mx(0.22))} ${f1(H * 0.54)} L${f1(mx(0.31))} ${f1(H * 0.62)}` +
        `L${f1(mx(0.42))} ${f1(H * 0.55)} L${f1(mx(0.51))} ${f1(H * 0.61)}` +
        `L${f1(bakerX - span * 0.085)} ${f1(H * 0.48)}` +
        `L${f1(bakerX - span * 0.025)} ${f1(bakerY + 7)}` +
        `L${f1(bakerX)} ${f1(bakerY)}` +
        `L${f1(bakerX + span * 0.028)} ${f1(bakerY + 9)}` +
        `L${f1(bakerX + span * 0.09)} ${f1(H * 0.50)}` +
        `L${f1(mx(0.77))} ${f1(H * 0.58)}` +
        `L${f1(mx(0.85))} ${f1(H * 0.48)}` +
        `L${f1(mx(0.91))} ${f1(H * 0.53)}` +
        `L${f1(mx(0.955))} ${f1(H * 0.42)}` +
        `L${f1(mx(0.975))} ${f1(H * 0.46)}` +
        `L${f1(mx(0.995))} ${f1(H * 0.41)}` +
        `L${f1(W + 40)} ${f1(H * 0.56)} V${H}Z`;

      // Shaded eastern face of Mount Baker for crisp alpine depth
      const bakerShade =
        `M${f1(bakerX)} ${f1(bakerY)}` +
        `L${f1(bakerX + span * 0.028)} ${f1(bakerY + 9)}` +
        `L${f1(bakerX + span * 0.09)} ${f1(H * 0.50)}` +
        `L${f1(bakerX + span * 0.02)} ${f1(H * 0.60)}` +
        `L${f1(bakerX - span * 0.008)} ${f1(bakerY + 26)}Z`;

      // Sculpted glacial snow cap on Mount Baker
      const bakerSnowLit =
        `M${f1(bakerX)} ${f1(bakerY)}` +
        `L${f1(bakerX - span * 0.025)} ${f1(bakerY + 7)}` +
        `L${f1(bakerX - span * 0.048)} ${f1(bakerY + 20)}` +
        `L${f1(bakerX - span * 0.028)} ${f1(bakerY + 17)}` +
        `L${f1(bakerX - span * 0.015)} ${f1(bakerY + 24)}` +
        `L${f1(bakerX - span * 0.003)} ${f1(bakerY + 18)}Z`;

      const bakerSnowShade =
        `M${f1(bakerX)} ${f1(bakerY)}` +
        `L${f1(bakerX - span * 0.003)} ${f1(bakerY + 18)}` +
        `L${f1(bakerX + span * 0.012)} ${f1(bakerY + 22)}` +
        `L${f1(bakerX + span * 0.024)} ${f1(bakerY + 16)}` +
        `L${f1(bakerX + span * 0.045)} ${f1(bakerY + 21)}` +
        `L${f1(bakerX + span * 0.028)} ${f1(bakerY + 9)}Z`;

      // Subtle snow tips on North Shore peaks behind Vancouver
      const nsSnow =
        `M${f1(mx(0.955))} ${f1(H * 0.42)} L${f1(mx(0.943))} ${f1(H * 0.47)} L${f1(mx(0.955))} ${f1(H * 0.455)} L${f1(mx(0.966))} ${f1(H * 0.47)}Z ` +
        `M${f1(mx(0.995))} ${f1(H * 0.41)} L${f1(mx(0.985))} ${f1(H * 0.46)} L${f1(mx(0.995))} ${f1(H * 0.448)} L${f1(mx(1.006))} ${f1(H * 0.46)}Z`;

      // Midground rolling foothills & Skagit Valley
      const midHillBack =
        `M-40 ${H} L-40 ${f1(H * 0.74)}` +
        `Q${f1(mx(0.11))} ${f1(H * 0.62)} ${f1(mx(0.24))} ${f1(H * 0.74)}` +
        `Q${f1(mx(0.36))} ${f1(H * 0.70)} ${f1(mx(0.46))} ${f1(H * 0.65)}` +
        `Q${f1(mx(0.55))} ${f1(H * 0.77)} ${f1(mx(0.68))} ${f1(H * 0.69)}` +
        `Q${f1(mx(0.81))} ${f1(H * 0.76)} ${f1(mx(0.94))} ${f1(H * 0.71)}` +
        `L${f1(W + 40)} ${f1(H * 0.75)} V${H}Z`;

      // Skagit Valley farmland strips (subtle low-contrast agricultural contours)
      const skagitX1 = mx(0.19);
      const skagitX2 = mx(0.41);
      const skagitY = roadBase - 2;
      const skagitFields =
        `<path d="M${f1(skagitX1)} ${f1(skagitY)} Q${f1(lerp(skagitX1, skagitX2, 0.5))} ${f1(skagitY - 12)} ${f1(skagitX2)} ${f1(skagitY)} Z" fill="var(--r-field-a)" opacity="0.65"/>` +
        `<path d="M${f1(lerp(skagitX1, skagitX2, 0.14))} ${f1(skagitY)} Q${f1(lerp(skagitX1, skagitX2, 0.52))} ${f1(skagitY - 8)} ${f1(lerp(skagitX1, skagitX2, 0.88))} ${f1(skagitY)} Z" fill="var(--r-field-b)" opacity="0.72"/>` +
        `<path d="M${f1(lerp(skagitX1, skagitX2, 0.22))} ${f1(skagitY - 3)} Q${f1(lerp(skagitX1, skagitX2, 0.5))} ${f1(skagitY - 6.5)} ${f1(lerp(skagitX1, skagitX2, 0.78))} ${f1(skagitY - 3)}" fill="none" stroke="var(--accent)" stroke-width="0.9" opacity="0.22"/>` +
        `<path d="M${f1(lerp(skagitX1, skagitX2, 0.28))} ${f1(skagitY - 1.5)} Q${f1(lerp(skagitX1, skagitX2, 0.5))} ${f1(skagitY - 4)} ${f1(lerp(skagitX1, skagitX2, 0.72))} ${f1(skagitY - 1.5)}" fill="none" stroke="var(--hot)" stroke-width="0.85" opacity="0.24"/>`;

      // Quiet Skagit red barn silhouette
      const barnX = mx(0.315);
      const barnY = roadBase - 7.5;
      const barnSVG =
        `<g opacity="0.78">` +
        `<path d="M${f1(barnX - 5)} ${f1(barnY)} V${f1(barnY - 5.5)} L${f1(barnX - 3.6)} ${f1(barnY - 8.2)} L${f1(barnX)} ${f1(barnY - 9.6)} L${f1(barnX + 3.6)} ${f1(barnY - 8.2)} L${f1(barnX + 5)} ${f1(barnY - 5.5)} V${f1(barnY)} Z" fill="var(--r-barn)"/>` +
        `<rect x="${f1(barnX + 5.6)}" y="${f1(barnY - 10.5)}" width="2.4" height="10.5" rx="1.2" fill="var(--r-skyline)" opacity="0.7"/>` +
        `</g>`;

      // Distant Seattle skyline (left horizon: Space Needle + 3 quiet towers)
      const seaX = mx(0.035);
      const seaY = roadBase - 9;
      const seattleSVG =
        `<g fill="var(--r-skyline)" opacity="0.52">` +
        `<rect x="${f1(seaX - 11)}" y="${f1(seaY - 14)}" width="4.5" height="14"/>` +
        `<rect x="${f1(seaX - 5)}" y="${f1(seaY - 21)}" width="5.5" height="21"/>` +
        `<rect x="${f1(seaX + 2)}" y="${f1(seaY - 12)}" width="4" height="12"/>` +
        // Space Needle
        `<path d="M${f1(seaX + 10.2)} ${f1(seaY)} L${f1(seaX + 11.2)} ${f1(seaY - 18)} L${f1(seaX + 11.8)} ${f1(seaY - 18)} L${f1(seaX + 12.8)} ${f1(seaY)} Z"/>` +
        `<ellipse cx="${f1(seaX + 11.5)}" cy="${f1(seaY - 19)}" rx="4.2" ry="1.35"/>` +
        `<rect x="${f1(seaX + 11.2)}" y="${f1(seaY - 24)}" width="0.7" height="4.5"/>` +
        `</g>`;

      // Chuckanut Bay & Bellingham waterfront water inlet (t ~ 0.45 .. 0.65)
      const bayX1 = mx(0.455);
      const bayX2 = mx(0.665);
      const bayY = roadBase - 6.5;
      const waterSVG =
        `<g class="r-bay">` +
        `<path d="M${f1(bayX1)} ${f1(bayY + 1)} Q${f1(lerp(bayX1, bayX2, 0.5))} ${f1(bayY - 2.5)} ${f1(bayX2)} ${f1(bayY + 1)} V${f1(roadBase + 2)} H${f1(bayX1)} Z" fill="url(#${uid}-water)"/>` +
        `<g class="r-water-shimmer" stroke="var(--r-water-shimmer)" stroke-linecap="round" opacity="0.35">` +
        `<line x1="${f1(lerp(bayX1, bayX2, 0.16))}" y1="${f1(bayY + 3.5)}" x2="${f1(lerp(bayX1, bayX2, 0.34))}" y2="${f1(bayY + 3.5)}" stroke-width="0.9"/>` +
        `<line x1="${f1(lerp(bayX1, bayX2, 0.44))}" y1="${f1(bayY + 5.2)}" x2="${f1(lerp(bayX1, bayX2, 0.68))}" y2="${f1(bayY + 5.2)}" stroke-width="0.8"/>` +
        `<line x1="${f1(lerp(bayX1, bayX2, 0.28))}" y1="${f1(bayY + 7.2)}" x2="${f1(lerp(bayX1, bayX2, 0.52))}" y2="${f1(bayY + 7.2)}" stroke-width="0.7"/>` +
        `</g></g>`;

      // PNW Evergreen clusters (tapered Douglas firs at varying heights)
      const treeSpecs = [
        [0.085, 16, 6.2], [0.105, 20, 7.4], [0.125, 14, 5.4],
        [0.168, 15, 5.8], [0.185, 18, 6.6],
        [0.415, 17, 6.5], [0.432, 22, 7.8], [0.448, 19, 6.8], [0.464, 15, 5.6],
        [0.642, 16, 6.0], [0.658, 21, 7.4], [0.675, 18, 6.6],
        [0.735, 17, 6.2], [0.752, 14, 5.2],
        [0.862, 16, 6.0], [0.878, 19, 6.8],
      ];
      const treesFarSVG = treeSpecs
        .filter((_, i) => i % 2 === 0)
        .map(([t, h, w]) => `<path d="${coniferPath(mx(t), Y(t) - 2, h * 0.85, w * 0.85)}" fill="var(--r-tree-far)" opacity="0.65"/>`)
        .join('');
      const treesNearSVG = treeSpecs
        .filter((_, i) => i % 2 === 1)
        .map(([t, h, w]) => `<path d="${coniferPath(mx(t), Y(t) + 0.5, h, w)}" fill="var(--r-tree)" opacity="0.82"/>`)
        .join('');

      // ── Route-anchored landmarks (no parallax so rider passes right by them) ──
      // 1. Bellingham waterfront town (t = BELL) with warm amber windows that glow at dusk/night
      const bX = X(BELL);
      const bY = Y(BELL) - 1;
      const bellinghamTown =
        `<g class="r-bellingham-town">` +
        `<g fill="var(--r-town)" opacity="0.86">` +
        `<path d="M${f1(bX - 18)} ${f1(bY)} V${f1(bY - 9)} L${f1(bX - 13.5)} ${f1(bY - 12.5)} L${f1(bX - 9)} ${f1(bY - 9)} V${f1(bY)}Z"/>` +
        `<rect x="${f1(bX - 7.5)}" y="${f1(bY - 14)}" width="9" height="14" rx="0.5"/>` +
        `<path d="M${f1(bX + 3)} ${f1(bY)} V${f1(bY - 10)} L${f1(bX + 7.5)} ${f1(bY - 13.5)} L${f1(bX + 12)} ${f1(bY - 10)} V${f1(bY)}Z"/>` +
        `<rect x="${f1(bX + 13.5)}" y="${f1(bY - 8)}" width="6.5" height="8"/>` +
        `</g>` +
        `<g class="r-town-lights" fill="var(--r-window-glow)" opacity="0">` +
        `<rect x="${f1(bX - 15.6)}" y="${f1(bY - 7.2)}" width="1.8" height="2.2" rx="0.3"/>` +
        `<rect x="${f1(bX - 12.4)}" y="${f1(bY - 7.2)}" width="1.8" height="2.2" rx="0.3"/>` +
        `<rect x="${f1(bX - 5.6)}" y="${f1(bY - 11.4)}" width="2.0" height="2.4" rx="0.3"/>` +
        `<rect x="${f1(bX - 2.0)}" y="${f1(bY - 11.4)}" width="2.0" height="2.4" rx="0.3"/>` +
        `<rect x="${f1(bX - 5.6)}" y="${f1(bY - 7.2)}" width="2.0" height="2.4" rx="0.3"/>` +
        `<rect x="${f1(bX - 2.0)}" y="${f1(bY - 7.2)}" width="2.0" height="2.4" rx="0.3"/>` +
        `<rect x="${f1(bX + 5.2)}" y="${f1(bY - 8.2)}" width="1.9" height="2.3" rx="0.3"/>` +
        `<rect x="${f1(bX + 8.4)}" y="${f1(bY - 8.2)}" width="1.9" height="2.3" rx="0.3"/>` +
        `<rect x="${f1(bX + 15.6)}" y="${f1(bY - 5.8)}" width="1.8" height="2.0" rx="0.3"/>` +
        `</g></g>`;

      // 2. The Peace Arch at US/Canada border (t = BORDER)
      const pX = X(BORDER);
      const pY = Y(BORDER) - 1;
      const peaceArchSVG =
        `<g class="r-peace-arch" transform="translate(${f1(pX)} ${f1(pY)})">` +
        // Subtle uplight halo at dusk/night
        `<ellipse class="r-arch-glow" cx="0" cy="-12" rx="14" ry="11" fill="var(--r-window-glow)" opacity="0"/>` +
        // Stepped plinth
        `<rect x="-10.5" y="-2.2" width="21" height="2.2" fill="var(--r-arch-shade)"/>` +
        // Main arch body with semicircular central opening (evenodd)
        `<path fill-rule="evenodd" d="M-8.8 -2.2 V-21.5 H8.8 V-2.2 Z M-3.6 -2.2 V-11.2 A3.6 3.6 0 0 1 3.6 -11.2 V-2.2 Z" fill="var(--r-arch-stone)" stroke="var(--r-arch-stroke)" stroke-width="0.55"/>` +
        // Classical cornice & pediment attic
        `<rect x="-9.8" y="-23.4" width="19.6" height="2.1" fill="var(--r-arch-stone)" stroke="var(--r-arch-stroke)" stroke-width="0.5"/>` +
        `<rect x="-7.6" y="-25.6" width="15.2" height="2.2" fill="var(--r-arch-stone)" stroke="var(--r-arch-stroke)" stroke-width="0.45"/>` +
        // Subtle inner arch shadow
        `<path d="M-3.6 -11.2 A3.6 3.6 0 0 1 3.6 -11.2" fill="none" stroke="var(--r-arch-shade)" stroke-width="1"/>` +
        // Tiny US (left) and Canada (right) flags flanking the Peace Arch
        `<line x1="-13.5" y1="0" x2="-13.5" y2="-16.5" stroke="var(--r-arch-stroke)" stroke-width="0.7"/>` +
        `<rect x="-13.5" y="-16.5" width="4.4" height="2.7" fill="#3b5b94" opacity="0.88"/>` +
        `<rect x="-11.3" y="-15.3" width="2.2" height="1.5" fill="#b83b3b" opacity="0.88"/>` +
        `<line x1="13.5" y1="0" x2="13.5" y2="-16.5" stroke="var(--r-arch-stroke)" stroke-width="0.7"/>` +
        `<rect x="13.5" y="-16.5" width="4.4" height="2.7" fill="#f3f1ea"/>` +
        `<rect x="13.5" y="-16.5" width="1.1" height="2.7" fill="#c82829"/>` +
        `<rect x="16.8" y="-16.5" width="1.1" height="2.7" fill="#c82829"/>` +
        `<circle cx="15.7" cy="-15.15" r="0.65" fill="#c82829"/>` +
        `</g>`;

      // 3. Vancouver skyline + Lions Gate Bridge (right side, echoing the postage stamp)
      const vX = X(0.955);
      const vY = Y(0.96) - 1;
      const vancouverSVG =
        `<g class="r-vancouver" fill="var(--r-skyline-van)" opacity="0.82">` +
        // Lions Gate Bridge silhouette extending slightly right-back
        `<g stroke="var(--r-skyline-van)" fill="none" opacity="0.68">` +
        `<line x1="${f1(vX + 10)}" y1="${f1(vY)}" x2="${f1(vX + 10)}" y2="${f1(vY - 22)}" stroke-width="1.2"/>` +
        `<line x1="${f1(vX + 28)}" y1="${f1(vY)}" x2="${f1(vX + 28)}" y2="${f1(vY - 20)}" stroke-width="1.1"/>` +
        `<path d="M${f1(vX + 1)} ${f1(vY - 8)} Q${f1(vX + 6)} ${f1(vY - 12)} ${f1(vX + 10)} ${f1(vY - 21)} Q${f1(vX + 19)} ${f1(vY - 9)} ${f1(vX + 28)} ${f1(vY - 19)}" stroke-width="0.75"/>` +
        `<line x1="${f1(vX + 2)}" y1="${f1(vY - 7.5)}" x2="${f1(vX + 34)}" y2="${f1(vY - 7.5)}" stroke-width="0.9"/>` +
        `</g>` +
        // Downtown Coal Harbour towers + Harbour Centre disc
        `<rect x="${f1(vX - 24)}" y="${f1(vY - 18)}" width="5" height="18"/>` +
        `<rect x="${f1(vX - 18)}" y="${f1(vY - 27)}" width="5.5" height="27"/>` +
        `<path d="M${f1(vX - 11.5)} ${f1(vY)} V${f1(vY - 31)} L${f1(vX - 6.5)} ${f1(vY - 28.5)} V${f1(vY)} Z"/>` +
        // Harbour Centre tower with circular lookout top
        `<rect x="${f1(vX - 4.5)}" y="${f1(vY - 24)}" width="4.8" height="24"/>` +
        `<ellipse cx="${f1(vX - 2.1)}" cy="${f1(vY - 25.5)}" rx="4.4" ry="1.5"/>` +
        `<rect x="${f1(vX - 2.4)}" y="${f1(vY - 30.5)}" width="0.65" height="4.5"/>` +
        `<rect x="${f1(vX + 1.5)}" y="${f1(vY - 21)}" width="5" height="21"/>` +
        `<rect x="${f1(vX + 7.5)}" y="${f1(vY - 14)}" width="4.5" height="14"/>` +
        `</g>`;

      // Stars in upper sky (subtle, crisp, appear only at night)
      const starsSVG = Array.from({ length: 24 }, (_, i) => {
        const sx = 12 + hash(i * 3 + 1) * (W - 24);
        const sy = 8 + hash(i * 3 + 2) * (H * 0.44);
        const sr = 0.55 + hash(i * 3 + 3) * 0.85;
        const op = 0.45 + hash(i * 7) * 0.5;
        return `<circle cx="${f1(sx)}" cy="${f1(sy)}" r="${f2(sr)}" fill="#f2f6ff" opacity="${f2(op)}"/>`;
      }).join('');

      // Spokes helper for 11.5px radius wheels (8 fine spokes)
      function spokesPath(cx, cy, r) {
        let d = '';
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 4;
          const dx = Math.cos(a) * r;
          const dy = Math.sin(a) * r;
          d += `M${f2(cx - dx)} ${f2(cy - dy)}L${f2(cx + dx)} ${f2(cy + dy)}`;
        }
        return d;
      }

      // Reusable SVG markup for a simplified companion cyclist (group ride feel)
      function companionMarkup(cls) {
        return `
          <g class="${cls}" opacity="0">
            <ellipse cx="0" cy="0.5" rx="18" ry="1.8" fill="var(--r-shadow)" opacity="0.16"/>
            <g class="c-bike">
              <g class="c-w-rear">
                <circle cx="-15.5" cy="-10.8" r="10.2" fill="none" stroke="var(--r-companion-ink)" stroke-width="1.6"/>
                <path class="c-spokes" d="${spokesPath(-15.5, -10.8, 9.4)}" stroke="var(--r-companion-ink)" stroke-width="0.45" opacity="0.5"/>
              </g>
              <g class="c-w-front">
                <circle cx="16.5" cy="-10.8" r="10.2" fill="none" stroke="var(--r-companion-ink)" stroke-width="1.6"/>
                <path class="c-spokes" d="${spokesPath(16.5, -10.8, 9.4)}" stroke="var(--r-companion-ink)" stroke-width="0.45" opacity="0.5"/>
              </g>
              <path class="c-leg-b" fill="none" stroke="var(--r-companion-ink)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" opacity="0.55"/>
              <path d="M-15.5 -10.8 L-2.5 -9.8 L-7.4 -23.5 L-15.5 -10.8 M-7.4 -23.5 L10.6 -24.5 L11.8 -20 L-2.5 -9.8 M11.8 -20 Q14.2 -15.5 16.5 -10.8 M10.6 -24.5 L14.2 -26.4 L16.8 -26.2 C18.2 -26.1 18.2 -22.8 15.8 -22.2" fill="none" stroke="var(--r-companion-ink)" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>
              <path class="c-torso" d="M-8.5 -28.5 Q-1.5 -36.5 4.8 -39.2" fill="none" stroke="var(--r-companion-jersey)" stroke-width="5.2" stroke-linecap="round"/>
              <path d="M4.8 -38.8 L10.2 -33.2 L16.5 -27.8" fill="none" stroke="var(--r-companion-jersey)" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="9.6" cy="-42.8" r="3.6" fill="var(--r-companion-ink)"/>
              <path d="M5.6 -43.8 Q9.6 -48.0 13.8 -44.2 L14.4 -43.2 Z" fill="var(--r-companion-jersey)"/>
              <path class="c-leg-f" fill="none" stroke="var(--r-companion-ink)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
            </g>
          </g>`;
      }

      // Build complete DOM
      const borderLabel = W < 400 ? 'Border' : 'Peace Arch';
      const bellPct = ((X(BELL) / W) * 100).toFixed(2);
      const borderPct = ((X(BORDER) / W) * 100).toFixed(2);

      host.innerHTML = `
        <${still ? 'div role="img"' : 'button type="button"'} class="ride-btn" aria-label="${still ? DESCRIPTION : 'Play the ride'}"${still ? '' : ` aria-describedby="${uid}-about"`}>
          <span class="ride-frame">
            <svg class="ride-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true">
              <defs>
                <clipPath id="${uid}-clip"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath>
                <linearGradient id="${uid}-sky-day" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--r-sky-day-top)"/>
                  <stop offset="100%" stop-color="var(--r-sky-day-bot)"/>
                </linearGradient>
                <linearGradient id="${uid}-sky-dusk" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--r-sky-dusk-top)"/>
                  <stop offset="55%" stop-color="var(--r-sky-dusk-mid)"/>
                  <stop offset="100%" stop-color="var(--r-sky-dusk-bot)"/>
                </linearGradient>
                <linearGradient id="${uid}-sky-night" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--r-sky-night-top)"/>
                  <stop offset="100%" stop-color="var(--r-sky-night-bot)"/>
                </linearGradient>
                <linearGradient id="${uid}-sky-dawn" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--r-sky-dawn-top)"/>
                  <stop offset="56%" stop-color="var(--r-sky-dawn-mid)"/>
                  <stop offset="100%" stop-color="var(--r-sky-dawn-bot)"/>
                </linearGradient>
                <linearGradient id="${uid}-water" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="var(--r-water-top)"/>
                  <stop offset="100%" stop-color="var(--r-water-bot)"/>
                </linearGradient>
                <linearGradient id="${uid}-beam" x1="0" y1="0.5" x2="1" y2="0.5">
                  <stop offset="0%" stop-color="#fff4c4" stop-opacity="0.55"/>
                  <stop offset="55%" stop-color="#fff0b3" stop-opacity="0.18"/>
                  <stop offset="100%" stop-color="#fff0b3" stop-opacity="0"/>
                </linearGradient>
                <linearGradient id="${uid}-fade-v" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stop-color="#fff" stop-opacity="0"/>
                  <stop offset="0.3" stop-color="#fff" stop-opacity="1"/>
                </linearGradient>
                <linearGradient id="${uid}-fade-h" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stop-color="#fff" stop-opacity="0"/>
                  <stop offset="0.05" stop-color="#fff" stop-opacity="1"/>
                  <stop offset="0.95" stop-color="#fff" stop-opacity="1"/>
                  <stop offset="1" stop-color="#fff" stop-opacity="0"/>
                </linearGradient>
                <mask id="${uid}-fv" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${uid}-fade-v)"/></mask>
                <mask id="${uid}-fh" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#${uid}-fade-h)"/></mask>
                <linearGradient id="${uid}-ground" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0.45" stop-color="var(--r-ground)" stop-opacity="1"/>
                  <stop offset="1" stop-color="var(--r-ground)" stop-opacity="0"/>
                </linearGradient>
                <mask id="${uid}-moon-mask">
                  <rect x="-20" y="-20" width="40" height="40" fill="#fff"/>
                  <circle cx="4.2" cy="-2.2" r="6.4" fill="#000"/>
                </mask>
              </defs>

              <g clip-path="url(#${uid}-clip)">
                <g mask="url(#${uid}-fh)"><g mask="url(#${uid}-fv)">
                <!-- Sky layers crossfaded smoothly by time of day -->
                <rect x="0" y="0" width="${W}" height="${H}" fill="url(#${uid}-sky-day)"/>
                <rect class="r-sky-dusk" x="0" y="0" width="${W}" height="${H}" fill="url(#${uid}-sky-dusk)" opacity="0"/>
                <rect class="r-sky-dawn" x="0" y="0" width="${W}" height="${H}" fill="url(#${uid}-sky-dawn)" opacity="0"/>
                <rect class="r-sky-night" x="0" y="0" width="${W}" height="${H}" fill="url(#${uid}-sky-night)" opacity="0"/>

                </g>
                <!-- Celestial bodies -->
                <g class="r-stars" opacity="0">${starsSVG}</g>
                <g class="r-sun" opacity="0.72">
                  <circle cx="0" cy="0" r="16" fill="#ffd970" opacity="0.25"/>
                  <circle cx="0" cy="0" r="8" fill="#ffe08a"/>
                </g>
                <g class="r-moon" opacity="0">
                  <circle cx="0" cy="0" r="13" fill="#e8e2be" opacity="0.12"/>
                  <circle cx="0" cy="0" r="7.2" fill="#f2e6b6" mask="url(#${uid}-moon-mask)"/>
                </g>

                <!-- Far parallax layer: Cascades, Mount Baker, North Shore -->
                <g class="r-par-far">
                  <path d="${farBackMtn}" fill="var(--r-far-mtn)" opacity="0.65"/>
                  <path d="${mainMtn}" fill="var(--r-baker-lit)"/>
                  <path d="${bakerShade}" fill="var(--r-baker-shade)" opacity="0.72"/>
                  <path d="${bakerSnowLit}" fill="var(--r-snow)"/>
                  <path d="${bakerSnowShade}" fill="var(--r-snow-shade)"/>
                  <path d="${nsSnow}" fill="var(--r-snow)" opacity="0.88"/>
                </g>

                <!-- Mid parallax layer: Seattle silhouette, Skagit Valley, foothills, trees -->
                <g class="r-par-mid">
                  ${seattleSVG}
                  <path d="${midHillBack}" fill="var(--r-mid-hill)" opacity="0.74"/>
                  ${skagitFields}
                  ${barnSVG}
                  ${treesFarSVG}
                </g>

                <!-- Atmospheric twilight glaze over distant/mid landscape so night feels real -->
                <g mask="url(#${uid}-fv)">
                <rect class="r-night-glaze" x="0" y="0" width="${W}" height="${H}" fill="#0a1324" opacity="0"/>

                </g></g>
                <!-- Water & Route-anchored landmarks -->
                ${waterSVG}
                ${treesNearSVG}
                ${bellinghamTown}
                ${peaceArchSVG}
                ${vancouverSVG}

                <!-- Road embankment & paved route -->
                <path d="${groundD}" fill="url(#${uid}-ground)"/>
                <path d="${roadD}" fill="none" stroke="var(--r-ground-edge)" stroke-width="6.5" stroke-linecap="round"/>
                <path d="${roadD}" fill="none" stroke="var(--r-asphalt)" stroke-width="3.6" stroke-linecap="round"/>
                <path class="r-road-dash" d="${roadD}" fill="none" stroke="var(--r-road-dash)" stroke-width="1.2" stroke-dasharray="4 4.5" opacity="0.7"/>
                <path class="r-road-done" d="${roadD}" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round"/>

                <!-- Subtle mile markers on the road at Bellingham & Border -->
                <circle class="r-mark-bell" cx="${f1(X(BELL))}" cy="${f1(Y(BELL))}" r="2.6" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5"/>
                <circle class="r-mark-border" cx="${f1(X(BORDER))}" cy="${f1(Y(BORDER))}" r="2.2" fill="var(--bg)" stroke="var(--muted)" stroke-width="1.3"/>

                <!-- Group-ride companion cyclists -->
                ${companionMarkup('r-comp-ahead')}
                ${companionMarkup('r-comp-draft')}

                <!-- Hero Cyclist: Anatomically sculpted road cyclist with IK legs, ankling & true z-ordering -->
                <g class="r-hero">
                  <g class="r-hero-scale" transform="scale(${f2(riderScale)})">
                    <!-- Soft layered ground contact shadow -->
                    <g class="r-shadow">
                      <ellipse cx="0.5" cy="0.8" rx="23" ry="2.5" fill="var(--r-shadow)" opacity="0.13"/>
                      <ellipse cx="0.5" cy="0.6" rx="16.5" ry="1.4" fill="var(--r-shadow)" opacity="0.22"/>
                    </g>

                    <g class="r-bike-tilt">
                      <!-- Headlight cone (visible during dusk, night, dawn) -->
                      <path class="r-headlight-beam" d="M16 -27 L78 -14 L78 5 L16 -25.2 Z" fill="url(#${uid}-beam)" opacity="0"/>

                      <!-- Rear & front spoked road wheels (R = 11.5) -->
                      <g class="r-wheel-rear">
                        <circle cx="-16.5" cy="-11.5" r="10.7" fill="none" stroke="var(--r-tire)" stroke-width="2.0"/>
                        <circle cx="-16.5" cy="-11.5" r="9.3" fill="none" stroke="var(--r-rim)" stroke-width="0.9"/>
                        <path class="r-spokes" d="${spokesPath(-16.5, -11.5, 9.0)}" stroke="var(--r-spoke)" stroke-width="0.52" opacity="0.65"/>
                        <circle cx="-16.5" cy="-11.5" r="2.3" fill="var(--r-rim)"/>
                        <circle cx="-16.5" cy="-11.5" r="1.1" fill="var(--r-tire)"/>
                      </g>
                      <g class="r-wheel-front">
                        <circle cx="17.5" cy="-11.5" r="10.7" fill="none" stroke="var(--r-tire)" stroke-width="2.0"/>
                        <circle cx="17.5" cy="-11.5" r="9.3" fill="none" stroke="var(--r-rim)" stroke-width="0.9"/>
                        <path class="r-spokes" d="${spokesPath(17.5, -11.5, 9.0)}" stroke="var(--r-spoke)" stroke-width="0.52" opacity="0.65"/>
                        <circle cx="17.5" cy="-11.5" r="1.4" fill="var(--r-rim)"/>
                      </g>

                      <!-- Far leg & far arm (behind bike frame for true 3D depth) -->
                      <path class="r-crank-far" fill="none" stroke="var(--r-spoke)" stroke-width="1.3" stroke-linecap="round"/>
                      <path class="r-calf-far" fill="var(--r-skin-far)"/>
                      <path class="r-shoe-far" fill="var(--r-shoe)" opacity="0.72"/>
                      <path class="r-thigh-far" fill="var(--r-bib-far)"/>
                      <path class="r-arm-far" fill="none" stroke="var(--r-jersey-shade)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" opacity="0.82"/>

                      <!-- Road Bike Frame & Drivetrain -->
                      <g class="r-frame-grp">
                        <!-- Chain -->
                        <line x1="-16.5" y1="-13.6" x2="-2.5" y2="-13.4" stroke="var(--r-spoke)" stroke-width="0.65" opacity="0.75"/>
                        <line x1="-16.5" y1="-9.3" x2="-2.5" y2="-7.0" stroke="var(--r-spoke)" stroke-width="0.65" opacity="0.75"/>
                        <!-- Water bottle tucked on down tube -->
                        <rect x="-1.2" y="-17.8" width="6.2" height="2.6" rx="1.1" transform="rotate(-35 2 -16.5)" fill="var(--r-sock)" stroke="var(--r-rim)" stroke-width="0.45"/>
                        <!-- Rear stays (dropped seatstays + chainstays) -->
                        <line x1="-16.5" y1="-11.5" x2="-2.5" y2="-10.2" stroke="var(--r-frame)" stroke-width="1.45" stroke-linecap="round"/>
                        <line x1="-16.5" y1="-11.5" x2="-7.0" y2="-22.3" stroke="var(--r-frame)" stroke-width="1.15" stroke-linecap="round"/>
                        <!-- Main triangle -->
                        <line x1="-2.5" y1="-10.2" x2="-7.8" y2="-24.6" stroke="var(--r-frame)" stroke-width="1.75" stroke-linecap="round"/>
                        <line x1="-2.5" y1="-10.2" x2="12.2" y2="-20.9" stroke="var(--r-frame)" stroke-width="2.15" stroke-linecap="round"/>
                        <line x1="-7.8" y1="-24.6" x2="11.2" y2="-25.7" stroke="var(--r-frame)" stroke-width="1.65" stroke-linecap="round"/>
                        <line x1="12.2" y1="-20.9" x2="11.2" y2="-25.7" stroke="var(--r-frame)" stroke-width="2.15" stroke-linecap="round"/>
                        <!-- Curved carbon fork -->
                        <path d="M12.2 -20.9 Q14.9 -16.2 17.5 -11.5" fill="none" stroke="var(--r-frame)" stroke-width="1.75" stroke-linecap="round"/>
                        <!-- Seatpost & racing saddle -->
                        <line x1="-7.8" y1="-24.6" x2="-9.4" y2="-28.8" stroke="var(--r-tire)" stroke-width="1.4" stroke-linecap="round"/>
                        <path d="M-13.6 -29.0 Q-9.2 -28.3 -4.6 -29.1 Q-8.8 -30.2 -13.6 -29.0 Z" fill="var(--r-tire)"/>
                        <!-- Stem, drop bars & ergonomic brake hoods -->
                        <path d="M11.2 -25.7 L15.0 -27.7 L17.6 -27.6 C19.9 -27.5 20.1 -23.1 17.2 -22.5 L14.4 -22.5" fill="none" stroke="var(--r-tire)" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M17.3 -27.7 L18.5 -29.7 L19.5 -29.2 L18.4 -27.2 Z" fill="var(--r-tire)"/>
                        <!-- Chainring -->
                        <circle cx="-2.5" cy="-10.2" r="3.3" fill="none" stroke="var(--r-tire)" stroke-width="1.05"/>
                        <circle cx="-2.5" cy="-10.2" r="1.3" fill="var(--r-rim)"/>
                        <!-- Subtle headlight & red taillight -->
                        <circle class="r-headlight-dot" cx="16.2" cy="-26.3" r="1.2" fill="#fff5cc" opacity="0"/>
                        <circle class="r-taillight-dot" cx="-12.5" cy="-27.8" r="1.2" fill="#ef4444" opacity="0"/>
                      </g>

                      <!-- Sculpted Cyclist Torso (arched athletic jersey + bib hip) -->
                      <path class="r-torso" fill="var(--r-jersey)"/>
                      <path class="r-torso-stripe" fill="none" stroke="#ffffff" stroke-width="1.0" stroke-linecap="round" opacity="0.32"/>

                      <!-- Head, face profile, sunglasses & aero road helmet -->
                      <g class="r-head-grp">
                        <path class="r-neck" d="M-2.8 2.6 L0.2 0.2" stroke="var(--r-skin)" stroke-width="2.8" stroke-linecap="round"/>
                        <circle cx="0.6" cy="-0.4" r="3.7" fill="var(--r-skin)"/>
                        <!-- Subtle jaw/nose facing forward -->
                        <path d="M3.2 -1.2 L4.4 0.1 L3.3 1.4 Z" fill="var(--r-skin)"/>
                        <!-- Cycling sunglasses -->
                        <path d="M1.4 -1.6 L4.2 -1.3 L3.9 -0.1 L1.6 -0.3 Z" fill="var(--r-helmet-visor)"/>
                        <!-- Aero road cycling helmet -->
                        <path d="M-4.2 -1.4 Q-3.2 -5.5 1.0 -5.2 Q4.4 -4.9 4.9 -2.1 L3.8 -1.8 Q0.5 -2.6 -4.2 -1.4 Z" fill="var(--r-helmet)"/>
                        <path d="M-2.2 -3.6 Q0.8 -4.4 3.2 -3.1" fill="none" stroke="#ffffff" stroke-width="0.65" opacity="0.45" stroke-linecap="round"/>
                      </g>

                      <!-- Near leg (in front of bike frame: sculpted bib thigh, calf, sock, cleated shoe, crank) -->
                      <path class="r-calf-near" fill="var(--r-skin)"/>
                      <path class="r-sock-near" fill="var(--r-sock)"/>
                      <path class="r-shoe-near" fill="var(--r-shoe)"/>
                      <path class="r-thigh-near" fill="var(--r-bib)"/>
                      <path class="r-crank-near" fill="none" stroke="var(--r-rim)" stroke-width="1.45" stroke-linecap="round"/>
                      <circle class="r-pedal-near" r="1.0" fill="var(--r-tire)"/>

                      <!-- Near arm (upper sleeve + forearm + gloved hand on brake hoods / victory salute) -->
                      <path class="r-uarm-near" fill="var(--r-jersey)"/>
                      <path class="r-farm-near" fill="var(--r-skin)"/>
                      <circle class="r-hand-near" r="1.45" fill="var(--r-bib)"/>
                    </g>
                  </g>
                </g>

                <text class="r-miles" text-anchor="middle">0 mi</text>
              </g>
            </svg>
          </span>

          <span class="ride-axis" aria-hidden="true">
            <span class="ride-axis-end is-start">SEA</span>
            <span class="ride-axis-stop r-stop-bell" style="left:${bellPct}%">Bellingham</span>
            <span class="ride-axis-end is-finish">YVR</span>
          </span>
        </${still ? 'div' : 'button'}>
        ${still ? '' : `<p class="ride-about" id="${uid}-about">${DESCRIPTION}</p>`}`;

      const svg = host.querySelector('.ride-svg');
      const donePath = svg.querySelector('.r-road-done');
      const roadLen = donePath.getTotalLength();
      donePath.style.strokeDasharray = `${roadLen} ${roadLen}`;

      // Cache DOM handles for zero-query 60fps updates
      scene = {
        W, H, x0, x1, span, X, Y, slopeAt, roadLen, riderScale, compact,
        leg1, leg2, sampleLeg,
        svg,
        btn: host.querySelector('.ride-btn'),
        donePath,
        miles: svg.querySelector('.r-miles'),
        stopBell: host.querySelector('.r-stop-bell'),
        stopBorder: document.createElement('span'),
        skyDusk: svg.querySelector('.r-sky-dusk'),
        skyDawn: svg.querySelector('.r-sky-dawn'),
        skyNight: svg.querySelector('.r-sky-night'),
        nightGlaze: svg.querySelector('.r-night-glaze'),
        stars: svg.querySelector('.r-stars'),
        sun: svg.querySelector('.r-sun'),
        moon: svg.querySelector('.r-moon'),
        parFar: svg.querySelector('.r-par-far'),
        parMid: svg.querySelector('.r-par-mid'),
        townLights: svg.querySelector('.r-town-lights'),
        archGlow: svg.querySelector('.r-arch-glow'),
        markBell: svg.querySelector('.r-mark-bell'),
        markBorder: svg.querySelector('.r-mark-border'),
        hero: svg.querySelector('.r-hero'),
        bikeTilt: svg.querySelector('.r-bike-tilt'),
        shadow: svg.querySelector('.r-shadow'),
        headlightBeam: svg.querySelector('.r-headlight-beam'),
        headlightDot: svg.querySelector('.r-headlight-dot'),
        taillightDot: svg.querySelector('.r-taillight-dot'),
        spokesR: svg.querySelector('.r-wheel-rear .r-spokes'),
        spokesF: svg.querySelector('.r-wheel-front .r-spokes'),
        thighF: svg.querySelector('.r-thigh-near'),
        calfF: svg.querySelector('.r-calf-near'),
        sockF: svg.querySelector('.r-sock-near'),
        shoeF: svg.querySelector('.r-shoe-near'),
        crankF: svg.querySelector('.r-crank-near'),
        pedalF: svg.querySelector('.r-pedal-near'),
        thighB: svg.querySelector('.r-thigh-far'),
        calfB: svg.querySelector('.r-calf-far'),
        shoeB: svg.querySelector('.r-shoe-far'),
        crankB: svg.querySelector('.r-crank-far'),
        torso: svg.querySelector('.r-torso'),
        torsoStripe: svg.querySelector('.r-torso-stripe'),
        headGrp: svg.querySelector('.r-head-grp'),
        uarmF: svg.querySelector('.r-uarm-near'),
        farmF: svg.querySelector('.r-farm-near'),
        handF: svg.querySelector('.r-hand-near'),
        armB: svg.querySelector('.r-arm-far'),
        compAhead: getCompanionRefs(svg.querySelector('.r-comp-ahead')),
        compDraft: getCompanionRefs(svg.querySelector('.r-comp-draft')),
      };

      if (!still) scene.btn.addEventListener('click', toggle);
    }

    function getCompanionRefs(g) {
      return {
        g,
        bike: g.querySelector('.c-bike'),
        spokesR: g.querySelector('.c-w-rear .c-spokes'),
        spokesF: g.querySelector('.c-w-front .c-spokes'),
        legF: g.querySelector('.c-leg-f'),
        legB: g.querySelector('.c-leg-b'),
      };
    }

    // Pose a simplified companion cyclist at progress sComp
    function poseCompanion(comp, sComp, scale, maxOpacity, crankOffset, crankNow) {
      if (sComp <= 0.015 || sComp >= 0.995) {
        comp.g.setAttribute('opacity', '0');
        return;
      }
      const fadeIn = smoothstep(0.015, 0.06, sComp);
      const fadeOut = smoothstep(0.995, 0.94, sComp);
      const op = maxOpacity * fadeIn * fadeOut;
      comp.g.setAttribute('opacity', f2(op));

      const px = scene.X(sComp);
      const py = scene.Y(sComp);
      const tilt = Math.atan(-scene.slopeAt(sComp)) * (180 / Math.PI);
      comp.g.setAttribute('transform', `translate(${f1(px)} ${f1(py)}) scale(${f2(scale)})`);
      comp.bike.setAttribute('transform', `rotate(${f1(tilt)})`);

      const dist = sComp * TOTAL_MILES;
      const ang = (crankNow == null ? dist * 2.2 : crankNow) + crankOffset;
      const wDeg = (ang * 2.7 * 180 / Math.PI) % 360;
      comp.spokesR.setAttribute('transform', `rotate(${f1(wDeg)} -15.5 -10.8)`);
      comp.spokesF.setAttribute('transform', `rotate(${f1(wDeg)} 16.5 -10.8)`);

      const hip = [-8.5, -28.5];
      const BB = [-2.5, -9.8];
      const CR = 5.0;
      const drawLeg = (el, a) => {
        const f = [BB[0] + CR * Math.cos(a), BB[1] + CR * Math.sin(a)];
        const k = solveIK(hip, f, 13.6, 13.0, -1);
        el.setAttribute('d', `M${f1(hip[0])} ${f1(hip[1])}L${f1(k[0])} ${f1(k[1])}L${f1(f[0])} ${f1(f[1])}l2.6 0.4`);
      };
      drawLeg(comp.legF, ang);
      drawLeg(comp.legB, ang + Math.PI);
    }

    // Pose the hero cyclist with full biomechanical kinematics
    function poseHero(s, opts) {
      const {
        crankAng = s * TOTAL_MILES * 2.15,
        wheelDeg = (s * TOTAL_MILES * 54) % 360,
        coast = 0,
        rest = 0,       // 0..1 relaxed upright overnight rest pose in Bellingham
        celebrate = 0,  // 0..1 understated arrival salute in Vancouver
      } = opts;

      const k = scene.riderScale;
      const yAt = (x) => scene.Y(clamp((x - scene.x0) / scene.span, 0, 1));
      const cx = scene.X(s);
      const xr = cx - 16.5 * k, xf = cx + 17.5 * k;
      const yr = yAt(xr), yf = yAt(xf);
      const tilt = Math.atan2(yf - yr, xf - xr) * (180 / Math.PI);
      const px = cx, py = (yr + yf) / 2;
      const slp = scene.slopeAt(s);

      scene.hero.setAttribute('transform', `translate(${f1(px)} ${f1(py)})`);
      scene.bikeTilt.setAttribute('transform', `rotate(${f1(tilt)})`);

      // Subtle shadow stretch with bike tilt
      scene.shadow.setAttribute('transform', `rotate(${f1(tilt * 0.85)})`);

      // Spin wheels cleanly around their exact axle centers
      const blur = (1 - rest) * (1 - celebrate);
      scene.spokesR.setAttribute('opacity', f2(0.65 - 0.4 * blur));
      scene.spokesF.setAttribute('opacity', f2(0.65 - 0.4 * blur));
      scene.spokesR.setAttribute('transform', `rotate(${f1(wheelDeg)} -16.5 -11.5)`);
      scene.spokesF.setAttribute('transform', `rotate(${f1(wheelDeg)} 17.5 -11.5)`);

      // Hip & shoulder kinematics: subtle hip rock & climb effort, steady head
      const climbEffort = clamp(slp * 5, 0, 1) * (1 - rest) * (1 - celebrate);
      const pedalActive = (1 - rest) * (1 - coast) * (1 - celebrate);
      const hipBobY = (0.42 + 0.35 * climbEffort) * Math.sin(2 * crankAng) * pedalActive;
      const hipShiftX = 0.25 * Math.cos(crankAng) * pedalActive;

      // Stopped for the night, the rider slides forward off the saddle with a foot on the road
      const footDown = rest;
      const hip = [lerp(-9.1 + hipShiftX, -4.6, footDown), lerp(-30.2 + hipBobY, -27.4, footDown)];

      // Torso angle: athletic road tuck while riding, slight aero tuck on fast descents,
      // relaxed upright posture when resting overnight or celebrating arrival
      const upright = Math.max(rest * 0.72, celebrate * 0.58);
      const aeroTuck = coast * 1.6;
      const shBaseX = lerp(5.4, 0.2, upright) + climbEffort * 0.9;
      const shBaseY = lerp(-40.8, -46.8, upright) + aeroTuck;
      const shBobY = (0.48 + 0.4 * climbEffort) * Math.sin(2 * crankAng + 0.45) * pedalActive;
      const shoulder = [shBaseX, shBaseY + shBobY];

      // Sculpted jersey torso path (curved athletic spine from hip to shoulder)
      const backMidX = (hip[0] + shoulder[0]) * 0.5 - (2.4 - upright * 1.1);
      const backMidY = (hip[1] + shoulder[1]) * 0.5 - (3.0 - upright * 0.8);
      const chestMidX = (hip[0] + shoulder[0]) * 0.5 + (2.3 - upright * 0.6);
      const chestMidY = (hip[1] + shoulder[1]) * 0.5 + (2.2 - upright * 0.5);

      const torsoD =
        `M${f2(hip[0] - 2.4)} ${f2(hip[1] + 0.6)}` +
        `Q${f2(backMidX - 1.5)} ${f2(backMidY - 1.2)} ${f2(shoulder[0] - 1.5)} ${f2(shoulder[1] - 2.3)}` +
        `Q${f2(shoulder[0] + 2.4)} ${f2(shoulder[1] - 1.6)} ${f2(shoulder[0] + 2.5)} ${f2(shoulder[1] + 1.8)}` +
        `Q${f2(chestMidX)} ${f2(chestMidY)} ${f2(hip[0] + 2.2)} ${f2(hip[1] + 1.8)}` +
        `Q${f2(hip[0] - 0.5)} ${f2(hip[1] + 2.8)} ${f2(hip[0] - 2.4)} ${f2(hip[1] + 0.6)}Z`;
      scene.torso.setAttribute('d', torsoD);

      // Subtle jersey side-stripe accent
      scene.torsoStripe.setAttribute(
        'd',
        `M${f2(hip[0] + 0.3)} ${f2(hip[1] + 0.2)} Q${f2(lerp(backMidX, chestMidX, 0.55))} ${f2(lerp(backMidY, chestMidY, 0.55))} ${f2(shoulder[0] + 0.4)} ${f2(shoulder[1] - 0.1)}`
      );

      // Head stays level & steady looking ahead (compensates for bike tilt!)
      const headX = shoulder[0] + lerp(4.8, 2.2, upright);
      const headY = shoulder[1] - lerp(3.8, 5.2, upright) - shBobY * 0.55;
      const headCounterTilt = -tilt * 0.72 + rest * 8 - celebrate * 6;
      scene.headGrp.setAttribute(
        'transform',
        `translate(${f2(headX)} ${f2(headY)}) rotate(${f1(headCounterTilt)})`
      );

      // Legs: 2-bone IK + natural cycling ankling
      const BB = [-2.5, -10.2];
      const CR = 5.4;
      const TH = 14.4;
      const SH = 13.8;

      // When resting or arriving, smoothly level cranks at 3/9 o'clock (0 and PI)
      const effectiveAng = rest > 0.01
        ? lerp(crankAng, Math.round(crankAng / (2 * Math.PI)) * 2 * Math.PI + 0.18, rest)
        : crankAng;

      function updateLeg(ang, isNear) {
        const px = BB[0] + CR * Math.cos(ang);
        const py = BB[1] + CR * Math.sin(ang);
        const down = isNear ? footDown : 0;
        const fx = lerp(px, 3.2, down);
        const fy = lerp(py, -1.6, down);

        // Natural cycling ankling: subtle heel drop at top, gentle toe-down through power stroke
        const ankleAng = (0.14 + 0.24 * Math.sin(ang - 0.55)) * (1 - rest * 0.7) * (1 - down);

        // Ankle slightly above/behind pedal spindle so shoe clears nicely
        const ankle = [
          fx - Math.cos(ankleAng) * 1.1 - Math.sin(ankleAng) * 1.4,
          fy - Math.sin(ankleAng) * 1.1 + Math.cos(ankleAng) * 1.4 - 2.2,
        ];
        const kneeAdjusted = solveIK(hip, ankle, TH, SH - 1.4, -1);

        if (isNear) {
          scene.thighF.setAttribute('d', limbPath(hip, kneeAdjusted, 2.55, 1.72));
          scene.calfF.setAttribute('d', limbPath(kneeAdjusted, ankle, 1.62, 1.02));
          // White cycling sock over lower 36% of shin
          const sockTop = [
            lerp(kneeAdjusted[0], ankle[0], 0.64),
            lerp(kneeAdjusted[1], ankle[1], 0.64),
          ];
          scene.sockF.setAttribute('d', limbPath(sockTop, ankle, 1.24, 1.05));
          scene.shoeF.setAttribute('d', shoePath(fx, fy, ankleAng));
          scene.crankF.setAttribute('d', `M${f2(BB[0])} ${f2(BB[1])}L${f2(px)} ${f2(py)}`);
          scene.pedalF.setAttribute('cx', f2(px));
          scene.pedalF.setAttribute('cy', f2(py));
        } else {
          scene.thighB.setAttribute('d', limbPath(hip, kneeAdjusted, 2.35, 1.6));
          scene.calfB.setAttribute('d', limbPath(kneeAdjusted, ankle, 1.48, 0.95));
          scene.shoeB.setAttribute('d', shoePath(fx, fy, ankleAng));
          scene.crankB.setAttribute('d', `M${f2(BB[0])} ${f2(BB[1])}L${f2(px)} ${f2(py)}`);
        }
      }

      updateLeg(effectiveAng, true);
      updateLeg(effectiveAng + Math.PI, false);

      // Arms: hands gripping brake hoods at (18.0, -29.2), flexing naturally at elbow
      const hoodPos = [18.0, -29.2];
      // Far arm always stays on the far brake hood (slightly offset back)
      const shFar = [shoulder[0] + 1.0, shoulder[1] - 0.3];
      const hoodFar = [17.4, -29.4];
      const elbFar = solveIK(shFar, hoodFar, 9.8, 9.6, 1);
      scene.armB.setAttribute(
        'd',
        `M${f2(shFar[0])} ${f2(shFar[1])}L${f2(elbFar[0])} ${f2(elbFar[1])}L${f2(hoodFar[0])} ${f2(hoodFar[1])}`
      );

      // Near arm: on brake hood during ride, relaxed near tops at night rest,
      // graceful one-arm salute on arrival in Vancouver
      let handTarget = hoodPos;
      let armBend = 1;
      if (celebrate > 0.01) {
        handTarget = [
          lerp(hoodPos[0], shoulder[0] + 9.5, celebrate),
          lerp(hoodPos[1], shoulder[1] - 13.5, celebrate),
        ];
        armBend = celebrate > 0.4 ? -0.8 : 1;
      } else if (rest > 0.01) {
        handTarget = [
          lerp(hoodPos[0], 14.8, rest),
          lerp(hoodPos[1], -28.0, rest),
        ];
      }
      const elbNear = solveIK(shoulder, handTarget, 9.8, 9.6, armBend);
      scene.uarmF.setAttribute('d', limbPath(shoulder, elbNear, 1.65, 1.28));
      scene.farmF.setAttribute('d', limbPath(elbNear, handTarget, 1.22, 0.95));
      scene.handF.setAttribute('cx', f2(handTarget[0]));
      scene.handF.setAttribute('cy', f2(handTarget[1]));
    }

    // Apply atmospheric lighting (sky gradients, sun/moon arcs, stars, lights, parallax)
    function applyAtmosphere(s, env) {
      const {
        dusk = 0,
        night = 0,
        dawn = 0,
        moonArc = 0.5,
        sunArc = 0.35,
        headlight = 0,
      } = env;

      scene.skyDusk.setAttribute('opacity', f2(dusk));
      scene.skyDawn.setAttribute('opacity', f2(dawn));
      scene.skyNight.setAttribute('opacity', f2(night));
      scene.nightGlaze.setAttribute('opacity', f2((night * 0.56 + dusk * 0.16 + dawn * 0.12) * (document.documentElement.dataset.theme === 'light' ? 0.5 : 1)));
      scene.stars.setAttribute('opacity', f2(smoothstep(0.32, 0.85, night)));

      // Sun arc across sky during daytime
      const sunVis = clamp(1 - night * 1.4 - dusk * 0.35, 0, 1);
      const sunX = lerp(scene.W * 0.14, scene.W * 0.86, sunArc);
      const sunY = scene.H * 0.1 + Math.pow((sunArc - 0.5) * 2, 2) * scene.H * 0.2;
      scene.sun.setAttribute('transform', `translate(${f1(sunX)} ${f1(sunY)})`);
      scene.sun.setAttribute('opacity', f2(sunVis));

      // Crescent moon rises softly over Bellingham & Mount Baker at night
      const moonVis = smoothstep(0.22, 0.72, night);
      const moonX = lerp(scene.X(BELL) - 24, scene.X(BELL) + 26, moonArc);
      const moonY = scene.H * 0.17 + Math.pow((moonArc - 0.5) * 2, 2) * 14;
      scene.moon.setAttribute('transform', `translate(${f1(moonX)} ${f1(moonY)})`);
      scene.moon.setAttribute('opacity', f2(moonVis * 0.96));

      // Bellingham harbor town windows & Peace Arch subtle architectural uplight
      const lightsOn = clamp(night * 1.15 + dusk * 0.55 + dawn * 0.35, 0, 1);
      scene.townLights.setAttribute('opacity', f2(lightsOn * 0.92));
      scene.archGlow.setAttribute('opacity', f2(lightsOn * 0.2));

      // Bike headlight & taillight
      scene.headlightBeam.setAttribute('opacity', f2(headlight * 0.85));
      scene.headlightDot.setAttribute('opacity', f2(clamp(headlight * 1.4, 0, 1)));
      scene.taillightDot.setAttribute('opacity', f2(clamp(headlight * 1.4, 0, 1)));

      // Gentle depth parallax shift on background mountain & foothill layers
      const pan = (s - 0.5) * 26;
      scene.parFar.setAttribute('transform', `translate(${f2(-pan * 0.4)} 0)`);
      scene.parMid.setAttribute('transform', `translate(${f2(-pan * 1.9)} 0)`);

      // Route progress trace & stop markers
      scene.donePath.style.strokeDashoffset = String(scene.roadLen * (1 - s));
      scene.stopBell.classList.toggle('is-reached', s >= BELL - 0.005);
      scene.stopBorder.classList.toggle('is-reached', s >= BORDER - 0.005);
      scene.markBell.setAttribute('fill', s >= BELL - 0.005 ? 'var(--accent)' : 'var(--bg)');
      scene.markBorder.setAttribute('stroke', s >= BORDER - 0.005 ? 'var(--accent)' : 'var(--muted)');
      scene.markBorder.setAttribute('fill', s >= BORDER - 0.005 ? 'var(--accent)' : 'var(--bg)');

      // HUD readout & dark-sky contrast class
      scene.miles.textContent = `${Math.round(s * TOTAL_MILES)} mi`;
      scene.miles.setAttribute('x', f1(scene.X(s)));
      scene.miles.setAttribute('y', f1(scene.Y(s) - 70 * scene.riderScale));
      host.classList.toggle('is-dark-sky', night > 0.36 || dusk > 0.58);
    }

    // Evaluate full timeline at elapsed ms (0 .. T_END)
    const RPS = 1.42; // about 85 rpm
    function renderAtTime(ms) {
      const t = clamp(ms, 0, T_END);
      const ridingMs = t < T_D1 ? t : t < T_D1 + T_NIGHT ? T_D1 : t - T_NIGHT;
      const timeCrank = (ridingMs / 1000) * RPS * 2 * Math.PI;
      let s, crankAng, wheelDeg, coast = 0, rest = 0, celebrate = 0;
      let dusk = 0, night = 0, dawn = 0, headlight = 0;
      let sunArc = 0.25, moonArc = 0.5;

      if (t < T_D1) {
        const u = t / T_D1;
        const sample = scene.sampleLeg(scene.leg1, u);
        s = sample.s;
        crankAng = timeCrank;
        wheelDeg = timeCrank * 2.7 * 180 / Math.PI;
        coast = sample.coast;
        sunArc = lerp(0.14, 0.88, u);
        dusk = smoothstep(0.68, 0.94, u);
        night = smoothstep(0.90, 1.0, u) * 0.42;
        headlight = smoothstep(0.74, 0.96, u) * 0.95;
        rest = smoothstep(0.95, 1.0, u) * 0.45;
      } else if (t < T_D1 + T_NIGHT) {
        const u = (t - T_D1) / T_NIGHT;
        s = BELL;
        crankAng = timeCrank;
        wheelDeg = timeCrank * 2.7 * 180 / Math.PI;
        moonArc = lerp(0.15, 0.85, u);
        dusk = 1 - smoothstep(0.0, 0.24, u);
        dawn = smoothstep(0.76, 1.0, u) * 0.88;
        night = lerp(0.42, 1, smoothstep(0.0, 0.22, u)) * (1 - smoothstep(0.74, 0.98, u));
        // Settle into rest, then lean back onto hoods as dawn breaks
        rest = smoothstep(0.0, 0.18, u) * (1 - smoothstep(0.82, 1.0, u));
        // Headlight dims while parked overnight, flickers back on at dawn departure
        headlight = (1 - smoothstep(0.0, 0.20, u)) * 0.65 + smoothstep(0.84, 1.0, u) * 0.72;
      } else {
        const u = (t - T_D1 - T_NIGHT) / T_D2;
        const sample = scene.sampleLeg(scene.leg2, u);
        s = sample.s;
        crankAng = timeCrank;
        wheelDeg = timeCrank * 2.7 * 180 / Math.PI;
        coast = sample.coast;
        sunArc = lerp(0.10, 0.66, u);
        dawn = (1 - smoothstep(0.0, 0.34, u)) * 0.88;
        headlight = (1 - smoothstep(0.0, 0.24, u)) * 0.72;
        coast = Math.max(coast, smoothstep(0.86, 0.93, u));
        celebrate = smoothstep(0.93, 1.0, u);
      }

      state.s = s;
      applyAtmosphere(s, { dusk, night, dawn, moonArc, sunArc, headlight });
      poseHero(s, { crankAng, wheelDeg, coast, rest, celebrate });

      // Companion cyclists (drafting & distant pack ahead)
      const gap = (64 * scene.riderScale) / scene.span;
      const pedal = (1 - coast);
      // The others turn in for the night too, and roll out again at dawn
      const awake = 1 - smoothstep(0.15, 0.55, night);
      poseCompanion(scene.compDraft, s - gap, scene.riderScale * 0.9, awake, 1.7, timeCrank * 0.96 * pedal);
      if (!scene.compact) {
        poseCompanion(scene.compAhead, s - 2 * gap, scene.riderScale * 0.82, awake, 3.9, timeCrank * 1.04 * pedal);
      } else {
        scene.compAhead.g.setAttribute('opacity', '0');
      }
    }

    // Deterministic static placement helper (used by reduced motion & screenshot harness)
    function place(s, opts = {}) {
      cancelAnimationFrame(state.raf);
      state.running = false;
      state.s = clamp(s, 0, 1);

      // Default atmosphere inferred cleanly from progress s if opts not specified
      const isNight = Boolean(opts.night);
      const isArrival = opts.celebrate != null ? Boolean(opts.celebrate) : state.s >= 0.99;
      const nightVal = isNight ? 1 : (opts.nightVal || 0);
      const duskVal = opts.dusk != null ? opts.dusk : 0;
      const dawnVal = opts.dawn != null ? opts.dawn : 0;
      const restVal = opts.rest != null ? opts.rest : isNight ? 1 : 0;
      const celebrateVal = opts.celebrate != null ? Number(opts.celebrate) : isArrival ? 1 : 0;
      const headlightVal = opts.headlight != null ? opts.headlight : isNight ? 0.35 : 0;

      applyAtmosphere(state.s, {
        dusk: duskVal,
        night: nightVal,
        dawn: dawnVal,
        moonArc: opts.moonArc != null ? opts.moonArc : 0.48,
        sunArc: opts.sunArc != null ? opts.sunArc : state.s < BELL ? 0.34 : 0.62,
        headlight: headlightVal,
      });

      poseHero(state.s, {
        crankAng: opts.crankAng != null ? opts.crankAng : state.s * TOTAL_MILES * 2.15 + 0.4,
        wheelDeg: opts.wheelDeg != null ? opts.wheelDeg : (state.s * TOTAL_MILES * 54) % 360,
        coast: opts.coast || 0,
        rest: restVal,
        celebrate: celebrateVal,
      });

      const gap = (64 * scene.riderScale) / scene.span;
      const awake = isNight ? 0 : 1;
      poseCompanion(scene.compDraft, state.s - gap, scene.riderScale * 0.9, awake, 1.7, 0.9);
      if (!scene.compact) {
        poseCompanion(scene.compAhead, state.s - 2 * gap, scene.riderScale * 0.82, awake, 3.9, 2.2);
      } else {
        scene.compAhead.g.setAttribute('opacity', '0');
      }

      host.classList.toggle('is-done', state.s >= 0.99);
    }

    // Single rAF loop, pauses cleanly when offscreen
    function tick(now) {
      if (state.destroyed || !state.running) return;
      if (!state.visible) {
        state.pausedAt = now - state.t0;
        state.raf = 0;
        return;
      }
      const ms = now - state.t0;
      renderAtTime(ms);
      if (ms < T_END) {
        state.raf = requestAnimationFrame(tick);
      } else {
        state.running = false;
        state.raf = 0;
        host.classList.add('is-done');
        label('Ride again');
      }
    }

    // The scene is a button: pause, play, and once it is over, ride again
    const label = (text) => { if (!still) scene.btn.setAttribute('aria-label', text); };
    function toggle() {
      if (state.running && !state.held) {
        state.held = performance.now() - state.t0;
        state.running = false;
        cancelAnimationFrame(state.raf);
        state.raf = 0;
        label('Play the ride');
      } else if (state.held != null) {
        state.t0 = performance.now() - state.held;
        state.held = null;
        state.running = true;
        state.raf = requestAnimationFrame(tick);
        label('Pause the ride');
      } else {
        state.hasAutoPlayed = true;
        ride();
      }
    }

    function ride() {
      if (state.destroyed) return;
      if (still) return;
      cancelAnimationFrame(state.raf);
      host.classList.remove('is-done');
      state.running = true;
      state.held = null;
      state.pausedAt = null;
      state.t0 = performance.now();
      state.raf = requestAnimationFrame(tick);
      label('Pause the ride');
    }

    // First picture: the start line, or the finish when motion is reduced
    buildScene();
    if (still) {
      place(1, { celebrate: 0.7 });
    } else {
      place(0);
    }

    // Pause rAF when scrolled offscreen; auto-play once on first scroll into view
    let io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry) return;
          state.visible = entry.isIntersecting;
          if (state.visible) {
            if (state.running && state.pausedAt != null && !state.raf) {
              state.t0 = performance.now() - state.pausedAt;
              state.pausedAt = null;
              state.raf = requestAnimationFrame(tick);
            } else if (!state.hasAutoPlayed && !state.running && !(reduced && reduced.matches)) {
              state.hasAutoPlayed = true;
              ride();
            }
          }
        },
        { threshold: 0.35 }
      );
      io.observe(host);
    }

    // Responsive rebuild on container width change
    let ro = null;
    if ('ResizeObserver' in window) {
      ro = new ResizeObserver(() => {
        const w = Math.round(host.clientWidth || 0);
        if (w >= 200 && Math.abs(w - state.W) > 2) {
          const wasRunning = state.running;
          const elapsed = wasRunning ? performance.now() - state.t0 : 0;
          const savedS = state.s;
          buildScene();
          if (wasRunning) {
            state.t0 = performance.now() - elapsed;
            renderAtTime(elapsed);
          } else {
            place(savedS);
          }
        }
      });
      ro.observe(host);
    }

    function destroy() {
      state.destroyed = true;
      cancelAnimationFrame(state.raf);
      if (io) io.disconnect();
      if (ro) ro.disconnect();
    }

    return { ride, place, renderAtTime, destroy, DURATION: T_END, BELL, BORDER };
}
