// Better versions of 3 automatic songs (9 Dec): the song's real parts (bar by bar), each part with its own feel,
// speed from the record, start fitted to the synced lyric lines. Saves chords + beats only (no lyrics).
import { readFileSync, writeFileSync } from 'node:fs'
const LIB = process.argv[2]
const { lrcLines } = await import(LIB + '/lib.mjs')
const O = [40, 45, 50, 55, 59, 64]
const sh = (f) => f.length === 6 ? f.split('').map((x, i) => (x === 'x' ? null : O[i] + parseInt(x, 36))) : null // frets as one char each (a = 10)
const part = (name, chords, n = 1) => Array.from({ length: n }, () => chords.map(([c, b]) => [c, b, name])).flat()
const bars = (name, list, n = 1) => part(name, list.map((c) => [c, 4]), n)

// steady grid fitted to the lyric lines: bpm fixed (the record's audio), offset by least squares; errors per line
function fit(file, bpm, sungBars) {
  const d = JSON.parse(readFileSync(file)), L = lrcLines(d.lrc).filter((l) => l.text)
  const spbar = 240 / bpm
  let off = L[0].t - sungBars[0] * spbar
  const pairs = L.map((l) => [Math.round((l.t - off) / spbar), l.t]).filter(([b, t]) => Math.abs((t - off) / spbar - b) < 0.3)
  off = pairs.reduce((s, [b, t]) => s + t - b * spbar, 0) / pairs.length
  const err = pairs.map(([b, t]) => Math.abs(off + b * spbar - t))
  const early = err.slice(0, err.length / 2 | 0), late = err.slice(err.length / 2 | 0), avg = (a) => +(a.reduce((s, x) => s + x, 0) / a.length).toFixed(2)
  return { offset: +off.toFixed(2), lines: pairs.length, mean: avg(err), firstHalf: avg(early), secondHalf: avg(late), max: +Math.max(...err).toFixed(2), duration: d.duration }
}

const songs = []

// ---------- עוד פעם – Monica Sex (117 BPM, key G as on the chord page) ----------
{
  const loop = [['G', 2], ['Em', 2], ['Am', 4]]           // 2 bars – one sung line (audio test beat the 4-bar loop)
  const maavar = part('מעבר', [['A', 4], ['Em', 4], ['G', 8]], 2) // page: "מעבר: A Em G" – best match on the audio
  const tl = [
    ...part('פתיחה', loop, 4), ...part('בית 1', loop, 8), ...maavar, ...part('פזמון', loop, 6),
    ...part('בית 2', loop, 8), ...part('מעבר', [['A', 4], ['Em', 4], ['G', 8]], 2), ...part('פזמון', loop, 12),
    ...part('נגינה (ניחוש)', [['A', 4], ['Em', 4], ['G', 8]], 2), ...part('נגינה (ניחוש)', loop, 7),
    ...part('סיום', loop, 10), ['G', 8, 'סיום'],
  ]
  const bpm = 116.93, r = fit(process.argv[3] + '/70320929570dfdce.lrc.json', bpm, [8])
  songs.push({ fit: r, title: 'עוד פעם – better version', artist: 'Monica Sex', bpm, bpmNote: 'from the record\'s audio: 116.93', timed: true, sing: 32,
    url: 'https://www.tab4u.com/tabs/songs/1888_%D7%9E%D7%95%D7%A0%D7%99%D7%A7%D7%94_%D7%A1%D7%A7%D7%A1_-_%D7%A2%D7%95%D7%93_%D7%A4%D7%A2%D7%9D.html',
    tl, transpose: 0, keyNote: '', strum: 'od_verse', patBy: { 'מעבר': 'od_maavar', 'פזמון': 'od_chorus', 'נגינה (ניחוש)': 'od_chorus', 'סיום': 'od_chorus' },
    volBy: { 'פתיחה': 0.8, 'בית 1': 0.85, 'בית 2': 0.85, 'מעבר': 1.05, 'פזמון': 1, 'נגינה (ניחוש)': 1, 'סיום': 1 },
    pick: 'arp', defaultKind: 'strum', push: false, style: 'Better version: real parts + a feel per part',
    uniq: ['G', 'Em', 'Am', 'A'], shapes: { G: sh('320033'), Em: sh('022000'), Am: sh('x02210'), A: sh('x02220') } })
}

// ---------- Shape of You – Ed Sheeran (96 BPM click track, C#m F#m A B, 3-3-2 rhythm) ----------
{
  const loop = [['C#m', 2], ['F#m', 2], ['A', 2], ['B', 2]] // 2 bars
  const P = (name, n = 4) => part(name, loop, n)
  const tl = [...P('Intro', 2), ...P('Verse 1'), ...P('Pre-chorus'), ...P('Chorus'), ...P('Post-chorus (Oh I)'),
    ...P('Verse 2'), ...P('Pre-chorus'), ...P('Chorus'), ...P('Post-chorus (Oh I)'), ...P('Bridge (Come on, be my baby)'),
    ...P('Chorus'), ...P('Outro (Come on, be my baby)'), ['C#m', 4, 'End']]
  const bpm = 96, r = fit(process.argv[3] + '/91041ba7855c19ea.lrc.json', bpm, [4])
  songs.push({ fit: r, title: 'Shape of You – better version', artist: 'Ed Sheeran', bpm, bpmNote: 'from the record\'s audio: 96.00 (a click track)', timed: true, sing: 16,
    url: 'https://www.tab4u.com/tabs/songs/7520_Ed_Sheeran_-_Shape_Of_You.html', tl, transpose: 0, keyNote: '',
    strum: 'sy_verse', patBy: { 'Pre-chorus': 'sy_pre', Chorus: 'sy_chorus', 'Post-chorus (Oh I)': 'sy_post', 'Bridge (Come on, be my baby)': 'sy_bridge', 'Outro (Come on, be my baby)': 'sy_bridge', End: 'sy_post' },
    volBy: { Intro: 0.75, 'Verse 1': 0.8, 'Verse 2': 0.8, 'Pre-chorus': 0.9, Chorus: 1, 'Post-chorus (Oh I)': 0.95, 'Bridge (Come on, be my baby)': 1.05, 'Outro (Come on, be my baby)': 1.05, End: 1 },
    pick: 'arp', defaultKind: 'strum', push: false, style: 'Better version: real parts + the song\'s 3-3-2 rhythm',
    uniq: ['C#m', 'F#m', 'A', 'B'], shapes: { 'C#m': sh('x46654'), 'F#m': sh('244222'), A: sh('x02220'), B: sh('x24442') } })
}

// ---------- Matilda – Harry Styles (114 BPM, fingerpicked, one chord a bar, the bass walk D G A G) ----------
{
  const riff = ['Dmaj7', 'A/G', 'D/A', 'A/G'], vloop = ['D', 'Gmaj7', 'D/A', 'Gmaj7'], ch = ['D', 'Gmaj7', 'D/A', 'Gmaj7', 'D', 'Gmaj7', 'Bm', 'Gmaj7']
  const tl = [...bars('Intro', riff, 2), ...bars('Verse 1', vloop, 4), ...bars('Chorus', ch), ...bars('Interlude', riff),
    ...bars('Verse 2', vloop, 4), ...bars('Chorus', ch), ...bars('Chorus', ch),
    ...bars('Verse 3', ['Gmaj7', 'Gmaj7', 'D', 'Gmaj7', 'Gmaj7', 'Gmaj7', 'D', 'D']),
    ...bars('Bridge', ['F#m', 'F#m', 'Em7', 'Em7', 'D', 'F#m', 'G', 'D', 'D', 'F#m', 'G', 'G', 'D', 'F#', 'G', 'E', 'D', 'F#m', 'G', 'G']),
    ...bars('Last chorus', ['Gmaj7', 'Gmaj7', 'D', 'F#m', 'Gmaj7', 'Gmaj7', 'D', 'F#m']),
    ...bars('Last chorus', ['Gmaj7', 'Gmaj7', 'D', 'F#m', 'Gmaj7', 'F#m', 'Em7', 'Em7']),
    ...bars('Outro', riff), ['D', 4, 'Outro']]
  const bpm = 114.12, r = fit(process.argv[3] + '/40387b7ee36d8798.lrc.json', bpm, [8])
  songs.push({ fit: r, title: 'Matilda – better version', artist: 'Harry Styles', bpm, bpmNote: 'from the song\'s lyric timing: 114.12 (the audio check said 131 – wrong)', timed: true, sing: 32,
    url: 'https://www.tab4u.com/tabs/songs/78845_Harry_Styles_-_Matilda.html', tl, transpose: 0, keyNote: '',
    strum: 'mat_strum', patBy: { Chorus: 'mat_strum_ch', 'Last chorus': 'mat_strum_ch', Bridge: 'mat_strum_ch' },
    pick: 'mat_verse', pickBy: { Chorus: 'mat_chorus', 'Last chorus': 'mat_chorus', Bridge: 'mat_bridge' },
    volBy: { Intro: 0.85, Interlude: 0.85, Outro: 0.8, 'Verse 1': 0.85, 'Verse 2': 0.85, 'Verse 3': 0.9, Chorus: 1, Bridge: 1.05, 'Last chorus': 1 },
    defaultKind: 'pick', push: false, style: 'Better version: fingerpicked, real parts + the bass walk',
    uniq: ['Dmaj7', 'A/G', 'D/A', 'D', 'Gmaj7', 'Bm'],
    shapes: { Dmaj7: sh('xx0222'), 'A/G': sh('3x2220'), 'D/A': sh('x00232'), D: sh('xx0232'), Gmaj7: sh('320002'), Bm: sh('x24432'),
      'F#m': sh('244222'), Em7: sh('022033'), G: sh('320003'), 'F#': sh('244322'), E: sh('022100') } })
}

for (const s of songs) {
  const miss = [...new Set(s.tl.map((x) => x[0]))].filter((c) => !s.shapes[c]); if (miss.length) throw new Error(s.title + ' no shape ' + miss)
  const beats = s.tl.reduce((a, x) => a + x[1], 0), len = s.fit.offset + beats * 60 / s.bpm
  console.log(s.title.padEnd(32), 'bars', beats / 4, '| length', len.toFixed(0), 's vs record', s.fit.duration, '| fit', JSON.stringify(s.fit))
  s.sing = Math.round(s.sing) // first sung beat
  delete s.fit
}
writeFileSync(process.argv[3] + '/songs-better.js', 'const SONGS = ' + JSON.stringify(songs) + ';\n')
