import type { GameId } from '../types';

export interface GameMeta {
  id: GameId;
  title: string;
  shortTitle: string;
  description: string;
  voiceHint: string;
}

export const GAME_LIST: ReadonlyArray<GameMeta> = [
  {
    id: 'emoji',
    title: 'Emoji Bilmece',
    shortTitle: 'Emoji',
    description: 'Emojilere bakıp ya da dinleyip Türkçe karşılığını tahmin et.',
    voiceHint: '“emoji oyunu”',
  },
  {
    id: 'resfebe',
    title: 'Resfebe',
    shortTitle: 'Resfebe',
    description: 'Sayı ve hece kutularını birleştirerek gizli kelimeyi bul.',
    voiceHint: '“resfebe oyna”',
  },
  {
    id: 'riddle',
    title: 'Kelime Bilmece',
    shortTitle: 'Bilmece',
    description: 'Klasik Türkçe bilmeceleri sesle veya yazarak çöz.',
    voiceHint: '“kelime bilmece”',
  },
  {
    id: 'chain',
    title: 'Zincirleme Kelime',
    shortTitle: 'Zincirleme',
    description: 'Söylenen kelimenin son harfiyle başlayan yeni bir kelime söyle.',
    voiceHint: '“zincirleme kelime”',
  },
  {
    id: 'hangman',
    title: 'Adam Asmaca',
    shortTitle: 'Adam Asmaca',
    description: 'Harf veya kelime tahmin ederek 6 hak içinde gizli kelimeyi bul.',
    voiceHint: '“adam asmaca”',
  },
  {
    id: 'math',
    title: 'Hızlı Matematik',
    shortTitle: 'Matematik',
    description: 'Artan zorlukta zihinden işlem sorularını hızla çöz.',
    voiceHint: '“matematik oyunu”',
  },
  {
    id: 'story',
    title: 'Birlikte Hikâye',
    shortTitle: 'Hikâye',
    description: 'Bir cümle sen ekle, bir cümle Guddusi devam ettirsin.',
    voiceHint: '“birlikte hikâye”',
  },
];

const HANGMAN_WORDS: ReadonlyArray<{ word: string; hint: string }> = [
  { word: 'istanbul', hint: 'İki kıtayı birleştiren tarihi şehir.' },
  { word: 'gökkuşağı', hint: 'Yağmur sonrası gökyüzünde çıkan renk kemeri.' },
  { word: 'kütüphane', hint: 'Binlerce kitabın sessizce okunduğu yer.' },
  { word: 'astronot', hint: 'Uzaya giden kaşif.' },
  { word: 'çikolata', hint: 'Kakaodan yapılan tatlı lezzet.' },
  { word: 'kaplumbağa', hint: 'Evini sırtında taşıyan yavaş hayvan.' },
  { word: 'bisiklet', hint: 'İki tekerlekli, pedallı ulaşım aracı.' },
  { word: 'teleskop', hint: 'Yıldızları ve gezegenleri yakınlaştıran araç.' },
  { word: 'kalorifer', hint: 'Kışın evi ısıtan radyatör sistemi.' },
  { word: 'helikopter', hint: 'Tepesinde dönen pervaneyle havalanan araç.' },
  { word: 'bilgisayar', hint: 'Kod yazdığımız, oyun oynadığımız elektronik cihaz.' },
  { word: 'salatalık', hint: 'Yeşil, ferah, kahvaltılık sebze.' },
  { word: 'kelebek', hint: 'Tırtıldan çıkıp rengarenk kanatlanan böcek.' },
  { word: 'karadeniz', hint: 'Türkiye’nin kuzeyindeki hırçın deniz.' },
];

const STORY_OPENERS: ReadonlyArray<string> = [
  'Yağmurlu bir İstanbul akşamında eski bir kitapçı kapısında gizemli bir mektup bulundu.',
  'Küçük bir kasabanın saat kulesi tam gece yarısı geriye doğru dönmeye başladı.',
  'Uzay istasyonundaki telsizden aniden neşeli bir kedi miyavlaması duyuldu.',
  'Pazardan alınan antika bir pusula kuzey yerine hep evin bahçesini gösteriyordu.',
];

const STORY_CONTINUATIONS: ReadonlyArray<string> = [
  'Tam o sırada gökyüzünde mor bir ışık parladı ve uzaktan hafif bir müzik sesi yükseldi.',
  'Merakına yenilip birkaç adım daha ilerledi; yerde altın renginde küçük bir anahtar duruyordu.',
  'Bir anda rüzgar dindi ve arkasından tanıdık bir ses “Sakın korkma, seni bekliyorduk!” dedi.',
  'Not defterini açıp gördüğü her şeyi çizdi ama bir detay eksikti: kapının arkasındaki gölge.',
  'O an bunun sıradan bir gün olmadığını anladı ve gülümseyerek sıradaki ipucuna yöneldi.',
  'Tam geri dönecekken eski radyodan kendi adını fısıldayan garip bir yayın başladı.',
];

export interface GameStats {
  totalScore: number;
  bestStreak: number;
  gamesPlayed: number;
  bestByGame: Partial<Record<GameId, number>>;
}

const GAME_STATS_KEY = 'guddusi_game_stats_v1';

export function loadGameStats(): GameStats {
  try {
    const raw = localStorage.getItem(GAME_STATS_KEY);
    if (!raw) return { totalScore: 0, bestStreak: 0, gamesPlayed: 0, bestByGame: {} };
    const p = JSON.parse(raw) as Partial<GameStats>;
    return {
      totalScore: typeof p.totalScore === 'number' ? p.totalScore : 0,
      bestStreak: typeof p.bestStreak === 'number' ? p.bestStreak : 0,
      gamesPlayed: typeof p.gamesPlayed === 'number' ? p.gamesPlayed : 0,
      bestByGame: p.bestByGame && typeof p.bestByGame === 'object' ? p.bestByGame : {},
    };
  } catch {
    return { totalScore: 0, bestStreak: 0, gamesPlayed: 0, bestByGame: {} };
  }
}

export function saveGameStats(stats: GameStats): void {
  try {
    localStorage.setItem(GAME_STATS_KEY, JSON.stringify(stats));
  } catch {
    // ignore storage errors
  }
}

export function recordGameProgress(
  stats: GameStats,
  gameId: GameId,
  scoreDelta: number,
  currentScore: number,
  currentStreak: number,
  isNewGame = false,
): GameStats {
  const prevBest = stats.bestByGame[gameId] ?? 0;
  const next: GameStats = {
    totalScore: stats.totalScore + Math.max(0, scoreDelta),
    bestStreak: Math.max(stats.bestStreak, currentStreak),
    gamesPlayed: stats.gamesPlayed + (isNewGame ? 1 : 0),
    bestByGame: {
      ...stats.bestByGame,
      [gameId]: Math.max(prevBest, currentScore),
    },
  };
  saveGameStats(next);
  return next;
}

export function getUnlockedBadges(stats: GameStats): string[] {
  const badges: string[] = [];
  if (stats.totalScore >= 1) badges.push('İlk Puan');
  if (stats.bestStreak >= 3) badges.push('Seri Avcısı');
  if (stats.totalScore >= 15) badges.push('Bilge');
  if (stats.totalScore >= 40) badges.push('Oyun Ustası');
  if (Object.keys(stats.bestByGame).length >= 4) badges.push('Çok Yönlü');
  if (stats.gamesPlayed >= 10) badges.push('Müdavim');
  return badges;
}

interface EmojiPuzzle {
  emojis: string;
  answers: readonly string[];
  displayAnswer: string;
  hint: string;
  spoken: string;
}

interface ResfebePuzzle {
  tiles: readonly string[];
  answers: readonly string[];
  displayAnswer: string;
  hint: string;
  spoken: string;
}

interface RiddlePuzzle {
  question: string;
  answers: readonly string[];
  displayAnswer: string;
  hint: string;
}

const EMOJI_PUZZLES: ReadonlyArray<EmojiPuzzle> = [
  { emojis: '☀️🌻', answers: ['ayçiçeği', 'aycicegi', 'günebakan', 'gunebakan'], displayAnswer: 'Ayçiçeği', hint: 'Güneşe dönen sarı büyük çiçek.', spoken: 'Güneş ve sarı çiçek emojisi var. Bu ne olabilir?' },
  { emojis: '🐝🍯', answers: ['bal', 'arı balı', 'ari bali'], displayAnswer: 'Bal', hint: 'Kahvaltıda yenir, arılar yapar.', spoken: 'Arı ve kavanoz emojisi var. Tahminin nedir?' },
  { emojis: '🧊🐻‍❄️', answers: ['kutup ayısı', 'kutup ayisi'], displayAnswer: 'Kutup ayısı', hint: 'Buzullarda yaşayan bembeyaz büyük hayvan.', spoken: 'Buz ve beyaz ayı emojisi. Bu hangi hayvan?' },
  { emojis: '🌧️🌈', answers: ['gökkuşağı', 'gokkusagi'], displayAnswer: 'Gökkuşağı', hint: 'Yağmurdan sonra gökyüzünde yedi renk çıkar.', spoken: 'Yağmur bulutu ve renkli kemer emojisi. Bu nedir?' },
  { emojis: '🦁👑', answers: ['aslan kral'], displayAnswer: 'Aslan Kral', hint: 'Çok meşhur bir animasyon filmi.', spoken: 'Aslan ve taç emojisi. Hangi meşhur film?' },
  { emojis: '🍞🧈🧀', answers: ['kahvaltı', 'kahvalti'], displayAnswer: 'Kahvaltı', hint: 'Sabahları yapılan ilk öğün.', spoken: 'Ekmek, tereyağı ve peynir emojileri var. Nedir bu?' },
  { emojis: '🔥🚒', answers: ['itfaiye', 'yangın', 'yangin'], displayAnswer: 'İtfaiye', hint: 'Ateş çıkınca yardıma gelen kırmızı araç.', spoken: 'Ateş ve kırmızı araç emojisi var. Nedir bu?' },
  { emojis: '🎂🎉🎁', answers: ['doğum günü', 'dogum gunu'], displayAnswer: 'Doğum günü', hint: 'Yılda bir kez pasta üfleyerek kutlanır.', spoken: 'Pasta, konfeti ve hediye paketi emojileri. Nedir bu?' },
  { emojis: '⚽🥅', answers: ['futbol', 'gol'], displayAnswer: 'Futbol', hint: 'On birer kişiyle topla oynanan spor.', spoken: 'Top ve kale emojisi var. Hangi spor?' },
  { emojis: '❄️☃️', answers: ['kardan adam'], displayAnswer: 'Kardan adam', hint: 'Kışın kardan yuvarlayarak yapılır, burnu havuçtur.', spoken: 'Kar tanesi ve kardan figür. Ne bu?' },
  { emojis: '🍿🎬', answers: ['sinema', 'film'], displayAnswer: 'Sinema', hint: 'Patlamış mısır eşliğinde dev ekranda izlenir.', spoken: 'Patlamış mısır ve klaket emojisi. Neresi ya da ne bu?' },
  { emojis: '✈️🧳', answers: ['tatil', 'seyahat', 'yolculuk'], displayAnswer: 'Tatil', hint: 'Valiz hazırlayıp dinlenmeye gidilir.', spoken: 'Uçak ve bavul emojisi var. Bu neyi anlatıyor?' },
  { emojis: '🦷🪥', answers: ['diş fırçası', 'dis fircasi', 'diş fırçalama', 'dis fircalama'], displayAnswer: 'Diş fırçalama', hint: 'Sabah akşam yaptığımız ağız bakımı.', spoken: 'Diş ve fırça emojisi var. Nedir bu?' },
  { emojis: '🌲🔥⛺', answers: ['kamp', 'kamp yapmak'], displayAnswer: 'Kamp', hint: 'Doğada çadır kurup ateş yakılır.', spoken: 'Çam ağacı, ateş ve çadır emojisi. Nedir bu?' },
  { emojis: '🎸🎵', answers: ['müzik', 'muzik', 'gitar'], displayAnswer: 'Müzik', hint: 'Kulaklıkla dinlediğimiz en güzel sanat.', spoken: 'Gitar ve nota emojisi. Bu neyi simgeliyor?' },
  { emojis: '🐟🌊', answers: ['balık', 'balik'], displayAnswer: 'Balık', hint: 'Denizde yüzen pullu canlı.', spoken: 'Balık ve dalga emojisi. Kolay soru, ne bu?' },
  { emojis: '🚗⛽', answers: ['benzinlik', 'benzin', 'akaryakıt', 'akaryakit'], displayAnswer: 'Benzinlik', hint: 'Arabaların yakıt aldığı istasyon.', spoken: 'Araba ve pompa emojisi var. Neresi bu?' },
  { emojis: '🌙💤', answers: ['uyku', 'uyumak'], displayAnswer: 'Uyku', hint: 'Gece olunca hepimizin ihtiyacı.', spoken: 'Ay ve uyuma işareti var. Nedir bu?' },
];

const RESFEBE_PUZZLES: ReadonlyArray<ResfebePuzzle> = [
  { tiles: ['100', 'ME'], answers: ['yüzme', 'yuzme'], displayAnswer: 'Yüzme', hint: 'Yüz sayısı artı ME hecesi. Denizde yapılan spor.', spoken: 'Yüz sayısı ve yanında M E hecesi. Birleştirince ne olur?' },
  { tiles: ['100', 'ÜK'], answers: ['yüzük', 'yuzuk'], displayAnswer: 'Yüzük', hint: 'Yüz sayısı artı ÜK. Parmağa takılır.', spoken: 'Yüz sayısı ve yanında Ü K hecesi. Hangi kelime?' },
  { tiles: ['100', 'BAŞI'], answers: ['yüzbaşı', 'yuzbasi'], displayAnswer: 'Yüzbaşı', hint: 'Yüz sayısı artı BAŞI. Bir askerî rütbe.', spoken: 'Yüz sayısı ve yanında başı kelimesi. Nedir?' },
  { tiles: ['1000', 'A'], answers: ['bina'], displayAnswer: 'Bina', hint: 'Bin sayısı artı A harfi. İçinde yaşadığımız yapı.', spoken: 'Bin sayısı ve yanında A harfi. Birleştirince ne çıkar?' },
  { tiles: ['10', 'UR'], answers: ['onur'], displayAnswer: 'Onur', hint: 'On sayısı artı UR hecesi. Bir isim ve güzel bir değer.', spoken: 'On sayısı ve yanında U R hecesi. Hangi kelime?' },
  { tiles: ['2', 'Z'], answers: ['ikiz'], displayAnswer: 'İkiz', hint: 'İki sayısı artı Z harfi. Aynı gün doğan kardeşler.', spoken: 'İki sayısı ve yanında Z harfi. Nedir bu?' },
  { tiles: ['EL', 'MA'], answers: ['elma'], displayAnswer: 'Elma', hint: 'Kırmızı veya yeşil, kıtır bir meyve.', spoken: 'El ve ma hecelerini birleştir. Ne çıkar?' },
  { tiles: ['KA', 'LEM'], answers: ['kalem'], displayAnswer: 'Kalem', hint: 'Yazı yazmak için kullanırız.', spoken: 'Ka ve lem hecelerini birleştir. Hangi eşya?' },
  { tiles: ['AT', 'LI'], answers: ['atlı', 'atli'], displayAnswer: 'Atlı', hint: 'At üstünde giden kişi.', spoken: 'At ve lı heceleri yan yana. Nedir?' },
  { tiles: ['GÖZ', 'LÜK'], answers: ['gözlük', 'gozluk'], displayAnswer: 'Gözlük', hint: 'Daha net görmek veya güneşten korunmak için takılır.', spoken: 'Göz ve lük heceleri. Hangi kelime?' },
  { tiles: ['BAL', 'IK'], answers: ['balık', 'balik'], displayAnswer: 'Balık', hint: 'Bal artı IK. Denizde yaşar.', spoken: 'Bal ve ık heceleri birleşirse ne olur?' },
  { tiles: ['SU', 'ALTI'], answers: ['sualtı', 'sualti', 'su altı', 'su alti'], displayAnswer: 'Sualtı', hint: 'Deniz yüzeyinin hemen altında kalan dünya.', spoken: 'Su ve altı kelimelerini birleştir. Nedir?' },
  { tiles: ['BAŞ', 'KENT'], answers: ['başkent', 'baskent'], displayAnswer: 'Başkent', hint: 'Bir ülkenin yönetim şehri.', spoken: 'Baş ve kent birleşince ne olur?' },
  { tiles: ['ÇAY', 'DAN', 'LIK'], answers: ['çaydanlık', 'caydanlik'], displayAnswer: 'Çaydanlık', hint: 'Mutfakta çay demlediğimiz kap.', spoken: 'Çay, dan ve lık hecelerini birleştir. Nedir?' },
  { tiles: ['GÜL', 'ÜM', 'SE'], answers: ['gülümse', 'gulumse'], displayAnswer: 'Gülümse', hint: 'Yüzünde tatlı bir tebessüm olsun.', spoken: 'Gül, üm ve se hecelerini birleştir. Ne çıkıyor?' },
  { tiles: ['BUZ', 'DOLABI'], answers: ['buzdolabı', 'buzdolabi', 'buz dolabı', 'buz dolabi'], displayAnswer: 'Buzdolabı', hint: 'Yiyecekleri soğuk tutan beyaz eşya.', spoken: 'Buz ve dolabı yan yana. Hangi eşya?' },
];

const RIDDLE_PUZZLES: ReadonlyArray<RiddlePuzzle> = [
  { question: 'Çarşıdan aldım bir tane, eve geldim bin tane.', answers: ['nar'], displayAnswer: 'Nar', hint: 'Kırmızı, taneli bir kış meyvesi.' },
  { question: 'Sıra sıra odalar, birbirini kovalar.', answers: ['tren'], displayAnswer: 'Tren', hint: 'Raylarda giden uzun ulaşım aracı.' },
  { question: 'Ben giderim o gider, üstümde gölge eder.', answers: ['şemsiye', 'semsiye'], displayAnswer: 'Şemsiye', hint: 'Yağmurda ve güneşte başımızın üstünde açarız.' },
  { question: 'Akşam baktım çok idi, sabah baktım yok idi.', answers: ['yıldız', 'yildiz', 'yıldızlar', 'yildizlar'], displayAnswer: 'Yıldız', hint: 'Gece gökyüzünde parlarlar.' },
  { question: 'Sırtında ev taşır, yavaş yavaş yürür.', answers: ['kaplumbağa', 'kaplumbaga', 'salyangoz'], displayAnswer: 'Kaplumbağa', hint: 'Kabuklu ve sabırlı bir hayvan.' },
  { question: 'Kuyruğu var at değil, kanadı var kuş değil.', answers: ['balık', 'balik'], displayAnswer: 'Balık', hint: 'Suda yaşar.' },
  { question: 'Ne eli var ne ayağı, kilitli kapıyı açar.', answers: ['anahtar'], displayAnswer: 'Anahtar', hint: 'Cebimizde taşıdığımız metal eşya.' },
  { question: 'Dört ayağı var ama yürüyemez, üstünde yemek yenir.', answers: ['masa'], displayAnswer: 'Masa', hint: 'Salon ve mutfağın vazgeçilmezi.' },
  { question: 'Yazın giyinir, kışın soyunur.', answers: ['ağaç', 'agac'], displayAnswer: 'Ağaç', hint: 'Sonbaharda yapraklarını döker.' },
  { question: 'Gündüzleri ısıtır, gece olunca batar.', answers: ['güneş', 'gunes'], displayAnswer: 'Güneş', hint: 'Dünyamızın ışık kaynağı.' },
  { question: 'Elinde değil, cebinde değil ama hep seninle yürür.', answers: ['gölge', 'golge'], displayAnswer: 'Gölge', hint: 'Işık vurunca yere düşer.' },
  { question: 'İki camlı pencere, bakıp durur her yere.', answers: ['gözlük', 'gozluk'], displayAnswer: 'Gözlük', hint: 'Burnun üstünde durur.' },
  { question: 'Kışın uyur, balı çok sever, kocaman tüylüdür.', answers: ['ayı', 'ayi'], displayAnswer: 'Ayı', hint: 'Ormanın dev misafiri.' },
  { question: 'Bacakları uzun, boynu çok uzun; yüksek ağaçtan yaprak yer.', answers: ['zürafa', 'zurafa'], displayAnswer: 'Zürafa', hint: 'Benekli uzun boyunlu hayvan.' },
  { question: 'Sabah öter uyanırız, kümeste yaşar.', answers: ['horoz'], displayAnswer: 'Horoz', hint: 'Ü-ü-rü-üü diye ses çıkarır.' },
  { question: 'Beyazdır, soğuktur, kışın gökten sessizce yağar.', answers: ['kar'], displayAnswer: 'Kar', hint: 'Çocukların kartopu oynadığı şey.' },
];

const CHAIN_WORDS: ReadonlyArray<string> = [
  // A
  'armut', 'aslan', 'araba', 'ayna', 'altın', 'ada', 'ağaç', 'akşam', 'ankara', 'anahtar', 'ateş', 'avlu',
  // B
  'balık', 'bardak', 'bulut', 'bayrak', 'bisiklet', 'bahçe', 'börek', 'badem', 'bina', 'buzdolabı', 'bilet',
  // C / Ç
  'ceket', 'ceviz', 'cam', 'cuma', 'cüzdan', 'çay', 'çiçek', 'çorba', 'çanta', 'çikolata', 'çekiç', 'çocuk',
  // D
  'deniz', 'defter', 'duvar', 'dalga', 'davul', 'dondurma', 'dağ', 'dost', 'düğme', 'doktor',
  // E
  'elma', 'ekmek', 'ev', 'erik', 'elbise', 'etkileşim', 'ekran', 'eczane', 'eşya', 'ejderha',
  // F
  'fındık', 'fener', 'fırın', 'fidan', 'futbol', 'film', 'fil', 'fıstık', 'fincan',
  // G
  'güneş', 'gemi', 'gözlük', 'göl', 'gitar', 'gül', 'gazete', 'gece', 'gün', 'geyik',
  // H
  'halı', 'havuç', 'hava', 'harita', 'hamur', 'horoz', 'hastane', 'hayal', 'hediye', 'hilal',
  // I / İ
  'ırmak', 'ışık', 'ısırgan', 'ıspanak', 'istanbul', 'incir', 'iğne', 'ip', 'inek', 'isim', 'istasyon',
  // J
  'jeton', 'jel', 'jandarma', 'jüri',
  // K
  'kalem', 'kitap', 'kedi', 'köpek', 'kapı', 'kahve', 'karpuz', 'kutu', 'kış', 'kuş', 'köprü', 'kral',
  // L
  'limon', 'lamba', 'lale', 'lokum', 'liman', 'leylek', 'liste', 'lastik',
  // M
  'masa', 'muz', 'makas', 'mavi', 'meyve', 'mektup', 'müzik', 'motor', 'martı', 'merdiven', 'mimar',
  // N
  'nar', 'nefes', 'nehir', 'nane', 'nokta', 'nisan', 'nohut', 'nota',
  // O / Ö
  'okul', 'orman', 'oda', 'otobüs', 'oyun', 'okyanus', 'ot', 'ördek', 'öğretmen', 'örümcek', 'özlem', 'öküz',
  // P
  'pencere', 'pasta', 'portakal', 'peynir', 'para', 'park', 'pazar', 'pilav', 'penguen', 'perde',
  // R
  'radyo', 'resim', 'renk', 'rüzgar', 'roman', 'rakam', 'roket', 'rüya',
  // S / Ş
  'saat', 'su', 'sabun', 'sepet', 'sınıf', 'sokak', 'sinema', 'simit', 'sandalye', 'sevgi',
  'şemsiye', 'şehir', 'şeker', 'şarkı', 'şapka', 'şelale', 'şişe',
  // T
  'tabak', 'top', 'tren', 'tahta', 'tarak', 'turp', 'telefon', 'tatil', 'tavşan', 'tuz', 'tencere',
  // U / Ü
  'uçak', 'uyku', 'umut', 'uzay', 'usta', 'un', 'üzüm', 'ülke', 'üçgen', 'ünlü',
  // V
  'vazo', 'vapur', 'valiz', 'vişne', 'vakit', 'veda',
  // Y
  'yıldız', 'yol', 'yaprak', 'yatak', 'yaz', 'yağmur', 'yüzük', 'yumurta', 'yoğurt', 'yılan',
  // Z
  'zeytin', 'zaman', 'zil', 'zürafa', 'zincir', 'zarf', 'zebra',
];

export interface ActiveGameState {
  id: GameId;
  score: number;
  streak: number;
  currentIndex: number;
  usedIndices: number[];
  timedMode?: boolean;
  endsAt?: number;
  // For word chain
  lastWord?: string;
  requiredLetter?: string;
  usedWords?: string[];
  // For hangman
  hangmanWord?: string;
  hangmanGuessed?: string[];
  hangmanLives?: number;
  // For fast math
  mathQuestion?: string;
  mathAnswer?: number;
  // For collaborative story
  storyTurns?: string[];
}

export interface GameTurnResult {
  nextState: ActiveGameState | null;
  text: string;
  rebusTiles?: string[];
  emojiClue?: string;
  gameTag?: GameId;
  ended?: boolean;
}

const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

function normalizeAnswer(raw: string): string {
  return raw
    .toLocaleLowerCase('tr-TR')
    .replace(/[!?.·,_\-'"’`]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripAnswerPrefixes(norm: string): string {
  return norm
    .replace(/^(?:cevab[ıi]m|cevap|bence|tahminim|kelimem|benim kelimem|bunun cevab[ıi]|san[ıi]r[ıi]m)\s+/i, '')
    .trim();
}

function pickUnusedIndex(total: number, used: number[]): { index: number; resetUsed: number[] } {
  const available: number[] = [];
  for (let i = 0; i < total; i += 1) {
    if (!used.includes(i)) available.push(i);
  }
  if (available.length === 0) {
    const fresh = Math.floor(Math.random() * total);
    return { index: fresh, resetUsed: [fresh] };
  }
  const index = pick(available);
  return { index, resetUsed: [...used, index] };
}

function capitalizeTr(word: string): string {
  if (!word) return word;
  return word.charAt(0).toLocaleUpperCase('tr-TR') + word.slice(1);
}

function getLastLetterTr(word: string): string {
  const clean = word.toLocaleLowerCase('tr-TR').trim();
  return clean.charAt(clean.length - 1);
}

function pickChainWord(requiredLetter: string, usedWords: string[]): string | null {
  const target = requiredLetter.toLocaleLowerCase('tr-TR');
  const usedSet = new Set(usedWords);
  const candidates = CHAIN_WORDS.filter(
    (w) => !usedSet.has(w) && w.charAt(0) === target,
  );
  if (candidates.length === 0) return null;
  return pick(candidates);
}

export function detectGameCommand(raw: string): GameId | 'menu' | null {
  const norm = normalizeAnswer(raw);
  if (!norm) return null;

  if (/\b(?:emoji)\s*(?:oyun\w*|bilmece\w*|oyna\w*|başla\w*|basla\w*)\b|\bemoji\s+art\b/.test(norm)) {
    return 'emoji';
  }
  if (/\bresfebe\b/.test(norm)) {
    return 'resfebe';
  }
  if (/\b(?:kelime\s+bilmece|bilmece\s*(?:oyna\w*|sor\w*|oyun\w*)|bilmece)\b/.test(norm)) {
    return 'riddle';
  }
  if (/\b(?:zincirleme|kelime\s+zincir\w*|son\s+harf)\b/.test(norm)) {
    return 'chain';
  }
  if (/\b(?:adam\s+asmaca|asmaca|kelime\s+tahmin)\b/.test(norm)) {
    return 'hangman';
  }
  if (/\b(?:h[ıi]zl[ıi]\s+matematik|matematik\s+oyun\w*|matematik\s+d[üu]ello\w*|hesap\s+yar[ıi][şs]\w*)\b/.test(norm)) {
    return 'math';
  }
  if (/\b(?:birlikte\s+hik[âa]ye|hik[âa]ye\s+tamamla|hik[âa]ye\s+oyun\w*|hik[âa]ye\s+yazal[ıi]m)\b/.test(norm)) {
    return 'story';
  }
  if (/\b(?:oyun\s+oynayal[ıi]m|oyun\s+oyna|oyun\s+a[çc]|oyunlar)\b/.test(norm)) {
    return 'menu';
  }
  return null;
}

function makeMathQuestion(score: number): { q: string; ans: number } {
  const level = score >= 8 ? 3 : score >= 4 ? 2 : 1;
  const max = level === 1 ? 15 : level === 2 ? 35 : 60;
  const ops = level === 1 ? ['+', '-'] : ['+', '-', '×'];
  const op = pick(ops);
  if (op === '×') {
    const a = 2 + Math.floor(Math.random() * (level === 2 ? 9 : 13));
    const b = 2 + Math.floor(Math.random() * (level === 2 ? 9 : 12));
    return { q: `${a} × ${b} = ?`, ans: a * b };
  }
  const a = 1 + Math.floor(Math.random() * max);
  const b = 1 + Math.floor(Math.random() * max);
  if (op === '-') {
    const hi = Math.max(a, b);
    const lo = Math.min(a, b);
    return { q: `${hi} - ${lo} = ?`, ans: hi - lo };
  }
  return { q: `${a} + ${b} = ?`, ans: a + b };
}

function renderHangmanMask(word: string, guessed: string[]): string {
  return word
    .split('')
    .map((ch) => (ch === ' ' ? '  ' : guessed.includes(ch) ? ch.toLocaleUpperCase('tr-TR') : '_'))
    .join(' ');
}

export function startGame(id: GameId, timedMode = false): GameTurnResult {
  const timerMeta = timedMode ? { timedMode: true, endsAt: Date.now() + 60_000 } : {};
  const timerNote = timedMode ? ' (60 sn süreli yarış başladı!)' : '';

  if (id === 'emoji') {
    const { index, resetUsed } = pickUnusedIndex(EMOJI_PUZZLES.length, []);
    const puzzle = EMOJI_PUZZLES[index];
    return {
      nextState: { id: 'emoji', score: 0, streak: 0, currentIndex: index, usedIndices: resetUsed, ...timerMeta },
      gameTag: 'emoji',
      emojiClue: puzzle.emojis,
      text: `Emoji Bilmece başladı!${timerNote} ${puzzle.spoken}\n(İpucu için “ipucu”, geçmek için “pas”, çıkmak için “bitir” diyebilirsin.)`,
    };
  }

  if (id === 'resfebe') {
    const { index, resetUsed } = pickUnusedIndex(RESFEBE_PUZZLES.length, []);
    const puzzle = RESFEBE_PUZZLES[index];
    return {
      nextState: { id: 'resfebe', score: 0, streak: 0, currentIndex: index, usedIndices: resetUsed, ...timerMeta },
      gameTag: 'resfebe',
      rebusTiles: [...puzzle.tiles],
      text: `Resfebe başladı!${timerNote} ${puzzle.spoken}\n(İpucu için “ipucu”, geçmek için “pas”, çıkmak için “bitir” diyebilirsin.)`,
    };
  }

  if (id === 'riddle') {
    const { index, resetUsed } = pickUnusedIndex(RIDDLE_PUZZLES.length, []);
    const puzzle = RIDDLE_PUZZLES[index];
    return {
      nextState: { id: 'riddle', score: 0, streak: 0, currentIndex: index, usedIndices: resetUsed, ...timerMeta },
      gameTag: 'riddle',
      text: `Kelime Bilmece başladı!${timerNote} ${puzzle.question}\n(İpucu için “ipucu”, geçmek için “pas”, çıkmak için “bitir” diyebilirsin.)`,
    };
  }

  if (id === 'hangman') {
    const { index, resetUsed } = pickUnusedIndex(HANGMAN_WORDS.length, []);
    const entry = HANGMAN_WORDS[index];
    return {
      nextState: {
        id: 'hangman',
        score: 0,
        streak: 0,
        currentIndex: index,
        usedIndices: resetUsed,
        hangmanWord: entry.word,
        hangmanGuessed: [],
        hangmanLives: 6,
        ...timerMeta,
      },
      gameTag: 'hangman',
      text: `Adam Asmaca başladı!${timerNote}\n${renderHangmanMask(entry.word, [])}\nKalan hak: 6 · Tek bir harf veya tüm kelimeyi tahmin et!`,
    };
  }

  if (id === 'math') {
    const m = makeMathQuestion(0);
    return {
      nextState: {
        id: 'math',
        score: 0,
        streak: 0,
        currentIndex: 0,
        usedIndices: [],
        mathQuestion: m.q,
        mathAnswer: m.ans,
        ...timerMeta,
      },
      gameTag: 'math',
      text: `Hızlı Matematik başladı!${timerNote}\nİlk soru: ${m.q}`,
    };
  }

  if (id === 'story') {
    const opener = pick(STORY_OPENERS);
    return {
      nextState: {
        id: 'story',
        score: 0,
        streak: 0,
        currentIndex: 0,
        usedIndices: [],
        storyTurns: [opener],
      },
      gameTag: 'story',
      text: `Birlikte Hikâye başladı!\n${opener}\n\nŞimdi bir cümle de sen ekle abi! (Çıkmak için “bitir” yaz.)`,
    };
  }

  // Word chain
  const starterCandidates = ['masa', 'elma', 'kalem', 'deniz', 'güneş', 'kitap', 'balık', 'araba', 'çiçek'];
  const firstWord = pick(starterCandidates);
  const reqLetter = getLastLetterTr(firstWord);
  return {
    nextState: {
      id: 'chain',
      score: 0,
      streak: 0,
      currentIndex: 0,
      usedIndices: [],
      lastWord: firstWord,
      requiredLetter: reqLetter,
      usedWords: [firstWord],
      ...timerMeta,
    },
    gameTag: 'chain',
    text: `Zincirleme Kelime başladı!${timerNote} İlk kelime: “${capitalizeTr(firstWord)}”. Şimdi “${reqLetter.toLocaleUpperCase('tr-TR')}” harfiyle başlayan bir kelime söyle!`,
  };
}

function nextPromptFor(state: ActiveGameState, prefixText: string): GameTurnResult {
  if (state.id === 'emoji') {
    const { index, resetUsed } = pickUnusedIndex(EMOJI_PUZZLES.length, state.usedIndices);
    const puzzle = EMOJI_PUZZLES[index];
    return {
      nextState: { ...state, currentIndex: index, usedIndices: resetUsed },
      gameTag: 'emoji',
      emojiClue: puzzle.emojis,
      text: `${prefixText}\nSıradaki emoji bilmece: ${puzzle.spoken}`,
    };
  }

  if (state.id === 'resfebe') {
    const { index, resetUsed } = pickUnusedIndex(RESFEBE_PUZZLES.length, state.usedIndices);
    const puzzle = RESFEBE_PUZZLES[index];
    return {
      nextState: { ...state, currentIndex: index, usedIndices: resetUsed },
      gameTag: 'resfebe',
      rebusTiles: [...puzzle.tiles],
      text: `${prefixText}\nSıradaki resfebe: ${puzzle.spoken}`,
    };
  }

  if (state.id === 'riddle') {
    const { index, resetUsed } = pickUnusedIndex(RIDDLE_PUZZLES.length, state.usedIndices);
    const puzzle = RIDDLE_PUZZLES[index];
    return {
      nextState: { ...state, currentIndex: index, usedIndices: resetUsed },
      gameTag: 'riddle',
      text: `${prefixText}\nSıradaki bilmece: ${puzzle.question}`,
    };
  }

  if (state.id === 'hangman') {
    const { index, resetUsed } = pickUnusedIndex(HANGMAN_WORDS.length, state.usedIndices);
    const entry = HANGMAN_WORDS[index];
    return {
      nextState: {
        ...state,
        currentIndex: index,
        usedIndices: resetUsed,
        hangmanWord: entry.word,
        hangmanGuessed: [],
        hangmanLives: 6,
      },
      gameTag: 'hangman',
      text: `${prefixText}\nYeni kelime:\n${renderHangmanMask(entry.word, [])}\nKalan hak: 6`,
    };
  }

  if (state.id === 'math') {
    const m = makeMathQuestion(state.score);
    return {
      nextState: {
        ...state,
        mathQuestion: m.q,
        mathAnswer: m.ans,
      },
      gameTag: 'math',
      text: `${prefixText}\nSıradaki soru: ${m.q}`,
    };
  }

  const req = state.requiredLetter ?? 'a';
  const fresh = pickChainWord(req, state.usedWords ?? []) ?? pick(CHAIN_WORDS);
  const nextReq = getLastLetterTr(fresh);
  return {
    nextState: {
      ...state,
      lastWord: fresh,
      requiredLetter: nextReq,
      usedWords: [...(state.usedWords ?? []), fresh],
    },
    gameTag: 'chain',
    text: `${prefixText}\nYeni kelime: “${capitalizeTr(fresh)}”. Şimdi “${nextReq.toLocaleUpperCase('tr-TR')}” harfiyle devam et!`,
  };
}

export function processGameTurn(state: ActiveGameState, rawInput: string): GameTurnResult {
  const norm = normalizeAnswer(rawInput);
  const cleaned = stripAnswerPrefixes(norm);

  // Switch game directly mid-game if requested
  const maybeSwitch = detectGameCommand(rawInput);
  if (maybeSwitch && maybeSwitch !== 'menu' && maybeSwitch !== state.id) {
    return startGame(maybeSwitch);
  }

  // Exit game
  if (
    /^(?:ç[ıi]k|bitir|dur|b[ıi]rak|yeter|kapat|iptal|oyunu bitir|oyundan ç[ıi]k|oyundan cik)$/.test(
      norm,
    )
  ) {
    return {
      nextState: null,
      ended: true,
      gameTag: state.id,
      text: `Oyun bitti! Toplam skorun: ${state.score}. İstediğin zaman tekrar oynayabiliriz abi.`,
    };
  }

  // Hint
  if (/^(?:ipucu|yard[ıi]m|kopya|ipucu ver|yard[ıi]m et)$/.test(norm)) {
    if (state.id === 'emoji') {
      const p = EMOJI_PUZZLES[state.currentIndex];
      return {
        nextState: state,
        gameTag: 'emoji',
        emojiClue: p.emojis,
        text: `İpucu: ${p.hint}`,
      };
    }
    if (state.id === 'resfebe') {
      const p = RESFEBE_PUZZLES[state.currentIndex];
      return {
        nextState: state,
        gameTag: 'resfebe',
        rebusTiles: [...p.tiles],
        text: `İpucu: ${p.hint}`,
      };
    }
    if (state.id === 'riddle') {
      const p = RIDDLE_PUZZLES[state.currentIndex];
      return {
        nextState: state,
        gameTag: 'riddle',
        text: `İpucu: ${p.hint}`,
      };
    }
    if (state.id === 'hangman') {
      const p = HANGMAN_WORDS[state.currentIndex];
      return {
        nextState: state,
        gameTag: 'hangman',
        text: `İpucu: ${p.hint}\n${renderHangmanMask(state.hangmanWord ?? p.word, state.hangmanGuessed ?? [])}`,
      };
    }
    if (state.id === 'math') {
      return {
        nextState: state,
        gameTag: 'math',
        text: `Soru: ${state.mathQuestion ?? ''} — işlemi adım adım bölüp toplayabilirsin!`,
      };
    }
    if (state.id === 'story') {
      return {
        nextState: state,
        gameTag: 'story',
        text: 'İpucu: Gizemli bir nesne, beklenmedik bir karakter veya şaşırtıcı bir olay ekleyebilirsin!',
      };
    }
    const req = state.requiredLetter ?? 'a';
    const example = pickChainWord(req, state.usedWords ?? []);
    return {
      nextState: state,
      gameTag: 'chain',
      text: example
        ? `İpucu: “${req.toLocaleUpperCase('tr-TR')}” ile başlayan ${example.length} harfli bir kelime düşünebilirsin (ikinci harfi “${example.charAt(1).toLocaleUpperCase('tr-TR')}”).`
        : `“${req.toLocaleUpperCase('tr-TR')}” harfiyle başlayan herhangi bir Türkçe kelime söyleyebilirsin.`,
    };
  }

  // Skip / Pass
  if (/^(?:pas|ge[çc]|bilemedim|atla|pes|pes ediyorum|cevab[ıi] s[öo]yle|sonraki)$/.test(norm)) {
    if (state.id === 'emoji') {
      const p = EMOJI_PUZZLES[state.currentIndex];
      return nextPromptFor({ ...state, streak: 0 }, `Cevap “${p.displayAnswer}” olacaktı.`);
    }
    if (state.id === 'resfebe') {
      const p = RESFEBE_PUZZLES[state.currentIndex];
      return nextPromptFor({ ...state, streak: 0 }, `Cevap “${p.displayAnswer}” olacaktı.`);
    }
    if (state.id === 'riddle') {
      const p = RIDDLE_PUZZLES[state.currentIndex];
      return nextPromptFor({ ...state, streak: 0 }, `Cevap “${p.displayAnswer}” olacaktı.`);
    }
    if (state.id === 'hangman') {
      const w = state.hangmanWord ?? HANGMAN_WORDS[state.currentIndex].word;
      return nextPromptFor({ ...state, streak: 0 }, `Kelime “${capitalizeTr(w)}” olacaktı.`);
    }
    if (state.id === 'math') {
      return nextPromptFor({ ...state, streak: 0 }, `Doğru sonuç ${state.mathAnswer ?? 0} olacaktı.`);
    }
    if (state.id === 'story') {
      const line = pick(STORY_CONTINUATIONS);
      return {
        nextState: { ...state, storyTurns: [...(state.storyTurns ?? []), line] },
        gameTag: 'story',
        text: `${line}\n\nSıra sende abi!`,
      };
    }
    return nextPromptFor({ ...state, streak: 0 }, 'Sorun değil, geçtik!');
  }

  // Collaborative story turn
  if (state.id === 'story') {
    const line = rawInput.trim();
    const botLine = pick(STORY_CONTINUATIONS);
    const nextScore = state.score + 1;
    const nextStreak = state.streak + 1;
    return {
      nextState: {
        ...state,
        score: nextScore,
        streak: nextStreak,
        storyTurns: [...(state.storyTurns ?? []), line, botLine],
      },
      gameTag: 'story',
      text: `Harika ekleme! (Tur: ${nextScore})\n${botLine}\n\nDevam et abi!`,
    };
  }

  // Fast math turn
  if (state.id === 'math') {
    const numMatch = rawInput.replace(',', '.').match(/-?\d+/);
    if (!numMatch) {
      return {
        nextState: state,
        gameTag: 'math',
        text: `Bir sayı söyle abi! Soru: ${state.mathQuestion ?? ''}`,
      };
    }
    const guess = Number(numMatch[0]);
    if (guess === state.mathAnswer) {
      const nextScore = state.score + 1;
      const nextStreak = state.streak + 1;
      return nextPromptFor(
        { ...state, score: nextScore, streak: nextStreak },
        pick([
          `Süper! Doğru cevap ${state.mathAnswer}. (Skor: ${nextScore})`,
          `Helal abi, tam isabet: ${state.mathAnswer}! (Skor: ${nextScore})`,
        ]),
      );
    }
    return {
      nextState: { ...state, streak: 0 },
      gameTag: 'math',
      text: `Olmadı (${guess} değil). Tekrar dene: ${state.mathQuestion ?? ''}`,
    };
  }

  // Hangman turn
  if (state.id === 'hangman') {
    const word = (state.hangmanWord ?? HANGMAN_WORDS[state.currentIndex].word).toLocaleLowerCase('tr-TR');
    const guessed = state.hangmanGuessed ?? [];
    const lives = state.hangmanLives ?? 6;
    const candidate = cleaned.replace(/\s+/g, '');

    if (candidate === word) {
      const nextScore = state.score + 1;
      const nextStreak = state.streak + 1;
      return nextPromptFor(
        { ...state, score: nextScore, streak: nextStreak },
        `Bravo! Kelime “${capitalizeTr(word)}” idi! (Skor: ${nextScore})`,
      );
    }

    if (candidate.length === 1 && /^[a-zçğıöşü]$/i.test(candidate)) {
      if (guessed.includes(candidate)) {
        return {
          nextState: state,
          gameTag: 'hangman',
          text: `“${candidate.toLocaleUpperCase('tr-TR')}” harfini zaten söyledin!\n${renderHangmanMask(word, guessed)}\nKalan hak: ${lives}`,
        };
      }
      const nextGuessed = [...guessed, candidate];
      if (word.includes(candidate)) {
        const allFound = word.split('').every((ch) => ch === ' ' || nextGuessed.includes(ch));
        if (allFound) {
          const nextScore = state.score + 1;
          const nextStreak = state.streak + 1;
          return nextPromptFor(
            { ...state, score: nextScore, streak: nextStreak },
            `Harikasın! Kelimeyi buldun: “${capitalizeTr(word)}” (Skor: ${nextScore})`,
          );
        }
        return {
          nextState: { ...state, hangmanGuessed: nextGuessed },
          gameTag: 'hangman',
          text: `Var! “${candidate.toLocaleUpperCase('tr-TR')}” harfi kelimede var.\n${renderHangmanMask(word, nextGuessed)}\nKalan hak: ${lives}`,
        };
      }
      const nextLives = lives - 1;
      if (nextLives <= 0) {
        return nextPromptFor(
          { ...state, streak: 0 },
          `Hakkın bitti! Kelime “${capitalizeTr(word)}” olacaktı.`,
        );
      }
      return {
        nextState: { ...state, streak: 0, hangmanGuessed: nextGuessed, hangmanLives: nextLives },
        gameTag: 'hangman',
        text: `Yok! “${candidate.toLocaleUpperCase('tr-TR')}” harfi kelimede yok.\n${renderHangmanMask(word, nextGuessed)}\nKalan hak: ${nextLives}`,
      };
    }

    return {
      nextState: state,
      gameTag: 'hangman',
      text: `Tek bir harf veya kelimenin tamamını yaz abi!\n${renderHangmanMask(word, guessed)}\nKalan hak: ${lives}`,
    };
  }

  // Word chain turn
  if (state.id === 'chain') {
    const candidate = cleaned.split(/\s+/)[0] ?? '';
    const required = (state.requiredLetter ?? 'a').toLocaleLowerCase('tr-TR');
    const usedWords = state.usedWords ?? [];

    if (candidate.length < 2 || !/^[a-zçğıöşü]+$/i.test(candidate)) {
      return {
        nextState: state,
        gameTag: 'chain',
        text: `En az 2 harfli tek bir Türkçe kelime söyle abi. Gereken harf: “${required.toLocaleUpperCase('tr-TR')}”.`,
      };
    }

    if (candidate.charAt(0) !== required) {
      return {
        nextState: state,
        gameTag: 'chain',
        text: `“${capitalizeTr(candidate)}” kelimesi “${required.toLocaleUpperCase('tr-TR')}” harfiyle başlamıyor! “${capitalizeTr(state.lastWord ?? '')}” kelimesinin son harfi “${required.toLocaleUpperCase('tr-TR')}”.`,
      };
    }

    if (usedWords.includes(candidate)) {
      return {
        nextState: state,
        gameTag: 'chain',
        text: `“${capitalizeTr(candidate)}” daha önce kullanıldı abi! “${required.toLocaleUpperCase('tr-TR')}” ile başlayan başka bir kelime söyle.`,
      };
    }

    const updatedUsed = [...usedWords, candidate];
    const nextLetter = getLastLetterTr(candidate);
    const botWord = pickChainWord(nextLetter, updatedUsed);
    const newScore = state.score + 1;
    const newStreak = state.streak + 1;

    if (!botWord) {
      return {
        nextState: null,
        ended: true,
        gameTag: 'chain',
        text: `Harikasın! “${capitalizeTr(candidate)}” kelimesine “${nextLetter.toLocaleUpperCase('tr-TR')}” ile başlayan kelime bulamadım, beni yendin! Toplam skorun: ${newScore}.`,
      };
    }

    const userNextLetter = getLastLetterTr(botWord);
    return {
      nextState: {
        ...state,
        score: newScore,
        streak: newStreak,
        lastWord: botWord,
        requiredLetter: userNextLetter,
        usedWords: [...updatedUsed, botWord],
      },
      gameTag: 'chain',
      text: `Güzel! Ben de “${capitalizeTr(botWord)}” diyorum. (Skor: ${newScore}) Şimdi senin sıran: “${userNextLetter.toLocaleUpperCase('tr-TR')}” harfi!`,
    };
  }

  // Puzzle answer checking (emoji, resfebe, riddle)
  const puzzle =
    state.id === 'emoji'
      ? EMOJI_PUZZLES[state.currentIndex]
      : state.id === 'resfebe'
        ? RESFEBE_PUZZLES[state.currentIndex]
        : RIDDLE_PUZZLES[state.currentIndex];

  const isCorrect = puzzle.answers.some(
    (ans) => cleaned === ans || cleaned.includes(ans) || (norm.length >= 2 && ans === norm),
  );

  if (isCorrect) {
    const nextScore = state.score + 1;
    const nextStreak = state.streak + 1;
    const praise = pick([
      `Doğru bildin! Cevap “${puzzle.displayAnswer}”. (Skor: ${nextScore})`,
      `Helal abi! “${puzzle.displayAnswer}” tam isabet. (Skor: ${nextScore})`,
      `Süpersin! “${puzzle.displayAnswer}” doğru cevap. (Skor: ${nextScore})`,
    ]);
    return nextPromptFor({ ...state, score: nextScore, streak: nextStreak }, praise);
  }

  if (state.id === 'emoji') {
    const p = EMOJI_PUZZLES[state.currentIndex];
    return {
      nextState: { ...state, streak: 0 },
      gameTag: 'emoji',
      emojiClue: p.emojis,
      text: pick([
        'Olmadı abi, tekrar dene! İstersen “ipucu” diyebilirsin.',
        'Yaklaştın ama tam değil. Bir daha tahmin et veya “pas” de.',
      ]),
    };
  }

  if (state.id === 'resfebe') {
    const p = RESFEBE_PUZZLES[state.currentIndex];
    return {
      nextState: { ...state, streak: 0 },
      gameTag: 'resfebe',
      rebusTiles: [...p.tiles],
      text: pick([
        'Olmadı kardeşim, kutuları tekrar birleştir. İstersen “ipucu” isteyebilirsin.',
        'Tam değil abi, bir daha dene veya “pas” de.',
      ]),
    };
  }

  return {
    nextState: { ...state, streak: 0 },
    gameTag: 'riddle',
    text: pick([
      'Bilemedin abi, bir daha düşün! İstersen “ipucu” diyebilirsin.',
      'Yok değil, tekrar dene veya “pas” de.',
    ]),
  };
}
