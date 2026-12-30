import {createPlayer, demo} from './player.js'

const $ = id => document.getElementById(id)
const modes = [...document.querySelectorAll('.modes button')]
const names = ['我要練的聲音（導唱）','對方的聲音（搭檔）']
let player, files = [], buffers = [], duration = 0, mode = 0, version = 0, playing = false
const number = id => $(id).valueAsNumber
const seconds = v => Number.isInteger(v) ? v.toFixed(1) : String(v)
const pct = v => Number((v * 100).toFixed(2)) + '%'
const fail = e => $('error').textContent = e?.message || '無法播放，請重新選檔後再試。'

function init() {
  player ??= createPlayer(new AudioContext())
}

names.forEach((name,i) => {
  const row = document.createElement('div')
  row.className = 'track'
  row.innerHTML = '<input type="file" accept=".wav,.mp3" hidden><button>' + name +
    '<small>選擇檔案</small></button><canvas aria-hidden="true"></canvas><label>' +
    (i ? '搭檔' : '導唱') + '音量 <span>100%</span><input type="range" min="0" max="100" value="100"></label>'
  $('tracks').append(row)
  const input = row.querySelector('input')
  row.querySelector('button').onclick = () => input.click()
  input.onchange = () => {
    const file = input.files[0]
    input.value = ''
    if (file) replace(i ? [files[0],file] : [file,files[1]])
  }
})
const rows = [...document.querySelectorAll('.track')]
const sliders = rows.map(row => row.querySelector('[type=range]'))

function draw() {
  rows.forEach((row,i) => {
    const canvas = row.querySelector('canvas')
    const w = canvas.width = Math.max(1,canvas.clientWidth * 2)
    const h = canvas.height = canvas.clientHeight * 2
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = getComputedStyle(row).color
    const data = buffers[i]?.getChannelData(0)
    const length = duration ? Math.round(duration * buffers[i].sampleRate) : data?.length
    for (let x = 0; x < w; x += 6) {
      let peak = 0
      if (data) {
        const step = Math.max(1,Math.floor(length / w / 16))
        for (let j = Math.floor(x * length / w); j < Math.min(length,(x+6)*length/w); j += step)
          peak = Math.max(peak,Math.abs(data[j]))
      }
      const bar = Math.max(2,Math.sqrt(peak)*h)
      ctx.globalAlpha = duration && x / w * duration >= number('start') &&
        x / w * duration < number('end') ? 1 : .32
      ctx.fillRect(x,(h-bar)/2,3,bar)
    }
  })
}

function labels() {
  rows.forEach((row,i) => {
    row.querySelector('small').textContent = files[i] ?
      files[i].name + (buffers[i] ? ' · ' + buffers[i].duration.toFixed(3) + ' 秒' : '') : '選擇檔案'
  })
  draw()
}

function status() {
  const s = player?.getState()
  $('time').textContent = (s?.seconds ?? 0).toFixed(2) + ' 秒'
  $('phase').textContent = s ? (s.pre ? '預備前導' : '練習中') : (playing ? '準備中' : '尚未播放')
  $('round').textContent = '第 ' + (s?.round ?? 1) + ' 輪'
  $('level').textContent = '導唱 ' + pct(s?.gain ?? (mode === 2 ? 0 : sliders[0].value / 100))
  $('play').textContent = playing ? '▶ 重新播放' : '▶ 播放練習'
}
function tick() {
  if (!playing) return
  status()
  frame = requestAnimationFrame(tick)
}
let frame
function stop() {
  player?.stop()
  playing = false
  cancelAnimationFrame(frame)
  $('pending').textContent = $('error').textContent = ''
  status()
}
function changed() {
  sliders.forEach((s,i) => rows[i].querySelector('span').textContent = s.value + '%')
  $('error').textContent = ''
  $('short').textContent = number('leadIn') > number('start') && number('start') >= 0 ?
    '起點前的時間不夠，前導已自動縮短為 ' + number('start') + ' 秒。' : ''
  if (playing) $('pending').textContent = '設定已更改，按「重新播放」套用'
  else status()
  draw()
}

async function replace(pair, example = false) {
  stop()
  const id = ++version
  files = pair
  buffers = []
  duration = 0
  labels()
  $('info').className = ''
  $('info').textContent = '正在讀取聲音…'
  try {
    init()
    player.clear()
    const decoded = await Promise.allSettled(pair.map(f => f && player.decode(f)))
    if (id !== version) return
    buffers = decoded.map(r => r.value)
    const bad = decoded.findIndex(r => r.status === 'rejected')
    labels()
    if (bad >= 0) throw decoded[bad].reason
    if (!files[0] || !files[1]) {
      $('info').textContent = files[0] ? '請再選擇搭檔檔案。' : '請再選擇導唱檔案。'
      return
    }
    const common = await player.load(...files)
    if (id !== version) return
    duration = common
    const diff = Math.abs(buffers[0].length - buffers[1].length)
    const warn = diff > buffers[0].sampleRate / 10
    $('info').className = warn ? 'warn' : ''
    $('info').textContent = (warn ? '兩個檔案長度不同，會播到較短的那一首結束。' : '') +
      '可練習範圍 0 到 ' + Math.floor(common * 1000) / 1000 + ' 秒。'
    $('start').value = example ? 3 : 0
    $('end').value = example ? 8 : common
    if (example) {
      $('leadIn').value = 2
      $('fade').checked = true
      sliders.forEach(s => s.value = 100)
      select(0)
    }
    changed()
  } catch (e) {
    if (id !== version) return
    $('info').textContent = '請重新選檔，或用示範音試聽。'
    fail(e)
  }
}

function select(i) {
  mode = i
  modes.forEach((b,j) => b.setAttribute('aria-pressed',i === j))
  changed()
}
modes.forEach((b,i) => b.onclick = () => select(i))
document.addEventListener('input',e => { if (e.target.type !== 'file') changed() })
window.addEventListener('resize',draw)
$('demo').onclick = () => replace(demo(),true)
$('stop').onclick = stop
$('swap').onclick = () => {
  stop()
  if (!duration) return fail(Error('請先選好導唱和搭檔兩個檔案。'))
  player.swap()
  files.reverse()
  buffers.reverse()
  labels()
  $('pending').textContent = '已互換聲部，目前導唱是 ' + files[0].name
}
$('play').onclick = async () => {
  stop()
  if (!duration) return fail(Error('請先選好導唱和搭檔，或載入示範音。'))
  playing = true
  tick()
  try {
    await player.play({start:number('start'),end:number('end'),leadIn:number('leadIn'),
      guide:mode === 2 ? 0 : sliders[0].value / 100, partner:mode === 1 ? 0 : sliders[1].value / 100,
      fade:$('fade').checked})
  } catch (e) {
    stop()
    fail(e)
  }
}
$('save').onclick = async () => {
  $('error').textContent = ''
  if (!duration) return fail(Error('請先選好兩個檔案。'))
  try {
    const a = number('start'), b = number('end')
    const link = document.createElement('a')
    link.download = files[0].name.replace(/\.[^.]+$/,'') + '_' + seconds(a) + 's-' + seconds(b) + 's.wav'
    link.href = URL.createObjectURL(await player.exportGuide(a,b))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href),60000)
  } catch (e) { fail(e) }
}
draw()
