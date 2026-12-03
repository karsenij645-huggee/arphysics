import {experiment,slider} from './experiment.mjs';

export const electricityModels = [
  {id:'two-charges',title:'Поле и потенциал двух зарядов',topics:['electric-field','potential'],
    hint:'Датчик движется по перпендикулярной биссектрисе. Для равных разноимённых зарядов потенциалы там компенсируются, а напряжённость остаётся ненулевой.',
    choices:['Напряжённость поля','Потенциал'],
    controls:[slider('Модуль каждого заряда','нКл',1,20,5),slider('Расстояние между зарядами','см',10,60,30),slider('Знак второго заряда','',-1,1,-1,2)],
    run([charge,separation,sign],mode=0){
      const half=separation/200;
      const kq=8.98755*charge;
      return experiment('Расстояние от середины, см',mode?'Потенциал, В':'Напряжённость, В/м',[mode?'Потенциал':'Модуль поля'],progress=>{
        const height=progress*0.8;
        const radius=Math.hypot(half,height);
        const potential=kq*(1+sign)/radius;
        const field=kq*Math.hypot(half*(1-sign),height*(1+sign))/radius**3;
        return {markers:[[100*height,mode?potential:field]],measurements:[['Изменяемый параметр: расстояние датчика',100*height,'см'],
          ['Потенциал',potential,'В'],['Модуль поля',field,'В/м']]};
      });
    }},
  {id:'parallel-plate-capacitor',title:'Плоский конденсатор',topics:['capacitors'],
    hint:'Раздвигайте пластины. Конденсатор остаётся подключённым к источнику. Краевыми эффектами пренебрегаем, между пластинами вакуум.',
    controls:[slider('Площадь пластин','см²',50,250,100,10),slider('Напряжение','В',5,50,20),slider('Конечный зазор','мм',2,8,4,0.5)],
    run([area,voltage,limit]){
      return experiment('Зазор, мм','Ёмкость, пФ',['Ёмкость'],progress=>{
        const gap=0.5+(limit-0.5)*progress;
        const capacity=0.8854188*area/gap;
        return {markers:[[gap,capacity]],measurements:[['Изменяемый параметр: зазор',gap,'мм'],['Ёмкость',capacity,'пФ'],
          ['Заряд пластины',capacity*voltage/1000,'нКл'],['Напряжённость',voltage/gap,'кВ/м']]};
      });
    }},
  {id:'resistor-circuit',title:'Цепь с резисторами',topics:['dc'],
    hint:'Плавно повышайте напряжение идеального источника. Сравните наклон графика при последовательном и параллельном соединении двух резисторов.',
    choices:['Последовательно','Параллельно'],
    controls:[slider('Первое сопротивление','Ом',10,100,30,5),slider('Второе сопротивление','Ом',10,100,60,5),slider('Конечное напряжение','В',2,24,12)],
    run([first,second,maximum],mode=0){
      const resistance=mode?first*second/(first+second):first+second;
      return experiment('Напряжение, В','Общий ток, мА',['Ток источника'],progress=>{
        const voltage=maximum*progress;
        const current=voltage/resistance;
        return {markers:[[voltage,1000*current]],measurements:[['Изменяемый параметр: напряжение',voltage,'В'],
          ['Общий ток',1000*current,'мА'],['Общее сопротивление',resistance,'Ом'],['Мощность',voltage*current,'Вт']]};
      });
    }},
  {id:'magnetic-charge',title:'Заряд в магнитном поле',topics:['magnetic-field'],
    hint:'Электрон или позитрон входит перпендикулярно однородному полю. Магнитная сила меняет направление скорости. Сравните радиус при разных магнитных полях.',
    choices:['Электрон','Позитрон'],
    controls:[slider('Скорость','млн м/с',1,10,4,0.5),slider('Индукция','мТл',1,8,3,0.5)],
    run([velocity,field],mode=0){
      const omega=1.75882e8*field;
      const radius=1e9*velocity/omega;
      return experiment('x, мм','y, мм',['Частица'],progress=>{
        const angle=(mode?1:-1)*2*Math.PI*progress;
        return {markers:[[radius*Math.cos(angle),radius*Math.sin(angle)]],measurements:[
          ['Время',2*Math.PI*progress/omega*1e9,'нс'],['Радиус',radius,'мм'],['Модуль скорости',velocity,'млн м/с']]};
      },{equal:true});
    }},
  {id:'magnet-coil',title:'Магнит и катушка',topics:['induction'],
    hint:'Магнит проходит через катушку с постоянной скоростью. В этой модели поток имеет гладкий максимум в центре. ЭДС равна минус скорости изменения потока, умноженной на число витков.',
    choices:['ЭДС','Магнитный поток через виток'],
    controls:[slider('Скорость магнита','см/с',5,60,20,5),slider('Число витков','',20,200,100,10),slider('Максимальный поток','мВб',0.1,1,0.4,0.05)],
    run([speed,turns,peak],mode=0){
      return experiment('Время от центра, с',mode?'Поток, мВб':'ЭДС, мВ',[mode?'Поток':'ЭДС'],progress=>{
        const position=20*(2*progress-1);
        const time=position/speed;
        const flux=peak*Math.exp(-((position/8)**2));
        const emf=turns*flux*2*position*speed/64;
        return {markers:[[time,mode?flux:emf]],measurements:[['Время от центра',time,'с'],['Положение магнита',position,'см'],
          ['Поток через виток',flux,'мВб'],['ЭДС',emf,'мВ']]};
      });
    }},
  {id:'lc-circuit',title:'Контур LC',topics:['em-waves'],
    hint:'Заряженный конденсатор разряжается через катушку без сопротивления. Сравните электрическую и магнитную энергию: их сумма постоянна.',
    controls:[slider('Индуктивность','мГн',1,20,5),slider('Ёмкость','мкФ',1,20,10),slider('Начальное напряжение','В',2,24,12)],
    run([inductance,capacitance,voltage]){
      const period=2*Math.PI*Math.sqrt(inductance*capacitance*1e-9);
      const energy=capacitance*voltage**2/2;
      return experiment('Время, мс','Энергия, мкДж',['Электрическая','Магнитная','Полная'],progress=>{
        const cycles=3*progress;
        const time=cycles*period*1000;
        const electric=energy*Math.cos(2*Math.PI*cycles)**2;
        const magnetic=energy-electric;
        return {markers:[[time,electric],[time,magnetic],[time,energy]],measurements:[['Время',time,'мс'],
          ['Электрическая энергия',electric,'мкДж'],['Магнитная энергия',magnetic,'мкДж'],['Период',period*1000,'мс']]};
      });
    }},
  {id:'young',title:'Опыт Юнга',topics:['interference'],
    hint:'Датчик пересекает экран в опыте с двумя одинаковыми узкими щелями. При малых углах расстояние между светлыми полосами равно λL/d.',
    controls:[slider('Длина волны','нм',400,700,550,10),slider('Расстояние до экрана','м',0.5,2,1,0.1),slider('Расстояние между щелями','мм',0.2,0.8,0.4,0.05)],
    run([wavelength,distance,spacing]){
      const fringe=wavelength*distance/spacing/1000;
      return experiment('Координата на экране, мм','Относительная интенсивность',['Свет от двух щелей'],progress=>{
        const position=10*(2*progress-1);
        const intensity=Math.cos(Math.PI*position/fringe)**2;
        return {markers:[[position,intensity]],measurements:[['Изменяемый параметр: координата датчика',position,'мм'],
          ['Относительная интенсивность',intensity,''],['Шаг полос',fringe,'мм']]};
      },{samples:480});
    }},
  {id:'single-slit',title:'Дифракция на щели',topics:['diffraction'],
    hint:'Датчик движется поперёк светового пятна. Используется дальняя зона и малые углы. С уменьшением ширины щели центральный максимум расширяется.',
    controls:[slider('Длина волны','нм',400,700,550,10),slider('Ширина щели','мм',0.1,0.6,0.2,0.05),slider('Расстояние до экрана','м',0.5,2,1,0.1)],
    run([wavelength,width,distance]){
      const firstZero=wavelength*distance/width/1000;
      return experiment('Координата на экране, мм','Относительная интенсивность',['Свет от щели'],progress=>{
        const position=10*(2*progress-1);
        const phase=Math.PI*position/firstZero;
        const intensity=phase===0?1:(Math.sin(phase)/phase)**2;
        return {markers:[[position,intensity]],measurements:[['Изменяемый параметр: координата датчика',position,'мм'],
          ['Относительная интенсивность',intensity,''],['Ширина центрального максимума',2*firstZero,'мм']]};
      },{samples:480});
    }},
  {id:'optical-bench',title:'Оптическая скамья',topics:['geometrical-optics'],
    hint:'Проследите за лучом слева направо. В режиме преломления луч переходит из воздуха в прозрачную среду. В режиме линзы горизонтальный луч проходит через фокус после тонкой собирающей линзы.',
    choices:['Преломление на границе','Тонкая собирающая линза'],
    controls:[slider('Угол падения','°',10,70,35,5),slider('Показатель преломления','',1.1,1.8,1.5,0.05),slider('Фокусное расстояние','см',10,20,15),slider('Расстояние до предмета','см',30,60,45)],
    run([angle,index,focal,object],mode=0){
      const radians=angle*Math.PI/180;
      const refracted=Math.asin(Math.sin(radians)/index);
      const image=focal*object/(object-focal);
      const left=mode?object:25;
      const right=mode?image:25;
      return experiment('Координата по горизонтали, см','Высота луча, см',['Луч'],progress=>{
        const x=progress<0.5?left*(2*progress-1):right*(2*progress-1);
        const y=mode?(x<0?5:5*(1-x/focal)):x*Math.tan(x<0?radians:refracted);
        return {markers:[[x,y]],measurements:[['Изменяемый параметр: положение вдоль оси',x,'см'],
          mode?['Расстояние до изображения',image,'см']:['Угол преломления',refracted*180/Math.PI,'°']]};
      },{equal:true});
    }}
];
