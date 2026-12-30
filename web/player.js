export function wav(buffer, first = 0, last = buffer.length) {
  const channels = buffer.numberOfChannels, rate = buffer.sampleRate
  const size = (last - first) * channels * 2
  const view = new DataView(new ArrayBuffer(44 + size))
  function label(at, s) {
    for (const c of s) view.setUint8(at++, c.charCodeAt(0))
  }
  label(0, 'RIFF')
  view.setUint32(4, size + 36, true)
  label(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, channels, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * channels * 2, true)
  view.setUint16(32, channels * 2, true)
  view.setUint16(34, 16, true)
  label(36, 'data')
  view.setUint32(40, size, true)
  for (let ch = 0; ch < channels; ch++) {
    const samples = buffer.getChannelData(ch)
    for (let i = first; i < last; i++) {
      const value = Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32768)))
      view.setInt16(44 + ((i - first) * channels + ch) * 2, value, true)
    }
  }
  return new Blob([view.buffer], {type:'audio/wav'})
}

export function demo() {
  return [330, 440].map((hz, i) => {
    const b = new AudioBuffer({length: 48000 * 12, sampleRate:48000, numberOfChannels:1})
    const x = b.getChannelData(0)
    for (let n = 0; n < x.length; n++) x[n] = 0.12 * Math.sin(2 * Math.PI * hz * n / b.sampleRate)
    return new File([wav(b)], (i ? '高音' : '低音') + '.wav', {type:'audio/wav'})
  })
}

const levels = [1, .5, .25, 0]
export function createPlayer(context) {
  const rate = context.sampleRate
  const cache = new WeakMap()
  let tracks = [], active, revision = 0, loading = 0

  async function decode(file) {
    if (!file) throw Error('請先選好導唱和搭檔兩個檔案。')
    if (!cache.has(file)) cache.set(file, (async () => {
      try {
        if (!file.size || !/\.(wav|mp3)$/i.test(file.name)) throw Error()
        const b = await context.decodeAudioData(await file.arrayBuffer())
        if (!b.length || b.numberOfChannels > 2) throw Error()
        return b
      } catch {
        throw Error('讀不到這個檔案，請重新選擇可播放的單聲道或雙聲道 WAV、MP3。')
      }
    })())
    return cache.get(file)
  }

  function stop() {
    revision++
    if (!active) return
    for (const {source, gain} of active.nodes) {
      source.stop()
      source.disconnect()
      gain.disconnect()
    }
    active = null
  }

  function clear() {
    stop()
    loading++
    tracks = []
  }

  async function load(guideFile, partnerFile) {
    clear()
    const id = loading
    const pair = await Promise.all([decode(guideFile), decode(partnerFile)])
    if (id !== loading) throw Error('檔案已更換。')
    tracks = pair
    return Math.min(...pair.map(b => b.length)) / rate
  }

  function range(start, end) {
    if (!tracks.length) throw Error('請先選好導唱和搭檔兩個檔案。')
    const limit = Math.min(...tracks.map(b => b.length)) / rate
    const a = Math.round(start * rate), b = Math.round(end * rate)
    if (![start,end].every(Number.isFinite) || start < 0 || end > limit || a >= b)
      throw Error('請把起點和終點設在兩段聲音都有的範圍內，終點要比起點晚。')
    return [a,b]
  }

  function swap() {
    stop()
    loading++
    tracks.reverse()
  }

  async function play({start, end, leadIn = 2, guide = 1, partner = 1, fade = false}) {
    stop()
    const id = revision
    const [a,b] = range(start,end)
    if (![leadIn,guide,partner].every(Number.isFinite) || leadIn < 0 ||
        Math.min(guide,partner) < 0 || Math.max(guide,partner) > 1)
      throw Error('請檢查前導秒數與音量，前導不能小於 0 秒。')
    if (context.state !== 'running' && !context.startRendering) await context.resume()
    if (id !== revision) return
    const first = Math.max(0, a - Math.round(leadIn * rate))
    const length = b - first
    // Native loops avoid drift and continue even when animation frames are throttled.
    const nodes = tracks.map(buffer => {
      const clip = context.createBuffer(buffer.numberOfChannels, length, rate)
      const ramp = Math.min(Math.floor(rate * .002), Math.floor(length / 4))
      for (let ch = 0; ch < buffer.numberOfChannels; ch++) {
        const x = clip.getChannelData(ch)
        x.set(buffer.getChannelData(ch).subarray(first,b))
        for (let i = 0; i < ramp; i++) {
          x[i] *= i / ramp
          x[length - 1 - i] *= i / ramp
        }
      }
      const source = context.createBufferSource(), gain = context.createGain()
      source.buffer = clip
      source.loop = true
      source.connect(gain).connect(context.destination)
      return {source, gain}
    })
    const when = context.currentTime + .02
    active = {nodes, when, first, a, length, fade, guide}
    nodes[1].gain.gain.value = partner
    levels.forEach((level,i) => nodes[0].gain.gain.setValueAtTime(
      guide * (fade ? level : 1), when + i * length / rate))
    nodes.forEach(({source}) => source.start(when))
  }

  function getState() {
    if (!active) return null
    const {when, first, a, length, fade, guide} = active
    const elapsed = Math.max(0, Math.round((context.currentTime - when) * rate))
    const pass = Math.floor(elapsed / length)
    const frame = first + elapsed % length
    const multiplier = fade ? levels[Math.min(pass,3)] : 1
    return {seconds:frame / rate, pre:frame < a, round:pass + 1, multiplier, gain:guide * multiplier}
  }

  async function exportGuide(start,end) {
    return wav(tracks[0], ...range(start,end))
  }
  return {load, play, stop, swap, clear, decode, getState, exportGuide}
}
