import { games } from './games.ts'
import { arabic, t } from './language.ts'
import { playerKey } from './state.ts'

type Actions = {
  sound?: boolean
  play: (game: string) => void
  travel: (id: string) => void
  message: (s: string) => void
  shop: () => void
  sit: (x: number, y: number) => void
}

type SceneObject = {
  x: number
  y: number
  label: string
  radius: number
  activate: (actions: Actions) => void
}

type Point = [number, number]

const words = (en: string, ar: string) => arabic ? ar : en

const fragments: Record<string, [number, number, string]> = {
  jungle_leisure: [85, 448, 'Jungle Swimming'],
  jungle_path2: [735, 199, 'Jungle Pathway 2'],
  jungle_turn: [459, 74, 'Jungle Turn'],
  jungle_lighthouse: [274, 220, 'Jungle Lighthouse'],
  jungle_path3: [483, 354, 'Jungle Pathway 3'],
  jungle_path1: [155, 342, 'Jungle Pathway 1'],
}

const torchParts: Record<string, [number, number, string, string]> = {
  jungle_path4: [366, 268, 'stick', 'عصا'],
  jungle_temple_corridor1: [117, 300, 'rope', 'حبل'],
  jungle_village: [1164, 288, 'rag', 'خرقة'],
  jungle_lighthouse: [614, 418, 'fuel', 'وقود'],
}

const beach: Point[] = [
  [388, 369], [222, 412], [1425, 297], [103, 162], [1508, 284],
  [537, 269], [427, 253], [692, 197], [762, 174], [1706, 177],
  [1630, 295], [1299, 340], [1579, 409], [1174, 205], [289, 218],
]

let audio: AudioContext | undefined

function strike(index: number) {
  if (typeof AudioContext === 'undefined') return
  audio ??= new AudioContext()
  if (audio.state === 'suspended') void audio.resume()
  const hit = audio.createOscillator()
  const volume = audio.createGain()
  const now = audio.currentTime
  const pitch = 75 + index * 23
  hit.frequency.setValueAtTime(2 * pitch, now)
  hit.frequency.exponentialRampToValueAtTime(pitch, now + 0.045)
  volume.gain.setValueAtTime(0.3, now)
  volume.gain.exponentialRampToValueAtTime(0.001, now + 0.28)
  hit.connect(volume).connect(audio.destination)
  hit.start(now)
  hit.stop(now + 0.3)
}

function journal() {
  const key = playerKey('cocolani.objects.v1')
  const marks = new Set<string>()
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(saved)) {
      for (const mark of saved) if (typeof mark === 'string') marks.add(mark)
    }
  } catch {
    // an invalid save leaves the scene pickups available
  }
  function record(mark: string) {
    marks.add(mark)
    try {
      localStorage.setItem(key, JSON.stringify([...marks]))
    } catch {
      return false
    }
    return true
  }
  return { marks, record }
}

export function objectsIn(room: string): SceneObject[] {
  const objects: SceneObject[] = []
  const { marks, record } = journal()

  function add(x: number, y: number, label: string, radius: number, activate: SceneObject['activate']) {
    objects.push({ x, y, label, radius, activate })
  }
  function play(x: number, y: number, id: string, radius = 35) {
    add(x, y, t(games[id]), radius, actions => actions.play(id))
  }
  function door(x: number, y: number, id: string, name: string) {
    add(x, y, t(name), 35, actions => actions.travel(id))
  }
  function seats(points: Point[], radius = 20) {
    for (const [x, y] of points) add(x, y, words('sit', 'جلوس'), radius, actions => actions.sit(x, y))
  }
  function shop(points: Point[]) {
    for (const [x, y] of points) add(x, y, t('Shop'), 27, actions => actions.shop())
  }
  function drums(points: Point[]) {
    points.forEach(([x, y], i) => {
      add(x, y, words('drum ', 'طبل ') + (i + 1), 24, actions => {
        if (actions.sound) strike(i)
        else actions.message(words('turn on sound to play the drums', 'شغّل الصوت لعزف الطبول'))
      })
    })
  }
  function clue(x: number, y: number, title: string, hint: string) {
    add(x, y, title, 22, actions => actions.message(hint))
  }
  function pickup(x: number, y: number, label: string, mark: string, feedback: () => string) {
    if (marks.has(mark)) return
    add(x, y, label, 22, actions => {
      if (!record(mark)) return actions.message(t('could not save the journal. allow browser storage and try again.'))
      actions.message(feedback())
    })
  }
  const missing = (group: Record<string, unknown>, prefix: string) =>
    Object.keys(group).filter(id => !marks.has(prefix + id))

  const piece = fragments[room]
  if (piece) {
    pickup(piece[0], piece[1], words('statue fragment', 'قطعة التمثال'), 'piece.' + room, () => {
      const left = missing(fragments, 'piece.')
      const next = left.length ? fragments[left[0]][2] : 'Jungle Pathway 3'
      return words('statue fragments', 'قطع التمثال') + ' · ' + (6 - left.length) + '/6 · ' + t(next)
    })
  }
  const part = torchParts[room]
  if (part) {
    const name = words(part[2], part[3])
    pickup(part[0], part[1], name, 'torch.' + room, () => {
      const left = missing(torchParts, 'torch.')
      if (!left.length) return words('torch ready for jungle corridor 4', 'الشعلة جاهزة لممر الغابة ٤')
      const next = torchParts[left[0]]
      return name + ' · ' + (4 - left.length) + '/4 · ' + words('find the ' + next[2], 'ابحث عن ' + next[3])
    })
  }

  switch (room) {
    case 'home_tribe1_exterior':
      for (const [x, y] of [[133, 304], [432, 232], [733, 164]]) door(x, y, 'home_tribe1_interior', 'Yeknom home')
      seats([[627, 360], [504, 375], [597, 410]])
      break
    case 'home_tribe2_exterior':
      for (const [x, y] of [[88, 154], [397, 222], [710, 305]]) door(x, y, 'home_tribe2_interior', 'Huhu home')
      seats([[286, 384], [172, 399], [256, 434]])
      break
    case 'home_tribe1_interior':
      door(268, 149, 'home_tribe1_exterior', 'Yeknom village homes')
      break
    case 'home_tribe2_interior':
      door(278, 128, 'home_tribe2_exterior', 'Huhu village homes')
      break
    case 'jungle1':
      play(579, 164, 'mahjongg')
      break
    case 'jungle2':
      play(288, 179, 'jumping', 45)
      for (const [x, y] of [[661, 191], [178, 356]]) {
        clue(x, y, words('statue', 'تمثال'), words('try the jumping game at the temple door', 'جرّب لعبة القفز عند باب المعبد'))
      }
      break
    case 'jungle3':
      play(327, 231, 'invaders_coco', 48)
      door(414, 354, 'home_tribe1_exterior', 'Yeknom village homes')
      break
    case 'jungle_furniturestore':
      door(510, 189, 'jungle_village', 'Jungle Centre')
      shop([[529, 244], [641, 284], [227, 401], [432, 430], [268, 376], [165, 348], [512, 417], [316, 208], [174, 74], [65, 384], [63, 326]])
      break
    case 'jungle_leisure':
      seats([[261, 424], [285, 462], [339, 423], [366, 443], [428, 417], [453, 451], [660, 459], [682, 431], [608, 435]])
      seats([[558, 107], [523, 117], [490, 137], [427, 176], [383, 192], [344, 214]])
      break
    case 'jungle_leisure_outlet':
      seats([[161, 256], [266, 307], [524, 135], [617, 135], [1189, 204], [1283, 210], [1294, 254], [255, 263], [160, 307],
        [624, 175], [526, 174], [1188, 254], [68, 556], [161, 556], [1347, 508], [1440, 508], [1447, 548], [1349, 548]])
      for (const [x, y] of [[685, 55], [1056, 146], [1356, 164], [897, 408]]) play(x, y, 'backgammon', 41)
      seats([[788, 112], [890, 151], [754, 434], [856, 473], [1107, 499], [1012, 537], [649, 474], [751, 513], [558, 506], [660, 545]])
      break
    case 'jungle_lighthouse':
      play(399, 88, 'yek_fishing')
      clue(551, 354, words('lighthouse', 'المنارة'), words('look for fuel beside the lighthouse', 'ابحث عن الوقود بجانب المنارة'))
      break
    case 'jungle_path1':
      clue(570, 246, words('flytrap', 'نبات آكل للحشرات'), words('a statue fragment lies west of the flytrap', 'قطعة تمثال غرب النبات'))
      break
    case 'jungle_path2':
      play(179, 303, 'yeknom_river')
      play(650, 437, 'yek_gemswap')
      break
    case 'jungle_path3':
      if (marks.has('statue')) break
      add(441, 337, words('restore statue', 'ترميم التمثال'), 25, actions => {
        const left = missing(fragments, 'piece.')
        if (left.length) actions.message(words('find a fragment at ', 'ابحث عن قطعة في ') + t(fragments[left[0]][2]))
        else if (record('statue')) actions.message(words('all six pieces fit. statue restored!', 'اكتمل التمثال بقطعه الست!'))
      })
      break
    case 'jungle_path5':
      shop([[60, 212], [104, 204]])
      break
    case 'jungle_path6':
      play(276, 323, 'yek_coconut')
      play(340, 250, 'yek_coconut')
      break
    case 'jungle_temple':
      play(324, 242, 'tower', 46)
      play(433, 205, 'tower', 46)
      door(142, 59, 'jungle_temple_corridor1', 'Jungle Corridor 1')
      break
    case 'jungle_temple_corridor1':
      clue(497, 273, words('wall carving', 'نقش الجدار'), words('make a torch with a stick, rope, rag and fuel', 'اصنع شعلة من عصا وحبل وخرقة ووقود'))
      break
    case 'jungle_temple_corridor2':
      pickup(440, 172, words('monkey gem', 'جوهرة القرد'), 'monkeyGem', () => words('monkey gem collected', 'جمعت جوهرة القرد'))
      break
    case 'jungle_temple_corridor3':
      play(582, 75, 'yek_temple_puz')
      play(711, 123, 'yek_temple_puz')
      door(733, 211, 'jungle_temple_corridor4', 'Jungle Corridor 4')
      break
    case 'jungle_temple_corridor4':
      for (const [x, y] of [[220, 445], [794, 223]]) {
        add(x, y, words('pull lever', 'اسحب الرافعة'), 25, actions => {
          if (missing(torchParts, 'torch.').length) return actions.message(words('find a stick, rope, rag and fuel for a torch', 'اجمع عصا وحبلًا وخرقة ووقودًا للشعلة'))
          record('lever.' + x)
          if (marks.has('lever.220') && marks.has('lever.794')) actions.travel('jungle_temple_corridor2')
          else actions.message(words('pull the other lever', 'اسحب الرافعة الأخرى'))
        })
      }
      break
    case 'jungle_turn':
      door(83, 329, 'noman_summerbeach', 'Summer Beach')
      break
    case 'jungle_village':
      drums([[1039, 436], [1079, 381], [1113, 429], [1154, 390], [997, 387]])
      shop([[782, 113], [1266, 161], [1580, 424], [167, 206], [1632, 213]])
      seats([[497, 234], [520, 228], [541, 223]], 13)
      door(421, 247, 'jungle_furniturestore', 'Jungle Furniture')
      door(407, 117, 'jungle_furniturestore', 'Jungle Furniture')
      break
    case 'mbc_marbles':
    case 'noman_marbles':
      play(450, 250, 'yek_marble', 76)
      break
    case 'noman_midbridge':
      play(461, 215, 'war', 46)
      break
    case 'noman_summerbeach':
      door(1261, 189, 'noman_marbles', 'Marbles Game')
      beach.forEach(([x, y], index) => {
        pickup(x, y, words('beach treasure', 'كنز الشاطئ'), 'beach.' + index, () => {
          const count = beach.filter((_, i) => marks.has('beach.' + i)).length
          if (count === beach.length) return words('beach collection complete!', 'اكتملت مجموعة الشاطئ!')
          return words('beach treasures', 'كنوز الشاطئ') + ' · ' + count + '/' + beach.length
        })
      })
      break
    case 'tutorial_island':
      clue(507, 219, words('chest', 'صندوق'), words('look for a paddle, vine, plank and leaf on the beach', 'ابحث على الشاطئ عن مجداف وكرمة ولوح وورقة'))
      pickup(215, 315, words('island token', 'رمز الجزيرة'), 'token', () => words('island token collected', 'جمعت رمز الجزيرة'))
      break
    case 'volcano_bridge':
      play(530, 196, 'huhu_cactussearch')
      door(355, 329, 'home_tribe2_exterior', 'Huhu village homes')
      break
    case 'volcano_furniture':
      shop([[406, 133], [268, 299]])
      break
    case 'volcano_junkyard1':
      play(480, 218, 'huhu_cogcalamity')
      clue(296, 116, words('engine', 'محرك'), t('visit the mechanic in volcano tunnel 1'))
      break
    case 'volcano_junkyard2':
      play(407, 206, 'huhu_hoverrace')
      play(627, 248, 'huhu_glue')
      door(822, 269, 'volcano_tunnel1', 'Volcano Tunnel 1')
      break
    case 'volcano_leisure':
      seats([[188, 269], [206, 208], [110, 226], [162, 239], [251, 287], [293, 244], [817, 428], [725, 451]])
      seats([[669, 156], [675, 179], [702, 201]], 15)
      break
    case 'volcano_mountain1':
      door(337, 230, 'volcano_mountain2', 'Volcano Mountain 2')
      break
    case 'volcano_mountain2':
      door(621, 121, 'volcano_mountain3', 'Volcano Mountain 3')
      break
    case 'volcano_mountain3':
      clue(82, 408, words('eagle nest', 'عش النسر'), words('leave the eggs in the nest. follow the path east.', 'اترك البيض في العش واتبع الطريق شرقًا.'))
      break
    case 'volcano_mountain4':
      door(799, 127, 'volcano_mountain5', 'Volcano Mountain 5')
      break
    case 'volcano_mountain5':
      clue(702, 276, words('breach', 'صدع'), t('place a sacred rock on each platform first'))
      break
    case 'volcano_path1':
      play(177, 357, 'huhu_gemswap')
      break
    case 'volcano_path2':
      play(754, 377, 'huhu_sheepshelter')
      door(804, 358, 'noman_summerbeach', 'Summer Beach')
      break
    case 'volcano_temple1':
      play(494, 391, 'huhu_river')
      break
    case 'volcano_temple2':
      clue(510, 243, words('inscription', 'نقش'), t('pry loose the statue in volcano temple 2'))
      break
    case 'volcano_tunnel1':
      door(538, 294, 'volcano_tunnel2', 'Volcano Tunnel 2')
      clue(154, 246, words('broken cart', 'عربة معطلة'), t('visit the mechanic in volcano tunnel 1'))
      break
    case 'volcano_tunnel2':
      for (const [x, y] of [[195, 271], [298, 241]]) {
        pickup(x, y, words('locker', 'خزانة'), 'locker.' + x, () => words('found a rock in the locker', 'وجدت صخرة في الخزانة'))
      }
      break
    case 'volcano_tunnel3':
      play(281, 235, 'crystal_caves')
      play(618, 197, 'crystal_caves', 46)
      break
    case 'volcano_tunnel4':
      play(434, 78, 'volcano_lavatube')
      door(787, 272, 'volcano_mountain1', 'Volcano Mountain 1')
      break
    case 'volcano_village':
      drums([[690, 423], [687, 347], [617, 401], [789, 418], [761, 367]])
      shop([[1246, 171], [1615, 228], [433, 252]])
      door(156, 227, 'volcano_furniture', 'Volcano Furniture')
      break
  }
  return objects
}
