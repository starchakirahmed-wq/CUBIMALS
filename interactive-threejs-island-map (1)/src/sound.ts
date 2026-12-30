export function createSound() {
  let audio: AudioContext | undefined
  let output: GainNode
  let enabled = false
  let level = Math.max(0, Math.min(10, Number(localStorage.getItem('cub_volume') || '5') || 0))
  let timer = 0, beat = 0
  const notes = [62, 69, 73, 76, 74, 69, 66, 64, 59, 66, 69, 73, 71, 66, 64, 62]

  function play(note: number, delay: number, duration: number, strength: number) {
    if (!audio || !enabled) return
    const start = audio.currentTime + delay
    const voice = audio.createOscillator()
    voice.frequency.value = 440 * Math.pow(2, (note - 69) / 12)
    const envelope = audio.createGain()
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(strength, start + 0.045)
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    voice.connect(envelope).connect(output)
    voice.start(start)
    voice.stop(start + duration + 0.05)
  }

  function ambient() {
    play(notes[beat], 0, 3.75, 0.066)
    if (beat % 4 === 0) play(notes[beat] - 12, 0.08, 5, 0.054)
    if (beat % 3 === 0) play(notes[beat] + 12, 0.42, 1.78, 0.018)
    beat = (beat + 1) % notes.length
  }

  return {
    toggle() {
      if (!audio) {
        audio = new AudioContext()
        output = audio.createGain()
        output.connect(audio.destination)
      }
      enabled = !enabled
      if (enabled) {
        void audio.resume()
        ambient()
        timer = window.setInterval(ambient, 1220)
      } else window.clearInterval(timer)
      output.gain.setTargetAtTime(enabled ? level / 10 * 0.83 : 0, audio.currentTime, 0.042)
      return enabled
    },
    setVolume(value: number) {
      level = Math.max(0, Math.min(10, Math.round(value) || 0))
      try { localStorage.setItem('cub_volume', String(level)) } catch { /* ignore */ }
      if (audio && output && enabled) output.gain.setTargetAtTime(level / 10 * 0.83, audio.currentTime, 0.042)
      return level
    },
    getVolume() { return level },
    chime(id: number | null) {
      if (!enabled) return
      const root = id === null ? 74 : [74, 76, 78, 81, 83, 86, 88, 90, 93][id]
      const steps = id === null ? [7, 0] : [0, 7, 12]
      steps.forEach((step, i) => play(root + step, i * 0.134, 1.526, 0.08 - i * 0.018))
    },
    dispose() {
      window.clearInterval(timer)
      void audio?.close()
    },
  }
}