import {experiment,R,slider} from './experiment.mjs';

export const modernModels = [
  {id:'spacetime-events',title:'Диаграмма событий',topics:['relativity'],
    hint:'Точка движется по мировой линии в инерциальной системе, другая показывает свет. Время на графике умножено на скорость света. Сравните наклоны линий и собственное время путешественника.',
    controls:[slider('Скорость тела','доля c',0.1,0.95,0.6,0.05),slider('Конечное время наблюдателя','с',2,10,5)],
    run([beta,duration]){
      return experiment('Расстояние, световая с','ct, световая с',['Тело','Свет'],progress=>{
        const time=duration*progress;
        return {markers:[[beta*time,time],[time,time]],measurements:[['Время наблюдателя',time,'с'],
          ['Собственное время тела',time*Math.sqrt(1-beta**2),'с'],['Расстояние до тела',beta*time,'световая с']]};
      },{equal:true});
    }},
  {id:'photoelectric-effect',title:'Фотоэффект',topics:['quantum'],
    hint:'Частота света плавно растёт. Для выхода электрона энергия фотона должна достичь работы выхода. Ниже порога фотоэлектронов нет.',
    controls:[slider('Работа выхода','эВ',1.5,5,2.5,0.1),slider('Конечная частота','ТГц',750,1800,1400,25)],
    run([work,maximum]){
      const planck=0.004135667696;
      return experiment('Частота, ТГц','Энергия, эВ',['Энергия фотона','Макс. энергия электрона','Работа выхода'],progress=>{
        const frequency=200+(maximum-200)*progress;
        const photon=planck*frequency;
        const electron=Math.max(0,photon-work);
        return {markers:[[frequency,photon],[frequency,electron],[frequency,work]],measurements:[
          ['Изменяемый параметр: частота',frequency,'ТГц'],['Энергия фотона',photon,'эВ'],
          [photon<work?'Фотоэлектроны отсутствуют; энергия на графике':'Макс. энергия электрона',electron,'эВ'],
          ['Пороговая частота',work/planck,'ТГц']]};
      });
    }},
  {id:'carnot-engine',title:'Тепловая машина Карно',topics:['heat-engines'],
    hint:'Плавно повышайте температуру нагревателя при постоянной температуре холодильника. Показан наибольший возможный КПД обратимой машины.',
    controls:[slider('Температура холодильника','К',200,400,300,10),slider('Конечная температура нагревателя','К',500,1000,750,25),slider('Подведённая теплота','Дж',100,1000,500,50)],
    run([cold,maximum,heat]){
      return experiment('Температура нагревателя, К','КПД, %',['КПД Карно'],progress=>{
        const hot=cold+(maximum-cold)*progress;
        const efficiency=1-cold/hot;
        return {markers:[[hot,100*efficiency]],measurements:[['Изменяемый параметр: температура нагревателя',hot,'К'],
          ['КПД',100*efficiency,'%'],['Работа за цикл',heat*efficiency,'Дж'],['Теплота холодильнику',heat*(1-efficiency),'Дж']]};
      });
    }},
  {id:'maxwell-speeds',title:'Распределение скоростей молекул',topics:['kinetic-theory','ideal-gas'],
    hint:'Датчик движется по шкале скоростей, а график показывает плотность вероятности в газе. Сравните пик для холодного и тёплого газа.',
    controls:[slider('Температура газа','К',200,1000,300,25),slider('Молярная масса','г/моль',4,44,28)],
    run([temperature,molarMass]){
      const mostLikely=Math.sqrt(2*R*temperature/(molarMass/1000))/1000;
      return experiment('Скорость, км/с','Плотность вероятности, с/км',['Распределение Максвелла'],progress=>{
        const velocity=3.5*mostLikely*progress;
        const relative=velocity/mostLikely;
        const density=4/Math.sqrt(Math.PI)*relative**2*Math.exp(-(relative**2))/mostLikely;
        return {markers:[[velocity,density]],measurements:[['Изменяемый параметр: скорость',velocity,'км/с'],
          ['Плотность вероятности',density,'с/км'],['Наиболее вероятная скорость',mostLikely,'км/с']]};
      });
    }},
  {id:'radioactive-decay',title:'Радиоактивный распад',topics:['nuclear'],
    hint:'График показывает ожидаемое число нераспавшихся ядер. За каждый период полураспада оно уменьшается вдвое. У отдельных ядер моменты распада случайны.',
    controls:[slider('Начальное число ядер','',100,1000,800,50),slider('Период полураспада','с',1,10,3)],
    run([initial,halfLife]){
      return experiment('Время, с','Число ядер',['Ожидаемое число ядер'],progress=>{
        const time=4*halfLife*progress;
        const remaining=initial*2**(-time/halfLife);
        return {markers:[[time,remaining]],measurements:[['Время',time,'с'],['Ожидаемое число ядер',remaining,''],
          ['Осталось от исходного числа',100*remaining/initial,'%']]};
      });
    }}
];
