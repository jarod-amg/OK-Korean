/**
 * Course content. Phrase ids are stable keys for progress and audio files
 * (public/audio/<id>.mp3), so never rename an id once it has shipped.
 *
 * Fields
 *  ko     Hangul
 *  rom    Revised Romanization
 *  en     English meaning shown on screen and used as quiz options
 *  cue    English the drill speaks aloud (defaults to en)
 *  note   usage note
 *  sounds "sounds like" hint where Korean sound rules change the romanization
 *  group  near-synonym group: phrases sharing a group are never offered as
 *         rival quiz options and are all accepted in the drill
 */
export interface Phrase {
  id: string;
  unit: number;
  ko: string;
  rom: string;
  en: string;
  cue?: string;
  note?: string;
  sounds?: string;
  group?: string;
}

export interface Unit {
  name: string;
  ko: string;
  phrases: Omit<Phrase, "unit">[];
}

export const UNITS: Unit[] = [
  {
    name: "Greetings",
    ko: "인사",
    phrases: [
      { id: "hello", ko: "안녕하세요", rom: "annyeonghaseyo", en: "Hello", note: "The all-purpose polite greeting, any time of day." },
      { id: "thank-you", ko: "감사합니다", rom: "gamsahamnida", en: "Thank you (formal)", cue: "Thank you, said formally", note: "Formal. The ㅂ before 니 is said like m.", sounds: "gam-sa-ham-ni-da", group: "thanks" },
      { id: "thanks", ko: "고마워요", rom: "gomawoyo", en: "Thanks (friendly)", cue: "Thanks, said in a friendly way", note: "Warmer and less formal than 감사합니다.", group: "thanks" },
      { id: "sorry", ko: "죄송합니다", rom: "joesonghamnida", en: "I'm sorry", note: "Formal apology. 미안해요 (mianhaeyo) is less formal.", sounds: "joe-song-ham-ni-da" },
      { id: "its-okay", ko: "괜찮아요", rom: "gwaenchanayo", en: "It's okay / I'm fine", note: "Also a polite no thanks when offered something." },
      { id: "yes", ko: "네", rom: "ne", en: "Yes", note: "Also used as uh-huh while listening." },
      { id: "no", ko: "아니요", rom: "aniyo", en: "No" },
      { id: "bye-staying", ko: "안녕히 가세요", rom: "annyeonghi gaseyo", en: "Goodbye (to someone leaving)", cue: "Say goodbye to someone who is leaving", note: "Literally: go in peace." },
      { id: "bye-leaving", ko: "안녕히 계세요", rom: "annyeonghi gyeseyo", en: "Goodbye (when you leave)", cue: "Say goodbye as you leave", note: "Literally: stay in peace." },
    ],
  },
  {
    name: "Meeting people",
    ko: "만남",
    phrases: [
      { id: "nice-formal", ko: "처음 뵙겠습니다", rom: "cheoeum boepgetseumnida", en: "Nice to meet you (very formal)", cue: "Nice to meet you, said very formally", note: "Said the first time you meet someone.", sounds: "cheo-eum boep-kket-sseum-ni-da", group: "nice-to-meet" },
      { id: "nice-friendly", ko: "만나서 반가워요", rom: "mannaseo bangawoyo", en: "Nice to meet you (friendly)", cue: "Nice to meet you, said in a friendly way", group: "nice-to-meet" },
      { id: "your-name", ko: "이름이 뭐예요?", rom: "ireumi mwoyeyo?", en: "What's your name?" },
      { id: "im-american", ko: "저는 미국 사람이에요", rom: "jeoneun miguk saramieyo", en: "I'm American", note: "Swap 미국 for 영국 (UK), 캐나다 (Canada), 호주 (Australia)." },
      { id: "where-from", ko: "어디에서 왔어요?", rom: "eodieseo wasseoyo?", en: "Where are you from?" },
      { id: "learning-korean", ko: "한국어를 배우고 있어요", rom: "hangugeoreul baeugo isseoyo", en: "I'm learning Korean" },
      { id: "little-korean", ko: "한국어를 조금 해요", rom: "hangugeoreul jogeum haeyo", en: "I speak a little Korean" },
      { id: "speak-slowly", ko: "천천히 말해 주세요", rom: "cheoncheonhi malhae juseyo", en: "Please speak slowly", note: "-해 주세요 = please do it (for me)." },
      { id: "say-again", ko: "다시 한 번 말해 주세요", rom: "dasi han beon malhae juseyo", en: "Please say it one more time" },
    ],
  },
  {
    name: "Café",
    ko: "카페",
    phrases: [
      { id: "iced-americano", ko: "아이스 아메리카노 한 잔 주세요", rom: "aiseu amerikano han jan juseyo", en: "One iced americano, please", note: "잔 counts cups. Two cups: 두 잔 (du jan)." },
      { id: "this-one", ko: "이거 주세요", rom: "igeo juseyo", en: "This one, please", note: "Point and say it. Works almost everywhere." },
      { id: "for-here", ko: "먹고 갈게요", rom: "meokgo galgeyo", en: "For here", cue: "Say your order is for here", note: "Literally: I'll eat, then go. 여기서 먹을 거예요 also works.", sounds: "meok-kko gal-kke-yo" },
      { id: "to-go", ko: "포장해 주세요", rom: "pojanghae juseyo", en: "To go, please" },
      { id: "how-much", ko: "얼마예요?", rom: "eolmayeyo?", en: "How much is it?", group: "price" },
      { id: "card-ok", ko: "카드 돼요?", rom: "kadeu dwaeyo?", en: "Can I pay by card?" },
      { id: "restroom", ko: "화장실이 어디예요?", rom: "hwajangsiri eodiyeyo?", en: "Where is the restroom?", note: "X이/가 어디예요? asks where anything is." },
      { id: "water", ko: "물 좀 주세요", rom: "mul jom juseyo", en: "Some water, please", note: "좀 softens a request, like please." },
    ],
  },
  {
    name: "Restaurant",
    ko: "식당",
    phrases: [
      { id: "excuse-me-staff", ko: "여기요!", rom: "yeogiyo!", en: "Excuse me! (to call staff)", cue: "Call a server over", note: "Literally: over here! Normal and polite in Korea.", group: "excuse-me" },
      { id: "table-for-two", ko: "두 명이에요", rom: "du myeongieyo", en: "Table for two", note: "명 counts people. One person: 한 명 (han myeong)." },
      { id: "menu", ko: "메뉴판 주세요", rom: "menyupan juseyo", en: "The menu, please" },
      { id: "whats-good", ko: "뭐가 맛있어요?", rom: "mwoga masisseoyo?", en: "What's good here?" },
      { id: "not-spicy", ko: "맵지 않게 해 주세요", rom: "maepji anke hae juseyo", en: "Not spicy, please", sounds: "maep-jji an-ke hae ju-se-yo" },
      { id: "before-meal", ko: "잘 먹겠습니다", rom: "jal meokgetseumnida", en: "Before a meal: thanks for the food", cue: "What do you say before a meal?", note: "Roughly: I will eat well. Said to whoever is treating or cooking.", sounds: "jal meok-kke-sseum-ni-da" },
      { id: "delicious", ko: "맛있어요", rom: "masisseoyo", en: "It's delicious" },
      { id: "after-meal", ko: "잘 먹었습니다", rom: "jal meogeotseumnida", en: "After a meal: thanks, that was good", cue: "What do you say after a meal?", note: "Thank the host or staff on your way out.", sounds: "jal meo-geot-sseum-ni-da" },
      { id: "check-please", ko: "계산해 주세요", rom: "gyesanhae juseyo", en: "The check, please", note: "In many places you pay at the counter by the door." },
    ],
  },
  {
    name: "Getting around",
    ko: "교통",
    phrases: [
      { id: "subway-where", ko: "지하철역이 어디예요?", rom: "jihacheollyeogi eodiyeyo?", en: "Where is the subway station?" },
      { id: "to-seoul-station", ko: "서울역으로 가 주세요", rom: "seoullyeogeuro ga juseyo", en: "To Seoul Station, please", note: "Taxi phrase. Place + (으)로 가 주세요." },
      { id: "stop-here", ko: "여기서 세워 주세요", rom: "yeogiseo sewo juseyo", en: "Please stop here" },
      { id: "bus-myeongdong", ko: "이 버스 명동에 가요?", rom: "i beoseu myeongdong-e gayo?", en: "Does this bus go to Myeongdong?" },
      { id: "how-long", ko: "얼마나 걸려요?", rom: "eolmana geollyeoyo?", en: "How long does it take?" },
      { id: "go-straight", ko: "똑바로 가세요", rom: "ttokbaro gaseyo", en: "Go straight" },
      { id: "right", ko: "오른쪽", rom: "oreunjjok", en: "Right (direction)", cue: "Right, the direction" },
      { id: "left", ko: "왼쪽", rom: "oenjjok", en: "Left (direction)", cue: "Left, the direction" },
      { id: "im-lost", ko: "길을 잃었어요", rom: "gireul ireosseoyo", en: "I'm lost" },
    ],
  },
  {
    name: "Numbers & time",
    ko: "숫자",
    phrases: [
      { id: "native-123", ko: "하나, 둘, 셋", rom: "hana, dul, set", en: "One, two, three (native)", cue: "Count one, two, three with native Korean numbers", note: "Native numbers count things and hours." },
      { id: "sino-123", ko: "일, 이, 삼", rom: "il, i, sam", en: "One, two, three (Sino-Korean)", cue: "Count one, two, three with Sino-Korean numbers", note: "Sino numbers are used for money, dates and minutes." },
      { id: "what-time", ko: "지금 몇 시예요?", rom: "jigeum myeot siyeyo?", en: "What time is it now?", sounds: "ji-geum myeot-ssi-ye-yo" },
      { id: "half-three", ko: "세 시 반이에요", rom: "se si banieyo", en: "It's half past three", note: "Hours use native numbers: 세 시 = 3 o'clock." },
      { id: "ten-thousand-won", ko: "만 원이에요", rom: "man wonieyo", en: "It's 10,000 won", note: "Korean counts in units of 10,000 (만).", sounds: "ma-nwo-ni-e-yo" },
      { id: "how-many", ko: "몇 개요?", rom: "myeot gaeyo?", en: "How many?", sounds: "myeot-kkae-yo" },
      { id: "today", ko: "오늘", rom: "oneul", en: "Today" },
      { id: "tomorrow", ko: "내일", rom: "naeil", en: "Tomorrow" },
      { id: "yesterday", ko: "어제", rom: "eoje", en: "Yesterday" },
    ],
  },
  {
    name: "Shopping",
    ko: "쇼핑",
    phrases: [
      { id: "just-looking", ko: "그냥 구경하고 있어요", rom: "geunyang gugyeonghago isseoyo", en: "I'm just looking" },
      { id: "how-much-this", ko: "이거 얼마예요?", rom: "igeo eolmayeyo?", en: "How much is this one?", group: "price" },
      { id: "too-expensive", ko: "너무 비싸요", rom: "neomu bissayo", en: "It's too expensive" },
      { id: "discount", ko: "좀 깎아 주세요", rom: "jom kkakka juseyo", en: "Could you give me a discount?", note: "Fine at markets, not in department stores." },
      { id: "other-color", ko: "다른 색 있어요?", rom: "dareun saek isseoyo?", en: "Do you have another color?", sounds: "da-reun sae-gi-sseo-yo" },
      { id: "try-on", ko: "입어 봐도 돼요?", rom: "ibeo bwado dwaeyo?", en: "Can I try it on?", note: "-아/어도 돼요? = is it okay if I…?" },
      { id: "ill-take-it", ko: "이걸로 할게요", rom: "igeollo halgeyo", en: "I'll take this one", sounds: "i-geol-lo hal-kke-yo" },
      { id: "no-bag", ko: "봉투 필요 없어요", rom: "bongtu piryo eopseoyo", en: "I don't need a bag", sounds: "bong-tu pi-ryo eop-sseo-yo" },
    ],
  },
  {
    name: "Small talk",
    ko: "대화",
    phrases: [
      { id: "nice-weather", ko: "날씨가 좋네요", rom: "nalssiga jonneyo", en: "Nice weather, isn't it?", note: "-네요 adds a mild oh, I notice…" },
      { id: "hungry", ko: "배고파요", rom: "baegopayo", en: "I'm hungry" },
      { id: "tired", ko: "피곤해요", rom: "pigonhaeyo", en: "I'm tired" },
      { id: "good", ko: "좋아요", rom: "joayo", en: "Good / I like it / Sounds good" },
      { id: "fun", ko: "재미있어요", rom: "jaemiisseoyo", en: "It's fun / interesting" },
      { id: "got-it", ko: "알겠어요", rom: "algesseoyo", en: "Got it / Understood" },
      { id: "dont-know", ko: "몰라요", rom: "mollayo", en: "I don't know" },
      { id: "just-a-moment", ko: "잠깐만요", rom: "jamkkanmanyo", en: "Just a moment / Excuse me (passing)", cue: "Ask someone to wait a moment", note: "Also used to squeeze past people.", group: "excuse-me" },
    ],
  },
];

export const ALL: Phrase[] = UNITS.flatMap((u, unit) => u.phrases.map((p) => ({ ...p, unit })));
export const BY_ID: Map<string, Phrase> = new Map(ALL.map((p) => [p.id, p]));
/** Index of the virtual "Review" stop on the unit line. */
export const REVIEW = UNITS.length;

/** Other phrases that count as a correct answer for this one. */
export const alternatives = (p: Phrase): Phrase[] =>
  p.group ? ALL.filter((x) => x.group === p.group && x.id !== p.id) : [];

/**
 * Phrase ids in the order of the original single-file app, whose progress keys
 * were "<unit>-<index>". Used once to migrate saved progress.
 */
export const LEGACY_ORDER: string[][] = UNITS.map((u) => u.phrases.map((p) => p.id));
