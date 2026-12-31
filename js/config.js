/* DITO KA MAG-EDIT ng mga salita, pangalan ng motor, at haba ng bawat eksena. */
window.CONFIG = {
  files: {
    motor: 'assets/motor-ang-ang-ang.mp3',
    video: 'assets/happy-newyear-everyone.mp4',
    dance: 'assets/esmiringhoy-dance.mp3'
  },

  // Haba ng mga eksena (segundo)
  motorSeconds: null,      // null = buong kanta (21s). Lagyan ng 15 kung gusto mong putulin sa 15s.
  soloSeconds: 9.2,        // yung iisang fireworks
  danceSeconds: null,      // null = isang beses lang ang esmiringhoy-dance.mp3, hanggang matapos. Lagyan ng 60 kung gusto mong paulit-ulit hanggang 1 minuto.
  endingMusic: true,       // malambing na "Auld Lang Syne" sa ending (gawa ng code, walang file)

  loading: [
    'Hinahanap ang susi ng motor…',
    'Nagpapagas ng bente pesos…',
    'Tinatanggal ang silencer…',
    'Nagpapaalam kay misis…',
    'Hindi pinayagan. Tumatakas na lang…',
    'Pinapainit ang makina ng kapitbahay…',
    'Nagtatago sa barangay tanod…'
  ],
  ready: 'Lakasan ang volume. Bahala na ang kapitbahay.',

  // Bawat motor: kulay ng katawan, kulay ng panel, kulay ng ilaw sa likod
  motors: [
    { name: 'Boy Putok',    spec: 'Busina: wala. Hindi na kailangan.',      body: '#221c26', panel: '#f0128c', led: '#ff2a1c', decal: 'PUTOK',    plate: 'WLA PA' },
    { name: 'Kuya Puyat',   spec: 'Takbo: 40 kph. Ingay: 400 kph.',         body: '#1b1a20', panel: '#2a2630', led: '#8a5cff', decal: 'ANG-ANG',  plate: 'ANG 444', decalColor: '#ff2b2b' },
    { name: 'Hulugan GP',   spec: '36 months to pay. 3 buwan nang delay.',  body: '#123a8c', panel: '#ffd21f', led: '#ff3b1c', decal: 'HULUGAN',  plate: 'UTA 4NG', decalColor: '#123a8c' },
    { name: 'Dasal 125',    spec: 'Preno: dasal lang talaga.',              body: '#e9e4da', panel: '#ff6a13', led: '#19d6ff', decal: 'NO BRAKE', plate: 'PRN 000' },
    { name: 'Lolo Turbo',   spec: '1987 pa ito. Pang-palengke dati.',       body: '#0f5a3c', panel: '#a6f03c', led: '#ff2a55', decal: 'TURBO',    plate: 'LOL 087', decalColor: '#0f5a3c' }
  ],

  angs: ['ANG!', 'ANG-ANG!', 'ANG!', 'ANG-ANG-ANG!', 'ENG-ENG!', 'ANG!'],

  galit: [
    'HOY! ANONG ORAS NA?!',
    'KATUTULOG LANG NI BABY!',
    'BARANGAY! BARANGAY!',
    'UMIIYAK NA YUNG ASO KO!',
    'ANG-ANG KA DIYAN!',
    'TAMBUTSO BA ’YAN O KANYON?!'
  ],

  solo: {
    tahimik: 'Ayan, tumahimik din. Fireworks na!',
    isa: 'Isa lang po. ’Yun lang ang kasya sa budget.',
    teka: 'Teka, may babati muna…'
  },

  words: [['ESMIRING', 'HOY'], ['ESMIRING', 'JERJER']],

  // Yung mga galit kanina, sumasayaw na
  payag: ['SIGE NA NGA, PARTY NA!', 'ISA PA! ISA PA!', 'GISING NA RIN LANG EH!', 'BABY, SAYAW!', 'BARANGAY, SUMAYAW KA!', 'SUMASAYAW NA YUNG ASO!'],

  // Taon sa ending: kusang nag-a-adjust
  year: (function () { var d = new Date(); return d.getMonth() >= 6 ? d.getFullYear() + 1 : d.getFullYear(); })()
};
