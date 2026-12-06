// Fixed, fictional example data for the public reference demo. Never used by the API.
import type { AuthPayload, DashboardSummary, FinanceSummary, HomeworkItem, LedgerEntry, Lesson, Student } from '../../../packages/contracts/src/index';

export const previewNow = new Date('2026-06-06T13:24:00+03:00');
export const previewDate = (day:number, hour=12, minute=0) => new Date(Date.UTC(2026,5,day,hour-3,minute)).toISOString();
const id=(kind:number,n:number)=>`${kind}0000000-0000-4000-8000-${String(n).padStart(12,'0')}`;
export const previewAuth:AuthPayload={
  user:{id:id(1,1),email:'preview@tutorspace.example',fullName:'Алексей Иванов',timezone:'Europe/Moscow',locale:'ru'},
  organization:{id:id(1,2),name:'Кабинет Алексея',type:'private_tutor',timezone:'Europe/Moscow',currency:'RUB',role:'owner'},
  csrfToken:'static-preview-only',
};

const roster=[
  ['Сева Никитин','Геометрия','10 класс',1500,0],['Мария Иванова','Алгебра','10 класс',1200,2400],
  ['Егор Егоров','Геометрия','10 класс',1000,4000],['Полина Ильина','Алгебра','9 класс',1500,3000],
  ['Михаил Соколов','Физика','11 класс',1500,0],['София Петрова','Математика','10 класс',1500,3000],
  ['Лев Смирнов','Математика','7 класс',1200,0],['Антон Соколов','Английский','B1',1300,0],
  ['Вера Власова','Математика','8 класс',1200,0],['Артём Орлов','Физика','10 класс',1500,0],
  ['Ирина Зайцева','Английский','B1',1500,0],['Иван Крылов','Геометрия','9 класс',1200,0],
  ['Яна Волкова','Алгебра','11 класс',1500,0],['Даниил Рыбаков','Математика','9 класс',1200,0],
  ['Майя Лебедева','Физика','11 класс',1500,0],['Роман Морозов','Английский','B1',1300,0],
] as const;
const studentId=(i:number)=>id(2,([6,1,7,8,9,3,4,2][i]??(i+2)));
export const previewStudents:Student[]=roster.map(([fullName,subject,level,rate,debt],i)=>({
  id:studentId(i),fullName,subject,level,hourlyRateMinor:rate*100,balanceMinor:debt*100,status:i>=14?'paused':'active',
  email:i===5?'sofia@tutorspace.example':null,phone:null,createdAt:'2026-03-12T09:00:00+03:00',
}));
export const photoSofiaId=studentId(5);
export const photoFinanceRows=[8,12,4,8,10].map((count,i)=>({id:studentId(i),count,paid:[12000,12000,0,12000,15000][i]!*100}));
export const photoTimelineNames=['Егор ЕГЭ-10','Михаил ЕГЭ-11','Михаил ЕГЭ-11'];
export const photoProgress=[['София',86,5],['Егор',72,2],['Михаил',64,4]].map(([name,percent,i])=>({name:String(name),percent:Number(percent),student:previewStudents[Number(i)]!}));
export const photoProgressMonths=[32,48,48,66,59,72];
export const photoNotes=[
  ['Прогресс','4 июня 2026 · 19:30','Заметный прогресс','Уверенно решает квадратные уравнения, скорость и точность выросли.'],
  ['Учёба','28 мая 2026 · 18:10','Подготовка к ЕГЭ','Начали разбор заданий второй части. Хорошо справляется с основными типами.'],
  ['Мотивация','20 мая 2026 · 17:45','Высокая вовлечённость','Активно задаёт вопросы, проявляет интерес к сложным темам.'],
  ['Внимание','12 мая 2026 · 19:00','Трудности с темой','Пока есть ошибки в задачах на параметры. Запланировать дополнительную практику.'],
  ['Другое','5 мая 2026 · 16:20','Организационный момент','Попросила перенести занятие на следующую неделю.'],
] as const;

const lesson=(n:number,person:number,day:number,hour:number,title:string,status:Lesson['status']='scheduled'):Lesson=>{
  const s=previewStudents[person]!;
  return {id:id(3,n),studentId:s.id,studentName:s.fullName,title,startAt:previewDate(day,hour),endAt:previewDate(day,hour+1),status,priceMinor:s.hourlyRateMinor,createdAt:previewDate(day-7)};
};
const agenda=[
  lesson(1,0,6,18,'Треугольники. Решение задач.','confirmed'),
  lesson(2,2,6,11,'Подготовка к ЕГЭ','completed'),lesson(3,4,6,13,'Алгебра'),lesson(4,4,6,14,'Физика'),
  lesson(5,5,6,18,'Математика. Тригонометрия','confirmed'),lesson(6,5,10,18,'Алгебра. Квадратные уравнения'),
  lesson(7,0,6,10,'Физика','confirmed'),lesson(8,1,6,12,'Алгебра','confirmed'),lesson(9,2,6,15,'Консультация'),
];
const calendar=[
  [0,8,10,'Геометрия'],[2,8,11,'Геометрия'],[1,8,14,'Математика'],[3,8,18,'Физика'],
  [4,9,16,'Алгебра'],[5,9,19,'Математика'],[3,10,10,'Математика'],[0,10,13,'Тригонометрия'],[1,10,16,'Алгебра'],
  [4,11,11,'Физика'],[2,11,15,'Алгебра'],[5,11,19,'Геометрия'],[1,12,14,'Решение задач'],[0,12,18,'Математика'],
  [2,13,11,'Подготовка к ЕГЭ'],[1,2,12,'Математика'],[1,4,12,'Алгебра'],[5,16,12,'Тригонометрия'],
  [4,18,12,'Математика'],[1,20,12,'Алгебра'],[0,22,12,'Физика'],[3,24,12,'Геометрия'],[1,25,12,'Математика'],[4,30,12,'Контрольная'],
] as const;
const history=[
  [4,'Тригонометрические функции'],[1,'Квадратные уравнения'],[-3,'Системы уравнений'],[-5,'Преобразование выражений'],[-8,'Функции и их графики'],
] as const;
export const previewLessons=[...agenda,...calendar.map(([s,d,h,t],i)=>lesson(10+i,s,d,h,t,d<6?'completed':i%3===0?'confirmed':'scheduled')),...history.map(([d,t],i)=>lesson(40+i,5,d,18,t,'completed'))];

const task=(n:number,person:number,title:string,due:number,status:HomeworkItem['status'],score:number|null,description:string):HomeworkItem=>{
  const s=previewStudents[person]!;
  return {id:id(4,n),studentId:s.id,studentName:s.fullName,title,description,dueAt:previewDate(due,19),createdAt:previewDate(due-4),status,score,maxScore:10,feedback:score!==null?'Проверено преподавателем.':null,isOverdue:false};
};
export const previewHomework=[
  task(1,1,'Практика: квадратные уравнения',7,'in_review',null,'Решить задания 1–6 и приложить ход решения.'),
  task(2,6,'Упражнения на дроби',8,'assigned',null,'Сократить дроби и решить примеры.'),
  task(3,0,'Треугольники. Решение задач',4,'graded',10,'Повторить свойства треугольников.'),
  task(4,3,'Подготовка к тесту',3,'graded',9,'Решить пробный тест по алгебре.'),
  task(5,7,'Письмо другу о путешествии',8,'in_review',null,'Написать короткое письмо на английском.'),
  task(6,5,'Задачи на импульс',3,'graded',9,'Показать формулы и единицы измерения.'),
  task(7,5,'Тригонометрические формулы',4,'graded',10,'Упростить выражения.'),
  task(8,5,'Квадратные уравнения',1,'graded',9,'Решить уравнения и записать дискриминант.'),
  task(9,5,'Системы уравнений',10,'assigned',null,'Решить системы методом подстановки.'),
  task(10,0,'Углы и подобие',9,'in_review',null,'Обосновать подобие треугольников.'),
  task(11,3,'Функции и графики',8,'in_review',null,'Построить два графика.'),
  task(12,2,'Подготовка к ЕГЭ',11,'in_review',null,'Решить первые пять задач.'),
  task(13,5,'Преобразование выражений',-2,'graded',8,'Раскрыть скобки и привести подобные слагаемые.'),
  task(14,2,'Геометрия: углы',1,'graded',8,'Найти неизвестные углы.'),
  task(15,2,'Площади фигур',2,'graded',8,'Вычислить площади.'),
  task(16,4,'Линейные функции',2,'graded',9,'Построить график функции.'),
  task(17,1,'Уравнения и графики',3,'graded',10,'Отметить точки пересечения.'),
  task(18,3,'Формулы сокращённого умножения',1,'graded',9,'Разложить выражения на множители.'),
  task(19,0,'Контрольная по геометрии',0,'graded',10,'Проверить вычисления.'),
];
const monthlyIncome=['Янв','Фев','Мар','Апр','Май','Июн'].map((month,i)=>({month,amountMinor:[132000,189000,243000,308300,216000,280000][i]!*100}));
export const photoTodayLessons=agenda.slice(1,4);
export const previewDashboard:DashboardSummary={
  activeStudents:16,lessonsToday:3,monthIncomeMinor:29_100_000,outstandingMinor:940_000,creditBalanceMinor:0,homeworkToReview:5,
  upcomingLessons:[agenda[0]!,...agenda.slice(1)],homeworkToCheck:[previewHomework[0]!,previewHomework[4]!],
  recentStudents:[...previewStudents],monthlyIncome,
};
export const previewLedgerEntries:LedgerEntry[]=[
  ...photoFinanceRows.filter(r=>r.paid>0).map((r,i)=>({id:id(5,i+1),studentId:r.id,studentName:previewStudents.find(s=>s.id===r.id)!.fullName,type:'payment' as const,amountMinor:r.paid,currency:'RUB',note:'Оплата занятий',method:'bank_transfer' as const,createdAt:previewDate(6-i,14)})),
  ...([['Оплата счёта №4287',6000,2,'payment'],['Оплата счёта №4288',1500,6,'payment'],['Возврат (отмена занятия)',1500,-3,'refund'],['Оплата счёта №4279',6000,-30,'payment']] as const).map(([note,amount,day,type],i)=>({id:id(5,10+i),studentId:photoSofiaId,studentName:'София Петрова',type,amountMinor:amount*100,currency:'RUB',note,method:'bank_transfer' as const,createdAt:previewDate(day,14)})),
];
export const previewFinance:FinanceSummary={
  incomeMonthMinor:29_100_000,outstandingMinor:940_000,creditBalanceMinor:0,collectedMonthMinor:29_100_000,chargesMonthMinor:30_040_000,entries:previewLedgerEntries,nextCursor:null,monthlyIncome,
};
