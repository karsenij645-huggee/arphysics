const g = 9.81;
const R = 8.314;
const slider = (label,unit,min,max,value,step=1) => ({label,unit,min,max,value,step});
const curve = (label,fn) => ({label, points:Array.from({length:61},(_,i)=>fn(i/60))});
export const models = [
  {id:'force-work', title:'Работа и импульс по графику', topics:['work','graphs','momentum'],
    hint:'Сила меняется линейно. Площадь со знаком под прямой даёт работу или импульс силы. Попробуйте сделать конечную силу отрицательной.',
    choices:['Сила от координаты','Сила от времени'],
    controls:[slider('Начальная сила','Н',-20,20,2),slider('Конечная сила','Н',-20,20,6),slider('Интервал','',1,10,4)],
    run([start,end,length],mode=0){
      return {x:mode?'Время, с':'Координата, м',y:'Сила, Н',series:[curve('Сила',t=>[t*length,start+(end-start)*t])],shade:true,
        results:[[mode?'Импульс силы':'Работа',(start+end)*length/2,mode?'Н·с':'Дж']]};
    }},
  {id:'piston', title:'Газ под поршнем', topics:['ideal-gas','isoprocesses','internal-energy','first-law'],
    hint:'Один моль одноатомного идеального газа, процесс квазистатический. Сравните площадь на диаграмме p–V и энергетический баланс.',
    choices:['Изотерма','Изобара','Изохора'],
    controls:[slider('Начальная температура','К',200,600,300,10),slider('Коэффициент изменения','×',0.5,2,1.5,0.05)],
    run([temperature,ratio],mode=0){
      const volume=20;
      const pressure=R*temperature/volume;
      const work=[R*temperature*Math.log(ratio),R*temperature*(ratio-1),0][mode];
      const internal=mode?1.5*R*temperature*(ratio-1):0;
      return {x:'Объём, л',y:'Давление, кПа',series:[curve('Процесс',t=>{
        const factor=1+(ratio-1)*t;
        return [[volume*factor,pressure/factor],[volume*factor,pressure],[volume,pressure*factor]][mode];
      })],shade:true, piston:{before:volume,after:mode===2?volume:volume*ratio},
        results:[['Работа газа',work,'Дж'],['Изменение внутренней энергии',internal,'Дж'],['Полученная теплота',work+internal,'Дж']]};
    }},
  {id:'collision',title:'Столкновение двух тел',topics:['momentum','mass-center','conservation','newton'],
    hint:'Одномерное столкновение изолированных тел. Сравните сохранение импульса и потерю кинетической энергии при уменьшении коэффициента восстановления.',
    controls:[slider('Масса первого тела','кг',1,10,2),slider('Масса второго тела','кг',1,10,3),slider('Начальная скорость первого тела','м/с',1,12,5),slider('Коэффициент восстановления','',0,1,1,0.1)],
    run([m1,m2,v,e]){
      const center=m1*v/(m1+m2), v1=center-m2*e*v/(m1+m2), v2=center+m1*e*v/(m1+m2);
      return {x:'Время от удара, с',y:'Координата, м',series:[curve('Первое тело',t=>[2*t-1,(t<0.5?v:v1)*(2*t-1)]),curve('Второе тело',t=>[2*t-1,t<0.5?0:v2*(2*t-1)])],
        results:[['Скорость первого',v1,'м/с'],['Скорость второго',v2,'м/с'],['Импульс после удара',m1*v1+m2*v2,'кг·м/с'],['Потеря энергии',0.5*(m1*v*v-m1*v1*v1-m2*v2*v2),'Дж']]};
    }},
  {id:'center',title:'Движение центра масс',topics:['mass-center','momentum'],
    hint:'Два тела движутся вдоль одной оси без внешних сил. Увеличьте массу одного тела и проследите, к какой траектории приблизится центр масс.',
    controls:[slider('Масса первого тела','кг',1,8,2),slider('Масса второго тела','кг',1,8,2),slider('Скорость первого тела','м/с',-5,5,2),slider('Скорость второго тела','м/с',-5,5,-2)],
    run([m1,m2,v1,v2]){
      const velocity=(m1*v1+m2*v2)/(m1+m2);
      return {x:'Время, с',y:'Координата, м',series:[curve('Первое тело',t=>[3*t,-2+3*t*v1]),curve('Второе тело',t=>[3*t,2+3*t*v2]),curve('Центр масс',t=>[3*t,2*(m2-m1)/(m1+m2)+3*t*velocity])],
        results:[['Скорость центра масс',velocity,'м/с']]};
    }},
  {id:'gravitational-energy',title:'Потенциальная энергия при подъёме и падении',topics:['work','potential-energy'],
    hint:'Поле тяжести однородно. Высоту отсчитываем от земли. Изменяйте массу и высоту тела, чтобы увидеть, как меняется энергия. Если сдвинуть уровень нуля, прямая сместится, а работа силы тяжести между землёй и выбранной высотой останется той же.',
    controls:[slider('Масса','кг',1,10,2),slider('Высота тела','м',0,20,5),slider('Высота уровня нуля','м',0,10,0)],
    run([mass,height,zero]){
      const energy=h=>mass*g*(h-zero);
      const work=mass*g*height;
      return {x:'Высота над землёй, м',y:'Потенциальная энергия, Дж',yBounds:[-1000,2000],
        series:[{label:'Потенциальная энергия',points:[[0,energy(0)],[20,energy(20)]]},
          {label:'Выбранная высота',points:[[height,energy(height)]]}],
        results:[['Потенциальная энергия',energy(height),'Дж'],['Работа тяжести при подъёме',-work,'Дж'],['Работа тяжести при падении',work,'Дж']]};
    }},
  {id:'fall',title:'Превращение энергии при падении',topics:['energy','work','conservation','gravity','potential-energy'],
    hint:'Тело отпущено из покоя, сопротивление воздуха отсутствует, нуль потенциальной энергии на земле. Сумма двух энергий постоянна.',
    controls:[slider('Масса','кг',1,10,2),slider('Начальная высота','м',1,50,10)],
    run([mass,height]){
      const energy=mass*g*height, duration=Math.sqrt(2*height/g);
      return {x:'Время, с',y:'Энергия, Дж',series:[curve('Потенциальная',t=>[duration*t,energy*(1-t*t)]),curve('Кинетическая',t=>[duration*t,energy*t*t]),curve('Сумма',t=>[duration*t,energy])],
        results:[['Полная энергия',energy,'Дж'],['Скорость перед ударом',g*duration,'м/с']]};
    }},
  {id:'newton-law',title:'Второй закон Ньютона',topics:['newton','speed'],
    hint:'Постоянная результирующая сила вдоль прямой, начальная скорость равна нулю. Удвойте силу, затем удвойте массу и сравните графики.',
    controls:[slider('Результирующая сила','Н',-20,20,10),slider('Масса','кг',1,10,2)],
    run([force,mass]){
      const a=force/mass;
      return {x:'Время, с',y:'Скорость, м/с',series:[curve('Скорость',t=>[5*t,5*t*a])],results:[['Ускорение',a,'м/с²'],['Путь за 5 с',Math.abs(12.5*a),'м']]};
    }},
  {id:'trip',title:'Поездка с остановкой',topics:['speed','graphs'],
    hint:'На участках скорость постоянна, разгон и торможение считаем мгновенными. Сверьте среднюю путевую скорость с полным временем, включая остановку.',
    controls:[slider('Скорость первого участка','м/с',1,20,10),slider('Скорость второго участка','м/с',1,20,5),slider('Остановка','с',0,20,5)],
    run([v1,v2,stop]){
      const path=10*(v1+v2);
      return {x:'Время, с',y:'Путь, м',series:[{label:'Путь',points:[[0,0],[10,10*v1],[10+stop,10*v1],[20+stop,path]]}],results:[['Полный путь',path,'м'],['Средняя скорость',path/(20+stop),'м/с']]};
    }},
  {id:'motion-graphs',title:'Графики движения',topics:['speed','graphs'],
    hint:'Движение одномерное, ускорение постоянно. Выберите ускорение другого знака и найдите момент разворота по нулю скорости.',
    choices:['Координата','Скорость','Ускорение'],
    controls:[slider('Начальная скорость','м/с',-10,10,4),slider('Ускорение','м/с²',-5,5,-2)],
    run([velocity,a],mode=0){
      return {x:'Время, с',y:['Координата, м','Скорость, м/с','Ускорение, м/с²'][mode],
        series:[curve('Движение',t=>[5*t,[velocity*5*t+12.5*a*t*t,velocity+5*a*t,a][mode]])],
        results:[['Координата через 5 с',velocity*5+12.5*a,'м'],['Скорость через 5 с',velocity+5*a,'м/с']]};
    }},
  {id:'circular-motion',title:'Движение по окружности',topics:['circle'],
    hint:'Скорость по модулю постоянна. Двигайте время и следите за точкой. Центростремительное ускорение направлено к центру.',
    controls:[slider('Радиус','м',1,10,4),slider('Угловая скорость','рад/с',0.5,5,2,0.5),slider('Время','с',0,8,1,0.05)],
    run([radius,omega,time]){
      return {x:'x, м',y:'y, м',equal:true,series:[curve('Орбита',t=>[radius*Math.cos(t*2*Math.PI),radius*Math.sin(t*2*Math.PI)]),{label:'Тело',points:[[radius*Math.cos(omega*time),radius*Math.sin(omega*time)]]}],
        results:[['Линейная скорость',radius*omega,'м/с'],['Ускорение',radius*omega*omega,'м/с²']]};
    }},
  {id:'projectile',title:'Бросок под углом',topics:['trajectory'],
    hint:'Старт и приземление на одной высоте, сопротивление воздуха отсутствует. Сравните дальность для углов 30° и 60°.',
    controls:[slider('Начальная скорость','м/с',2,35,20),slider('Угол','°',5,85,45)],
    run([velocity,degrees]){
      const angle=degrees*Math.PI/180;
      const vertical=velocity*Math.sin(angle), horizontal=velocity*Math.cos(angle), duration=2*vertical/g;
      return {x:'x, м',y:'Высота, м',series:[curve('Траектория',t=>[horizontal*duration*t,vertical*duration*t-g*(duration*t)**2/2])],
        results:[['Дальность',horizontal*duration,'м'],['Максимальная высота',vertical**2/(2*g),'м'],['Время полёта',duration,'с']]};
    }},
  {id:'train',title:'Человек в вагоне',topics:['frames','space','speed'],
    hint:'Вагон и человек движутся прямолинейно с постоянными скоростями. Задайте скорости противоположных знаков и сравните две системы отсчёта.',
    controls:[slider('Скорость вагона','м/с',0,20,8),slider('Скорость человека относительно вагона','м/с',-5,5,-2)],
    run([train,person]){
      return {x:'Время, с',y:'Координата, м',series:[curve('Относительно вагона',t=>[5*t,5*t*person]),curve('Относительно земли',t=>[5*t,5*t*(train+person)])],
        results:[['Скорость относительно земли',train+person,'м/с']]};
    }}
];
