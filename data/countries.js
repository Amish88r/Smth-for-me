// Код страны → [русское название, английское название]
module.exports = {
  US: ['США', 'USA'], GB: ['Великобритания', 'United Kingdom'], DE: ['Германия', 'Germany'],
  FR: ['Франция', 'France'], IT: ['Италия', 'Italy'], ES: ['Испания', 'Spain'],
  RU: ['Россия', 'Russia'], PL: ['Польша', 'Poland'], TR: ['Турция', 'Türkiye'],
  SA: ['Саудовская Аравия', 'Saudi Arabia'], IN: ['Индия', 'India'], JP: ['Япония', 'Japan'],
  BR: ['Бразилия', 'Brazil'], MX: ['Мексика', 'Mexico'], CA: ['Канада', 'Canada'],
  AU: ['Австралия', 'Australia'], GR: ['Греция', 'Greece'], IL: ['Израиль', 'Israel'],
  EG: ['Египет', 'Egypt'], SE: ['Швеция', 'Sweden'], NL: ['Нидерланды', 'Netherlands'],
  AT: ['Австрия', 'Austria'], CH: ['Швейцария', 'Switzerland'], UA: ['Украина', 'Ukraine'],
  KZ: ['Казахстан', 'Kazakhstan'], BY: ['Беларусь', 'Belarus'], RS: ['Сербия', 'Serbia'],
  BG: ['Болгария', 'Bulgaria'], AM: ['Армения', 'Armenia'], GE: ['Грузия', 'Georgia'],
  IE: ['Ирландия', 'Ireland'], PT: ['Португалия', 'Portugal'], FI: ['Финляндия', 'Finland'],
  NO: ['Норвегия', 'Norway'], CZ: ['Чехия', 'Czechia'], AR: ['Аргентина', 'Argentina'],
  // только для примет (праздники этих стран пока не подключены):
  CN: ['Китай', 'China'], KR: ['Южная Корея', 'South Korea'],
};
// Страны, по которым берём праздники:
module.exports.HOLIDAY_COUNTRIES = 'US GB DE FR IT ES RU PL TR SA IN JP BR MX CA AU GR IL EG SE NL AT CH UA KZ BY RS BG AM GE IE PT FI NO CZ AR'.split(' ');
