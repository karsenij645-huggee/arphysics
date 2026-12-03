import {experiment,g,slider} from './experiment.mjs';

function oscillator(labels,duration,positions){
  return experiment('Время, с','Смещение, м',labels,progress=>{
    const t=duration*progress;
    const displacement=positions(t);
    return {markers:displacement.map(value=>[t,value]),measurements:[
      ['Время',t,'с'],...displacement.map((value,i)=>[labels[i],value,'м'])
    ]};
  });
}

export const mechanicsModels = [
  {id:'friction-block',title:'Брусок с трением',topics:['friction','newton'],
    hint:'Плавно увеличивайте горизонтальную силу. До порога трения покоя ускорение равно нулю. После срыва коэффициент трения скольжения составляет 80% от коэффициента трения покоя.',
    controls:[slider('Масса','кг',1,5,2),slider('Коэффициент трения покоя','',0.1,0.8,0.4,0.05),slider('Конечная сила','Н',10,60,30)],
    run([mass,coefficient,maximum]){
      const threshold=coefficient*mass*g;
      return experiment('Приложенная сила, Н','Сила, Н',['Приложенная сила','Трение'],progress=>{
        const force=maximum*progress;
        const friction=force<=threshold?force:0.8*threshold;
        return {markers:[[force,force],[force,friction]],measurements:[['Изменяемый параметр: сила',force,'Н'],
          ['Порог срыва',threshold,'Н'],['Трение',friction,'Н'],['Ускорение',(force-friction)/mass,'м/с²']]};
      },{samples:240});
    }},
  {id:'orbits',title:'Орбиты',topics:['gravity','conservation'],
    hint:'Спутник движется по эллипсу с центральным телом в фокусе. За равные промежутки времени он заметает равные площади. Сравните скорость вблизи и вдали от центра.',
    controls:[slider('Большая полуось','тыс. км',10,40,20),slider('Эксцентриситет','',0,0.7,0.4,0.05)],
    run([axis,eccentricity]){
      const mu=398600;
      const period=2*Math.PI*Math.sqrt((axis*1000)**3/mu);
      return experiment('x, тыс. км','y, тыс. км',['Спутник','Центральное тело'],progress=>{
        const mean=2*Math.PI*progress;
        let anomaly=mean;
        for(let i=0;i<12;i++) anomaly-=(anomaly-eccentricity*Math.sin(anomaly)-mean)/(1-eccentricity*Math.cos(anomaly));
        const x=axis*(Math.cos(anomaly)-eccentricity);
        const y=axis*Math.sqrt(1-eccentricity**2)*Math.sin(anomaly);
        const radius=Math.hypot(x,y);
        return {markers:[[x,y],[0,0]],measurements:[['Время',progress*period/3600,'ч'],
          ['Расстояние до центра',radius,'тыс. км'],['Скорость',Math.sqrt(mu*(2/(radius*1000)-1/(axis*1000))),'км/с']]};
      },{equal:true});
    }},
  {id:'spring-extension',title:'Растяжение пружины',topics:['elasticity'],
    hint:'Нагрузка растёт плавно. В пределах закона Гука сила упругости пропорциональна удлинению, а запасённая энергия растёт как его квадрат.',
    controls:[slider('Жёсткость','Н/м',20,200,100,10),slider('Конечное удлинение','см',2,20,10)],
    run([stiffness,maximum]){
      return experiment('Удлинение, см','Сила, Н',['Сила упругости'],progress=>{
        const extension=maximum*progress;
        const force=stiffness*extension/100;
        return {markers:[[extension,force]],measurements:[['Изменяемый параметр: удлинение',extension,'см'],
          ['Модуль силы упругости',force,'Н'],['Энергия пружины',force*extension/200,'Дж']]};
      });
    }},
  {id:'gravitational-energy',title:'Выбор нуля потенциальной энергии',topics:['work','potential-energy','energy'],
    hint:'Поднимайте тело и сравнивайте две шкалы энергии. Выбор нуля сдвигает весь график, а работа силы тяжести между двумя высотами остаётся прежней.',
    controls:[slider('Масса','кг',1,10,2),slider('Конечная высота','м',1,20,5),slider('Высота второго нуля','м',0,10,3)],
    run([mass,maximum,zero]){
      return experiment('Высота над землёй, м','Потенциальная энергия, Дж',['Нуль на земле','Нуль на выбранной высоте'],progress=>{
        const height=maximum*progress;
        const ground=mass*g*height;
        const relative=mass*g*(height-zero);
        return {markers:[[height,ground],[height,relative]],measurements:[['Изменяемый параметр: высота',height,'м'],
          ['Энергия от земли',ground,'Дж'],['Энергия от второго нуля',relative,'Дж'],['Работа тяжести при подъёме',-ground,'Дж']]};
      });
    }},
  {id:'force-from-potential',title:'Сила по графику потенциальной энергии',topics:['potential-energy','elasticity'],
    hint:'Точка проходит через минимум параболы. На графике показана энергия пружины. Сила равна минус наклону графика и меняет знак в точке равновесия.',
    controls:[slider('Жёсткость','Н/м',10,100,40,5),slider('Размах смещения','см',5,50,25)],
    run([stiffness,amplitude]){
      return experiment('Координата, см','Потенциальная энергия, Дж',['Энергия'],progress=>{
        const x=amplitude*(2*progress-1);
        const energy=stiffness*(x/100)**2/2;
        return {markers:[[x,energy]],measurements:[['Изменяемый параметр: координата',x,'см'],
          ['Потенциальная энергия',energy,'Дж'],['Проекция силы',-stiffness*x/100,'Н']]};
      });
    }},
  {id:'lever',title:'Рычаг',topics:['equilibrium'],
    hint:'Сдвигайте груз по правому плечу. Второй груз расположен слева на расстоянии 0,5 м. Рычаг в равновесии, когда суммарный момент равен нулю.',
    controls:[slider('Масса слева','кг',1,10,4),slider('Масса справа','кг',1,10,5),slider('Конечное правое плечо','м',0.2,2,1,0.05)],
    run([left,right,arm]){
      return experiment('Правое плечо, м','Суммарный момент, Н·м',['Момент по часовой стрелке'],progress=>{
        const distance=arm*progress;
        const torque=g*(right*distance-left*0.5);
        return {markers:[[distance,torque]],measurements:[['Изменяемый параметр: правое плечо',distance,'м'],
          ['Суммарный момент',torque,'Н·м'],['Плечо для равновесия',left*0.5/right,'м']]};
      });
    }},
  {id:'rotation-inertia',title:'Вращение и момент инерции',topics:['rotation'],
    hint:'Однородный диск стартует из покоя под действием постоянного момента. Увеличьте радиус и сравните, как быстро нарастает угловая скорость.',
    controls:[slider('Масса диска','кг',1,15,4),slider('Радиус диска','м',0.2,1.5,0.5,0.05),slider('Момент силы','Н·м',1,10,2)],
    run([mass,radius,torque]){
      const inertia=mass*radius*radius/2;
      const acceleration=torque/inertia;
      return experiment('Время, с','Угловая скорость, рад/с',['Угловая скорость'],progress=>{
        const time=4*progress;
        const velocity=acceleration*time;
        return {markers:[[time,velocity]],measurements:[['Время',time,'с'],['Момент инерции',inertia,'кг·м²'],
          ['Угловая скорость',velocity,'рад/с'],['Угол поворота',velocity*time/2,'рад']]};
      });
    }},
  {id:'spring-oscillator',title:'Груз на пружине',topics:['oscillations','phase-plane'],
    hint:'Груз отпускают из крайнего положения. Увеличьте массу или жёсткость и сравните время между соседними максимумами.',
    controls:[slider('Масса','кг',0.5,5,2,0.1),slider('Жёсткость','Н/м',5,40,20),slider('Амплитуда','м',0.1,1,0.5,0.05)],
    run([mass,stiffness,amplitude]){
      const frequency=Math.sqrt(stiffness/mass);
      return oscillator(['Груз'],6,time=>[amplitude*Math.cos(frequency*time)]);
    }},
  {id:'pendulum',title:'Маятник',topics:['oscillations'],
    hint:'Маятник отпускают из крайнего положения. Модель малых углов: увеличение длины увеличивает период. На графике показано угловое отклонение.',
    controls:[slider('Длина нити','м',0.2,4,1,0.1),slider('Начальный угол','°',2,15,10)],
    run([length,angle]){
      const omega=Math.sqrt(g/length);
      return experiment('Время, с','Отклонение, °',['Маятник'],progress=>{
        const time=8*progress;
        const displacement=angle*Math.cos(omega*time);
        return {markers:[[time,displacement]],measurements:[['Время',time,'с'],['Отклонение',displacement,'°'],['Период',2*Math.PI/omega,'с']]};
      });
    }},
  {id:'driven-oscillator',title:'Вынужденный и затухающий осциллятор',topics:['oscillations'],
    hint:'В свободном режиме затухает амплитуда. В вынужденном режиме показан установившийся отклик, без переходного процесса. Подберите частоту около собственной, равной 1 Гц.',
    choices:['Свободное затухание','Вынужденные колебания'],
    controls:[slider('Частота внешней силы','Гц',0.3,2,0.9,0.1),slider('Коэффициент затухания','с⁻¹',0.15,1.5,0.4,0.05)],
    run([frequency,damping],mode=0){
      const natural=2*Math.PI;
      const drive=2*Math.PI*frequency;
      const detuning=natural**2-drive**2;
      const response=natural/Math.hypot(detuning,2*damping*drive);
      const lag=Math.atan2(2*damping*drive,detuning);
      return oscillator(['Осциллятор'],8,time=>[mode?
        response*Math.cos(drive*time-lag):
        Math.exp(-damping*time)*Math.cos(Math.sqrt(natural**2-damping**2)*time)]);
    }},
  {id:'traveling-wave',title:'Бегущая волна',topics:['sound'],
    hint:'Наблюдайте выбранный участок среды на расстоянии от начала координат. Волна переносится со скоростью λf, а участок колеблется на месте.',
    controls:[slider('Длина волны','м',0.5,5,2,0.1),slider('Частота','Гц',0.3,2,1,0.1),slider('Координата участка','м',0,5,1,0.1)],
    run([wavelength,frequency,position]){
      return experiment('Время, с','Смещение участка, м',['Участок среды'],progress=>{
        const time=4*progress;
        const displacement=Math.sin(2*Math.PI*(position/wavelength-frequency*time));
        return {markers:[[time,displacement]],measurements:[['Время',time,'с'],['Смещение участка',displacement,'м'],
          ['Скорость волны',wavelength*frequency,'м/с']]};
      });
    }},
  {id:'wave-superposition',title:'Сложение волн',topics:['sound','interference'],
    hint:'Две синусоиды одинаковой частоты наблюдаются в одной точке. При сдвиге фаз 180° одинаковые амплитуды взаимно гасятся.',
    controls:[slider('Амплитуда первой волны','м',0.2,2,1,0.1),slider('Амплитуда второй волны','м',0.2,2,0.8,0.1),slider('Сдвиг фаз','°',0,360,90,10)],
    run([first,second,phase]){
      return oscillator(['Первая волна','Вторая волна','Сумма'],3,time=>{
        const a=first*Math.sin(2*Math.PI*time);
        const b=second*Math.sin(2*Math.PI*time+phase*Math.PI/180);
        return [a,b,a+b];
      });
    }},
  {id:'doppler',title:'Эффект Доплера',topics:['sound'],
    hint:'Изменяйте скорость источника. Отрицательная скорость означает удаление, положительная — приближение. Наблюдатель и воздух неподвижны.',
    controls:[slider('Частота источника','Гц',200,1000,500,20),slider('Максимальная скорость источника','м/с',5,80,30)],
    run([frequency,maximum]){
      return experiment('Скорость источника, м/с','Частота у наблюдателя, Гц',['Слышимая частота','Частота источника'],progress=>{
        const speed=maximum*(2*progress-1);
        const observed=frequency*343/(343-speed);
        return {markers:[[speed,observed],[speed,frequency]],measurements:[['Изменяемый параметр: скорость источника',speed,'м/с'],
          ['Слышимая частота',observed,'Гц']]};
      });
    }},
  {id:'buoyancy',title:'Плавание тела',topics:['fluids'],
    hint:'Погружайте тело в воду. Когда сила Архимеда сравняется с весом, тело сможет плавать на этой глубине, если погружено частично.',
    controls:[slider('Плотность тела','кг/м³',200,1400,650,50),slider('Объём тела','л',1,10,4)],
    run([density,volume]){
      const weight=density*volume/1000*g;
      return experiment('Погружено, %','Сила, Н',['Сила Архимеда','Вес тела'],progress=>{
        const buoyancy=volume*g*progress;
        return {markers:[[100*progress,buoyancy],[100*progress,weight]],measurements:[['Изменяемый параметр: доля погружения',100*progress,'%'],
          ['Сила Архимеда',buoyancy,'Н'],['Вес тела',weight,'Н'],['Результирующая вверх',buoyancy-weight,'Н']]};
      });
    }},
  {id:'constricted-flow',title:'Поток через сужение',topics:['fluids'],
    hint:'Сужайте горизонтальную трубу при постоянном расходе воды. Модель без потерь: чем выше скорость в сужении, тем больше падение статического давления.',
    controls:[slider('Расход','л/с',0.2,3,1,0.1),slider('Входное сечение','см²',10,50,20),slider('Конечное сечение','% от входного',25,95,50,5)],
    run([flow,area,ratio]){
      const inlet=10*flow/area;
      return experiment('Сечение, см²','Скорость потока, м/с',['Скорость в сужении'],progress=>{
        const section=area*(1-progress*(1-ratio/100));
        const velocity=10*flow/section;
        return {markers:[[section,velocity]],measurements:[['Изменяемый параметр: сечение',section,'см²'],
          ['Скорость в сужении',velocity,'м/с'],['Падение давления',(velocity**2-inlet**2)/2,'кПа']]};
      });
    }}
];
