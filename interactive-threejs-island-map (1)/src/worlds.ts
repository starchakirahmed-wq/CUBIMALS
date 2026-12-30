import skyIsland from './art/finale/sky-island.webp'
import cloudCubimal from './art/finale/cloud-cubimal.webp'
import goldenFox from './art/finale/golden-fox.webp'
import crystalPanda from './art/finale/crystal-panda.webp'
import crownOwl from './art/finale/crown-owl.webp'
import crystalGolem from './art/finale/crystal-golem.webp'
import runeFrog from './art/finale/rune-frog.webp'
import cosmicBear from './art/finale/cosmic-bear.webp'
import starChick from './art/finale/star-chick.webp'

export interface WorldText {
  name: string
  story: string
  character?: string
  companions?: string[]
  props?: string[]
  levels?: { name: string; start: number; end: number; images?: string[]; effect?: string }[]
}

export interface World {
  en: WorldText
  ar: WorldText
  accent: string
}

export const worlds: World[] = [
  {
    en: {
      name: 'Meadow & Volcano',
      story: 'Leafy Cubs tend a meadow at the foot of the volcano. When the ground rumbles, the flowers glow like embers.',
      levels: [
        { name: 'Meadow', start: 1, end: 5 },
        { name: 'Candy & Castle', start: 6, end: 10 },
        { name: 'Desert', start: 11, end: 15 },
      ],
    },
    ar: {
      name: 'المرج والبركان',
      story: 'تعتني الدببة الصغيرة بمرج عند سفح البركان. وحين تهتز الأرض، تتوهج الأزهار مثل الجمر.',
      levels: [
        { name: 'المرج', start: 1, end: 5 },
        { name: 'الحلوى والقلعة', start: 6, end: 10 },
        { name: 'الصحراء', start: 11, end: 15 },
      ],
    },
    accent: '#aeeb67',
  },
  {
    en: {
      name: 'Industrial & Desert',
      story: 'Beyond the golden dunes, the Cubimals built a tiny factory. Its pipes carry cool water to the desert palms.',
      levels: [
        { name: 'Space', start: 16, end: 20 },
        { name: 'Volcano', start: 21, end: 25 },
        { name: 'Escape', start: 26, end: 30 },
      ],
    },
    ar: {
      name: 'المصانع والصحراء',
      story: 'بنت الكيوبيمالز مصنعا صغيرا خلف الكثبان الذهبية. تحمل أنابيبه الماء البارد إلى نخيل الصحراء.',
      levels: [
        { name: 'الفضاء', start: 16, end: 20 },
        { name: 'البركان', start: 21, end: 25 },
        { name: 'الهروب', start: 26, end: 30 },
      ],
    },
    accent: '#ffba61',
  },
  {
    en: {
      name: 'Jelly & Clockwork',
      story: 'The jelly hills wobble with every tick of the giant clock. A little bunny keeps the golden gears turning.',
      levels: [
        { name: 'Camouflage', start: 31, end: 35 },
        { name: 'Crates', start: 36, end: 40 },
        { name: 'Madness', start: 41, end: 45 },
      ],
    },
    ar: {
      name: 'الهلام والتروس',
      story: 'تهتز تلال الهلام مع كل دقة من الساعة العملاقة. ويحرص أرنب صغير على دوران التروس الذهبية.',
      levels: [
        { name: 'التخفي', start: 31, end: 35 },
        { name: 'الصناديق', start: 36, end: 40 },
        { name: 'الجنون', start: 41, end: 45 },
      ],
    },
    accent: '#ff95cf',
  },
  {
    en: {
      name: 'Wormholes & Space',
      story: 'A swirling wormhole opens a shortcut through the stars. Cubimal astronauts follow the lanterns to find their way home.',
      levels: [
        { name: 'Secrets', start: 46, end: 50 },
        { name: 'Jelly Hills', start: 51, end: 55 },
      ],
    },
    ar: {
      name: 'الثقوب الدودية والفضاء',
      story: 'يفتح ثقب دودي دوار طريقا مختصرا بين النجوم. ويتبع رواد الفضاء من الكيوبيمالز ضوء الفوانيس للعودة إلى ديارهم.',
      levels: [
        { name: 'الأسرار', start: 46, end: 50 },
        { name: 'تلال الجيلي', start: 51, end: 55 },
      ],
    },
    accent: '#bc9cff',
  },
  {
    en: {
      name: 'Crystal Cavern & Grand Finale',
      story: 'At the end of the river, a crystal castle shines above the cavern. Here the Cubimals gather for the grand finale.',
      levels: [
        { name: 'Storm of Colors', start: 61, end: 65 },
        { name: 'Sweet Nightmare', start: 66, end: 70 },
        { name: 'Ticking Clock', start: 71, end: 75 },
      ],
    },
    ar: {
      name: 'كهف البلورات والختام الكبير',
      story: 'عند نهاية النهر، تتلألأ قلعة بلورية فوق الكهف. وهنا تجتمع الكيوبيمالز للاحتفال بالختام الكبير.',
      levels: [
        { name: 'عاصفة الألوان', start: 61, end: 65 },
        { name: 'كابوس حلو', start: 66, end: 70 },
        { name: 'الساعة الحانقة', start: 71, end: 75 },
      ],
    },
    accent: '#7debff',
  },
  {
    en: {
      name: 'Madness',
      story: 'Mad Jester guards a twisting maze where the portal hums, the spikes rise, and every purple crystal whispers a wrong turn.',
      character: 'Mad Jester',
      companions: ['Maze Imp', 'Crazed Eye'],
      props: ['Twisted Portal', 'Spike Trap', 'Labyrinth Key', 'Purple Crystal'],
      levels: [
        { name: 'Wormholes', start: 76, end: 80 },
        { name: 'Magnet & Ice', start: 81, end: 85 },
        { name: 'Upside Down', start: 86, end: 90 },
      ],
    },
    ar: {
      name: 'الجنون',
      story: 'يحرس المهرج المجنون متاهة ملتوية يهمس فيها البوابة، وترتفع فيها الأشواك، وتوشوش كل بلورة بنفسجية باتجاه خاطئ.',
      character: 'المهرج المجنون',
      companions: ['عفريت المتاهة', 'العين المهوسة'],
      props: ['البوابة الملتوية', 'فخ الأشواك', 'مفتاح المتاهة', 'بلورة بنفسجية'],
      levels: [
        { name: 'الثقوب الدودية', start: 76, end: 80 },
        { name: 'المغناطيس والجليد', start: 81, end: 85 },
        { name: 'رأساً على عقب', start: 86, end: 90 },
      ],
    },
    accent: '#c77dff',
  },
  {
    en: {
      name: 'Secrets',
      story: 'Sphinx Guardian sleeps beside the temple door, guarding the ancient tablet and the golden scarab until the secret key turns.',
      character: 'Sphinx Guardian',
      companions: ['Scarab Beetle', 'Anubis Pup'],
      props: ['Ancient Tablet', 'Golden Scarab', 'Secret Key', 'Sandstone Urn'],
      levels: [
        { name: 'Ultimate Chaos', start: 91, end: 95 },
        { name: 'Final Ascent', start: 96, end: 100 },
        { name: 'Crystal Cavern', start: 101, end: 105 },
      ],
    },
    ar: {
      name: 'الأسرار',
      story: 'ينام حارس أبو الهول بجانب باب المعبد، ويحرس اللوح القديم والجعران الذهبي حتى يدور المفتاح السري.',
      character: 'حارس أبو الهول',
      companions: ['خنفساء الجعران', 'جرو أنوبيس'],
      props: ['لوح قديم', 'الجعران الذهبي', 'مفتاح سري', 'جرة رملية'],
      levels: [
        { name: 'الفوضى المطلقة', start: 91, end: 95 },
        { name: 'الصعود الأخير', start: 96, end: 100 },
        { name: 'كهف البلورات', start: 101, end: 105 },
      ],
    },
    accent: '#ffd166',
  },
  {
    en: {
      name: 'Jelly Hills',
      story: 'Gummy Bear King rules the candy hills, where jelly mounds bounce, sugar crystals sparkle, and the syrup cup never runs dry.',
      character: 'Gummy Bear King',
      companions: ['Jelly Slime', 'Gumdrop Sprite'],
      props: ['Candy Tree', 'Jelly Mound', 'Sugar Crystal', 'Sweet Syrup Cup'],
      levels: [
        { name: 'Void Abyss', start: 106, end: 110 },
        { name: 'Aurora Lights', start: 111, end: 115 },
        { name: 'Dusk Realm', start: 116, end: 120 },
      ],
    },
    ar: {
      name: 'تلال الجيلي',
      story: 'يحكم ملك الدببة الهلامية تلال الحلوى، حيث ترتد تلال الجيلي وتتلألأ بلورات السكر ولا يجف كوب الشراب الحلو أبدًا.',
      character: 'ملك الدببة الهلامية',
      companions: ['هلام الجيلي', 'عفريت السكاكر'],
      props: ['شجرة حلوى', 'تلة جيلي', 'بلورة سكر', 'كوب شراب حلو'],
      levels: [
        { name: 'هاوية الفراغ', start: 106, end: 110 },
        { name: 'أضواء الشفق', start: 111, end: 115 },
        { name: 'عالم الغسق', start: 116, end: 120 },
      ],
    },
    accent: '#ff8fc7',
  },
  {
    en: {
      name: 'Skybound Sanctuary',
      story: 'Above the clouds, the crystal shrine awakens. Eight brave Cubimals cross glowing waterfalls, shifting gravity, and a storm of falling stars to light its heart.',
      character: 'Crystal Guardian',
      companions: ['Cloud Cubimal', 'Golden Fox', 'Crystal Panda', 'Crowned Owl', 'Temple Golem', 'Rune Frog', 'Cosmic Bear', 'Star Chick'],
      props: ['Floating Shrine', 'Waterfall Bridges', 'Aurora Crystals', 'Star Gate'],
      levels: [
        { name: 'Cloudfall Crossing', start: 126, end: 127, images: [skyIsland, cloudCubimal], effect: 'Cloud banks drift across the board while crystal falls shimmer below.' },
        { name: 'Golden Guardians', start: 128, end: 129, images: [goldenFox, crownOwl], effect: 'A golden flash flips gravity; match fast before the sky turns.' },
        { name: 'Crystal Heart', start: 130, end: 131, images: [crystalPanda, crystalGolem], effect: 'Prismatic crystals pulse through the shrine and burst into light.' },
        { name: 'Aurora Pools', start: 132, end: 133, images: [runeFrog, cosmicBear], effect: 'Aurora rings ripple outward as color storms sweep the board.' },
        { name: 'Starfall Finale', start: 134, end: 135, images: [cloudCubimal, starChick], effect: 'Timed starbursts light the final guardian’s crystal-heart battle.' },
      ],
    },
    ar: {
      name: 'ملاذ السماء',
      story: 'فوق الغيوم يستيقظ مزار البلورات. يعبر ثمانية من الكيوبيمالز الشجعان شلالات مضيئة وجاذبية متقلبة وعاصفة من النجوم الساقطة لإشعال قلبه.',
      character: 'حارس البلورة',
      companions: ['كيوبيمال الغيمة', 'الثعلب الذهبي', 'الباندا البلورية', 'البومة المتوجة', 'غول المعبد', 'ضفدع الرون', 'الدب الكوني', 'فرخ النجمة'],
      props: ['المزار العائم', 'جسور الشلالات', 'بلورات الشفق', 'بوابة النجوم'],
      levels: [
        { name: 'عبور شلال الغيوم', start: 126, end: 127, images: [skyIsland, cloudCubimal], effect: 'تنجرف الغيوم فوق اللوح وتتوهج الشلالات البلورية في الأسفل.' },
        { name: 'حراس الذهب', start: 128, end: 129, images: [goldenFox, crownOwl], effect: 'ومضة ذهبية تقلب الجاذبية؛ طابق بسرعة قبل أن تتغير السماء.' },
        { name: 'قلب البلورة', start: 130, end: 131, images: [crystalPanda, crystalGolem], effect: 'تنبض البلورات بألوان الطيف في المزار وتنطلق منها ومضات سحرية.' },
        { name: 'برك الشفق', start: 132, end: 133, images: [runeFrog, cosmicBear], effect: 'تتموج حلقات الشفق وتكتسح العاصفة الملونة لوحة اللعب.' },
        { name: 'ختام زخات النجوم', start: 134, end: 135, images: [cloudCubimal, starChick], effect: 'تضيء الانفجارات النجمية المؤقتة معركة حارس قلب البلورة الأخيرة.' },
      ],
    },
    accent: '#75e9ff',
  },
]
