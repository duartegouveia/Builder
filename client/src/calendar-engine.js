/**
 * @file calendar-engine.js
 * @description Multi-calendar date conversion engine supporting Gregorian, Julian, Islamic (Hijri),
 *   Rumi (Ottoman), French Republican, Chinese (approximate), and Japanese (era-based) calendars.
 *
 * Architecture:
 * - Hub-and-spoke pattern: all calendars convert to/from Julian Day Number (JDN) as a universal
 *   intermediary, enabling any-to-any calendar conversion with O(n) converter functions.
 * - Time systems: standard (hours/minutes/seconds), Swatch Internet Time (.beats), and French
 *   Republican decimal time are supported as independent time encoding layers on top of JDN dates.
 * - Numeric representation: dates+times are combined into a single float (JDN integer + fractional day)
 *   for comparison and storage via dateToNumericValue/numericValueToDate.
 *
 * Data structures:
 * - CALENDAR_DEFINITIONS: comprehensive calendar metadata (month names, leap rules, eras, units, etc.)
 *   with i18n support for 6+ languages (pt, en, es, fr, it, de, plus ar/zh/ja/tr for specific calendars).
 * - UTC_OFFSETS: global timezone offset table with city labels.
 * - CALENDAR_VALIDATION_MESSAGES / CALENDAR_DESCRIPTIONS: localized strings for validation and UI.
 *
 * Known issues flagged during inspection:
 * 1. Weekday convention inconsistency: gregorianWeekday (jdn%7, 0=Monday) vs weekdayFromJDN ((jdn+1)%7, 0=Sunday).
 * 2. Dead code: `const b = 0` in jdnToJulian is unused.
 * 3. Chinese calendar is only approximate — uses a simple year offset, not astronomical calculations.
 * 4. japaneseToJDN silently falls back to Gregorian on unknown era name instead of throwing.
 * 5. jdnToFrenchRepublican has an infinite loop risk for pre-epoch JDN values.
 * 6. frenchRepublicanToJDN uses O(n) loop instead of a direct formula for large years.
 * 7. fractionToTime may produce hours=24 due to Math.round at boundary values.
 * 8. Gregorian validation may produce duplicate error messages for Feb 29 in non-leap years.
 * 9. No bounds checking on month parameter in gregorianDaysInMonth / hijriDaysInMonth.
 * 10. getCalendarUnitRange may behave unexpectedly if min_unit/max_unit not found in units array.
 *
 * Exports: All calendar definitions, conversion functions, validation, formatting, and utility functions.
 */

const CALENDAR_DEFINITIONS = {
  gregorian: {
    name: 'gregorian',
    title: { pt: 'Gregoriano', en: 'Gregorian', es: 'Gregoriano', fr: 'Grégorien', it: 'Gregoriano', de: 'Gregorianisch' },
    active: true,
    type: 'solar',
    rest_days: [0, 6],
    units: ['century','decade','year','season','month','week','weekday','day','timezone','hour','minute','second','millisecond'],
    exclude_units: ['century','decade','season','week','weekday'],
    min_unit: 'day',
    max_unit: 'year',
    months_per_year: 12,
    days_per_month: [31,28,31,30,31,30,31,31,30,31,30,31],
    month_names: {
      pt: ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'],
      en: ['January','February','March','April','May','June','July','August','September','October','November','December'],
      es: ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'],
      fr: ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'],
      it: ['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'],
      de: ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember']
    },
    weekday_names: {
      pt: { full: ['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'], short: ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'], narrow: ['D','S','T','Q','Q','S','S'] },
      en: { full: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], short: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], narrow: ['S','M','T','W','T','F','S'] },
      es: { full: ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'], short: ['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'], narrow: ['D','L','M','X','J','V','S'] },
      fr: { full: ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'], short: ['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'], narrow: ['D','L','M','M','J','V','S'] },
      it: { full: ['Domenica','Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato'], short: ['Dom','Lun','Mar','Mer','Gio','Ven','Sab'], narrow: ['D','L','M','M','G','V','S'] },
      de: { full: ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'], short: ['So','Mo','Di','Mi','Do','Fr','Sa'], narrow: ['S','M','D','M','D','F','S'] }
    }
  },
  gregorian_swatchbeats: {
    name: 'gregorian_swatchbeats',
    title: { pt: 'Gregoriano (Swatch Beats)', en: 'Gregorian (Swatch Beats)', es: 'Gregoriano (Swatch Beats)', fr: 'Grégorien (Swatch Beats)', it: 'Gregoriano (Swatch Beats)', de: 'Gregorianisch (Swatch Beats)' },
    active: true,
    type: 'solar',
    rest_days: [0, 6],
    units: ['century','decade','year','season','month','week','weekday','day','beat','centibeat'],
    exclude_units: ['century','decade','season','week','weekday'],
    min_unit: 'centibeat',
    max_unit: 'year',
    beats_per_day: 1000,
    beat_timezone: 'UTC+1',
    months_per_year: 12,
    days_per_month: [31,28,31,30,31,30,31,31,30,31,30,31],
    month_names: {
      pt: ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'],
      en: ['January','February','March','April','May','June','July','August','September','October','November','December'],
      es: ['Enero','Febrero','Marzo','Abril','Mayo','Junio','Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre'],
      fr: ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'],
      it: ['Gennaio','Febbraio','Marzo','Aprile','Maggio','Giugno','Luglio','Agosto','Settembre','Ottobre','Novembre','Dicembre'],
      de: ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember']
    },
    weekday_names: {
      pt: { full: ['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'], short: ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'], narrow: ['D','S','T','Q','Q','S','S'] },
      en: { full: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], short: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], narrow: ['S','M','T','W','T','F','S'] }
    }
  },
  chinese: {
    name: 'chinese',
    title: {
      pt: 'Chinês (aproximação)',
      en: 'Chinese (approximation)',
      es: 'Chino (aproximación)',
      fr: 'Chinois (approximation)',
      it: 'Cinese (approssimazione)',
      de: 'Chinesisch (Näherung)'
    },
    active: true,
    type: 'solar_approximation',
    approximate: true,
    rest_days: [0, 6],
    units: ['cycle','year','month','day','timezone','hour','minute','second','millisecond'],
    exclude_units: [],
    min_unit: 'day',
    max_unit: 'year',
    has_leap_month: false,
    zodiac: true,
    sexagenary_cycle: true,
    months_per_year: 12,
    days_per_month_range: [28, 31],
    heavenly_stems: {
      zh: ['甲','乙','丙','丁','戊','己','庚','辛','壬','癸'],
      en: ['Jiǎ','Yǐ','Bǐng','Dīng','Wù','Jǐ','Gēng','Xīn','Rén','Guǐ']
    },
    earthly_branches: {
      zh: ['子','丑','寅','卯','辰','巳','午','未','申','酉','戌','亥'],
      en: ['Zǐ','Chǒu','Yín','Mǎo','Chén','Sì','Wǔ','Wèi','Shēn','Yǒu','Xū','Hài']
    },
    zodiac_animals: {
      pt: ['Rato','Boi','Tigre','Coelho','Dragão','Serpente','Cavalo','Cabra','Macaco','Galo','Cão','Porco'],
      en: ['Rat','Ox','Tiger','Rabbit','Dragon','Snake','Horse','Goat','Monkey','Rooster','Dog','Pig'],
      es: ['Rata','Buey','Tigre','Conejo','Dragón','Serpiente','Caballo','Cabra','Mono','Gallo','Perro','Cerdo'],
      fr: ['Rat','Bœuf','Tigre','Lapin','Dragon','Serpent','Cheval','Chèvre','Singe','Coq','Chien','Cochon'],
      it: ['Topo','Bue','Tigre','Coniglio','Drago','Serpente','Cavallo','Capra','Scimmia','Gallo','Cane','Maiale'],
      de: ['Ratte','Büffel','Tiger','Hase','Drache','Schlange','Pferd','Ziege','Affe','Hahn','Hund','Schwein']
    },
    month_names: {
      zh: ['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月'],
      en: ['Month 1','Month 2','Month 3','Month 4','Month 5','Month 6','Month 7','Month 8','Month 9','Month 10','Month 11','Month 12']
    },
    weekday_names: {
      zh: { full: ['星期日','星期一','星期二','星期三','星期四','星期五','星期六'], short: ['日','一','二','三','四','五','六'], narrow: ['日','一','二','三','四','五','六'] },
      en: { full: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], short: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], narrow: ['S','M','T','W','T','F','S'] }
    }
  },
  japanese: {
    name: 'japanese',
    title: { pt: 'Japonês', en: 'Japanese', es: 'Japonés', fr: 'Japonais', it: 'Giapponese', de: 'Japanisch' },
    active: true,
    type: 'solar',
    rest_days: [0, 6],
    units: ['era','year','month','week','weekday','day','timezone','hour','minute','second','millisecond'],
    exclude_units: ['week','weekday'],
    min_unit: 'day',
    max_unit: 'year',
    era_based: true,
    months_per_year: 12,
    days_per_month: [31,28,31,30,31,30,31,31,30,31,30,31],
    eras: [
      { name: 'Meiji', kanji: '明治', start: { year: 1868, month: 1, day: 25 } },
      { name: 'Taishō', kanji: '大正', start: { year: 1912, month: 7, day: 30 } },
      { name: 'Shōwa', kanji: '昭和', start: { year: 1926, month: 12, day: 25 } },
      { name: 'Heisei', kanji: '平成', start: { year: 1989, month: 1, day: 8 } },
      { name: 'Reiwa', kanji: '令和', start: { year: 2019, month: 5, day: 1 } }
    ],
    month_names: {
      ja: ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'],
      en: ['January','February','March','April','May','June','July','August','September','October','November','December']
    },
    weekday_names: {
      ja: { full: ['日曜日','月曜日','火曜日','水曜日','木曜日','金曜日','土曜日'], short: ['日','月','火','水','木','金','土'], narrow: ['日','月','火','水','木','金','土'] },
      en: { full: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], short: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], narrow: ['S','M','T','W','T','F','S'] }
    }
  },
  hijri: {
    name: 'hijri',
    title: { pt: 'Islâmico (Hijri)', en: 'Islamic (Hijri)', es: 'Islámico (Hijri)', fr: 'Islamique (Hijri)', it: 'Islamico (Hijri)', de: 'Islamisch (Hijri)' },
    active: true,
    type: 'lunar',
    rest_days: [5, 6],
    units: ['year','month','week','weekday','day','timezone','hour','minute','second','millisecond'],
    exclude_units: ['week','weekday'],
    min_unit: 'day',
    max_unit: 'year',
    months_per_year: 12,
    days_per_month: [30,29,30,29,30,29,30,29,30,29,30,29],
    leap_year_pattern: [2,5,7,10,13,16,18,21,24,26,29],
    month_names: {
      ar: ['مُحَرَّم','صَفَر','رَبِيع الأَوَّل','رَبِيع الثَّانِي','جُمَادَىٰ الأُولَىٰ','جُمَادَىٰ الآخِرَة','رَجَب','شَعْبَان','رَمَضَان','شَوَّال','ذُو القِعْدَة','ذُو الحِجَّة'],
      pt: ['Muharram','Safar','Rabi al-Awwal','Rabi al-Thani','Jumada al-Awwal','Jumada al-Thani','Rajab','Sha\'ban','Ramadan','Shawwal','Dhu al-Qi\'dah','Dhu al-Hijjah'],
      en: ['Muharram','Safar','Rabi al-Awwal','Rabi al-Thani','Jumada al-Awwal','Jumada al-Thani','Rajab','Sha\'ban','Ramadan','Shawwal','Dhu al-Qi\'dah','Dhu al-Hijjah'],
      es: ['Muharram','Safar','Rabi al-Awwal','Rabi al-Thani','Jumada al-Awwal','Jumada al-Thani','Rajab','Sha\'ban','Ramadán','Shawwal','Dhu al-Qi\'dah','Dhu al-Hijjah'],
      fr: ['Mouharram','Safar','Rabia al-Awal','Rabia al-Thani','Joumada al-Oula','Joumada al-Thania','Rajab','Chaabane','Ramadan','Chawwal','Dhou al-Qi\'da','Dhou al-Hijja'],
      it: ['Muharram','Safar','Rabi al-Awwal','Rabi al-Thani','Jumada al-Awwal','Jumada al-Thani','Rajab','Sha\'ban','Ramadan','Shawwal','Dhu al-Qi\'dah','Dhu al-Hijjah'],
      de: ['Muharram','Safar','Rabi al-Awwal','Rabi al-Thani','Dschumada al-Ula','Dschumada al-Thani','Radschab','Scha\'ban','Ramadan','Schawwal','Dhu l-Qa\'da','Dhu l-Hiddscha']
    },
    weekday_names: {
      ar: { full: ['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'], short: ['أحد','اثن','ثلا','أرب','خمس','جمع','سبت'], narrow: ['ح','ن','ث','ر','خ','ج','س'] },
      en: { full: ['al-Ahad','al-Ithnayn','ath-Thulatha','al-Arba\'a','al-Khamis','al-Jum\'a','as-Sabt'], short: ['Ahd','Ith','Thu','Arb','Kha','Jum','Sab'], narrow: ['A','I','T','A','K','J','S'] }
    }
  },
  rumi: {
    name: 'rumi',
    title: { pt: 'Rumi (Otomano)', en: 'Rumi (Ottoman)', es: 'Rumi (Otomano)', fr: 'Roumi (Ottoman)', it: 'Rumi (Ottomano)', de: 'Rumi (Osmanisch)' },
    active: true,
    type: 'solar',
    rest_days: [5, 6],
    units: ['year','month','week','weekday','day','timezone','hour','minute','second','millisecond'],
    exclude_units: ['week','weekday'],
    min_unit: 'day',
    max_unit: 'year',
    julian_based: true,
    epoch_offset: 584,
    months_per_year: 12,
    days_per_month: [31,28,31,30,31,30,31,31,30,31,30,31],
    month_names: {
      tr: ['Kânûn-ı Sânî','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Teşrîn-i Evvel','Teşrîn-i Sânî','Kânûn-ı Evvel'],
      en: ['Kanun-i Sani','Shubat','Mart','Nisan','Mayis','Haziran','Temmuz','Agustos','Eylul','Teshrin-i Evvel','Teshrin-i Sani','Kanun-i Evvel']
    },
    weekday_names: {
      tr: { full: ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'], short: ['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'], narrow: ['P','P','S','Ç','P','C','C'] },
      en: { full: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], short: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], narrow: ['S','M','T','W','T','F','S'] }
    }
  },
  french_republican: {
    name: 'french_republican',
    title: { pt: 'Republicano Francês', en: 'French Republican', es: 'Republicano Francés', fr: 'Républicain Français', it: 'Repubblicano Francese', de: 'Französisch Republikanisch' },
    active: true,
    type: 'solar',
    rest_decade_day: 10,
    units: ['year','month','decade_week','decade_day','day','timezone','decimal_hour','decimal_minute','decimal_second','millisecond'],
    exclude_units: ['decade_week','decade_day'],
    min_unit: 'day',
    max_unit: 'year',
    decimal_time: true,
    decade_week: true,
    months_per_year: 13,
    days_per_month: [30,30,30,30,30,30,30,30,30,30,30,30],
    complementary_days: { normal: 5, leap: 6 },
    month_names: {
      fr: ['Vendémiaire','Brumaire','Frimaire','Nivôse','Pluviôse','Ventôse','Germinal','Floréal','Prairial','Messidor','Thermidor','Fructidor','Sansculottides'],
      pt: ['Vindimário','Brumário','Frimário','Nivoso','Pluvioso','Ventoso','Germinal','Floreal','Pradial','Messidor','Termidor','Frutidor','Sanculotidas'],
      en: ['Vendémiaire','Brumaire','Frimaire','Nivôse','Pluviôse','Ventôse','Germinal','Floréal','Prairial','Messidor','Thermidor','Fructidor','Sansculottides'],
      es: ['Vendimiario','Brumario','Frimario','Nivoso','Pluvioso','Ventoso','Germinal','Floreal','Pradial','Mesidor','Termidor','Fructidor','Sanculótidas'],
      it: ['Vendemmiaio','Brumaio','Frimaio','Nevoso','Piovoso','Ventoso','Germinale','Fiorile','Pratile','Messidoro','Termidoro','Fruttidoro','Sanculottidi'],
      de: ['Weinlesemonat','Nebelmonat','Reifmonat','Schneemonat','Regenmonat','Windmonat','Keimmonat','Blütenmonat','Wiesenmonat','Erntemonat','Hitzemonat','Fruchtmonat','Sansculottiden']
    },
    decade_day_names: {
      fr: ['Primidi','Duodi','Tridi','Quartidi','Quintidi','Sextidi','Septidi','Octidi','Nonidi','Décadi'],
      en: ['Primidi','Duodi','Tridi','Quartidi','Quintidi','Sextidi','Septidi','Octidi','Nonidi','Décadi']
    },
    complementary_day_names: {
      fr: ['La Fête de la Vertu','La Fête du Génie','La Fête du Travail','La Fête de l\'Opinion','La Fête des Récompenses','La Fête de la Révolution'],
      pt: ['Festa da Virtude','Festa do Génio','Festa do Trabalho','Festa da Opinião','Festa das Recompensas','Festa da Revolução'],
      en: ['Festival of Virtue','Festival of Genius','Festival of Labour','Festival of Opinion','Festival of Rewards','Festival of the Revolution'],
      es: ['Fiesta de la Virtud','Fiesta del Genio','Fiesta del Trabajo','Fiesta de la Opinión','Fiesta de las Recompensas','Fiesta de la Revolución'],
      it: ['Festa della Virtù','Festa del Genio','Festa del Lavoro','Festa dell\'Opinione','Festa delle Ricompense','Festa della Rivoluzione'],
      de: ['Fest der Tugend','Fest des Genies','Fest der Arbeit','Fest der Meinung','Fest der Belohnungen','Fest der Revolution']
    },
    weekday_names: {
      fr: { full: ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'], short: ['Dim','Lun','Mar','Mer','Jeu','Ven','Sam'], narrow: ['D','L','M','M','J','V','S'] },
      en: { full: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'], short: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], narrow: ['S','M','T','W','T','F','S'] }
    }
  },
  persian: {
    name: 'persian',
    title: { pt: 'Persa (Jalali)', en: 'Persian (Jalali)', es: 'Persa (Jalali)', fr: 'Perse (Jalali)', it: 'Persiano (Jalali)', de: 'Persisch (Jalali)' },
    active: true,
    type: 'solar',
    rest_days: [5, 4],
    units: ['year','month','week','weekday','day','timezone','hour','minute','second','millisecond'],
    exclude_units: ['week','weekday'],
    min_unit: 'day',
    max_unit: 'year',
    months_per_year: 12,
    days_per_month: [31,31,31,31,31,31,30,30,30,30,30,29],
    month_names: {
      fa: ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'],
      pt: ['Farvardin','Ordibehesht','Khordad','Tir','Mordad','Shahrivar','Mehr','Aban','Azar','Dey','Bahman','Esfand'],
      en: ['Farvardin','Ordibehesht','Khordad','Tir','Mordad','Shahrivar','Mehr','Aban','Azar','Dey','Bahman','Esfand'],
      es: ['Farvardin','Ordibehesht','Khordad','Tir','Mordad','Shahrivar','Mehr','Aban','Azar','Dey','Bahman','Esfand'],
      fr: ['Farvardin','Ordibehecht','Khordad','Tir','Mordad','Chahrivar','Mehr','Aban','Azar','Dey','Bahman','Esfand'],
      it: ['Farvardin','Ordibehesht','Khordad','Tir','Mordad','Shahrivar','Mehr','Aban','Azar','Dey','Bahman','Esfand'],
      de: ['Farwardin','Ordibehescht','Chordad','Tir','Mordad','Schahriwar','Mehr','Aban','Asar','Dey','Bahman','Esfand']
    },
    weekday_names: {
      fa: { full: ['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'], short: ['۱ش','۲ش','۳ش','۴ش','۵ش','جم','شن'], narrow: ['ی','د','س','چ','پ','ج','ش'] },
      en: { full: ['Yekshanbe','Doshanbe','Seshanbe','Chaharshanbe','Panjshanbe','Jom\'e','Shanbe'], short: ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'], narrow: ['S','M','T','W','T','F','S'] }
    }
  },
  hebrew: {
    name: 'hebrew',
    title: { pt: 'Hebraico', en: 'Hebrew', es: 'Hebreo', fr: 'Hébraïque', it: 'Ebraico', de: 'Hebräisch' },
    active: true,
    type: 'lunisolar',
    rest_days: [6, 5],
    units: ['year','month','week','weekday','day','timezone','hour','minute','second','millisecond'],
    exclude_units: ['week','weekday'],
    min_unit: 'day',
    max_unit: 'year',
    months_per_year: 13,
    days_per_month: [30,29,30,29,30,29,30,29,30,29,30,29,29],
    month_names: {
      he: ['תשרי','חשוון','כסלו','טבת','שבט','אדר א\'','אדר','ניסן','אייר','סיוון','תמוז','אב','אלול'],
      pt: ['Tishrei','Cheshvan','Kislev','Tevet','Shevat','Adar I','Adar','Nisan','Iyar','Sivan','Tammuz','Av','Elul'],
      en: ['Tishrei','Cheshvan','Kislev','Tevet','Shevat','Adar I','Adar','Nisan','Iyar','Sivan','Tammuz','Av','Elul'],
      es: ['Tishrei','Jeshván','Kislev','Tevet','Shevat','Adar I','Adar','Nisán','Iyar','Siván','Tamuz','Av','Elul'],
      fr: ['Tichri','Hechvan','Kislev','Tévet','Chevat','Adar I','Adar','Nissan','Iyar','Sivan','Tammouz','Av','Eloul'],
      it: ['Tishri','Cheshvan','Kislev','Tevet','Shevat','Adar I','Adar','Nisan','Iyar','Sivan','Tammuz','Av','Elul'],
      de: ['Tischri','Cheschwan','Kislew','Tevet','Schwat','Adar I','Adar','Nisan','Ijjar','Siwan','Tammus','Aw','Elul']
    },
    weekday_names: {
      he: { full: ['יום ראשון','יום שני','יום שלישי','יום רביעי','יום חמישי','יום שישי','שבת'], short: ['א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ש׳'], narrow: ['א','ב','ג','ד','ה','ו','ש'] },
      en: { full: ['Yom Rishon','Yom Sheni','Yom Shlishi','Yom Revi\'i','Yom Chamishi','Yom Shishi','Shabbat'], short: ['Sun','Mon','Tue','Wed','Thu','Fri','Shb'], narrow: ['S','M','T','W','T','F','S'] }
    }
  },
  hindu: {
    name: 'hindu',
    title: { pt: 'Hindu (Saka)', en: 'Hindu (Saka)', es: 'Hindú (Saka)', fr: 'Hindou (Saka)', it: 'Indù (Saka)', de: 'Hindu (Saka)' },
    active: true,
    type: 'solar',
    rest_days: [0, 6],
    units: ['year','month','week','weekday','day','timezone','hour','minute','second','millisecond'],
    exclude_units: ['week','weekday'],
    min_unit: 'day',
    max_unit: 'year',
    months_per_year: 12,
    days_per_month: [30,31,31,31,31,31,30,30,30,30,30,30],
    month_names: {
      hi: ['चैत्र','वैशाख','ज्येष्ठ','आषाढ़','श्रावण','भाद्रपद','आश्विन','कार्तिक','मार्गशीर्ष','पौष','माघ','फाल्गुन'],
      pt: ['Chaitra','Vaishakha','Jyeshtha','Ashadha','Shravana','Bhadrapada','Ashvina','Kartika','Margashirsha','Pausha','Magha','Phalguna'],
      en: ['Chaitra','Vaishakha','Jyeshtha','Ashadha','Shravana','Bhadrapada','Ashvina','Kartika','Margashirsha','Pausha','Magha','Phalguna'],
      es: ['Chaitra','Vaishakha','Jyeshtha','Ashadha','Shravana','Bhadrapada','Ashvina','Kartika','Margashirsha','Pausha','Magha','Phalguna'],
      fr: ['Chaitra','Vaishakha','Jyeshtha','Ashadha','Shravana','Bhadrapada','Ashvina','Kartika','Margashirsha','Pausha','Magha','Phalguna'],
      it: ['Chaitra','Vaishakha','Jyeshtha','Ashadha','Shravana','Bhadrapada','Ashvina','Kartika','Margashirsha','Pausha','Magha','Phalguna'],
      de: ['Chaitra','Vaishakha','Jyeshtha','Ashadha','Shravana','Bhadrapada','Ashvina','Kartika','Margashirsha','Pausha','Magha','Phalguna']
    },
    weekday_names: {
      hi: { full: ['रविवार','सोमवार','मंगलवार','बुधवार','गुरुवार','शुक्रवार','शनिवार'], short: ['रवि','सोम','मंग','बुध','गुरु','शुक्र','शनि'], narrow: ['र','सो','मं','बु','गु','शु','श'] },
      en: { full: ['Ravivaar','Somvaar','Mangalvaar','Budhvaar','Guruvaar','Shukravaar','Shanivaar'], short: ['Rav','Som','Man','Bud','Gur','Shu','Sha'], narrow: ['R','S','M','B','G','S','S'] }
    }
  },
  ethiopian: {
    name: 'ethiopian',
    title: { pt: 'Etíope', en: 'Ethiopian', es: 'Etíope', fr: 'Éthiopien', it: 'Etiope', de: 'Äthiopisch' },
    active: true,
    type: 'solar',
    rest_days: [0, 6],
    units: ['year','month','week','weekday','day','timezone','hour','minute','second','millisecond'],
    exclude_units: ['week','weekday'],
    min_unit: 'day',
    max_unit: 'year',
    months_per_year: 13,
    days_per_month: [30,30,30,30,30,30,30,30,30,30,30,30,5],
    month_names: {
      am: ['መስከረም','ጥቅምት','ኅዳር','ታኅሣሥ','ጥር','የካቲት','መጋቢት','ሚያዝያ','ግንቦት','ሰኔ','ሐምሌ','ነሐሴ','ጳጉሜን'],
      pt: ['Meskerem','Tikimt','Hidar','Tahsas','Tir','Yekatit','Megabit','Miazia','Ginbot','Sene','Hamle','Nehase','Pagume'],
      en: ['Meskerem','Tikimt','Hidar','Tahsas','Tir','Yekatit','Megabit','Miazia','Ginbot','Sene','Hamle','Nehase','Pagume'],
      es: ['Meskerem','Tikimt','Hidar','Tahsas','Tir','Yekatit','Megabit','Miazia','Ginbot','Sene','Hamle','Nehase','Pagume'],
      fr: ['Meskerem','Tikimt','Hidar','Tahsas','Tir','Yekatit','Megabit','Miazia','Ginbot','Sene','Hamle','Nehase','Pagume'],
      it: ['Meskerem','Tikimt','Hidar','Tahsas','Tir','Yekatit','Megabit','Miazia','Ginbot','Sene','Hamle','Nehase','Pagume'],
      de: ['Meskerem','Tikimt','Hidar','Tahsas','Tir','Yekatit','Megabit','Miazia','Ginbot','Sene','Hamle','Nehase','Pagume']
    },
    weekday_names: {
      am: { full: ['እሑድ','ሰኞ','ማክሰኞ','ረቡዕ','ሐሙስ','ዓርብ','ቅዳሜ'], short: ['እሑ','ሰኞ','ማክ','ረቡ','ሐሙ','ዓር','ቅዳ'], narrow: ['እ','ሰ','ማ','ረ','ሐ','ዓ','ቅ'] },
      en: { full: ['Ehud','Segno','Maksegno','Rob','Hamus','Arb','Kidame'], short: ['Ehu','Seg','Mak','Rob','Ham','Arb','Kid'], narrow: ['E','S','M','R','H','A','K'] }
    }
  },
  coptic: {
    name: 'coptic',
    title: { pt: 'Copta', en: 'Coptic', es: 'Copto', fr: 'Copte', it: 'Copto', de: 'Koptisch' },
    active: true,
    type: 'solar',
    rest_days: [0, 6],
    units: ['year','month','week','weekday','day','timezone','hour','minute','second','millisecond'],
    exclude_units: ['week','weekday'],
    min_unit: 'day',
    max_unit: 'year',
    months_per_year: 13,
    days_per_month: [30,30,30,30,30,30,30,30,30,30,30,30,5],
    month_names: {
      pt: ['Thout','Paopi','Hathor','Koiak','Tobi','Meshir','Paremhat','Parmouti','Pashons','Paoni','Epip','Mesori','Nasie'],
      en: ['Thout','Paopi','Hathor','Koiak','Tobi','Meshir','Paremhat','Parmouti','Pashons','Paoni','Epip','Mesori','Nasie'],
      es: ['Thout','Paopi','Hathor','Koiak','Tobi','Meshir','Paremhat','Parmouti','Pashons','Paoni','Epip','Mesori','Nasie'],
      fr: ['Thout','Paopi','Hathor','Koiak','Tobi','Mechir','Paremhat','Parmouti','Pachons','Paoni','Epip','Mésori','Nasie'],
      it: ['Thout','Paopi','Hathor','Koiak','Tobi','Meshir','Paremhat','Parmouti','Pashons','Paoni','Epip','Mesori','Nasie'],
      de: ['Thout','Paopi','Hathor','Koiak','Tobi','Meschir','Paremhat','Parmouti','Paschons','Paoni','Epip','Mesori','Nasie']
    },
    weekday_names: {
      en: { full: ['Tkyriake','Pesnau','Pshoment','Peftoou','Ptiou','Psoou','Psabbaton'], short: ['Tky','Pes','Psh','Pef','Pti','Pso','Psa'], narrow: ['T','P','P','P','P','P','P'] }
    }
  }
};

const UTC_OFFSETS = [
  { offset: -12, label: 'UTC-12:00', name: 'Baker Island' },
  { offset: -11, label: 'UTC-11:00', name: 'Pago Pago' },
  { offset: -10, label: 'UTC-10:00', name: 'Honolulu' },
  { offset: -9.5, label: 'UTC-09:30', name: 'Marquesas Islands' },
  { offset: -9, label: 'UTC-09:00', name: 'Anchorage' },
  { offset: -8, label: 'UTC-08:00', name: 'Los Angeles' },
  { offset: -7, label: 'UTC-07:00', name: 'Denver' },
  { offset: -6, label: 'UTC-06:00', name: 'Chicago' },
  { offset: -5, label: 'UTC-05:00', name: 'New York' },
  { offset: -4, label: 'UTC-04:00', name: 'Santiago' },
  { offset: -3.5, label: 'UTC-03:30', name: 'Newfoundland' },
  { offset: -3, label: 'UTC-03:00', name: 'São Paulo' },
  { offset: -2, label: 'UTC-02:00', name: 'South Georgia' },
  { offset: -1, label: 'UTC-01:00', name: 'Azores' },
  { offset: 0, label: 'UTC±00:00', name: 'London / Lisbon' },
  { offset: 1, label: 'UTC+01:00', name: 'Paris / Berlin' },
  { offset: 2, label: 'UTC+02:00', name: 'Cairo / Helsinki' },
  { offset: 3, label: 'UTC+03:00', name: 'Moscow / Riyadh' },
  { offset: 3.5, label: 'UTC+03:30', name: 'Tehran' },
  { offset: 4, label: 'UTC+04:00', name: 'Dubai' },
  { offset: 4.5, label: 'UTC+04:30', name: 'Kabul' },
  { offset: 5, label: 'UTC+05:00', name: 'Karachi' },
  { offset: 5.5, label: 'UTC+05:30', name: 'Mumbai / New Delhi' },
  { offset: 5.75, label: 'UTC+05:45', name: 'Kathmandu' },
  { offset: 6, label: 'UTC+06:00', name: 'Dhaka' },
  { offset: 6.5, label: 'UTC+06:30', name: 'Yangon' },
  { offset: 7, label: 'UTC+07:00', name: 'Bangkok / Jakarta' },
  { offset: 8, label: 'UTC+08:00', name: 'Beijing / Singapore' },
  { offset: 8.75, label: 'UTC+08:45', name: 'Eucla' },
  { offset: 9, label: 'UTC+09:00', name: 'Tokyo / Seoul' },
  { offset: 9.5, label: 'UTC+09:30', name: 'Adelaide' },
  { offset: 10, label: 'UTC+10:00', name: 'Sydney' },
  { offset: 10.5, label: 'UTC+10:30', name: 'Lord Howe Island' },
  { offset: 11, label: 'UTC+11:00', name: 'Solomon Islands' },
  { offset: 12, label: 'UTC+12:00', name: 'Auckland' },
  { offset: 12.75, label: 'UTC+12:45', name: 'Chatham Islands' },
  { offset: 13, label: 'UTC+13:00', name: 'Tonga' },
  { offset: 14, label: 'UTC+14:00', name: 'Line Islands' }
];

/**
 * Determines if a Gregorian year is a leap year.
 * Uses the standard rule: divisible by 4, except centuries unless divisible by 400.
 * @param {number} year - The Gregorian year to check.
 * @returns {boolean} True if the year is a leap year.
 * @edge-case Negative years (BCE) are handled correctly by the modulo arithmetic,
 *   but the proleptic Gregorian calendar may not match historical usage before 1582.
 */
function isGregorianLeapYear(year) {
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

/**
 * Returns the number of days in a given Gregorian month.
 * Accounts for leap years in February.
 * @param {number} year - The Gregorian year.
 * @param {number} month - The month (1-12).
 * @returns {number} Number of days in the month.
 * @edge-case No bounds checking on `month` — passing month < 1 or > 12 returns undefined.
 */
function gregorianDaysInMonth(year, month) {
  const base = [31,28,31,30,31,30,31,31,30,31,30,31];
  if (month === 2 && isGregorianLeapYear(year)) return 29;
  return base[month - 1];
}

/**
 * Returns the total number of days in a Gregorian year.
 * @param {number} year - The Gregorian year.
 * @returns {number} 366 for leap years, 365 otherwise.
 */
function gregorianDaysInYear(year) {
  return isGregorianLeapYear(year) ? 366 : 365;
}

/**
 * Converts a Gregorian date to Julian Day Number (JDN).
 * Uses the standard algorithm from the proleptic Gregorian calendar.
 * Pattern: Integer arithmetic conversion via intermediate variables a, y, m.
 * @param {number} year - The Gregorian year.
 * @param {number} month - The month (1-12).
 * @param {number} day - The day of the month (1-31).
 * @returns {number} The Julian Day Number (integer, noon-based epoch).
 * @edge-case Works for proleptic Gregorian dates (before 1582) but those dates
 *   did not historically exist under the Gregorian system.
 */
function gregorianToJDN(year, month, day) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
}

/**
 * Converts a Julian Day Number (JDN) back to a Gregorian date.
 * Inverse of gregorianToJDN. Uses integer arithmetic decomposition.
 * @param {number} jdn - The Julian Day Number.
 * @returns {{ year: number, month: number, day: number }} Gregorian date components.
 */
function jdnToGregorian(jdn) {
  const a = jdn + 32044;
  const b = Math.floor((4 * a + 3) / 146097);
  const c = a - Math.floor(146097 * b / 4);
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor(1461 * d / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = 100 * b + d - 4800 + Math.floor(m / 10);
  return { year, month, day };
}

/**
 * Computes the day of the week for a Gregorian date.
 * @param {number} year - The Gregorian year.
 * @param {number} month - The month (1-12).
 * @param {number} day - The day of the month.
 * @returns {number} Weekday index (0=Monday in JDN%7 convention).
 * @issue The weekday convention (jdn % 7) differs from weekdayFromJDN ((jdn+1) % 7),
 *   creating potential inconsistency. This function uses jdn%7 where 0=Monday,
 *   while weekdayFromJDN uses (jdn+1)%7 where 0=Sunday. Callers must know which
 *   convention is in use.
 */
function gregorianWeekday(year, month, day) {
  const jdn = gregorianToJDN(year, month, day);
  return jdn % 7;
}

/**
 * Computes the day of the week from a Julian Day Number.
 * @param {number} jdn - The Julian Day Number.
 * @returns {number} Weekday index where 0=Sunday, 1=Monday, ..., 6=Saturday.
 * @issue Uses a different convention than gregorianWeekday (which uses jdn%7).
 *   This function adds 1 before modulo, yielding 0=Sunday instead of 0=Monday.
 */
function weekdayFromJDN(jdn) {
  return ((jdn + 1) % 7);
}

/**
 * Determines if a Hijri (Islamic) year is a leap year.
 * Uses the tabular 30-year cycle: years 2,5,7,10,13,16,18,21,24,26,29 are leap years.
 * @param {number} year - The Hijri year.
 * @returns {boolean} True if it is a leap year.
 * @edge-case This is the tabular Islamic calendar; actual observation-based calendars
 *   may differ by ±1 day for month boundaries.
 */
function isHijriLeapYear(year) {
  return CALENDAR_DEFINITIONS.hijri.leap_year_pattern.includes(year % 30);
}

/**
 * Returns the number of days in a given Hijri month.
 * Months alternate 30/29 days; month 12 gets 30 days in leap years.
 * @param {number} year - The Hijri year.
 * @param {number} month - The month (1-12).
 * @returns {number} Number of days in the month.
 * @edge-case No bounds checking on `month` parameter.
 */
function hijriDaysInMonth(year, month) {
  if (month === 12 && isHijriLeapYear(year)) return 30;
  return CALENDAR_DEFINITIONS.hijri.days_per_month[month - 1];
}

/**
 * Returns the total number of days in a Hijri year.
 * @param {number} year - The Hijri year.
 * @returns {number} 355 for leap years, 354 otherwise.
 */
function hijriDaysInYear(year) {
  return isHijriLeapYear(year) ? 355 : 354;
}

/**
 * Converts a Hijri (Islamic) date to Julian Day Number.
 * Uses the tabular arithmetic algorithm for the Islamic calendar.
 * @param {number} year - The Hijri year.
 * @param {number} month - The month (1-12).
 * @param {number} day - The day of the month.
 * @returns {number} The Julian Day Number.
 */
function hijriToJDN(year, month, day) {
  return Math.floor((11 * year + 3) / 30) + 354 * year + 30 * month - Math.floor((month - 1) / 2) + day + 1948440 - 385;
}

/**
 * Converts a Julian Day Number back to a Hijri (Islamic) date.
 * Inverse of hijriToJDN. Uses the Kuwaiti algorithm with integer arithmetic.
 * @param {number} jdn - The Julian Day Number.
 * @returns {{ year: number, month: number, day: number }} Hijri date components.
 */
function jdnToHijri(jdn) {
  const l = jdn - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  const l2 = l - 10631 * n + 354;
  const j = Math.floor((10985 - l2) / 5316) * Math.floor((50 * l2) / 17719) + Math.floor(l2 / 5670) * Math.floor((43 * l2) / 15238);
  const l3 = l2 - Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) - Math.floor(j / 16) * Math.floor((15238 * j) / 43) + 29;
  const month = Math.floor((24 * l3) / 709);
  const day = l3 - Math.floor((709 * month) / 24);
  const year = 30 * n + j - 30;
  return { year, month, day };
}

/**
 * Determines if a Julian year is a leap year.
 * Simple rule: every year divisible by 4 is a leap year.
 * @param {number} year - The Julian year.
 * @returns {boolean} True if the year is a leap year.
 */
function isJulianLeapYear(year) {
  return year % 4 === 0;
}

/**
 * Converts a Julian calendar date to Julian Day Number.
 * Similar to Gregorian conversion but without the century correction.
 * @param {number} year - The Julian year.
 * @param {number} month - The month (1-12).
 * @param {number} day - The day of the month.
 * @returns {number} The Julian Day Number.
 */
function julianToJDN(year, month, day) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return day + Math.floor((153 * m + 2) / 5) + 365 * y + Math.floor(y / 4) - 32083;
}

/**
 * Converts a Julian Day Number back to a Julian calendar date.
 * Inverse of julianToJDN.
 * @param {number} jdn - The Julian Day Number.
 * @returns {{ year: number, month: number, day: number }} Julian date components.
 * @issue Variable `b` is declared as 0 and never used — dead code, likely left from
 *   a copy of the Gregorian algorithm where `b` is computed.
 */
function jdnToJulian(jdn) {
  const b = 0;
  const c = jdn + 32082;
  const d = Math.floor((4 * c + 3) / 1461);
  const e = c - Math.floor(1461 * d / 4);
  const m = Math.floor((5 * e + 2) / 153);
  const day = e - Math.floor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * Math.floor(m / 10);
  const year = d - 4800 + Math.floor(m / 10);
  return { year, month, day };
}

/**
 * Converts a Rumi (Ottoman) calendar date to Julian Day Number.
 * The Rumi calendar is Julian-based with a 584-year offset from the Hijra epoch.
 * @param {number} year - The Rumi year.
 * @param {number} month - The month (1-12).
 * @param {number} day - The day of the month.
 * @returns {number} The Julian Day Number.
 */
function rumiToJDN(year, month, day) {
  const julianYear = year + 584;
  return julianToJDN(julianYear, month, day);
}

/**
 * Converts a Julian Day Number back to a Rumi (Ottoman) date.
 * Delegates to jdnToJulian and applies the 584-year offset.
 * @param {number} jdn - The Julian Day Number.
 * @returns {{ year: number, month: number, day: number }} Rumi date components.
 */
function jdnToRumi(jdn) {
  const jul = jdnToJulian(jdn);
  return { year: jul.year - 584, month: jul.month, day: jul.day };
}

/**
 * Determines if a French Republican year is a leap year.
 * For years 1-14 (the calendar's actual historical usage), uses the known historical
 * leap years [3, 7, 11]. For later years, applies the Gregorian-like rule.
 * @param {number} year - The French Republican year.
 * @returns {boolean} True if the year is a leap year.
 * @edge-case The calendar was only used from year 1 to year 14 (1793-1805).
 *   Years beyond 14 use an extrapolated rule that was never officially adopted.
 */
function isFrenchRepublicanLeapYear(year) {
  if (year <= 14) {
    return [3, 7, 11].includes(year);
  }
  return (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
}

const FRENCH_REPUBLICAN_EPOCH_JDN = 2375840;

/**
 * Converts a French Republican date to Julian Day Number.
 * All 12 regular months have exactly 30 days; remaining days are complementary (month 13).
 * Pattern: Iterative year accumulation — adds days year by year from the epoch.
 * @param {number} year - The French Republican year.
 * @param {number} month - The month (1-13, where 13 = complementary days).
 * @param {number} day - The day of the month (1-30 for months 1-12, 1-5/6 for month 13).
 * @returns {number} The Julian Day Number.
 * @issue Performance: uses a loop over years from 1 to `year`. For very large year values
 *   this is O(n). Could be optimized with a direct formula for the post-14 range.
 */
function frenchRepublicanToJDN(year, month, day) {
  let jdn = FRENCH_REPUBLICAN_EPOCH_JDN;
  for (let y = 1; y < year; y++) {
    jdn += isFrenchRepublicanLeapYear(y) ? 366 : 365;
  }
  jdn += (month - 1) * 30;
  jdn += day;
  return jdn;
}

/**
 * Converts a Julian Day Number back to a French Republican date.
 * Inverse of frenchRepublicanToJDN. Iteratively subtracts year lengths.
 * @param {number} jdn - The Julian Day Number.
 * @returns {{ year: number, month: number, day: number, complementary: boolean }}
 *   French Republican date components. `complementary` is true for the 5-6 extra days.
 * @edge-case If `remaining` is exactly 0 or negative (JDN before the epoch),
 *   the while loop never breaks properly and year increments indefinitely — no guard
 *   against pre-epoch JDN values.
 */
function jdnToFrenchRepublican(jdn) {
  let remaining = jdn - FRENCH_REPUBLICAN_EPOCH_JDN;
  let year = 1;
  while (true) {
    const daysInYear = isFrenchRepublicanLeapYear(year) ? 366 : 365;
    if (remaining <= daysInYear) break;
    remaining -= daysInYear;
    year++;
  }
  if (remaining <= 360) {
    const month = Math.floor((remaining - 1) / 30) + 1;
    const day = ((remaining - 1) % 30) + 1;
    return { year, month, day, complementary: false };
  } else {
    const compDay = remaining - 360;
    return { year, month: 13, day: compDay, complementary: true };
  }
}

/**
 * Number of days in a month for the Chinese calendar approximation.
 * Maps the Chinese approximate year to the corresponding Gregorian year (`year - 2697`).
 * @param {number} year - The Chinese approximate year.
 * @param {number} month - The month (1-12).
 * @returns {number} Number of days in the corresponding Gregorian month (28-31).
 */
function chineseDaysInMonth(year, month) {
  return gregorianDaysInMonth(year - 2697, month);
}

/**
 * Approximate conversion of a Chinese calendar date to Julian Day Number.
 * Uses a simple offset (2697 years) from the Gregorian calendar. This is NOT
 * an accurate lunisolar conversion — it is a Gregorian-aligned approximation only.
 * Explicitly rejects inputs that the approximation cannot represent (non-integer
 * components, month outside 1-12, day outside the corresponding Gregorian month's
 * bounds, or leap months with `leap_month: true`) instead of silently clamping.
 * @param {number} year - The Chinese approximate year (Gregorian year + 2697).
 * @param {number} month - The month (1-12).
 * @param {number} day - The day of the month (1..gregorianDaysInMonth(year - 2697, month)).
 * @param {boolean} [leapMonth=false] - Leap month flag (unsupported in approximation).
 * @returns {number} The Julian Day Number.
 * @throws {RangeError} When the input cannot be represented by the approximation.
 */
function chineseApproxToJDN(year, month, day, leapMonth = false) {
  if (leapMonth) {
    throw new RangeError('Chinese calendar approximation does not support leap months (leap_month: true).');
  }
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    throw new RangeError(`Chinese calendar approximation requires integer year, month, and day (got year=${year}, month=${month}, day=${day}).`);
  }
  if (month < 1 || month > 12) {
    throw new RangeError(`Invalid month ${month} for Chinese calendar approximation (must be 1-12).`);
  }
  const gYear = year - 2697;
  const maxDay = gregorianDaysInMonth(gYear, month);
  if (day < 1 || day > maxDay) {
    throw new RangeError(`Invalid day ${day} for Chinese calendar approximation ${year}-${month} (valid range 1-${maxDay}).`);
  }
  return gregorianToJDN(gYear, month, day);
}

/**
 * Approximate conversion of a Julian Day Number to a Chinese calendar date.
 * Exact inverse of chineseApproxToJDN. Always sets leap_month to false.
 * @param {number} jdn - The Julian Day Number.
 * @returns {{ year: number, month: number, day: number, leap_month: boolean }}
 *   Approximate Chinese date components.
 */
function jdnToChineseApprox(jdn) {
  const g = jdnToGregorian(jdn);
  return { year: g.year + 2697, month: g.month, day: g.day, leap_month: false };
}

/**
 * Determines the Japanese imperial era for a given Gregorian date.
 * Iterates eras in reverse chronological order to find the most recent matching era.
 * @param {number} gYear - The Gregorian year.
 * @param {number} gMonth - The Gregorian month (1-12).
 * @param {number} gDay - The Gregorian day of the month.
 * @returns {{ era: object, eraYear: number }} The matching era definition and the year within that era.
 * @edge-case For dates before Meiji (1868), falls back to the first era (Meiji) with
 *   potentially negative era years. Only 5 modern eras are defined.
 */
function getJapaneseEra(gYear, gMonth, gDay) {
  const eras = CALENDAR_DEFINITIONS.japanese.eras;
  for (let i = eras.length - 1; i >= 0; i--) {
    const s = eras[i].start;
    if (gYear > s.year || (gYear === s.year && (gMonth > s.month || (gMonth === s.month && gDay >= s.day)))) {
      return { era: eras[i], eraYear: gYear - s.year + 1 };
    }
  }
  return { era: eras[0], eraYear: gYear - eras[0].start.year + 1 };
}

/**
 * Converts a Japanese era-based date to Julian Day Number.
 * Resolves the era by name or kanji, then delegates to Gregorian conversion.
 * @param {string} eraName - The era name (e.g. 'Reiwa') or kanji (e.g. '令和').
 * @param {number} eraYear - The year within the era.
 * @param {number} month - The month (1-12).
 * @param {number} day - The day of the month.
 * @returns {number} The Julian Day Number.
 * @issue If era is not found, silently falls back to treating eraYear as a Gregorian year,
 *   which produces incorrect results rather than signaling an error.
 */
function japaneseToJDN(eraName, eraYear, month, day) {
  const eras = CALENDAR_DEFINITIONS.japanese.eras;
  const era = eras.find(e => e.name === eraName || e.kanji === eraName);
  if (!era) return gregorianToJDN(eraYear, month, day);
  const gYear = era.start.year + eraYear - 1;
  return gregorianToJDN(gYear, month, day);
}

/**
 * Converts a Julian Day Number to a Japanese era-based date.
 * Delegates to Gregorian conversion, then resolves the era.
 * @param {number} jdn - The Julian Day Number.
 * @returns {{ era: string, kanji: string, year: number, month: number, day: number }}
 *   Japanese date components with era name, kanji, and era-relative year.
 */
function jdnToJapanese(jdn) {
  const g = jdnToGregorian(jdn);
  const info = getJapaneseEra(g.year, g.month, g.day);
  return { era: info.era.name, kanji: info.era.kanji, year: info.eraYear, month: g.month, day: g.day };
}

function isPersianLeapYear(year) {
  return (persianToJDN(year + 1, 1, 1) - persianToJDN(year, 1, 1)) === 366;
}

function persianDaysInMonth(year, month) {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  return isPersianLeapYear(year) ? 30 : 29;
}

const PERSIAN_EPOCH_JDN = 1948321;

function persianToJDN(year, month, day) {
  var epbase = year - (year >= 0 ? 474 : 473);
  var epyear = 474 + (epbase % 2820 + 2820) % 2820;
  return day +
    (month <= 7 ? (month - 1) * 31 : (month - 1) * 30 + 6) +
    Math.floor((epyear * 682 - 110) / 2816) +
    (epyear - 1) * 365 +
    Math.floor(epbase / 2820) * 1029983 +
    PERSIAN_EPOCH_JDN - 1;
}

function jdnToPersian(jdn) {
  var g = jdnToGregorian(jdn);
  var pYear = g.year - 621;
  var jdn1 = persianToJDN(pYear, 1, 1);
  if (jdn < jdn1) {
    pYear--;
    jdn1 = persianToJDN(pYear, 1, 1);
  }
  var yday = jdn - jdn1 + 1;
  var month, day;
  if (yday <= 186) {
    month = Math.ceil(yday / 31);
    day = yday - (month - 1) * 31;
  } else {
    var rem = yday - 186;
    month = Math.ceil(rem / 30) + 6;
    day = rem - (month - 7) * 30;
  }
  return { year: pYear, month: month, day: day };
}

function isHebrewLeapYear(year) {
  return ((7 * year + 1) % 19) < 7;
}

function hebrewMonthsInYear(year) {
  return 13;
}

function hebrewValidMonths(year) {
  var result = [];
  for (var m = 1; m <= 13; m++) {
    if (hebrewDaysInMonth(year, m) > 0) result.push(m);
  }
  return result;
}

function hebrewElapsedDays(year) {
  var monthsElapsed = Math.floor((235 * year - 234) / 19);
  var partsElapsed = 12084 + 13753 * monthsElapsed;
  var day = 29 * monthsElapsed + Math.floor(partsElapsed / 25920);
  if (3 * (day + 1) % 7 < 3) day++;
  return day;
}

function hebrewNewYearDelay(year) {
  var ny0 = hebrewElapsedDays(year - 1);
  var ny1 = hebrewElapsedDays(year);
  var ny2 = hebrewElapsedDays(year + 1);
  if (ny2 - ny1 === 356) return 2;
  if (ny1 - ny0 === 382) return 1;
  return 0;
}

function hebrewYearDays(year) {
  return hebrewElapsedDays(year + 1) - hebrewElapsedDays(year);
}

function hebrewDaysInMonth(year, month) {
  var yd = hebrewYearDays(year);
  if (month === 2) return (yd % 10 === 5) ? 30 : 29;
  if (month === 3) return (yd % 10 < 5) ? 29 : 30;
  if (month === 6 && !isHebrewLeapYear(year)) return 0;
  if (month === 8 || month === 10 || month === 12 || month === 4) return 29;
  if (month === 13) return 29;
  return 30;
}

const HEBREW_EPOCH = 347997;

function hebrewToJDN(year, month, day) {
  var jdn = HEBREW_EPOCH + hebrewElapsedDays(year) + hebrewNewYearDelay(year) + day - 1;
  for (var m = 1; m < month; m++) {
    jdn += hebrewDaysInMonth(year, m);
  }
  return jdn;
}

function jdnToHebrew(jdn) {
  var approx = Math.floor((jdn - HEBREW_EPOCH) * 98496 / 35975351) + 1;
  var year = approx - 1;
  while (hebrewToJDN(year + 1, 1, 1) <= jdn) year++;
  var month = 1;
  while (jdn > hebrewToJDN(year, month, hebrewDaysInMonth(year, month))) {
    if (hebrewDaysInMonth(year, month) === 0) { month++; continue; }
    month++;
  }
  var day = jdn - hebrewToJDN(year, month, 1) + 1;
  return { year: year, month: month, day: day };
}

function isHinduLeapYear(sakaYear) {
  var gYear = sakaYear + 78;
  return (gYear % 4 === 0 && gYear % 100 !== 0) || (gYear % 400 === 0);
}

function hinduDaysInMonth(sakaYear, month) {
  if (month === 1) return isHinduLeapYear(sakaYear) ? 31 : 30;
  if (month >= 2 && month <= 6) return 31;
  return 30;
}

const SAKA_EPOCH_JDN = 1749995;

function hinduToJDN(year, month, day) {
  var gYear = year + 78;
  var leap = isHinduLeapYear(year);
  var jdn = gregorianToJDN(gYear, 3, leap ? 21 : 22);
  for (var m = 1; m < month; m++) {
    jdn += hinduDaysInMonth(year, m);
  }
  jdn += day - 1;
  return jdn;
}

function jdnToHindu(jdn) {
  var g = jdnToGregorian(jdn);
  var sakaYear = g.year - 78;
  var startJDN = hinduToJDN(sakaYear, 1, 1);
  if (jdn < startJDN) {
    sakaYear--;
    startJDN = hinduToJDN(sakaYear, 1, 1);
  }
  var remaining = jdn - startJDN;
  var month = 1;
  while (month <= 12) {
    var dim = hinduDaysInMonth(sakaYear, month);
    if (remaining < dim) break;
    remaining -= dim;
    month++;
  }
  if (month > 12) { month = 12; remaining = jdn - hinduToJDN(sakaYear, 12, 1); }
  return { year: sakaYear, month: month, day: remaining + 1 };
}

function isEthiopianLeapYear(year) {
  return year % 4 === 3;
}

function ethiopianDaysInMonth(year, month) {
  if (month <= 12) return 30;
  return isEthiopianLeapYear(year) ? 6 : 5;
}

const ETHIOPIAN_EPOCH_JDN = 1724221;

function ethiopianToJDN(year, month, day) {
  return ETHIOPIAN_EPOCH_JDN + 365 * (year - 1) + Math.floor(year / 4) + 30 * (month - 1) + day - 1;
}

function jdnToEthiopian(jdn) {
  var approxYear = Math.floor(4 * (jdn - ETHIOPIAN_EPOCH_JDN) / 1461) + 1;
  while (ethiopianToJDN(approxYear + 1, 1, 1) <= jdn) approxYear++;
  var yday = jdn - ethiopianToJDN(approxYear, 1, 1);
  var month = Math.floor(yday / 30) + 1;
  var day = yday - (month - 1) * 30 + 1;
  if (month > 13) { month = 13; day = yday - 360 + 1; }
  return { year: approxYear, month: month, day: day };
}

function isCopticLeapYear(year) {
  return year % 4 === 3;
}

function copticDaysInMonth(year, month) {
  if (month <= 12) return 30;
  return isCopticLeapYear(year) ? 6 : 5;
}

const COPTIC_EPOCH_JDN = 1825030;

function copticToJDN(year, month, day) {
  return COPTIC_EPOCH_JDN + 365 * (year - 1) + Math.floor(year / 4) + 30 * (month - 1) + day - 1;
}

function jdnToCoptic(jdn) {
  var approxYear = Math.floor(4 * (jdn - COPTIC_EPOCH_JDN) / 1461) + 1;
  while (copticToJDN(approxYear + 1, 1, 1) <= jdn) approxYear++;
  var yday = jdn - copticToJDN(approxYear, 1, 1);
  var month = Math.floor(yday / 30) + 1;
  var day = yday - (month - 1) * 30 + 1;
  if (month > 13) { month = 13; day = yday - 360 + 1; }
  return { year: approxYear, month: month, day: day };
}

function convertBetweenCalendars(fromCalendar, toCalendar, dateComponents) {
  const jdn = calendarToJDN(fromCalendar, dateComponents);
  return jdnToCalendar(toCalendar, jdn);
}

/**
 * Dispatches a calendar-specific date to its JDN conversion function.
 * @param {string} calendarName - The calendar system name.
 * @param {object} components - Date components (year, month, day, and optionally era for Japanese).
 * @returns {number} The Julian Day Number.
 * @edge-case Falls back to Gregorian for unknown calendar names — no error thrown.
 */
function calendarToJDN(calendarName, components) {
  switch (calendarName) {
    case 'gregorian':
    case 'gregorian_swatchbeats':
      return gregorianToJDN(components.year, components.month, components.day);
    case 'hijri':
      return hijriToJDN(components.year, components.month, components.day);
    case 'rumi':
      return rumiToJDN(components.year, components.month, components.day);
    case 'french_republican':
      return frenchRepublicanToJDN(components.year, components.month, components.day);
    case 'chinese':
      return chineseApproxToJDN(components.year, components.month, components.day, components.leap_month);
    case 'japanese':
      return japaneseToJDN(components.era, components.year, components.month, components.day);
    case 'persian':
      return persianToJDN(components.year, components.month, components.day);
    case 'hebrew':
      return hebrewToJDN(components.year, components.month, components.day);
    case 'hindu':
      return hinduToJDN(components.year, components.month, components.day);
    case 'ethiopian':
      return ethiopianToJDN(components.year, components.month, components.day);
    case 'coptic':
      return copticToJDN(components.year, components.month, components.day);
    default:
      return gregorianToJDN(components.year, components.month, components.day);
  }
}

function jdnToCalendar(calendarName, jdn) {
  switch (calendarName) {
    case 'gregorian':
    case 'gregorian_swatchbeats':
      return jdnToGregorian(jdn);
    case 'hijri':
      return jdnToHijri(jdn);
    case 'rumi':
      return jdnToRumi(jdn);
    case 'french_republican':
      return jdnToFrenchRepublican(jdn);
    case 'chinese':
      return jdnToChineseApprox(jdn);
    case 'japanese':
      return jdnToJapanese(jdn);
    case 'persian':
      return jdnToPersian(jdn);
    case 'hebrew':
      return jdnToHebrew(jdn);
    case 'hindu':
      return jdnToHindu(jdn);
    case 'ethiopian':
      return jdnToEthiopian(jdn);
    case 'coptic':
      return jdnToCoptic(jdn);
    default:
      return jdnToGregorian(jdn);
  }
}

/**
 * Converts a time-of-day to a fractional day value (0.0 to 1.0).
 * Used to combine date (JDN integer) with time (fraction) into a single numeric value.
 * @param {number} hours - Hours (0-23).
 * @param {number} minutes - Minutes (0-59).
 * @param {number} seconds - Seconds (0-59).
 * @param {number} milliseconds - Milliseconds (0-999).
 * @returns {number} Fraction of day (0.0 = midnight, 0.5 = noon).
 */
function timeToFraction(hours, minutes, seconds, milliseconds) {
  const totalMs = ((hours * 60 + minutes) * 60 + seconds) * 1000 + milliseconds;
  return totalMs / 86400000;
}

/**
 * Converts a fractional day value back to time components.
 * Inverse of timeToFraction.
 * @param {number} fraction - Fraction of day (0.0 to 1.0).
 * @returns {{ hours: number, minutes: number, seconds: number, milliseconds: number }}
 *   Time components.
 * @edge-case Uses Math.round on totalMs which could produce 86400000 (next day)
 *   for fractions very close to 1.0, yielding hours=24 — not handled.
 */
function fractionToTime(fraction) {
  const totalMs = Math.round(fraction * 86400000);
  const hours = Math.floor(totalMs / 3600000);
  const minutes = Math.floor((totalMs % 3600000) / 60000);
  const seconds = Math.floor((totalMs % 60000) / 1000);
  const milliseconds = totalMs % 1000;
  return { hours, minutes, seconds, milliseconds };
}

/**
 * Converts standard time to Swatch Internet Time (.beats).
 * Swatch beats divide the day into 1000 units, referenced to UTC+1 (Biel Mean Time).
 * @param {number} hours - Hours (0-23) in the source timezone.
 * @param {number} minutes - Minutes (0-59).
 * @param {number} seconds - Seconds (0-59).
 * @param {number} [utcOffset] - The UTC offset of the source time in hours (e.g. 0 for UTC).
 * @returns {number} Swatch .beats (0-999).
 * @edge-case If utcOffset is undefined, defaults to 0 (UTC). Negative results are
 *   wrapped to positive via +1000.
 */
function timeToSwatchBeats(hours, minutes, seconds, utcOffset) {
  const bielHours = hours + (utcOffset !== undefined ? utcOffset : 0) + 1;
  const totalSeconds = ((bielHours * 3600) + (minutes * 60) + seconds);
  const beats = (totalSeconds / 86.4) % 1000;
  return beats < 0 ? beats + 1000 : beats;
}

/**
 * Converts Swatch Internet Time (.beats) back to standard UTC time.
 * Subtracts 1 hour for the Biel Mean Time offset.
 * @param {number} beats - Swatch .beats (0-999).
 * @returns {{ hours: number, minutes: number, seconds: number }} UTC time components.
 * @edge-case The returned time is always in UTC (offset -1 from BMT). The wrapping
 *   via ((utcHours % 24) + 24) % 24 handles negative hours correctly.
 */
function swatchBeatsToTime(beats) {
  const totalSeconds = beats * 86.4;
  const bielHours = Math.floor(totalSeconds / 3600);
  const bielMinutes = Math.floor((totalSeconds % 3600) / 60);
  const bielSeconds = Math.floor(totalSeconds % 60);
  const utcHours = bielHours - 1;
  return { hours: ((utcHours % 24) + 24) % 24, minutes: bielMinutes, seconds: bielSeconds };
}

/**
 * Converts standard time to French Republican decimal time.
 * Decimal time: 10 hours/day, 100 minutes/hour, 100 seconds/minute.
 * Total: 100,000 decimal seconds per day vs 86,400 standard seconds.
 * @param {number} hours - Standard hours (0-23).
 * @param {number} minutes - Standard minutes (0-59).
 * @param {number} seconds - Standard seconds (0-59).
 * @returns {{ decimal_hour: number, decimal_minute: number, decimal_second: number }}
 *   Decimal time components (hour: 0-9, minute: 0-99, second: 0-99).
 */
function timeToDecimal(hours, minutes, seconds) {
  const totalSeconds = hours * 3600 + minutes * 60 + seconds;
  const decimalSeconds = (totalSeconds / 86400) * 100000;
  const decHour = Math.floor(decimalSeconds / 10000);
  const decMinute = Math.floor((decimalSeconds % 10000) / 100);
  const decSecond = Math.floor(decimalSeconds % 100);
  return { decimal_hour: decHour, decimal_minute: decMinute, decimal_second: decSecond };
}

/**
 * Converts French Republican decimal time back to standard time.
 * Inverse of timeToDecimal.
 * @param {number} decHour - Decimal hour (0-9).
 * @param {number} decMinute - Decimal minute (0-99).
 * @param {number} decSecond - Decimal second (0-99).
 * @returns {{ hours: number, minutes: number, seconds: number }} Standard time components.
 */
function decimalToTime(decHour, decMinute, decSecond) {
  const totalDecimalSeconds = decHour * 10000 + decMinute * 100 + decSecond;
  const totalSeconds = (totalDecimalSeconds / 100000) * 86400;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);
  return { hours, minutes, seconds };
}

/**
 * Applies a timezone offset conversion to a time value.
 * Computes the time in the target timezone and indicates if the date shifts by ±1 day.
 * @param {number} hours - Hours in the source timezone (0-23).
 * @param {number} minutes - Minutes (0-59).
 * @param {number} fromOffset - Source UTC offset in hours (e.g. -5 for EST).
 * @param {number} toOffset - Target UTC offset in hours (e.g. 1 for CET).
 * @returns {{ hours: number, minutes: number, dayShift: number }}
 *   Converted time and dayShift (-1, 0, or 1) indicating date change.
 * @edge-case Only handles a single day boundary crossing. If the offset difference
 *   exceeds 24 hours (theoretically impossible with real timezones, but possible
 *   with arbitrary offsets), the dayShift would be incorrect.
 */
function applyTimezoneOffset(hours, minutes, fromOffset, toOffset) {
  const diffMinutes = (toOffset - fromOffset) * 60;
  let totalMinutes = hours * 60 + minutes + diffMinutes;
  let dayShift = 0;
  if (totalMinutes >= 1440) { totalMinutes -= 1440; dayShift = 1; }
  if (totalMinutes < 0) { totalMinutes += 1440; dayShift = -1; }
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
    dayShift
  };
}

/**
 * Converts a full date+time in any calendar to a single numeric value (JDN + fraction).
 * The integer part is the Julian Day Number; the fractional part encodes the time.
 * Different calendars use different time systems (standard, Swatch beats, decimal).
 * @param {string} calendarName - The calendar system name.
 * @param {object} components - Date and time components.
 * @returns {number} A continuous numeric value representing the date and time.
 */
function dateToNumericValue(calendarName, components) {
  const jdn = calendarToJDN(calendarName, components);
  let fraction = 0;
  if (calendarName === 'gregorian_swatchbeats') {
    const beat = components.beat || 0;
    const centibeat = components.centibeat || 0;
    fraction = (beat + centibeat / 100) / 1000;
  } else if (calendarName === 'french_republican') {
    const dh = components.decimal_hour || 0;
    const dm = components.decimal_minute || 0;
    const ds = components.decimal_second || 0;
    fraction = (dh * 10000 + dm * 100 + ds) / 100000;
  } else {
    fraction = timeToFraction(
      components.hours || 0,
      components.minutes || 0,
      components.seconds || 0,
      components.milliseconds || 0
    );
  }
  return jdn + fraction;
}

/**
 * Converts a single numeric value (JDN + fraction) back to date+time components.
 * Inverse of dateToNumericValue. Dispatches time decoding based on calendar type.
 * @param {string} calendarName - The calendar system name.
 * @param {number} value - The numeric date+time value (JDN + fractional day).
 * @returns {object} Date and time components in the specified calendar's format.
 */
function numericValueToDate(calendarName, value) {
  const jdn = Math.floor(value);
  const fraction = value - jdn;
  const dateParts = jdnToCalendar(calendarName, jdn);

  if (calendarName === 'gregorian_swatchbeats') {
    const totalBeats = fraction * 1000;
    dateParts.beat = Math.floor(totalBeats);
    dateParts.centibeat = Math.round((totalBeats - dateParts.beat) * 100);
  } else if (calendarName === 'french_republican') {
    const totalDecSec = fraction * 100000;
    dateParts.decimal_hour = Math.floor(totalDecSec / 10000);
    dateParts.decimal_minute = Math.floor((totalDecSec % 10000) / 100);
    dateParts.decimal_second = Math.floor(totalDecSec % 100);
  } else {
    const timeParts = fractionToTime(fraction);
    dateParts.hours = timeParts.hours;
    dateParts.minutes = timeParts.minutes;
    dateParts.seconds = timeParts.seconds;
    dateParts.milliseconds = timeParts.milliseconds;
  }

  return dateParts;
}

/**
 * Validates date and time components for a given calendar system.
 * Checks month ranges, day ranges (accounting for leap years), and time unit bounds.
 * Uses localized error messages from CALENDAR_VALIDATION_MESSAGES.
 * Pattern: Internal `t(key)` and `tf(key, vars)` helpers for i18n message resolution
 *   with placeholder substitution.
 * @param {string} calendarName - The calendar system name.
 * @param {object} components - Date and time components to validate.
 * @param {string} lang - Language code for error messages (e.g. 'en', 'pt').
 * @returns {string[]} Array of localized error messages (empty if valid).
 * @edge-case Chinese and Japanese calendars have no specific date validation —
 *   only generic time validation applies. The Rumi calendar validates via its
 *   Julian-based days-in-month logic.
 * @edge-case Gregorian validation checks leap year redundantly: both day > maxDay
 *   (which already accounts for leap) AND a separate Feb 29 non-leap check are applied,
 *   potentially producing two messages for the same invalid date.
 */
function validateDateComponents(calendarName, components, lang) {
  const errors = [];
  const t = (key) => {
    const translations = CALENDAR_VALIDATION_MESSAGES[key];
    if (!translations) return key;
    return translations[lang] || translations.en || translations.pt || key;
  };
  const tf = (key, vars) => {
    let msg = t(key);
    for (const [k, v] of Object.entries(vars)) {
      msg = msg.replace(`{${k}}`, v);
    }
    return msg;
  };

  if (calendarName === 'gregorian' || calendarName === 'gregorian_swatchbeats') {
    const { year, month, day } = components;
    if (month !== undefined && (month < 1 || month > 12)) {
      errors.push(tf('calendar.invalid_month', { min: 1, max: 12 }));
    }
    if (year !== undefined && month !== undefined && day !== undefined) {
      const maxDay = gregorianDaysInMonth(year, month);
      if (day < 1 || day > maxDay) {
        errors.push(tf('calendar.invalid_day', { max: maxDay, month, year }));
      }
      if (month === 2 && day === 29 && !isGregorianLeapYear(year)) {
        errors.push(tf('calendar.not_leap_year', { year }));
      }
    }
  } else if (calendarName === 'hijri') {
    const { year, month, day } = components;
    if (month !== undefined && (month < 1 || month > 12)) {
      errors.push(tf('calendar.invalid_month', { min: 1, max: 12 }));
    }
    if (year !== undefined && month !== undefined && day !== undefined) {
      const maxDay = hijriDaysInMonth(year, month);
      if (day < 1 || day > maxDay) {
        errors.push(tf('calendar.invalid_day', { max: maxDay, month, year }));
      }
    }
  } else if (calendarName === 'french_republican') {
    const { year, month, day } = components;
    if (month !== undefined) {
      if (month < 1 || month > 13) {
        errors.push(tf('calendar.invalid_month', { min: 1, max: 13 }));
      }
      if (month <= 12 && day !== undefined && (day < 1 || day > 30)) {
        errors.push(tf('calendar.invalid_day', { max: 30, month, year }));
      }
      if (month === 13 && day !== undefined) {
        const maxComp = isFrenchRepublicanLeapYear(year) ? 6 : 5;
        if (day < 1 || day > maxComp) {
          errors.push(tf('calendar.invalid_complementary_day', { max: maxComp, year }));
        }
      }
    }
  } else if (calendarName === 'rumi') {
    const { year, month, day } = components;
    if (month !== undefined && (month < 1 || month > 12)) {
      errors.push(tf('calendar.invalid_month', { min: 1, max: 12 }));
    }
    if (year !== undefined && month !== undefined && day !== undefined) {
      const julianYear = year + 584;
      const base = [31,28,31,30,31,30,31,31,30,31,30,31];
      let maxDay = base[month - 1];
      if (month === 2 && isJulianLeapYear(julianYear)) maxDay = 29;
      if (day < 1 || day > maxDay) {
        errors.push(tf('calendar.invalid_day', { max: maxDay, month, year }));
      }
    }
  } else if (calendarName === 'chinese') {
    const { year, month, day, leap_month } = components;
    if (leap_month) {
      errors.push(t('calendar.chinese_leap_month_unsupported'));
    }
    if (year !== undefined && !Number.isInteger(year)) {
      errors.push(t('calendar.invalid_year'));
    }
    if (month !== undefined && (!Number.isInteger(month) || month < 1 || month > 12)) {
      errors.push(tf('calendar.invalid_month', { min: 1, max: 12 }));
    }
    if (year !== undefined && month !== undefined && day !== undefined && Number.isInteger(year) && Number.isInteger(month) && month >= 1 && month <= 12) {
      const gYear = year - 2697;
      const maxDay = gregorianDaysInMonth(gYear, month);
      if (!Number.isInteger(day) || day < 1 || day > maxDay) {
        errors.push(tf('calendar.invalid_day', { max: maxDay, month, year }));
      }
      if (month === 2 && day === 29 && !isGregorianLeapYear(gYear)) {
        errors.push(tf('calendar.not_leap_year', { year }));
      }
    } else if (day !== undefined && !Number.isInteger(day)) {
      errors.push(tf('calendar.invalid_day', { max: 31, month: month ?? '?', year: year ?? '?' }));
    }
  }

  if (components.hours !== undefined) {
    if (components.hours < 0 || components.hours > 23) {
      errors.push(t('calendar.invalid_hour'));
    }
  }
  if (components.minutes !== undefined) {
    if (components.minutes < 0 || components.minutes > 59) {
      errors.push(t('calendar.invalid_minute'));
    }
  }
  if (components.seconds !== undefined) {
    if (components.seconds < 0 || components.seconds > 59) {
      errors.push(t('calendar.invalid_second'));
    }
  }
  if (components.milliseconds !== undefined) {
    if (components.milliseconds < 0 || components.milliseconds > 999) {
      errors.push(t('calendar.invalid_millisecond'));
    }
  }
  if (components.beat !== undefined) {
    if (components.beat < 0 || components.beat > 999) {
      errors.push(t('calendar.invalid_beat'));
    }
  }
  if (components.decimal_hour !== undefined) {
    if (components.decimal_hour < 0 || components.decimal_hour > 9) {
      errors.push(t('calendar.invalid_decimal_hour'));
    }
  }
  if (components.decimal_minute !== undefined) {
    if (components.decimal_minute < 0 || components.decimal_minute > 99) {
      errors.push(t('calendar.invalid_decimal_minute'));
    }
  }

  return errors;
}

const CALENDAR_VALIDATION_MESSAGES = {
  'calendar.invalid_year': {
    pt: 'Ano inválido (deve ser um número inteiro).',
    en: 'Invalid year (must be an integer).',
    es: 'Año inválido (debe ser un número entero).',
    fr: 'Année invalide (doit être un entier).',
    it: 'Anno non valido (deve essere un numero intero).',
    de: 'Ungültiges Jahr (muss eine ganze Zahl sein).'
  },
  'calendar.chinese_leap_month_unsupported': {
    pt: 'A aproximação do calendário chinês não suporta meses intercalares.',
    en: 'The Chinese calendar approximation does not support leap months.',
    es: 'La aproximación del calendario chino no admite meses intercalares.',
    fr: 'L\'approximation du calendrier chinois ne prend pas en charge les mois intercalaires.',
    it: 'L\'approssimazione del calendario cinese non supporta i mesi intercalari.',
    de: 'Die Näherung für den chinesischen Kalender unterstützt keine Schaltmonate.'
  },
  'calendar.invalid_month': {
    pt: 'Mês inválido (deve ser entre {min} e {max}).',
    en: 'Invalid month (must be between {min} and {max}).',
    es: 'Mes inválido (debe estar entre {min} y {max}).',
    fr: 'Mois invalide (doit être entre {min} et {max}).',
    it: 'Mese non valido (deve essere tra {min} e {max}).',
    de: 'Ungültiger Monat (muss zwischen {min} und {max} liegen).'
  },
  'calendar.invalid_day': {
    pt: 'Dia inválido (máximo {max} para o mês {month} no ano {year}).',
    en: 'Invalid day (maximum {max} for month {month} in year {year}).',
    es: 'Día inválido (máximo {max} para el mes {month} en el año {year}).',
    fr: 'Jour invalide (maximum {max} pour le mois {month} en année {year}).',
    it: 'Giorno non valido (massimo {max} per il mese {month} nell\'anno {year}).',
    de: 'Ungültiger Tag (maximal {max} für Monat {month} im Jahr {year}).'
  },
  'calendar.not_leap_year': {
    pt: '{year} não é um ano bissexto.',
    en: '{year} is not a leap year.',
    es: '{year} no es un año bisiesto.',
    fr: '{year} n\'est pas une année bissextile.',
    it: '{year} non è un anno bisestile.',
    de: '{year} ist kein Schaltjahr.'
  },
  'calendar.invalid_complementary_day': {
    pt: 'Dia complementar inválido (máximo {max} no ano {year}).',
    en: 'Invalid complementary day (maximum {max} in year {year}).',
    es: 'Día complementario inválido (máximo {max} en el año {year}).',
    fr: 'Jour complémentaire invalide (maximum {max} en année {year}).',
    it: 'Giorno complementare non valido (massimo {max} nell\'anno {year}).',
    de: 'Ungültiger Ergänzungstag (maximal {max} im Jahr {year}).'
  },
  'calendar.invalid_hour': {
    pt: 'Hora inválida (deve ser entre 0 e 23).',
    en: 'Invalid hour (must be between 0 and 23).',
    es: 'Hora inválida (debe estar entre 0 y 23).',
    fr: 'Heure invalide (doit être entre 0 et 23).',
    it: 'Ora non valida (deve essere tra 0 e 23).',
    de: 'Ungültige Stunde (muss zwischen 0 und 23 liegen).'
  },
  'calendar.invalid_minute': {
    pt: 'Minuto inválido (deve ser entre 0 e 59).',
    en: 'Invalid minute (must be between 0 and 59).',
    es: 'Minuto inválido (debe estar entre 0 y 59).',
    fr: 'Minute invalide (doit être entre 0 et 59).',
    it: 'Minuto non valido (deve essere tra 0 e 59).',
    de: 'Ungültige Minute (muss zwischen 0 und 59 liegen).'
  },
  'calendar.invalid_second': {
    pt: 'Segundo inválido (deve ser entre 0 e 59).',
    en: 'Invalid second (must be between 0 and 59).',
    es: 'Segundo inválido (debe estar entre 0 y 59).',
    fr: 'Seconde invalide (doit être entre 0 et 59).',
    it: 'Secondo non valido (deve essere tra 0 e 59).',
    de: 'Ungültige Sekunde (muss zwischen 0 und 59 liegen).'
  },
  'calendar.invalid_millisecond': {
    pt: 'Milissegundo inválido (deve ser entre 0 e 999).',
    en: 'Invalid millisecond (must be between 0 and 999).',
    es: 'Milisegundo inválido (debe estar entre 0 y 999).',
    fr: 'Milliseconde invalide (doit être entre 0 et 999).',
    it: 'Millisecondo non valido (deve essere tra 0 e 999).',
    de: 'Ungültige Millisekunde (muss zwischen 0 und 999 liegen).'
  },
  'calendar.invalid_beat': {
    pt: 'Beat inválido (deve ser entre 0 e 999).',
    en: 'Invalid beat (must be between 0 and 999).',
    es: 'Beat inválido (debe estar entre 0 y 999).',
    fr: 'Beat invalide (doit être entre 0 et 999).',
    it: 'Beat non valido (deve essere tra 0 e 999).',
    de: 'Ungültiger Beat (muss zwischen 0 und 999 liegen).'
  },
  'calendar.invalid_decimal_hour': {
    pt: 'Hora decimal inválida (deve ser entre 0 e 9).',
    en: 'Invalid decimal hour (must be between 0 and 9).',
    es: 'Hora decimal inválida (debe estar entre 0 y 9).',
    fr: 'Heure décimale invalide (doit être entre 0 et 9).',
    it: 'Ora decimale non valida (deve essere tra 0 e 9).',
    de: 'Ungültige Dezimalstunde (muss zwischen 0 und 9 liegen).'
  },
  'calendar.invalid_decimal_minute': {
    pt: 'Minuto decimal inválido (deve ser entre 0 e 99).',
    en: 'Invalid decimal minute (must be between 0 and 99).',
    es: 'Minuto decimal inválido (debe estar entre 0 y 99).',
    fr: 'Minute décimale invalide (doit être entre 0 et 99).',
    it: 'Minuto decimale non valido (deve essere tra 0 e 99).',
    de: 'Ungültige Dezimalminute (muss zwischen 0 und 99 liegen).'
  },
  'calendar.inconsistent_units': {
    pt: 'As unidades de tempo são inconsistentes entre os calendários: "{cal1}" tem "{unit}" mas "{cal2}" não.',
    en: 'Time units are inconsistent between calendars: "{cal1}" has "{unit}" but "{cal2}" does not.',
    es: 'Las unidades de tiempo son inconsistentes entre calendarios: "{cal1}" tiene "{unit}" pero "{cal2}" no.',
    fr: 'Les unités de temps sont incohérentes entre les calendriers : "{cal1}" a "{unit}" mais "{cal2}" non.',
    it: 'Le unità di tempo sono incoerenti tra i calendari: "{cal1}" ha "{unit}" ma "{cal2}" no.',
    de: 'Die Zeiteinheiten sind zwischen den Kalendern inkonsistent: "{cal1}" hat "{unit}" aber "{cal2}" nicht.'
  }
};

/**
 * Computes the active date/time units for a calendar definition, filtered by
 * the calendar's exclude list and bounded by min_unit/max_unit.
 * Used to determine which input fields to show in date editors.
 * @param {object} calendarDef - A calendar definition from CALENDAR_DEFINITIONS.
 * @returns {string[]} Ordered list of active unit names within the min/max range.
 * @edge-case If min_unit or max_unit is not found in the units array, indexOf returns -1
 *   and the range filter may include unexpected units or none at all.
 */
function getCalendarUnitRange(calendarDef) {
  const allUnits = calendarDef.units;
  const excluded = new Set(calendarDef.exclude_units || []);
  const active = allUnits.filter(u => !excluded.has(u));
  const minIdx = allUnits.indexOf(calendarDef.min_unit);
  const maxIdx = allUnits.indexOf(calendarDef.max_unit);
  return active.filter(u => {
    const idx = allUnits.indexOf(u);
    return idx >= maxIdx && idx <= minIdx;
  });
}

/**
 * Determines if a native HTML date input type can be used for the given calendar.
 * Only the Gregorian calendar supports native HTML inputs. Returns the appropriate
 * input type string ('date', 'datetime-local', 'month', 'week', 'time') or false.
 * @param {object} calendarDef - A calendar definition from CALENDAR_DEFINITIONS.
 * @returns {string|false} The HTML input type to use, or false if native input is not suitable.
 */
function canUseNativeDateInput(calendarDef) {
  if (calendarDef.name !== 'gregorian') return false;
  const excluded = new Set(calendarDef.exclude_units || []);
  const min = calendarDef.min_unit;
  const max = calendarDef.max_unit;
  if (max === 'year' && min === 'day' && excluded.has('week') && excluded.has('weekday')) return 'date';
  if (max === 'year' && min === 'minute' && excluded.has('week') && excluded.has('weekday') && excluded.has('second') && excluded.has('millisecond')) return 'datetime-local';
  if (max === 'year' && min === 'second' && excluded.has('week') && excluded.has('weekday') && excluded.has('millisecond')) return 'datetime-local';
  if (max === 'year' && min === 'millisecond' && excluded.has('week') && excluded.has('weekday')) return false;
  if (max === 'year' && min === 'month') return 'month';
  if (max === 'year' && (min === 'week' || min === 'weekday')) return 'week';
  if (max === 'hour' && (min === 'minute' || min === 'second' || min === 'millisecond')) return 'time';
  return false;
}

/**
 * Checks consistency between multiple active calendar definitions.
 * Detects mismatches where one calendar includes time units and another does not,
 * or one includes date units and another does not.
 * @param {object[]} calendars - Array of calendar definitions.
 * @returns {{ cal1: string, cal2: string, type: string }[]} Array of warning objects
 *   describing inconsistencies (type: 'time_mismatch' or 'date_mismatch').
 */
function checkCalendarConsistency(calendars) {
  const warnings = [];
  const activeCalendars = calendars.filter(c => c.active !== false);
  if (activeCalendars.length <= 1) return warnings;

  const timeUnits = ['timezone','hour','minute','second','millisecond','beat','centibeat','decimal_hour','decimal_minute','decimal_second'];
  const dateUnits = ['year','month','day'];

  for (let i = 0; i < activeCalendars.length; i++) {
    for (let j = i + 1; j < activeCalendars.length; j++) {
      const c1 = activeCalendars[i];
      const c2 = activeCalendars[j];
      const r1 = getCalendarUnitRange(c1);
      const r2 = getCalendarUnitRange(c2);

      const hasTime1 = r1.some(u => timeUnits.includes(u));
      const hasTime2 = r2.some(u => timeUnits.includes(u));
      const hasDate1 = r1.some(u => dateUnits.includes(u));
      const hasDate2 = r2.some(u => dateUnits.includes(u));

      if (hasTime1 !== hasTime2) {
        warnings.push({ cal1: c1.name, cal2: c2.name, type: 'time_mismatch' });
      }
      if (hasDate1 !== hasDate2) {
        warnings.push({ cal1: c1.name, cal2: c2.name, type: 'date_mismatch' });
      }
    }
  }
  return warnings;
}

/**
 * Formats a calendar date+time into a human-readable localized string.
 * Handles calendar-specific formatting: Japanese era names, complementary day names
 * (French Republican), Swatch beats (@NNN.CC), decimal time, and standard HH:MM:SS.
 * @param {string} calendarName - The calendar system name.
 * @param {object} components - Date and time components.
 * @param {string} lang - Language code for localized month/day names.
 * @param {object} [calendarDef] - Optional calendar definition (defaults to lookup from CALENDAR_DEFINITIONS).
 * @returns {string} Formatted date string.
 * @edge-case If calendarDef is not found and not provided, returns JSON.stringify(components)
 *   as a fallback — functional but not user-friendly.
 */
function formatCalendarDate(calendarName, components, lang, calendarDef) {
  const def = calendarDef || CALENDAR_DEFINITIONS[calendarName];
  if (!def) return JSON.stringify(components);

  const parts = [];

  if (calendarName === 'japanese' && components.era) {
    parts.push(`${components.kanji || components.era} ${components.year}`);
  } else if (components.year !== undefined) {
    parts.push(String(components.year));
  }

  if (components.month !== undefined) {
    const monthNames = def.month_names;
    if (monthNames) {
      const names = monthNames[lang] || monthNames.en || monthNames[Object.keys(monthNames)[0]];
      if (names && components.month >= 1 && components.month <= names.length) {
        parts.push(names[components.month - 1]);
      } else {
        parts.push(String(components.month));
      }
    } else {
      parts.push(String(components.month).padStart(2, '0'));
    }
  }

  if (components.day !== undefined) {
    parts.push(String(components.day).padStart(2, '0'));
  }

  let datePart = parts.join(calendarName === 'japanese' ? '年 ' : '/');

  if (components.complementary && def.complementary_day_names) {
    const names = def.complementary_day_names[lang] || def.complementary_day_names.en || def.complementary_day_names.fr;
    if (names && components.day >= 1 && components.day <= names.length) {
      datePart = `${components.year} — ${names[components.day - 1]}`;
    }
  }

  let timePart = '';
  if (calendarName === 'gregorian_swatchbeats') {
    if (components.beat !== undefined) {
      timePart = `@${String(components.beat).padStart(3, '0')}`;
      if (components.centibeat !== undefined) {
        timePart += `.${String(components.centibeat).padStart(2, '0')}`;
      }
    }
  } else if (calendarName === 'french_republican') {
    if (components.decimal_hour !== undefined) {
      timePart = `${components.decimal_hour}h`;
      if (components.decimal_minute !== undefined) timePart += String(components.decimal_minute).padStart(2, '0');
      if (components.decimal_second !== undefined) timePart += `:${String(components.decimal_second).padStart(2, '0')}`;
    }
  } else {
    if (components.hours !== undefined) {
      timePart = `${String(components.hours).padStart(2, '0')}:${String(components.minutes || 0).padStart(2, '0')}`;
      if (components.seconds !== undefined) {
        timePart += `:${String(components.seconds).padStart(2, '0')}`;
        if (components.milliseconds !== undefined) {
          timePart += `.${String(components.milliseconds).padStart(3, '0')}`;
        }
      }
    }
  }

  if (timePart) {
    return `${datePart} ${timePart}`;
  }
  return datePart;
}

/**
 * Retrieves a localized textual description of a calendar system.
 * Descriptions are stored in CALENDAR_DESCRIPTIONS and provide a brief overview
 * of the calendar's structure, rules, and historical context.
 * @param {string} calendarName - The calendar system name.
 * @param {string} lang - Language code (e.g. 'en', 'pt', 'fr').
 * @returns {string} Localized description, or empty string if not found.
 */
function getCalendarDescription(calendarName, lang) {
  const def = CALENDAR_DEFINITIONS[calendarName];
  if (!def) return '';
  const descriptions = CALENDAR_DESCRIPTIONS[calendarName];
  if (!descriptions) return '';
  return descriptions[lang] || descriptions.en || descriptions.pt || '';
}

const CALENDAR_DESCRIPTIONS = {
  gregorian: {
    pt: 'Calendário solar com 12 meses (28-31 dias). Anos bissextos a cada 4 anos (exceto séculos não divisíveis por 400). Semana de 7 dias.',
    en: 'Solar calendar with 12 months (28-31 days). Leap years every 4 years (except centuries not divisible by 400). 7-day week.',
    es: 'Calendario solar con 12 meses (28-31 días). Años bisiestos cada 4 años (excepto siglos no divisibles por 400). Semana de 7 días.',
    fr: 'Calendrier solaire avec 12 mois (28-31 jours). Années bissextiles tous les 4 ans (sauf siècles non divisibles par 400). Semaine de 7 jours.',
    it: 'Calendario solare con 12 mesi (28-31 giorni). Anni bisestili ogni 4 anni (eccetto secoli non divisibili per 400). Settimana di 7 giorni.',
    de: 'Sonnenkalender mit 12 Monaten (28-31 Tage). Schaltjahre alle 4 Jahre (außer Jahrhunderte nicht durch 400 teilbar). 7-Tage-Woche.'
  },
  gregorian_swatchbeats: {
    pt: 'Calendário gregoriano com o sistema de tempo Swatch Internet Time. O dia divide-se em 1000 .beats (1 beat = 86,4 segundos). Baseado em UTC+1 (Biel Mean Time). Sem fusos horários.',
    en: 'Gregorian calendar with Swatch Internet Time system. The day is divided into 1000 .beats (1 beat = 86.4 seconds). Based on UTC+1 (Biel Mean Time). No time zones.',
    es: 'Calendario gregoriano con el sistema Swatch Internet Time. El día se divide en 1000 .beats (1 beat = 86,4 segundos). Basado en UTC+1.',
    fr: 'Calendrier grégorien avec le système Swatch Internet Time. Le jour est divisé en 1000 .beats (1 beat = 86,4 secondes). Basé sur UTC+1.',
    it: 'Calendario gregoriano con il sistema Swatch Internet Time. Il giorno è diviso in 1000 .beats (1 beat = 86,4 secondi). Basato su UTC+1.',
    de: 'Gregorianischer Kalender mit Swatch Internet Time System. Der Tag wird in 1000 .beats unterteilt (1 Beat = 86,4 Sekunden). Basiert auf UTC+1.'
  },
  chinese: {
    pt: 'Aproximação baseada no calendário gregoriano (+2697 anos). Não implementa cálculo astronómico lunissolar nem meses intercalares; segue os 12 meses e limites de dias gregorianos (28–31 dias). Inclui referências ao ciclo sexagenário e aos 12 animais do zodíaco.',
    en: 'Approximation based on the Gregorian calendar (+2697 years). Does not implement astronomical lunisolar calculations or leap months; follows Gregorian 12-month lengths (28–31 days). Includes references to the 60-year sexagenary cycle and 12 zodiac animals.',
    es: 'Aproximación basada en el calendario gregoriano (+2697 años). No implementa cálculo astronómico lunisolar ni meses intercalares; sigue los 12 meses y límites de días gregorianos (28–31 días). Incluye referencias al ciclo sexagenario y los 12 animales del zodíaco.',
    fr: 'Approximation basée sur le calendrier grégorien (+2697 ans). N\'implémente pas de calcul astronomique luni-solaire ni de mois intercalaires ; suit les 12 mois et longueurs de jours grégoriens (28–31 jours). Inclut des références au cycle sexagésimal et aux 12 animaux du zodiaque.',
    it: 'Approssimazione basata sul calendario gregoriano (+2697 anni). Non implementa calcoli astronomici lunisolari né mesi intercalari; segue i 12 mesi e la durata dei giorni gregoriani (28–31 giorni). Include riferimenti al ciclo sessagenario e ai 12 animali dello zodiaco.',
    de: 'Näherung auf Basis des gregorianischen Kalenders (+2697 Jahre). Implementiert keine astronomische lunisolare Berechnung und keine Schaltmonate; folgt den 12 gregorianischen Monaten (28–31 Tage). Enthält Verweise auf den 60-jährigen Sexagesimalzyklus und die 12 Tierkreiszeichen.'
  },
  japanese: {
    pt: 'Calendário gregoriano com eras imperiais. Cada era muda com um novo imperador (atual: Reiwa, desde 2019). Conta os anos a partir do início de cada era.',
    en: 'Gregorian calendar with imperial eras. Each era changes with a new emperor (current: Reiwa, since 2019). Years are counted from the start of each era.',
    es: 'Calendario gregoriano con eras imperiales. Cada era cambia con un nuevo emperador (actual: Reiwa, desde 2019). Los años se cuentan desde el inicio de cada era.',
    fr: 'Calendrier grégorien avec ères impériales. Chaque ère change avec un nouvel empereur (actuelle : Reiwa, depuis 2019). Les années sont comptées depuis le début de chaque ère.',
    it: 'Calendario gregoriano con ere imperiali. Ogni era cambia con un nuovo imperatore (attuale: Reiwa, dal 2019). Gli anni si contano dall\'inizio di ogni era.',
    de: 'Gregorianischer Kalender mit kaiserlichen Ären. Jede Ära wechselt mit einem neuen Kaiser (aktuell: Reiwa, seit 2019). Jahre werden ab dem Beginn jeder Ära gezählt.'
  },
  hijri: {
    pt: 'Calendário lunar puro com 12 meses (29-30 dias). Ano de 354-355 dias, deslizando ~11 dias/ano em relação ao gregoriano. Ciclo de anos bissextos de 30 anos (11 anos bissextos). Início dos meses determinado pela observação do crescente lunar.',
    en: 'Pure lunar calendar with 12 months (29-30 days). Year of 354-355 days, shifting ~11 days/year relative to Gregorian. 30-year leap year cycle (11 leap years). Month start determined by crescent moon sighting.',
    es: 'Calendario lunar puro con 12 meses (29-30 días). Año de 354-355 días, desplazándose ~11 días/año respecto al gregoriano. Ciclo de 30 años bisiestos (11 bisiestos).',
    fr: 'Calendrier lunaire pur avec 12 mois (29-30 jours). Année de 354-355 jours, décalée de ~11 jours/an par rapport au grégorien. Cycle de 30 ans (11 années bissextiles).',
    it: 'Calendario lunare puro con 12 mesi (29-30 giorni). Anno di 354-355 giorni, sfasato di ~11 giorni/anno rispetto al gregoriano. Ciclo di 30 anni (11 bisestili).',
    de: 'Reiner Mondkalender mit 12 Monaten (29-30 Tage). Jahr mit 354-355 Tagen, ~11 Tage/Jahr Verschiebung zum Gregorianischen. 30-Jahres-Schaltjahrzyklus (11 Schaltjahre).'
  },
  rumi: {
    pt: 'Calendário solar baseado no Juliano, com anos contados a partir da Hégira (622 d.C.). Usado no Império Otomano para fins civis e fiscais. Offset de 584 anos em relação ao Gregoriano.',
    en: 'Julian-based solar calendar with years counted from the Hijra (622 CE). Used in the Ottoman Empire for civil and fiscal purposes. 584-year offset from Gregorian.',
    es: 'Calendario solar basado en el Juliano, con años contados desde la Hégira (622 d.C.). Usado en el Imperio Otomano. Desfase de 584 años con el Gregoriano.',
    fr: 'Calendrier solaire basé sur le Julien, avec les années comptées depuis l\'Hégire (622 apr. J.-C.). Utilisé dans l\'Empire ottoman. Décalage de 584 ans avec le Grégorien.',
    it: 'Calendario solare basato sul Giuliano, con anni contati dall\'Egira (622 d.C.). Usato nell\'Impero Ottomano. Offset di 584 anni dal Gregoriano.',
    de: 'Julianischer Sonnenkalender mit Jahren ab der Hidschra (622 n.Chr.). Im Osmanischen Reich für zivile Zwecke verwendet. 584 Jahre Versatz zum Gregorianischen.'
  },
  french_republican: {
    pt: 'Calendário solar com 12 meses de 30 dias + 5-6 dias complementares. Semana de 10 dias (décade). Tempo decimal: 10 horas/dia, 100 minutos/hora, 100 segundos/minuto. Ano começa no equinócio de outono.',
    en: 'Solar calendar with 12 months of 30 days + 5-6 complementary days. 10-day week (décade). Decimal time: 10 hours/day, 100 minutes/hour, 100 seconds/minute. Year starts at autumnal equinox.',
    es: 'Calendario solar con 12 meses de 30 días + 5-6 días complementarios. Semana de 10 días (décade). Tiempo decimal. Año comienza en el equinoccio de otoño.',
    fr: 'Calendrier solaire avec 12 mois de 30 jours + 5-6 jours complémentaires. Semaine de 10 jours (décade). Temps décimal : 10 heures/jour, 100 minutes/heure. Année commence à l\'équinoxe d\'automne.',
    it: 'Calendario solare con 12 mesi di 30 giorni + 5-6 giorni complementari. Settimana di 10 giorni (décade). Tempo decimale. Anno inizia all\'equinozio d\'autunno.',
    de: 'Sonnenkalender mit 12 Monaten à 30 Tage + 5-6 Ergänzungstage. 10-Tage-Woche (Dekade). Dezimalzeit: 10 Stunden/Tag, 100 Minuten/Stunde. Jahr beginnt bei der Herbst-Tagundnachtgleiche.'
  },
  persian: {
    pt: 'Calendário solar com 12 meses. Os primeiros 6 meses têm 31 dias, os 5 seguintes 30 dias, e o último 29 (ou 30 em ano bissexto). Ciclo de 2820 anos. Usado no Irão e Afeganistão.',
    en: 'Solar calendar with 12 months. First 6 months have 31 days, next 5 have 30, last has 29 (30 in leap year). 2820-year cycle. Used in Iran and Afghanistan.',
    es: 'Calendario solar con 12 meses. Los primeros 6 meses tienen 31 días, los 5 siguientes 30, y el último 29 (30 en año bisiesto). Ciclo de 2820 años.',
    fr: 'Calendrier solaire avec 12 mois. Les 6 premiers mois ont 31 jours, les 5 suivants 30, le dernier 29 (30 en année bissextile). Cycle de 2820 ans.',
    it: 'Calendario solare con 12 mesi. I primi 6 mesi hanno 31 giorni, i 5 successivi 30, l\'ultimo 29 (30 negli anni bisestili). Ciclo di 2820 anni.',
    de: 'Sonnenkalender mit 12 Monaten. Die ersten 6 Monate haben 31 Tage, die nächsten 5 haben 30, der letzte 29 (30 im Schaltjahr). 2820-Jahres-Zyklus.'
  },
  hebrew: {
    pt: 'Calendário lunissolar com 12 ou 13 meses. Meses de 29-30 dias baseados no ciclo lunar. Ano bissexto (13 meses) segue o ciclo metónico de 19 anos. Usado em Israel e tradições judaicas.',
    en: 'Lunisolar calendar with 12 or 13 months. Months of 29-30 days based on lunar cycle. Leap year (13 months) follows the 19-year Metonic cycle. Used in Israel and Jewish traditions.',
    es: 'Calendario lunisolar con 12 o 13 meses. Meses de 29-30 días basados en el ciclo lunar. Año bisiesto (13 meses) sigue el ciclo metónico de 19 años.',
    fr: 'Calendrier luni-solaire avec 12 ou 13 mois. Mois de 29-30 jours basés sur le cycle lunaire. Année bissextile (13 mois) suit le cycle métonique de 19 ans.',
    it: 'Calendario lunisolare con 12 o 13 mesi. Mesi di 29-30 giorni basati sul ciclo lunare. Anno bisestile (13 mesi) segue il ciclo metonico di 19 anni.',
    de: 'Lunisolarer Kalender mit 12 oder 13 Monaten. Monate von 29-30 Tagen basierend auf dem Mondzyklus. Schaltjahr (13 Monate) folgt dem 19-jährigen Metonischen Zyklus.'
  },
  hindu: {
    pt: 'Calendário Nacional Indiano (Era Saka). Calendário solar com 12 meses. Primeiro mês tem 30/31 dias, meses 2-6 têm 31 dias, meses 7-12 têm 30 dias. Usado oficialmente na Índia.',
    en: 'Indian National Calendar (Saka Era). Solar calendar with 12 months. First month has 30/31 days, months 2-6 have 31 days, months 7-12 have 30 days. Official calendar of India.',
    es: 'Calendario Nacional Indio (Era Saka). Calendario solar con 12 meses. Primer mes tiene 30/31 días, meses 2-6 tienen 31 días, meses 7-12 tienen 30 días.',
    fr: 'Calendrier national indien (ère Saka). Calendrier solaire avec 12 mois. Premier mois a 30/31 jours, mois 2-6 ont 31 jours, mois 7-12 ont 30 jours.',
    it: 'Calendario nazionale indiano (era Saka). Calendario solare con 12 mesi. Primo mese ha 30/31 giorni, mesi 2-6 hanno 31 giorni, mesi 7-12 hanno 30 giorni.',
    de: 'Indischer Nationalkalender (Saka-Ära). Sonnenkalender mit 12 Monaten. Erster Monat hat 30/31 Tage, Monate 2-6 haben 31 Tage, Monate 7-12 haben 30 Tage.'
  },
  ethiopian: {
    pt: 'Calendário solar com 13 meses: 12 meses de 30 dias + 1 mês de 5 dias (6 em ano bissexto). Anos bissextos a cada 4 anos. Desfase de ~7-8 anos em relação ao gregoriano.',
    en: 'Solar calendar with 13 months: 12 months of 30 days + 1 month of 5 days (6 in leap year). Leap years every 4 years. ~7-8 year offset from Gregorian.',
    es: 'Calendario solar con 13 meses: 12 meses de 30 días + 1 mes de 5 días (6 en año bisiesto). Años bisiestos cada 4 años.',
    fr: 'Calendrier solaire avec 13 mois : 12 mois de 30 jours + 1 mois de 5 jours (6 en année bissextile). Années bissextiles tous les 4 ans.',
    it: 'Calendario solare con 13 mesi: 12 mesi di 30 giorni + 1 mese di 5 giorni (6 negli anni bisestili). Anni bisestili ogni 4 anni.',
    de: 'Sonnenkalender mit 13 Monaten: 12 Monate à 30 Tage + 1 Monat à 5 Tage (6 im Schaltjahr). Schaltjahre alle 4 Jahre.'
  },
  coptic: {
    pt: 'Calendário solar com 13 meses: 12 meses de 30 dias + 1 mês de 5 dias (6 em ano bissexto). Baseado no antigo calendário egípcio. Usado pela Igreja Copta.',
    en: 'Solar calendar with 13 months: 12 months of 30 days + 1 month of 5 days (6 in leap year). Based on the ancient Egyptian calendar. Used by the Coptic Church.',
    es: 'Calendario solar con 13 meses: 12 meses de 30 días + 1 mes de 5 días (6 en año bisiesto). Basado en el antiguo calendario egipcio.',
    fr: 'Calendrier solaire avec 13 mois : 12 mois de 30 jours + 1 mois de 5 jours (6 en année bissextile). Basé sur l\'ancien calendrier égyptien.',
    it: 'Calendario solare con 13 mesi: 12 mesi di 30 giorni + 1 mese di 5 giorni (6 negli anni bisestili). Basato sull\'antico calendario egizio.',
    de: 'Sonnenkalender mit 13 Monaten: 12 Monate à 30 Tage + 1 Monat à 5 Tage (6 im Schaltjahr). Basiert auf dem altägyptischen Kalender.'
  }
};

export {
  CALENDAR_DEFINITIONS,
  UTC_OFFSETS,
  CALENDAR_VALIDATION_MESSAGES,
  CALENDAR_DESCRIPTIONS,
  isGregorianLeapYear,
  gregorianDaysInMonth,
  gregorianDaysInYear,
  gregorianToJDN,
  jdnToGregorian,
  gregorianWeekday,
  weekdayFromJDN,
  isHijriLeapYear,
  hijriDaysInMonth,
  hijriDaysInYear,
  hijriToJDN,
  jdnToHijri,
  isJulianLeapYear,
  julianToJDN,
  jdnToJulian,
  rumiToJDN,
  jdnToRumi,
  isFrenchRepublicanLeapYear,
  frenchRepublicanToJDN,
  jdnToFrenchRepublican,
  chineseDaysInMonth,
  chineseApproxToJDN,
  jdnToChineseApprox,
  getJapaneseEra,
  japaneseToJDN,
  jdnToJapanese,
  convertBetweenCalendars,
  calendarToJDN,
  jdnToCalendar,
  timeToFraction,
  fractionToTime,
  timeToSwatchBeats,
  swatchBeatsToTime,
  timeToDecimal,
  decimalToTime,
  applyTimezoneOffset,
  dateToNumericValue,
  numericValueToDate,
  validateDateComponents,
  getCalendarUnitRange,
  canUseNativeDateInput,
  checkCalendarConsistency,
  formatCalendarDate,
  getCalendarDescription,
  isPersianLeapYear,
  persianDaysInMonth,
  persianToJDN,
  jdnToPersian,
  isHebrewLeapYear,
  hebrewMonthsInYear,
  hebrewValidMonths,
  hebrewDaysInMonth,
  hebrewToJDN,
  jdnToHebrew,
  isHinduLeapYear,
  hinduDaysInMonth,
  hinduToJDN,
  jdnToHindu,
  isEthiopianLeapYear,
  ethiopianDaysInMonth,
  ethiopianToJDN,
  jdnToEthiopian,
  isCopticLeapYear,
  copticDaysInMonth,
  copticToJDN,
  jdnToCoptic
};
