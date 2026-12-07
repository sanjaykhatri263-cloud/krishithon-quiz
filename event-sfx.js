/* KRISHITHON 2026 — isolated event atmosphere layer.
 * Original Web Audio synthesis; no existing recordings or quiz functions are modified.
 * Host narration always has priority and automatically ducks this layer.
 */
(() => {
  "use strict";

  const state = {
    enabled: true,
    volume: (() => { try { const v = Number(localStorage.getItem("krishiEventVolume")); return Number.isFinite(v) && v >= 0 && v <= 1 ? v : 0.85; } catch (_) { return 0.85; } })(),
    cueSources: [],
    ctx: null,
    master: null,
    bed: null,
    cues: null,
    drone: [],
    melodyTimer: null,
    ducked: false,
    duckTimer: null,
    duckMonitor: null,
    started: false,
    observer: null,
    lastSummaryCue: ""
  };

  const $ = (id) => document.getElementById(id);
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;

  function setButton() {
    const button = $("btnEventAtmosphere");
    if (!button) return;
    button.textContent = state.enabled ? "🎼 कार्यक्रम ध्वनी: चालू" : "🎼 कार्यक्रम ध्वनी: बंद";
    button.setAttribute("aria-pressed", state.enabled ? "true" : "false");
  }

  function ensureAudio() {
    if (!AudioContextClass) return false;
    if (!state.ctx) {
      state.ctx = new AudioContextClass();
      state.master = state.ctx.createGain();
      state.master.gain.value = state.volume;
      state.master.connect(state.ctx.destination);
      state.bed = state.ctx.createGain();
      state.bed.gain.value = 0;
      state.bed.connect(state.master);
      state.cues = state.ctx.createGain();
      state.cues.gain.value = 0.92;
      state.cues.connect(state.master);
    }
    if (state.ctx.state === "suspended") state.ctx.resume().catch(() => {});
    return true;
  }

  function rampBed(target, seconds = 0.9) {
    if (!state.ctx || !state.bed) return;
    const now = state.ctx.currentTime;
    const gain = state.bed.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(target, now + seconds);
  }

  function tone(frequency, start, duration, volume, wave = "sine", destination = state.master) {
    if (!state.ctx || !destination) return;
    const osc = state.ctx.createOscillator();
    const gain = state.ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), start + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(destination);
    if (destination === state.cues) {
      state.cueSources.push(osc);
      osc.addEventListener("ended", () => { state.cueSources = state.cueSources.filter((source) => source !== osc); }, { once: true });
    }
    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  function percussionHit(at, strength = 1) {
    if (!state.ctx || !state.bed) return;
    // Short, original low dhol-style pulse plus a bright tabla-like tap.
    const kick = state.ctx.createOscillator();
    const kickGain = state.ctx.createGain();
    kick.type = "sine";
    kick.frequency.setValueAtTime(118, at);
    kick.frequency.exponentialRampToValueAtTime(48, at + 0.19);
    kickGain.gain.setValueAtTime(0.0001, at);
    kickGain.gain.exponentialRampToValueAtTime(0.22 * strength, at + 0.012);
    kickGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.23);
    kick.connect(kickGain); kickGain.connect(state.bed);
    kick.start(at); kick.stop(at + 0.25);

    const tap = state.ctx.createOscillator();
    const tapGain = state.ctx.createGain();
    tap.type = "triangle";
    tap.frequency.setValueAtTime(760 + (strength * 90), at + 0.025);
    tapGain.gain.setValueAtTime(0.0001, at + 0.025);
    tapGain.gain.exponentialRampToValueAtTime(0.075 * strength, at + 0.04);
    tapGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.13);
    tap.connect(tapGain); tapGain.connect(state.bed);
    tap.start(at + 0.025); tap.stop(at + 0.15);
  }

  function playAmbientPhrase() {
    if (!state.enabled || !state.started || !state.ctx || state.ducked) return;
    const now = state.ctx.currentTime + 0.04;
    // Fuller Indian-inspired event bed: melodic hook, warm bass and rhythmic dhol/tabla pulse.
    const notes = [392.00, 440.00, 523.25, 587.33, 659.25, 587.33, 523.25, 440.00];
    notes.forEach((hz, index) => {
      const at = now + index * 0.43;
      tone(hz, at, 0.39, 0.17, "triangle", state.bed);
      tone(hz * 2, at + 0.018, 0.25, 0.045, "sine", state.bed);
    });
    [0, 0.86, 1.72, 2.58].forEach((beat, index) => {
      percussionHit(now + beat, index === 0 ? 1.15 : 0.9);
    });
    // Warm chordal swell under the melody gives the phrase a fuller event feel.
    [196, 246.94, 293.66].forEach((hz, index) => {
      tone(hz, now + 0.02, 3.15, index === 0 ? 0.055 : 0.035, "sine", state.bed);
    });
  }

  function startAmbient() {
    if (!state.enabled || !ensureAudio()) return;
    if (state.started) return;
    state.started = true;
    const now = state.ctx.currentTime;
    [110.00, 164.81].forEach((hz, index) => {
      const osc = state.ctx.createOscillator();
      const gain = state.ctx.createGain();
      osc.type = index === 0 ? "sine" : "triangle";
      osc.frequency.value = hz;
      gain.gain.value = index === 0 ? 0.085 : 0.032;
      osc.connect(gain);
      gain.connect(state.bed);
      osc.start(now);
      state.drone.push({ osc, gain });
    });
    rampBed(state.ducked ? 0.001 : 0.88, 1.0);
    playAmbientPhrase();
    state.melodyTimer = window.setInterval(playAmbientPhrase, 3500);
  }

  function stopAmbient() {
    state.started = false;
    if (state.melodyTimer) window.clearInterval(state.melodyTimer);
    state.melodyTimer = null;
    if (state.ctx) {
      rampBed(0, 0.5);
      const now = state.ctx.currentTime;
      state.drone.forEach(({ osc }) => {
        try { osc.stop(now + 0.55); } catch (_) {}
      });
    }
    state.drone = [];
  }

  function eventCue(kind) {
    if (!state.enabled || state.ducked || !ensureAudio()) return;
    const now = state.ctx.currentTime + 0.025;
    const cues = {
      welcome: [[392, 0, 0.42], [523.25, 0.22, 0.5], [659.25, 0.46, 0.72], [783.99, 0.72, 0.9]],
      transition: [[293.66, 0, 0.22], [392, 0.12, 0.25], [523.25, 0.24, 0.36]],
      lifeline: [[587.33, 0, 0.14], [783.99, 0.1, 0.2]],
      victory: [[392, 0, 0.35], [493.88, 0.17, 0.4], [587.33, 0.34, 0.45], [783.99, 0.52, 0.8]],
      finish: [[392, 0, 0.32], [523.25, 0.2, 0.48]],
      lock: [[293.66, 0, 0.16], [392, 0.11, 0.22], [440, 0.22, 0.24]],
      correct: [[523.25, 0, 0.22], [659.25, 0.16, 0.25], [783.99, 0.34, 0.52]],
      wrong: [[293.66, 0, 0.22], [246.94, 0.2, 0.25], [196, 0.42, 0.42]]
    };
    (cues[kind] || []).forEach(([hz, offset, duration]) => {
      tone(hz, now + offset, duration, kind === "victory" ? 0.13 : 0.105, "triangle", state.cues);
    });
  }

  function hostAudioIsActive() {
    const player = $("globalAudioPlayer");
    const playerSpeaking = Boolean(player && !player.paused && !player.ended);
    const ttsSpeaking = "speechSynthesis" in window && window.speechSynthesis.speaking;
    return playerSpeaking || ttsSpeaking;
  }

  function duckForHostAudio() {
    if (state.duckTimer) window.clearTimeout(state.duckTimer);
    state.ducked = true;
    state.cueSources.forEach((source) => { try { source.stop(0); } catch (_) {} });
    state.cueSources = [];
    if (state.started) rampBed(0.0004, 0.035);
    if (state.cues && state.ctx) {
      const now = state.ctx.currentTime;
      state.cues.gain.cancelScheduledValues(now);
      state.cues.gain.setValueAtTime(0.0001, now);
    }
  }

  function releaseDuckWhenQuiet() {
    if (state.duckTimer) window.clearTimeout(state.duckTimer);
    state.duckTimer = window.setTimeout(() => {
      if (hostAudioIsActive()) return;
      state.ducked = false;
      if (state.enabled && state.started) rampBed(0.88, 1.0);
      if (state.enabled && state.cues && state.ctx) {
        const now = state.ctx.currentTime;
        state.cues.gain.cancelScheduledValues(now);
        state.cues.gain.setTargetAtTime(0.92, now, 0.12);
      }
    }, 280);
  }

  function watchHostPlayer() {
    const player = $("globalAudioPlayer");
    if (!player || player.dataset.eventAtmosphereBound === "1") return;
    player.dataset.eventAtmosphereBound = "1";
    ["play", "playing", "seeking"].forEach((eventName) => {
      player.addEventListener(eventName, duckForHostAudio);
    });
    ["pause", "ended", "error", "emptied"].forEach((eventName) => {
      player.addEventListener(eventName, releaseDuckWhenQuiet);
    });
    // Also cover speechSynthesis and playback transitions that may not emit
    // the expected media event on every mobile browser.
    if (!state.duckMonitor) {
      state.duckMonitor = window.setInterval(() => {
        const speaking = hostAudioIsActive();
        if (speaking && !state.ducked) duckForHostAudio();
        else if (!speaking && state.ducked && !state.duckTimer) releaseDuckWhenQuiet();
      }, 120);
    }
  }

  function setVolume(value) {
    const next = Math.max(0, Math.min(1, Number(value)));
    if (!Number.isFinite(next)) return;
    state.volume = next;
    try { localStorage.setItem("krishiEventVolume", String(next)); } catch (_) {}
    if (state.master && state.ctx) state.master.gain.setTargetAtTime(next, state.ctx.currentTime, 0.025);
    const slider = $("eventVolumeSlider");
    const output = $("eventVolumeReadout");
    if (slider) slider.value = String(Math.round(next * 100));
    if (output) output.textContent = String(Math.round(next * 100)).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]) + "%";
  }

  function mountAddedControls() {
    const atmosphere = $("btnEventAtmosphere");
    if (!atmosphere || $("eventVolumeSlider")) return;
    const markup = '<label class="krishi-volume-control" for="eventVolumeSlider">🎚️ <input id="eventVolumeSlider" type="range" min="0" max="100" step="1" value="' + Math.round(state.volume * 100) + '" aria-label="कार्यक्रम संगीत आवाज पातळी"><output id="eventVolumeReadout">' + Math.round(state.volume * 100) + '%</output></label> <button type="button" class="btn-sm krishi-lab-launch grape" data-open-lab="grape">🍇 GRAPES LAB</button> <button type="button" class="btn-sm krishi-lab-launch onion" data-open-lab="onion">🧅 ONION LAB</button>';
    atmosphere.insertAdjacentHTML("afterend", markup);
    $("eventVolumeSlider").addEventListener("input", (event) => { if (ensureAudio()) setVolume(Number(event.target.value) / 100); });
  }

  function toggle() {
    state.enabled = !state.enabled;
    setButton();
    if (state.enabled) {
      if (!ensureAudio()) return;
      startAmbient();
      if (state.cues && state.ctx && !state.ducked) {
        const now = state.ctx.currentTime;
        state.cues.gain.cancelScheduledValues(now);
        state.cues.gain.setTargetAtTime(0.92, now, 0.06);
      }
    } else {
      stopAmbient();
      if (state.cues && state.ctx) {
        const now = state.ctx.currentTime;
        state.cues.gain.cancelScheduledValues(now);
        state.cues.gain.setTargetAtTime(0.001, now, 0.06);
      }
    }
  }

  function observeResults() {
    const summary = $("screenSummary");
    if (!summary || state.observer) return;
    state.observer = new MutationObserver(() => {
      if (!summary.classList.contains("active")) return;
      const title = ($("sumTitle")?.textContent || "");
      if (title === state.lastSummaryCue) return;
      state.lastSummaryCue = title;
      if (title.includes("महाविजेता")) eventCue("victory");
      else eventCue("finish");
    });
    state.observer.observe(summary, { attributes: true, attributeFilter: ["class"] });
  }

  document.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target.closest("button") : null;
    if (target?.id === "btnEventAtmosphere") {
      toggle();
      return;
    }
    if (target?.id === "btnEventSoundTest") {
      if (ensureAudio()) {
        // Never let a manual sound test cancel the narration duck.
        if (hostAudioIsActive()) {
          duckForHostAudio();
          return;
        }
        if (state.ducked) {
          releaseDuckWhenQuiet();
          return;
        }
        eventCue("welcome");
        startAmbient();
        // Re-check narration before the follow-up flourish as well.
        window.setTimeout(() => {
          if (state.enabled && !state.ducked && !hostAudioIsActive()) eventCue("victory");
        }, 950);
      }
      return;
    }
    if (!state.enabled) return;
    // Start/unlock only in response to a real participant gesture (mobile-safe).
    if (ensureAudio()) startAmbient();
    if (!target) return;
    if (target.id === "btnStartHotseat" || target.id === "btnRestart" || target.id === "btnSummaryRestart") {
      eventCue("welcome");
    } else if (target.id === "btnNext") {
      eventCue("transition");
    } else if (["ll5050", "llPoll", "llExpert", "llFlip"].includes(target.id)) {
      eventCue("lifeline");
    }
  }, true);

  // Bridge for the existing quiz engine: use the independent event layer for
  // lock/correct/wrong stingers whenever it is enabled; preserve legacy fallback.
  window.KrishiEventSfx = {
    cue: (kind) => eventCue(kind),
    play: (kind) => eventCue(kind),
    setVolume,
    getVolume: () => state.volume,
    isEnabled: () => state.enabled
  };

  function init() {
    setButton();
    mountAddedControls();
    watchHostPlayer();
    observeResults();
    // The audio element exists before this file is loaded; retry safely after DOM setup.
    window.setTimeout(watchHostPlayer, 0);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();