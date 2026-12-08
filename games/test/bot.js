// The playtest bot, run inside the game page: leaps only when the aim ray hits the next
// planet clear of spikes. Shared by play.mjs and capture.mjs.
(() => {
    window.__bot = { presses: 0, lands: [] };
    function tick() {
      if (state === "play" && player.on) {
        const p = player.on, a = p.rot + player.ang, dx = Math.cos(a), dy = Math.sin(a);
        const t = planets.find(q => q.i === p.i + 1);
        if (t) {
          // ray from player against target circle, using its position a little ahead for drifting planets
          const fx = player.x - t.x, fy = player.y - t.y, b = fx * dx + fy * dy, c = fx * fx + fy * fy - (t.R + 9) ** 2, disc = b * b - c;
          if (disc > 0 && -b - Math.sqrt(disc) > 0) {
            const s = -b - Math.sqrt(disc), time = s / 520, hx = player.x + dx * s, hy = player.y + dy * s;
            const local = Math.atan2(hy - t.y, hx - t.x) - (t.rot + t.spin * time);
            const safe = t.spikes.every(sp => Math.abs(Math.atan2(Math.sin(local - sp.a), Math.cos(local - sp.a))) > sp.w / 2 + 0.35);
            if (safe && !t.drift) { press(); window.__bot.presses++; }
            else if (safe && t.drift && Math.abs(Math.cos(time * t.drift.sp)) > 0) { press(); window.__bot.presses++; }
          }
        }
      }
      requestAnimationFrame(tick);
    }
    tick();
})();
