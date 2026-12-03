import {curve,g,R,slider} from './models/experiment.mjs';
import {mechanicsModels} from './models/mechanics.mjs';
import {electricityModels} from './models/electricity.mjs';
import {modernModels} from './models/modern.mjs';

export const models = [
  {id:'force-work', title:'Работа и импульс по графику', topics:['work','graphs','momentum'],
    hint:'Сила меняется линейно. Площадь со знаком под прямой даёт работу или импульс силы. Попробуйте сделать конечную силу отрицательной.',
    choices:['Сила от координаты','Сила от времени'],
    controls:[slider('Начальная сила','Н',-20,20,2),slider('Конечная сила','Н',-20,20,6),slider('Интервал','',1,10,4)],
    run([start,end,length],mode=0){
      const force=t=>start+(end-start)*t;
      const axis=mode?'Время':'Изменяемый параметр: координата';
      const unit=mode?'с':'м';
      const quantity=mode?'Импульс силы':'Работа';
      const resultUnit=mode?'Н·с':'Дж';
      return {frame(t){
        const distance=t*length;
        return {markers:[[distance,force(t)]],
          measurements:[[axis,distance,unit],['Текущая сила',force(t),'Н'],[quantity,distance*(start+force(t))/2,resultUnit]]};
      },x:mode?'Время, с':'Координата, м',y:'Сила, Н',series:[curve('Сила',t=>[t*length,force(t)])],shade:true,
        results:[[mode?'Импульс силы':'Работа',(start+end)*length/2,mode?'Н·с':'Дж']]};
    }},
  {id:'piston', title:'Газ под поршнем', topics:['ideal-gas','isoprocesses','internal-energy','first-law'],
    hint:'Один моль одноатомного идеального газа, процесс квазистатический. Сравните площадь на диаграмме p–V и энергетический баланс.',
    choices:['Изотерма','Изобара','Изохора'],
    controls:[slider('Начальная температура','К',200,600,300,10),slider('Коэффициент изменения','×',0.5,2,1.5,0.05)],
    run([temperature,ratio],mode=0){
      const volume=20;
      const pressure=R*temperature/volume;
      function state(t){
        const factor=1+(ratio-1)*t;
        const [currentVolume,currentPressure]=[[volume*factor,pressure/factor],[volume*factor,pressure],[volume,pressure*factor]][mode];
        const work=[R*temperature*Math.log(factor),R*temperature*(factor-1),0][mode];
        const internal=mode?1.5*R*temperature*(factor-1):0;
        return {point:[currentVolume,currentPressure],balance:[['Работа газа',work,'Дж'],
          ['Изменение внутренней энергии',internal,'Дж'],['Полученная теплота',work+internal,'Дж']]};
      }
      return {x:'Объём, л',y:'Давление, кПа',series:[curve('Процесс',t=>state(t).point)],shade:true,
        frame(t){
          const {point,balance}=state(t);
          const [currentVolume,currentPressure]=point;
          const changing=mode===2?['Изменяемый параметр: давление',currentPressure,'кПа']:
            ['Изменяемый параметр: объём',currentVolume,'л'];
          return {markers:[point],volumes:[volume,currentVolume],measurements:[changing,
            ['Температура',currentPressure*currentVolume/R,'К'],...balance]};
        },results:state(1).balance};
    }},
  {id:'collision',title:'Столкновение двух тел',topics:['momentum','mass-center','conservation','newton'],
    hint:'Одномерное столкновение изолированных тел. Сравните сохранение импульса и потерю кинетической энергии при уменьшении коэффициента восстановления.',
    controls:[slider('Масса первого тела','кг',1,10,2),slider('Масса второго тела','кг',1,10,3),slider('Начальная скорость первого тела','м/с',1,12,5),slider('Коэффициент восстановления','',0,1,1,0.1)],
    run([m1,m2,v,e]){
      const center=m1*v/(m1+m2), v1=center-m2*e*v/(m1+m2), v2=center+m1*e*v/(m1+m2);
      const position1=time=>(time<0?v:v1)*time;
      const position2=time=>time<0?0:v2*time;
      const totalMomentum=m1*v;
      const initialEnergy=m1*v*v/2;
      const finalEnergy=(m1*v1*v1+m2*v2*v2)/2;
      return {frame(t){
        const time=2*t-1;
        return {markers:[[time,position1(time)],[time,position2(time)]],
          measurements:[['Время от удара',time,'с'],['Скорость первого',time<0?v:v1,'м/с'],
            ['Скорость второго',time<0?0:v2,'м/с'],['Полный импульс',totalMomentum,'кг·м/с'],
            ['Кинетическая энергия',time<0?initialEnergy:finalEnergy,'Дж']]};
      },x:'Время от удара, с',y:'Координата, м',series:[curve('Первое тело',t=>[2*t-1,position1(2*t-1)]),curve('Второе тело',t=>[2*t-1,position2(2*t-1)])],
        results:[['Скорость первого',v1,'м/с'],['Скорость второго',v2,'м/с'],['Импульс после удара',m1*v1+m2*v2,'кг·м/с'],['Потеря энергии',0.5*(m1*v*v-m1*v1*v1-m2*v2*v2),'Дж']]};
    }},
  {id:'center',title:'Движение центра масс',topics:['mass-center','momentum'],
    hint:'Два тела движутся вдоль одной оси без внешних сил. Увеличьте массу одного тела и проследите, к какой траектории приблизится центр масс.',
    controls:[slider('Масса первого тела','кг',1,8,2),slider('Масса второго тела','кг',1,8,2),slider('Скорость первого тела','м/с',-5,5,2),slider('Скорость второго тела','м/с',-5,5,-2)],
    run([m1,m2,v1,v2]){
      const velocity=(m1*v1+m2*v2)/(m1+m2);
      const first=time=>-2+time*v1;
      const second=time=>2+time*v2;
      const center=time=>(m1*first(time)+m2*second(time))/(m1+m2);
      return {frame(t){
        const time=3*t;
        return {markers:[first,second,center].map(position=>[time,position(time)]),
          measurements:[['Время',time,'с'],['Первое тело',first(time),'м'],['Второе тело',second(time),'м'],
            ['Центр масс',center(time),'м'],['Скорость центра масс',velocity,'м/с']]};
      },x:'Время, с',y:'Координата, м',series:[curve('Первое тело',t=>[3*t,first(3*t)]),curve('Второе тело',t=>[3*t,second(3*t)]),curve('Центр масс',t=>[3*t,center(3*t)])],
        results:[['Скорость центра масс',velocity,'м/с']]};
    }},
  {id:'fall',title:'Превращение энергии при падении',topics:['energy','work','conservation','gravity','potential-energy'],
    hint:'Задайте высоту и начальную скорость вниз. Сопротивлением воздуха пренебрегаем. Следите за высотой тела и превращением потенциальной энергии в кинетическую.',
    controls:[slider('Масса','кг',1,10,2),slider('Начальная высота','м',1,50,10),slider('Начальная скорость вниз','м/с',0,20,0)],
    run([mass,height,initialSpeed=0]){
      const impactSpeed=Math.sqrt(initialSpeed**2+2*g*height);
      const duration=2*height/(impactSpeed+initialSpeed);
      const energy=mass*impactSpeed**2/2;
      const altitude=time=>Math.max(0,height-initialSpeed*time-g*time*time/2);
      const potential=time=>mass*g*altitude(time);
      const kinetic=time=>mass*(initialSpeed+g*time)**2/2;
      return {x:'Время, с',y:'Энергия, Дж',series:[curve('Потенциальная',t=>[duration*t,potential(duration*t)]),
        curve('Кинетическая',t=>[duration*t,kinetic(duration*t)]),curve('Сумма',t=>[duration*t,energy])],
        frame(t){
          const time=duration*t;
          const currentHeight=t===1?0:altitude(time);
          return {markers:[[time,mass*g*currentHeight],[time,kinetic(time)],[time,energy]],altitude:currentHeight/height,
            measurements:[['Время',time,'с'],['Высота',currentHeight,'м'],['Скорость вниз',initialSpeed+g*time,'м/с'],
              ['Потенциальная энергия',mass*g*currentHeight,'Дж'],['Кинетическая энергия',kinetic(time),'Дж'],['Полная энергия',energy,'Дж']]};
        },results:[['Полная энергия',energy,'Дж'],['Скорость перед ударом',impactSpeed,'м/с']]};
    }},
  {id:'newton-law',title:'Второй закон Ньютона',topics:['newton','speed'],
    hint:'Постоянная результирующая сила вдоль прямой, начальная скорость равна нулю. Удвойте силу, затем удвойте массу и сравните графики.',
    controls:[slider('Результирующая сила','Н',-20,20,10),slider('Масса','кг',1,10,2)],
    run([force,mass]){
      const a=force/mass;
      return {frame(t){
        const time=5*t;
        return {markers:[[time,a*time]],measurements:[['Время',time,'с'],['Скорость',a*time,'м/с'],
          ['Ускорение',a,'м/с²'],['Путь',Math.abs(a*time*time/2),'м']]};
      },x:'Время, с',y:'Скорость, м/с',series:[curve('Скорость',t=>[5*t,5*t*a])],results:[['Ускорение',a,'м/с²'],['Путь за 5 с',Math.abs(12.5*a),'м']]};
    }},
  {id:'trip',title:'Поездка с остановкой',topics:['speed','graphs'],
    hint:'На участках скорость постоянна, разгон и торможение считаем мгновенными. Сверьте среднюю путевую скорость с полным временем, включая остановку.',
    controls:[slider('Скорость первого участка','м/с',1,20,10),slider('Скорость второго участка','м/с',1,20,5),slider('Остановка','с',0,20,5)],
    run([v1,v2,stop]){
      const path=10*(v1+v2);
      return {frame(t){
        const time=(20+stop)*t;
        const distance=v1*Math.min(time,10)+v2*Math.max(0,time-10-stop);
        const speed=time<10?v1:time<10+stop?0:v2;
        return {markers:[[time,distance]],measurements:[['Время',time,'с'],['Пройденный путь',distance,'м'],
          ['Скорость',speed,'м/с'],['Средняя скорость',time?distance/time:0,'м/с']]};
      },x:'Время, с',y:'Путь, м',series:[{label:'Путь',points:[[0,0],[10,10*v1],[10+stop,10*v1],[20+stop,path]]}],results:[['Полный путь',path,'м'],['Средняя скорость',path/(20+stop),'м/с']]};
    }},
  {id:'motion-graphs',title:'Графики движения',topics:['speed','graphs'],
    hint:'Движение одномерное, ускорение постоянно. Выберите ускорение другого знака и найдите момент разворота по нулю скорости.',
    choices:['Координата','Скорость','Ускорение'],
    controls:[slider('Начальная скорость','м/с',-10,10,4),slider('Ускорение','м/с²',-5,5,-2)],
    run([velocity,a],mode=0){
      const position=time=>velocity*time+a*time*time/2;
      const speed=time=>velocity+a*time;
      const coordinate=time=>[position(time),speed(time),a][mode];
      return {frame(t){
        const time=5*t;
        return {markers:[[time,coordinate(time)]],measurements:[['Время',time,'с'],['Координата',position(time),'м'],
          ['Скорость',speed(time),'м/с'],['Ускорение',a,'м/с²']]};
      },x:'Время, с',y:['Координата, м','Скорость, м/с','Ускорение, м/с²'][mode],
        series:[curve('Движение',t=>[5*t,coordinate(5*t)])],
        results:[['Координата через 5 с',velocity*5+12.5*a,'м'],['Скорость через 5 с',velocity+5*a,'м/с']]};
    }},
  {id:'circular-motion',title:'Движение по окружности',topics:['circle'],
    hint:'Скорость по модулю постоянна. Задайте длительность опыта и следите за точкой. Центростремительное ускорение направлено к центру.',
    controls:[slider('Радиус','м',1,10,4),slider('Угловая скорость','рад/с',0.5,5,2,0.5),slider('Длительность опыта','с',1,8,4,0.5)],
    run([radius,omega,time]){
      return {x:'x, м',y:'y, м',equal:true,series:[curve('Орбита',t=>[radius*Math.cos(t*2*Math.PI),radius*Math.sin(t*2*Math.PI)])],
        frame(t){
          const elapsed=time*t;
          const angle=omega*elapsed;
          return {markers:[[radius*Math.cos(angle),radius*Math.sin(angle)]],measurements:[['Время',elapsed,'с'],
            ['Угол поворота',angle,'рад'],['Линейная скорость',radius*omega,'м/с'],['Центростремительное ускорение',radius*omega*omega,'м/с²']]};
        },
        results:[['Линейная скорость',radius*omega,'м/с'],['Ускорение',radius*omega*omega,'м/с²']]};
    }},
  {id:'projectile',title:'Бросок под углом',topics:['trajectory'],
    hint:'Старт и приземление на одной высоте, сопротивление воздуха отсутствует. Сравните дальность для углов 30° и 60°.',
    controls:[slider('Начальная скорость','м/с',2,35,20),slider('Угол','°',5,85,45)],
    run([velocity,degrees]){
      const angle=degrees*Math.PI/180;
      const vertical=velocity*Math.sin(angle), horizontal=velocity*Math.cos(angle), duration=2*vertical/g;
      const point=time=>[horizontal*time,Math.max(0,vertical*time-g*time*time/2)];
      return {x:'x, м',y:'Высота, м',series:[curve('Траектория',t=>point(duration*t))],
        frame(t){
          const time=duration*t;
          const position=point(time);
          return {markers:[position],measurements:[['Время',time,'с'],['Расстояние по горизонтали',position[0],'м'],
            ['Высота',position[1],'м'],['Вертикальная скорость',vertical-g*time,'м/с']]};
        },
        results:[['Дальность',horizontal*duration,'м'],['Максимальная высота',vertical**2/(2*g),'м'],['Время полёта',duration,'с']]};
    }},
  {id:'train',title:'Человек в вагоне',topics:['frames','space','speed'],
    hint:'Вагон и человек движутся прямолинейно с постоянными скоростями. Задайте скорости противоположных знаков и сравните две системы отсчёта.',
    controls:[slider('Скорость вагона','м/с',0,20,8),slider('Скорость человека относительно вагона','м/с',-5,5,-2)],
    run([train,person]){
      return {frame(t){
        const time=5*t;
        const relative=time*person;
        const ground=time*(train+person);
        return {markers:[[time,relative],[time,ground]],measurements:[['Время',time,'с'],
          ['Координата относительно вагона',relative,'м'],['Координата относительно земли',ground,'м'],
          ['Скорость относительно земли',train+person,'м/с']]};
      },x:'Время, с',y:'Координата, м',series:[curve('Относительно вагона',t=>[5*t,5*t*person]),curve('Относительно земли',t=>[5*t,5*t*(train+person)])],
        results:[['Скорость относительно земли',train+person,'м/с']]};
    }},
  ...mechanicsModels,
  ...electricityModels,
  ...modernModels
];
