import {sources} from "./sources.mjs";
export const books = [
  {title:'Механика', count:50, pdf:'pdf/butikov-v1.pdf', pdfPages:350, printOffset:2, authors:'Е. И. Бутиков, А. С. Кондратьев'},
  {title:'Электродинамика. Оптика', count:37, pdf:'pdf/butikov-v2.pdf', pdfPages:334, printOffset:2, authors:'Е. И. Бутиков, А. С. Кондратьев'},
  {title:'Строение и свойства вещества', count:40, pdf:'pdf/butikov-v3.pdf', pdfPages:335, printOffset:0, authors:'Е. И. Бутиков, А. С. Кондратьев, В. М. Уздин'}
];
export const ranges = list => list.split(' ').flatMap(term => {
  const [first,last=first] = term.split('-').map(Number);
  return Array.from({length:last-first+1}, (_,i)=>first+i);
});
const catalog = [
  ['mechanics','Механика',[
    ['space','Пространство и описание движения',1,'1-5'],
    ['speed','Скорость и одномерное движение',1,'6-10'],
    ['circle','Движение по окружности',1,'8 11'],
    ['trajectory','Траектории',1,'12-13'],
    ['frames','Относительность движения',1,'14 26'],
    ['newton','Законы Ньютона',1,'15-19 25'],
    ['friction','Трение',1,'20-21'],
    ['gravity','Тяготение',1,'22-23 36'],
    ['elasticity','Упругость',1,'24 32'],
    ['momentum','Импульс и столкновения',1,'29 37'],
    ['mass-center','Центр масс',1,'30 37'],
    ['work','Работа и энергия',1,'31-32'],
    ['potential-energy','Потенциальная энергия',1,'32'],
    ['energy','Механическая энергия',1,'33'],
    ['conservation','Законы сохранения',1,'34-37'],
    ['phase-plane','Фазовая плоскость',1,'38'],
    ['equilibrium','Равновесие',1,'39'],
    ['rotation','Вращение',1,'40'],
    ['fluids','Жидкости и газы',1,'48-50']
  ]],
  ['thermal','Молекулярная физика и термодинамика',[
    ['matter','Молекулы, кристаллы и свойства вещества',3,'12-13 31-37'],
    ['thermodynamics','Основы термодинамики',3,'14'],
    ['kinetic-theory','Молекулярно-кинетическая теория',3,'20-24'],
    ['ideal-gas','Идеальный газ',3,'15 21'],
    ['isoprocesses','Изопроцессы',3,'15-16'],
    ['internal-energy','Внутренняя энергия',3,'16 21'],
    ['first-law','Первый закон термодинамики',3,'16-17 19'],
    ['heat-engines','Тепловые машины и второй закон',3,'17-19'],
    ['phase-transitions','Реальные газы и фазовые переходы',3,'25-27']
  ]],
  ['waves','Колебания и волны',[
    ['oscillations','Механические колебания',1,'41-45'],
    ['sound','Механические волны и звук',1,'46-47'],
    ['em-waves','Электромагнитные колебания и волны',2,'25-29']
  ]],
  ['electricity','Электричество и магнетизм',[
    ['electric-field','Заряд и электрическое поле',2,'1-3 5-7'],
    ['potential','Электрический потенциал',2,'4-5'],
    ['capacitors','Конденсаторы',2,'8-9'],
    ['dc','Постоянный ток',2,'10-14'],
    ['magnetic-field','Магнитное поле',2,'15-16 19'],
    ['induction','Электромагнитная индукция',2,'17-19'],
    ['ac','Электромагнитное поле и переменный ток',2,'20-24']
  ]],
  ['optics','Оптика',[
    ['geometrical-optics','Геометрическая оптика и приборы',2,'36-37'],
    ['interference','Интерференция',2,'30 34'],
    ['diffraction','Дифракция',2,'31-33'],
    ['holography','Голография',2,'35'],
    ['polarization','Поляризация',2,'28 36']
  ]],
  ['modern','Современная физика',[
    ['relativity','Специальная теория относительности',3,'1-5'],
    ['quantum','Квантовые явления',3,'6-9'],
    ['atoms','Атомная физика',3,'10-11 28-30'],
    ['nuclear','Ядерная физика и элементарные частицы',3,'38-40']
  ]],
  ['methods','Общие методы',[
    ['units','Единицы и размерности',1,'27-28'],
    ['graphs','Графики',1,'9-10 29 31'],
    ['estimation','Приближения и оценки',1,'3 25 28 34']
  ]]
];
export const paragraphId = (volume,number) => `v${volume}-${number}`;
export const sections = catalog.map(([id,title,items])=>({
  id,title,topics:items.map(([id,title,volume,list])=>({id,title,refs:ranges(list).map(number=>paragraphId(volume,number))}))
}));
export const topics = sections.flatMap(section=>section.topics);
export const paragraphs = books.flatMap((book,index)=>Array.from({length:book.count},(_,i)=>{
  const id=paragraphId(index+1,i+1);
  return {id,volume:index+1,number:i+1,...sources[id]};
}));
