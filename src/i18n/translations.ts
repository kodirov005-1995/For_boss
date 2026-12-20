import type { Language, OrderCategory, OrderStatus } from '../types/order';

export interface DemoSample {
  id: string;
  label: string;
  text: string;
}

export interface Translations {
  appName: string;
  tagline: string;
  kpiActive: string;
  kpiUrgent: string;
  kpiBalance: string;
  searchPlaceholder: string;
  filterAll: string;
  filterToday: string;
  filterYesterday: string;
  filterOverdue: string;
  kpiTodayOrders: string;
  kpiTodayPrepay: string;
  exportCsv: string;
  clearDay: string;
  confirmClearDay: string;
  toastDayCleared: (n: number) => string;
  toastCsvExported: string;
  colTime: string;
  colOrderSize: string;
  colClient: string;
  colSpecs: string;
  colPrepay: string;
  moreFieldsToggle: string;
  lessFieldsToggle: string;
  reportTotalRow: string;
  yesterdayLabel: string;
  todayLabel: string;
  prevDayAria: string;
  nextDayAria: string;
  quickDeleteAria: string;
  fieldObratka: string;
  fieldPodacha: string;
  fieldTent: string;
  sideRight: string;
  sideLeft: string;
  sideTop: string;
  sideBack: string;
  sideOtherPlaceholder: string;
  statuses: Record<OrderStatus, string>;
  nextStatusAction: Record<OrderStatus, string | null>;
  categories: Record<OrderCategory, string>;
  emptyTitle: string;
  emptySubtitle: string;
  emptyVoiceCta: string;
  emptyDemoCta: string;
  noMatchesTitle: string;
  noMatchesSubtitle: string;
  resetFilters: string;
  dockManual: string;
  dockVoice: string;
  dockReport: string;
  sheetVoiceTitle: string;
  sheetManualTitle: string;
  sheetEditTitle: string;
  recordingHint: string;
  listeningLive: string;
  micPermissionError: string;
  micUnsupported: string;
  stopRecording: string;
  cancel: string;
  demoHeading: string;
  demoSubheading: string;
  analyzingTitle: string;
  analyzingSubtitle: string;
  transcriptLabel: string;
  transcriptPlaceholder: string;
  parseFromText: string;
  pendingAudioBadge: string;
  failedAudioBanner: string;
  offlineAudioBanner: string;
  formCategory: string;
  formTitle: string;
  formTitlePlaceholder: string;
  formDimensions: string;
  formDimensionsPlaceholder: string;
  formQuantity: string;
  formSpecs: string;
  formSpecsPlaceholder: string;
  formClientName: string;
  formClientPlaceholder: string;
  formPhone: string;
  formPhonePlaceholder: string;
  formTotalPrice: string;
  formPrepayment: string;
  formRemaining: string;
  formDueDate: string;
  formAddress: string;
  formAddressPlaceholder: string;
  formNotes: string;
  formNotesPlaceholder: string;
  quickToday: string;
  quickTomorrow: string;
  quickPlus3: string;
  quickPlus7: string;
  saveOrder: string;
  updateOrder: string;
  priceShort: string;
  prepayShort: string;
  balanceShort: string;
  paidFull: string;
  noPrice: string;
  currency: string;
  unitPcs: string;
  overdueLabel: string;
  daysLate: (n: number) => string;
  dueToday: string;
  dueTomorrow: string;
  noDueDate: string;
  detailStatusTitle: string;
  detailVoiceNote: string;
  detailSpecs: string;
  detailNoTranscript: string;
  retranscribeBtn: string;
  retranscribing: string;
  markPaidBtn: string;
  callClient: string;
  shareOrder: string;
  editOrder: string;
  deleteOrder: string;
  confirmDelete: string;
  createdAtLabel: string;
  reportTitle: string;
  reportTabDaily: string;
  reportTabOverview: string;
  reportDateLabel: string;
  reportTodayBtn: string;
  reportOrdersCount: string;
  reportPrepayReceived: string;
  reportTotalValue: string;
  reportTotalBalance: string;
  reportOrdersListTitle: string;
  reportEmptyDay: string;
  reportShareBtn: string;
  reportCategoryBreakdown: string;
  reportUrgentDeadlines: string;
  reportNoUrgent: string;
  reportActiveTotal: string;
  settingsTitle: string;
  settingsEngineTitle: string;
  engineOpenAi: string;
  engineOpenAiDesc: string;
  engineGemini: string;
  engineGeminiDesc: string;
  engineOffline: string;
  engineOfflineDesc: string;
  apiKeyLabel: string;
  apiKeyPlaceholder: string;
  testConnection: string;
  testingConnection: string;
  connectionOk: string;
  connectionMissingKey: string;
  settingsLangTitle: string;
  settingsDataTitle: string;
  exportBackup: string;
  importBackup: string;
  loadSamples: string;
  clearAllData: string;
  confirmClearAll: string;
  toastSaved: string;
  toastUpdated: string;
  toastDeleted: string;
  toastStatusChanged: string;
  toastPaidFull: string;
  toastCopied: string;
  toastBackupExported: string;
  toastBackupImported: (n: number) => string;
  toastBackupError: string;
  toastSamplesLoaded: (n: number) => string;
  toastCleared: string;
  toastParsed: string;
  toastRetranscribed: string;
  validationTitleRequired: string;
  audioMissing: string;
  audioLoading: string;
  shareCopiedHint: string;
  uzSamples: DemoSample[];
}

export const TRANSLATIONS: Record<Language, Translations> = {
  uz_cyrl: {
    appName: 'ТемирДафтар',
    tagline: 'Металл цехи дафтари',
    kpiActive: 'Фаол',
    kpiUrgent: 'Шошилинч',
    kpiBalance: 'Қолдиқ',
    searchPlaceholder: 'Мижоз, печка, ўлчам ёки телефон...',
    filterAll: 'Барчаси',
    filterToday: 'Бугун',
    filterYesterday: 'Кеча',
    filterOverdue: 'Кечиккан',
    kpiTodayOrders: 'Бугунги буюртма',
    kpiTodayPrepay: 'Бугунги заклад',
    exportCsv: 'Excel (.CSV) юклаш',
    clearDay: 'Шу кунни ўчириш',
    confirmClearDay: 'Аниқ ўчирилсинми?',
    toastDayCleared: (n) => `${n} та буюртма ўчирилди`,
    toastCsvExported: 'Excel (.CSV) файл юклаб олинди',
    colTime: 'Вақт',
    colOrderSize: 'Буюртма / Ўлчам',
    colClient: 'Мижоз / Тел',
    colSpecs: 'Изоҳ',
    colPrepay: 'Заклад',
    moreFieldsToggle: 'Қўшимча (жами нарх, муддат, манзил)',
    lessFieldsToggle: 'Қўшимча майдонларни яшириш',
    reportTotalRow: 'Жами',
    yesterdayLabel: 'Кеча',
    todayLabel: 'Бугун',
    prevDayAria: 'Олдинги кун',
    nextDayAria: 'Кейинги кун',
    quickDeleteAria: 'Ўчириш',
    fieldObratka: 'Обратка',
    fieldPodacha: 'Подача',
    fieldTent: 'ТЭН',
    sideRight: 'Ўнг',
    sideLeft: 'Чап',
    sideTop: 'Тепа',
    sideBack: 'Орқа',
    sideOtherPlaceholder: 'Бошқа...',
    statuses: {
      new: 'Янги',
      in_progress: 'Жараёнда',
      ready: 'Тайёр',
      delivered: 'Топширилди',
    },
    nextStatusAction: {
      new: 'Бошлаш',
      in_progress: 'Тайёр',
      ready: 'Топшириш',
      delivered: null,
    },
    categories: {
      pechka: 'Печка',
      panjara: 'Панжара',
      darvoza: 'Дарвоза',
      naves: 'Навес',
      eshik: 'Эшик',
      zabor: 'Забор',
      boshqa: 'Бошқа',
    },
    emptyTitle: 'Буюртмалар ҳали йўқ',
    emptySubtitle: 'Пастдаги оловли микрофон тугмасини босинг ва буюртмани ўзбек тилида айтинг.',
    emptyVoiceCta: 'Овозли буюртма',
    emptyDemoCta: 'Намуна буюртмалар',
    noMatchesTitle: 'Ҳеч нарса топилмади',
    noMatchesSubtitle: 'Қидирув сўзини ёки филтрни ўзгартириб кўринг.',
    resetFilters: 'Филтрни тозалаш',
    dockManual: 'Қўлда',
    dockVoice: 'Овозли',
    dockReport: 'Ҳисобот',
    sheetVoiceTitle: 'Овозли буюртма',
    sheetManualTitle: 'Янги буюртма',
    sheetEditTitle: 'Таҳрирлаш',
    recordingHint: 'Буюртма, ўлчам, уланиш томонлари, нарх, заклад ва муддатни айтинг',
    listeningLive: 'Ёзилмоқда...',
    micPermissionError: 'Микрофонга рухсат берилмади. Браузер ёки телефон созламасидан рухсат беринг.',
    micUnsupported: 'Бу браузер овоз ёзишни қўлламайди. Пастдан матн ёки намуна танланг.',
    stopRecording: 'Тўхтатиш',
    cancel: 'Бекор қилиш',
    demoHeading: 'Намуна диктовка',
    demoSubheading: 'Микрофонсиз синаб кўриш учун босинг',
    analyzingTitle: 'Овоз таҳлил қилинмоқда...',
    analyzingSubtitle: 'Буюртма, ўлчам ва техник тафсилотлар ажратилмоқда',
    transcriptLabel: 'Овоз матни (ўзбекча)',
    transcriptPlaceholder: 'Масалан: Печка 26 га 36, обраткаси ўнг томонда, подачаси чап томонда, тент ўнг тарафда...',
    parseFromText: 'Матндан тўлдириш',
    pendingAudioBadge: 'Матн кутилмоқда',
    failedAudioBanner: 'Овоз хавфсиз сақланди. Интернет ёки API калит билан кейинроқ қайта танитиш мумкин.',
    offlineAudioBanner: 'Офлайн режим: локал таҳлил ишлатилди. Овоз ёзуви сақланди — текшириб сақланг.',
    formCategory: 'Туркум',
    formTitle: 'Буюртма номи',
    formTitlePlaceholder: 'Масалан: Печка 26x36',
    formDimensions: 'Ўлчамлар',
    formDimensionsPlaceholder: '26 x 36 см',
    formQuantity: 'Сони',
    formSpecs: 'Техник тафсилотлар',
    formSpecsPlaceholder: 'Обраткаси ўнг томонда, подачаси чап томонда, тент ўнг тарафда',
    formClientName: 'Мижоз исми',
    formClientPlaceholder: 'Масалан: Акмал ака',
    formPhone: 'Телефон',
    formPhonePlaceholder: '+998 90 123 45 67',
    formTotalPrice: 'Жами нарх (сўм)',
    formPrepayment: 'Заклад / Олдиндан',
    formRemaining: 'Қолдиқ',
    formDueDate: 'Топшириш муддати',
    formAddress: 'Манзил',
    formAddressPlaceholder: 'Туман, кўча, мўлжал',
    formNotes: 'Қўшимча изоҳ',
    formNotesPlaceholder: 'Уста учун эслатма...',
    quickToday: 'Бугун',
    quickTomorrow: 'Эртага',
    quickPlus3: '+3 кун',
    quickPlus7: '+7 кун',
    saveOrder: 'Буюртмани сақлаш',
    updateOrder: 'Ўзгаришларни сақлаш',
    priceShort: 'Нарх',
    prepayShort: 'Заклад',
    balanceShort: 'Қолдиқ',
    paidFull: 'Тўланган',
    noPrice: 'Нарх йўқ',
    currency: 'сўм',
    unitPcs: 'та',
    overdueLabel: 'Кечикди',
    daysLate: (n) => `${n} кун кечикди`,
    dueToday: 'Бугун',
    dueTomorrow: 'Эртага',
    noDueDate: 'Муддат йўқ',
    detailStatusTitle: 'Ҳолат',
    detailVoiceNote: 'Овозли ёзув ва матн',
    detailSpecs: 'Техник тафсилотлар',
    detailNoTranscript: 'Матн ҳали ажратилмаган. Овоз ёзувини тинглашингиз ёки қайта танитишингиз мумкин.',
    retranscribeBtn: 'AI билан қайта таниш',
    retranscribing: 'Қайта танилмоқда...',
    markPaidBtn: 'Тўлиқ тўланди',
    callClient: 'Қўнғироқ',
    shareOrder: 'Улашиш',
    editOrder: 'Таҳрирлаш',
    deleteOrder: 'Ўчириш',
    confirmDelete: 'Аниқ ўчирилсинми?',
    createdAtLabel: 'Қабул қилинди',
    reportTitle: 'Ҳисобот',
    reportTabDaily: 'Кунлик ҳисобот',
    reportTabOverview: 'Умумий ҳолат',
    reportDateLabel: 'Сана',
    reportTodayBtn: 'Бугун',
    reportOrdersCount: 'Буюртмалар',
    reportPrepayReceived: 'Олинган заклад',
    reportTotalValue: 'Жами сумма',
    reportTotalBalance: 'Қолган сумма',
    reportOrdersListTitle: 'Шу куни ёзилган буюртмалар',
    reportEmptyDay: 'Бу санада буюртма ёзилмаган.',
    reportShareBtn: 'Ҳисоботни улашиш',
    reportCategoryBreakdown: 'Фаол буюртмалар (туркум бўйича)',
    reportUrgentDeadlines: 'Шошилинч муддатлар',
    reportNoUrgent: 'Кечиккан ёки бугунги муддат йўқ.',
    reportActiveTotal: 'Барча фаол буюртмалар',
    settingsTitle: 'Созламалар',
    settingsEngineTitle: 'Овоз таниш тизими',
    engineOpenAi: 'OpenAI Whisper + GPT-4o-mini',
    engineOpenAiDesc: 'Ўзбекча цех атамаларини энг аниқ ажратади (тавсия этилади)',
    engineGemini: 'Google Gemini 2.5 Flash',
    engineGeminiDesc: 'Аудио ва таҳлил битта сўровда',
    engineOffline: 'Офлайн / Браузер (API калитсиз)',
    engineOfflineDesc: 'Овоз сақланади, локал парсер майдонларни тўлдиради',
    apiKeyLabel: 'API калит',
    apiKeyPlaceholder: 'Калитни шу ерга қўйинг...',
    testConnection: 'Уланишни текшириш',
    testingConnection: 'Текширилмоқда...',
    connectionOk: 'Уланиш муваффақиятли',
    connectionMissingKey: 'Аввал API калитни киритинг',
    settingsLangTitle: 'Интерфейс тили',
    settingsDataTitle: 'Маълумотлар ва захира',
    exportBackup: 'JSON экспорт',
    importBackup: 'JSON импорт',
    loadSamples: 'Намуна юклаш',
    clearAllData: 'Ҳаммасини тозалаш',
    confirmClearAll: 'Ҳа, ўчириш',
    toastSaved: 'Буюртма сақланди',
    toastUpdated: 'Буюртма янгиланди',
    toastDeleted: 'Буюртма ўчирилди',
    toastStatusChanged: 'Ҳолат ўзгарди',
    toastPaidFull: 'Тўлиқ тўланган деб белгиланди',
    toastCopied: 'Нусха олинди',
    toastBackupExported: 'Захира файл юклаб олинди',
    toastBackupImported: (n) => `${n} та буюртма тикланди`,
    toastBackupError: 'Файл формати нотўғри',
    toastSamplesLoaded: (n) => `${n} та намуна қўшилди`,
    toastCleared: 'Барча буюртмалар тозаланди',
    toastParsed: 'Матндан майдонлар тўлдирилди',
    toastRetranscribed: 'Овоз қайта танилди',
    validationTitleRequired: 'Буюртма номини киритинг',
    audioMissing: 'Аудио топилмади',
    audioLoading: 'Юкланмоқда...',
    shareCopiedHint: 'Матн нусха олинди',
    uzSamples: [
      {
        id: 'pechka-tech',
        label: 'Печка 26x36 (техник)',
        text: 'Печка 26 га 36, обраткаси ўнг томонда, подачаси чап томонда, тент ўнг тарафда. Акмал ака, 90 123 45 67, нархи 1 миллион 800 минг, 500 минг заклад берди, жума кунга.',
      },
      {
        id: 'panjara-window',
        label: 'Дераза панжараси',
        text: 'Тўртта дераза панжараси 150 га 120 см. Дилшод опа, 93 555 12 34, жами 2 миллион 400 минг сўм, 1 миллион аванс берди, эртага тайёр бўлсин.',
      },
      {
        id: 'darvoza-big',
        label: 'Дарвоза 3.5x2.5 м',
        text: 'Битта катта дарвоза 3.5 га 2.5 метр, Рустам ака учун, телефон 99 888 77 66, манзил Сергели маҳалла. Нархи 6 ярим миллион, 2 миллион заклад, индинга.',
      },
    ],
  },
  uz_latn: {
    appName: 'TemirDaftar',
    tagline: 'Metall sexi daftari',
    kpiActive: 'Faol',
    kpiUrgent: 'Shoshilinch',
    kpiBalance: 'Qoldiq',
    searchPlaceholder: 'Mijoz, pechka, o\'lcham yoki telefon...',
    filterAll: 'Barchasi',
    filterToday: 'Bugun',
    filterYesterday: 'Kecha',
    filterOverdue: 'Kechikkan',
    kpiTodayOrders: 'Bugungi buyurtma',
    kpiTodayPrepay: 'Bugungi zaklad',
    exportCsv: 'Excel (.CSV) yuklash',
    clearDay: "Shu kunni o'chirish",
    confirmClearDay: "Aniq o'chirilsinmi?",
    toastDayCleared: (n) => `${n} ta buyurtma o'chirildi`,
    toastCsvExported: 'Excel (.CSV) fayl yuklab olindi',
    colTime: 'Vaqt',
    colOrderSize: "Buyurtma / O'lcham",
    colClient: 'Mijoz / Tel',
    colSpecs: 'Izoh',
    colPrepay: 'Zaklad',
    moreFieldsToggle: "Qo'shimcha (jami narx, muddat, manzil)",
    lessFieldsToggle: "Qo'shimcha maydonlarni yashirish",
    reportTotalRow: 'Jami',
    yesterdayLabel: 'Kecha',
    todayLabel: 'Bugun',
    prevDayAria: 'Oldingi kun',
    nextDayAria: 'Keyingi kun',
    quickDeleteAria: "O'chirish",
    fieldObratka: 'Obratka',
    fieldPodacha: 'Podacha',
    fieldTent: 'TEN',
    sideRight: "O'ng",
    sideLeft: 'Chap',
    sideTop: 'Tepa',
    sideBack: 'Orqa',
    sideOtherPlaceholder: 'Boshqa...',
    statuses: {
      new: 'Yangi',
      in_progress: 'Jarayonda',
      ready: 'Tayyor',
      delivered: 'Topshirildi',
    },
    nextStatusAction: {
      new: 'Boshlash',
      in_progress: 'Tayyor',
      ready: 'Topshirish',
      delivered: null,
    },
    categories: {
      pechka: 'Pechka',
      panjara: 'Panjara',
      darvoza: 'Darvoza',
      naves: 'Naves',
      eshik: 'Eshik',
      zabor: 'Zabor',
      boshqa: 'Boshqa',
    },
    emptyTitle: 'Buyurtmalar hali yo\'q',
    emptySubtitle: 'Pastdagi olovli mikrofon tugmasini bosing va buyurtmani o\'zbek tilida ayting.',
    emptyVoiceCta: 'Ovozli buyurtma',
    emptyDemoCta: 'Namuna buyurtmalar',
    noMatchesTitle: 'Hech narsa topilmadi',
    noMatchesSubtitle: 'Qidiruv so\'zini yoki filtrni o\'zgartirib ko\'ring.',
    resetFilters: 'Filtrni tozalash',
    dockManual: 'Qo\'lda',
    dockVoice: 'Ovozli',
    dockReport: 'Hisobot',
    sheetVoiceTitle: 'Ovozli buyurtma',
    sheetManualTitle: 'Yangi buyurtma',
    sheetEditTitle: 'Tahrirlash',
    recordingHint: 'Buyurtma, o\'lcham, narx, zaklad va muddatni ayting',
    listeningLive: 'Yozilmoqda...',
    micPermissionError: 'Mikrofonga ruxsat berilmadi. Brauzer yoki telefon sozlamasidan ruxsat bering.',
    micUnsupported: 'Bu brauzer ovoz yozishni qo\'llamaydi. Pastdan matn yoki namuna tanlang.',
    stopRecording: 'To\'xtatish',
    cancel: 'Bekor qilish',
    demoHeading: 'Namuna diktovka',
    demoSubheading: 'Mikrofonsiz sinab ko\'rish uchun bosing',
    analyzingTitle: 'Ovoz tahlil qilinmoqda...',
    analyzingSubtitle: 'Buyurtma, o\'lcham va texnik tafsilotlar ajratilmoqda',
    transcriptLabel: 'Ovoz matni (o\'zbekcha)',
    transcriptPlaceholder: 'Masalan: Pechka 26 ga 36, obratkasi o\'ng tomonda, podachasi chap tomonda, tent o\'ng tarafda...',
    parseFromText: 'Matndan to\'ldirish',
    pendingAudioBadge: 'Matn kutilmoqda',
    failedAudioBanner: 'Ovoz xavfsiz saqlandi. Internet yoki API kalit bilan keyinroq qayta tanitish mumkin.',
    offlineAudioBanner: 'Oflayn rejim: lokal tahlil ishlatildi. Ovoz yozuvi saqlandi — tekshirib saqlang.',
    formCategory: 'Turkum',
    formTitle: 'Buyurtma nomi',
    formTitlePlaceholder: 'Masalan: Pechka 26x36',
    formDimensions: 'O\'lchamlar',
    formDimensionsPlaceholder: '26 x 36 sm',
    formQuantity: 'Soni',
    formSpecs: 'Texnik tafsilotlar',
    formSpecsPlaceholder: 'Obratkasi o\'ng tomonda, podachasi chap tomonda, tent o\'ng tarafda',
    formClientName: 'Mijoz ismi',
    formClientPlaceholder: 'Masalan: Akmal aka',
    formPhone: 'Telefon',
    formPhonePlaceholder: '+998 90 123 45 67',
    formTotalPrice: 'Jami narx (so\'m)',
    formPrepayment: 'Zaklad / Oldindan',
    formRemaining: 'Qoldiq',
    formDueDate: 'Topshirish muddati',
    formAddress: 'Manzil',
    formAddressPlaceholder: 'Tuman, ko\'cha, mo\'ljal',
    formNotes: 'Qo\'shimcha izoh',
    formNotesPlaceholder: 'Usta uchun eslatma...',
    quickToday: 'Bugun',
    quickTomorrow: 'Ertaga',
    quickPlus3: '+3 kun',
    quickPlus7: '+7 kun',
    saveOrder: 'Buyurtmani saqlash',
    updateOrder: 'O\'zgarishlarni saqlash',
    priceShort: 'Narx',
    prepayShort: 'Zaklad',
    balanceShort: 'Qoldiq',
    paidFull: 'To\'langan',
    noPrice: 'Narx yo\'q',
    currency: 'so\'m',
    unitPcs: 'ta',
    overdueLabel: 'Kechikdi',
    daysLate: (n) => `${n} kun kechikdi`,
    dueToday: 'Bugun',
    dueTomorrow: 'Ertaga',
    noDueDate: 'Muddat yo\'q',
    detailStatusTitle: 'Holat',
    detailVoiceNote: 'Ovozli yozuv va matn',
    detailSpecs: 'Texnik tafsilotlar',
    detailNoTranscript: 'Matn hali ajratilmagan. Ovoz yozuvini tinglashingiz yoki qayta tanitishingiz mumkin.',
    retranscribeBtn: 'AI bilan qayta tanish',
    retranscribing: 'Qayta tanilmoqda...',
    markPaidBtn: 'To\'liq to\'landi',
    callClient: 'Qo\'ng\'iroq',
    shareOrder: 'Ulashish',
    editOrder: 'Tahrirlash',
    deleteOrder: 'O\'chirish',
    confirmDelete: 'Aniq o\'chirilsinmi?',
    createdAtLabel: 'Qabul qilindi',
    reportTitle: 'Hisobot',
    reportTabDaily: 'Kunlik hisobot',
    reportTabOverview: 'Umumiy holat',
    reportDateLabel: 'Sana',
    reportTodayBtn: 'Bugun',
    reportOrdersCount: 'Buyurtmalar',
    reportPrepayReceived: 'Olingan zaklad',
    reportTotalValue: 'Jami summa',
    reportTotalBalance: 'Qolgan summa',
    reportOrdersListTitle: 'Shu kuni yozilgan buyurtmalar',
    reportEmptyDay: 'Bu sanada buyurtma yozilmagan.',
    reportShareBtn: 'Hisobotni ulashish',
    reportCategoryBreakdown: 'Faol buyurtmalar (turkum bo\'yicha)',
    reportUrgentDeadlines: 'Shoshilinch muddatlar',
    reportNoUrgent: 'Kechikkan yoki bugungi muddat yo\'q.',
    reportActiveTotal: 'Barcha faol buyurtmalar',
    settingsTitle: 'Sozlamalar',
    settingsEngineTitle: 'Ovoz tanish tizimi',
    engineOpenAi: 'OpenAI Whisper + GPT-4o-mini',
    engineOpenAiDesc: 'O\'zbekcha sex atamalarini eng aniq ajratadi (tavsiya etiladi)',
    engineGemini: 'Google Gemini 2.5 Flash',
    engineGeminiDesc: 'Audio va tahlil bitta so\'rovda',
    engineOffline: 'Oflayn / Brauzer (API kalitsiz)',
    engineOfflineDesc: 'Ovoz saqlanadi, lokal parser maydonlarni to\'ldiradi',
    apiKeyLabel: 'API kalit',
    apiKeyPlaceholder: 'Kalitni shu yerga qo\'ying...',
    testConnection: 'Ulanishni tekshirish',
    testingConnection: 'Tekshirilmoqda...',
    connectionOk: 'Ulanish muvaffaqiyatli',
    connectionMissingKey: 'Avval API kalitni kiriting',
    settingsLangTitle: 'Interfeys tili',
    settingsDataTitle: 'Ma\'lumotlar va zaxira',
    exportBackup: 'JSON eksport',
    importBackup: 'JSON import',
    loadSamples: 'Namuna yuklash',
    clearAllData: 'Hammasini tozalash',
    confirmClearAll: 'Ha, o\'chirish',
    toastSaved: 'Buyurtma saqlandi',
    toastUpdated: 'Buyurtma yangilandi',
    toastDeleted: 'Buyurtma o\'chirildi',
    toastStatusChanged: 'Holat o\'zgardi',
    toastPaidFull: 'To\'liq to\'langan deb belgilandi',
    toastCopied: 'Nusxa olindi',
    toastBackupExported: 'Zaxira fayl yuklab olindi',
    toastBackupImported: (n) => `${n} ta buyurtma tiklandi`,
    toastBackupError: 'Fayl formati noto\'g\'ri',
    toastSamplesLoaded: (n) => `${n} ta namuna qo\'shildi`,
    toastCleared: 'Barcha buyurtmalar tozalandi',
    toastParsed: 'Matndan maydonlar to\'ldirildi',
    toastRetranscribed: 'Ovoz qayta tanildi',
    validationTitleRequired: 'Buyurtma nomini kiriting',
    audioMissing: 'Audio topilmadi',
    audioLoading: 'Yuklanmoqda...',
    shareCopiedHint: 'Matn nusxa olindi',
    uzSamples: [
      {
        id: 'pechka-tech',
        label: 'Pechka 26x36 (texnik)',
        text: "Pechka 26 ga 36, obratkasi o'ng tomonda, podachasi chap tomonda, tent o'ng tarafda. Akmal aka, 90 123 45 67, narxi 1 million 800 ming, 500 ming zaklad berdi, juma kunga.",
      },
      {
        id: 'panjara-window',
        label: 'Deraza panjarasi',
        text: "To'rtta deraza panjarasi 150 ga 120 sm. Dilshod opa, 93 555 12 34, jami 2 million 400 ming so'm, 1 million avans berdi, ertaga tayyor bo'lsin.",
      },
      {
        id: 'darvoza-big',
        label: 'Darvoza 3.5x2.5 m',
        text: "Bitta katta darvoza 3.5 ga 2.5 metr, Rustam aka uchun, telefon 99 888 77 66, manzil Sergeli mahalla. Narxi 6 yarim million, 2 million zaklad, indinga.",
      },
    ],
  },
  ru: {
    appName: 'TemirDaftar',
    tagline: 'Журнал металлоцеха',
    kpiActive: 'Активные',
    kpiUrgent: 'Срочно',
    kpiBalance: 'Остаток',
    searchPlaceholder: 'Клиент, печка, размер или телефон...',
    filterAll: 'Все',
    filterToday: 'Сегодня',
    filterYesterday: 'Вчера',
    filterOverdue: 'Просрочено',
    kpiTodayOrders: 'Заказов сегодня',
    kpiTodayPrepay: 'Предоплата сегодня',
    exportCsv: 'Скачать Excel (.CSV)',
    clearDay: 'Очистить этот день',
    confirmClearDay: 'Точно удалить день?',
    toastDayCleared: (n) => `Удалено заказов: ${n}`,
    toastCsvExported: 'Файл Excel (.CSV) сохранён',
    colTime: 'Время',
    colOrderSize: 'Заказ / Размер',
    colClient: 'Клиент / Тел',
    colSpecs: 'Примечания',
    colPrepay: 'Предоплата',
    moreFieldsToggle: 'Дополнительно (общая цена, срок, адрес)',
    lessFieldsToggle: 'Скрыть дополнительные поля',
    reportTotalRow: 'Итого',
    yesterdayLabel: 'Вчера',
    todayLabel: 'Сегодня',
    prevDayAria: 'Предыдущий день',
    nextDayAria: 'Следующий день',
    quickDeleteAria: 'Удалить',
    fieldObratka: 'Обратка',
    fieldPodacha: 'Подача',
    fieldTent: 'ТЭН',
    sideRight: 'Справа',
    sideLeft: 'Слева',
    sideTop: 'Сверху',
    sideBack: 'Сзади',
    sideOtherPlaceholder: 'Другое...',
    statuses: {
      new: 'Новый',
      in_progress: 'В работе',
      ready: 'Готов',
      delivered: 'Выдан',
    },
    nextStatusAction: {
      new: 'В работу',
      in_progress: 'Готов',
      ready: 'Выдать',
      delivered: null,
    },
    categories: {
      pechka: 'Печка',
      panjara: 'Решётка',
      darvoza: 'Ворота',
      naves: 'Навес',
      eshik: 'Дверь',
      zabor: 'Забор',
      boshqa: 'Другое',
    },
    emptyTitle: 'Заказов пока нет',
    emptySubtitle: 'Нажмите оранжевую кнопку микрофона внизу и продиктуйте заказ на узбекском.',
    emptyVoiceCta: 'Голосовой заказ',
    emptyDemoCta: 'Загрузить примеры',
    noMatchesTitle: 'Ничего не найдено',
    noMatchesSubtitle: 'Попробуйте изменить запрос или сбросить фильтр.',
    resetFilters: 'Сбросить фильтр',
    dockManual: 'Вручную',
    dockVoice: 'Голосом',
    dockReport: 'Отчёт',
    sheetVoiceTitle: 'Голосовой заказ',
    sheetManualTitle: 'Новый заказ',
    sheetEditTitle: 'Редактировать',
    recordingHint: 'Назовите изделие, размеры, стороны труб, цену, заклад и срок',
    listeningLive: 'Идёт запись...',
    micPermissionError: 'Нет доступа к микрофону. Разрешите доступ в настройках браузера или телефона.',
    micUnsupported: 'Браузер не поддерживает запись звука. Выберите пример или введите текст ниже.',
    stopRecording: 'Остановить',
    cancel: 'Отмена',
    demoHeading: 'Тест узбекской диктовки',
    demoSubheading: 'Нажмите, чтобы проверить разбор без микрофона',
    analyzingTitle: 'Анализируем запись...',
    analyzingSubtitle: 'Извлекаем изделие, размеры и технические детали',
    transcriptLabel: 'Распознанный текст (узбекский)',
    transcriptPlaceholder: "Например: Pechka 26 ga 36, obratkasi o'ng tomonda, podachasi chap tomonda, tent o'ng tarafda...",
    parseFromText: 'Разобрать текст',
    pendingAudioBadge: 'Ждёт распознавания',
    failedAudioBanner: 'Аудио безопасно сохранено. Повторите распознавание позже при наличии сети или ключа API.',
    offlineAudioBanner: 'Офлайн-режим: сработал локальный разбор. Аудио сохранено — проверьте поля и сохраните.',
    formCategory: 'Категория',
    formTitle: 'Название заказа',
    formTitlePlaceholder: 'Например: Печка 26x36',
    formDimensions: 'Размеры',
    formDimensionsPlaceholder: '26 x 36 см',
    formQuantity: 'Количество',
    formSpecs: 'Технические детали',
    formSpecsPlaceholder: 'Обратка справа, подача слева, ТЭН справа',
    formClientName: 'Имя клиента',
    formClientPlaceholder: 'Например: Акмал ака',
    formPhone: 'Телефон',
    formPhonePlaceholder: '+998 90 123 45 67',
    formTotalPrice: 'Итого цена (сум)',
    formPrepayment: 'Предоплата / заклад',
    formRemaining: 'Остаток',
    formDueDate: 'Срок сдачи',
    formAddress: 'Адрес',
    formAddressPlaceholder: 'Район, улица, ориентир',
    formNotes: 'Заметка',
    formNotesPlaceholder: 'Примечание для мастера...',
    quickToday: 'Сегодня',
    quickTomorrow: 'Завтра',
    quickPlus3: '+3 дня',
    quickPlus7: '+7 дней',
    saveOrder: 'Сохранить заказ',
    updateOrder: 'Сохранить изменения',
    priceShort: 'Цена',
    prepayShort: 'Заклад',
    balanceShort: 'Остаток',
    paidFull: 'Оплачено',
    noPrice: 'Без цены',
    currency: 'сум',
    unitPcs: 'шт',
    overdueLabel: 'Просрочено',
    daysLate: (n) => `Опоздание ${n} дн.`,
    dueToday: 'Сегодня',
    dueTomorrow: 'Завтра',
    noDueDate: 'Без срока',
    detailStatusTitle: 'Статус',
    detailVoiceNote: 'Аудиозапись и текст',
    detailSpecs: 'Технические детали',
    detailNoTranscript: 'Текст пока не распознан. Можно прослушать аудио или распознать повторно.',
    retranscribeBtn: 'Распознать снова (AI)',
    retranscribing: 'Распознаём...',
    markPaidBtn: 'Оплачено полностью',
    callClient: 'Позвонить',
    shareOrder: 'Поделиться',
    editOrder: 'Изменить',
    deleteOrder: 'Удалить',
    confirmDelete: 'Точно удалить?',
    createdAtLabel: 'Принят',
    reportTitle: 'Отчёт',
    reportTabDaily: 'За день',
    reportTabOverview: 'Сводка',
    reportDateLabel: 'Дата',
    reportTodayBtn: 'Сегодня',
    reportOrdersCount: 'Заказов',
    reportPrepayReceived: 'Получено заклада',
    reportTotalValue: 'На сумму',
    reportTotalBalance: 'Остаток к оплате',
    reportOrdersListTitle: 'Заказы, записанные в этот день',
    reportEmptyDay: 'За эту дату заказов нет.',
    reportShareBtn: 'Отправить отчёт',
    reportCategoryBreakdown: 'Активные заказы по категориям',
    reportUrgentDeadlines: 'Ближайшие и просроченные сроки',
    reportNoUrgent: 'Срочных и просроченных заказов нет.',
    reportActiveTotal: 'Все активные заказы',
    settingsTitle: 'Настройки',
    settingsEngineTitle: 'Распознавание речи',
    engineOpenAi: 'OpenAI Whisper + GPT-4o-mini',
    engineOpenAiDesc: 'Лучше всех понимает узбекскую речь и термины цеха',
    engineGemini: 'Google Gemini 2.5 Flash',
    engineGeminiDesc: 'Распознавание и разбор одним запросом',
    engineOffline: 'Офлайн / Локально (без ключа)',
    engineOfflineDesc: 'Сохраняет аудио и заполняет поля локальным парсером',
    apiKeyLabel: 'API-ключ',
    apiKeyPlaceholder: 'Вставьте ключ сюда...',
    testConnection: 'Проверить ключ',
    testingConnection: 'Проверяем...',
    connectionOk: 'Подключение работает',
    connectionMissingKey: 'Сначала введите API-ключ',
    settingsLangTitle: 'Язык интерфейса',
    settingsDataTitle: 'Данные и резервная копия',
    exportBackup: 'Экспорт JSON',
    importBackup: 'Импорт JSON',
    loadSamples: 'Примеры заказов',
    clearAllData: 'Очистить всё',
    confirmClearAll: 'Да, очистить',
    toastSaved: 'Заказ сохранён',
    toastUpdated: 'Заказ обновлён',
    toastDeleted: 'Заказ удалён',
    toastStatusChanged: 'Статус обновлён',
    toastPaidFull: 'Отмечено как оплаченное',
    toastCopied: 'Скопировано',
    toastBackupExported: 'Резервная копия сохранена',
    toastBackupImported: (n) => `Импортировано заказов: ${n}`,
    toastBackupError: 'Неверный формат файла',
    toastSamplesLoaded: (n) => `Добавлено примеров: ${n}`,
    toastCleared: 'Все заказы удалены',
    toastParsed: 'Поля заполнены из текста',
    toastRetranscribed: 'Аудио распознано',
    validationTitleRequired: 'Укажите название заказа',
    audioMissing: 'Аудио не найдено',
    audioLoading: 'Загрузка...',
    shareCopiedHint: 'Текст скопирован',
    uzSamples: [
      {
        id: 'pechka-tech',
        label: 'Печка 26x36 (схема)',
        text: "Pechka 26 ga 36, obratkasi o'ng tomonda, podachasi chap tomonda, tent o'ng tarafda. Akmal aka, 90 123 45 67, narxi 1 million 800 ming, 500 ming zaklad berdi, juma kunga.",
      },
      {
        id: 'panjara-window',
        label: 'Решётки на окна',
        text: "To'rtta deraza panjarasi 150 ga 120 sm. Dilshod opa, 93 555 12 34, jami 2 million 400 ming so'm, 1 million avans berdi, ertaga tayyor bo'lsin.",
      },
      {
        id: 'darvoza-big',
        label: 'Ворота 3.5x2.5 м',
        text: "Bitta katta darvoza 3.5 ga 2.5 metr, Rustam aka uchun, telefon 99 888 77 66, manzil Sergeli mahalla. Narxi 6 yarim million, 2 million zaklad, indinga.",
      },
    ],
  },
};
