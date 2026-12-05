import { ArrowLeft, BookOpenCheck, CalendarDays, CircleCheck, CircleX, Crown, FolderOpen, House, LockKeyhole, MailCheck, TriangleAlert, UsersRound } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { PhotoError } from '../components/PhotoWorkspace';
import { Mascot } from '../components/Mascot';
import { isStaticPreview } from '../api';
import { PageHeader, StatusPill } from '../components/ui';
import { NotFoundPage } from './WorkspaceExtras';

const photoStates = {
  verify:{title:'Подтверждение почты',text:'Так выглядит экран проверки адреса после регистрации. В публичном демо письма не отправляются.',icon:MailCheck,link:'/preview/login',action:'Вернуться ко входу',tone:'mint'},
  invite:{title:'Приглашение в класс',text:'Здесь ученик увидит приглашение от преподавателя. В демо нет действительного приглашения.',icon:UsersRound,link:'/preview/student',action:'Посмотреть кабинет ученика',tone:'blue'},
  denied:{title:'Нет доступа',text:'Этот экран показывается, когда у пользователя нет прав на выбранную страницу.',icon:LockKeyhole,link:'/',action:'На главную',tone:'blue'},
  limit:{title:'Достигнут лимит бесплатного тарифа',text:'Пример сообщения о лимите. В демо этот лимит не применяется.',icon:Crown,link:'/pro',action:'Сравнить тарифы',tone:'yellow'},
  'payment-error':{title:'Ошибка оплаты',text:'Пример экрана с ошибкой. В демо платёж не отправлялся, деньги не списаны.',icon:CircleX,link:'/pro?view=subscribe',action:'К оформлению подписки',tone:'red'},
  'payment-success':{title:'Оплата прошла успешно',text:'Образец подтверждения оплаты. В демо платёж не проводился и подписка не менялась.',icon:CircleCheck,link:'/pro',action:'Вернуться к тарифам',tone:'mint'},
  'subscription-cancel':{title:'Отмена подписки',text:'Здесь подтверждается отключение продления. В демо активной подписки нет.',icon:CreditIcon,link:'/pro',action:'Назад к тарифам',tone:'yellow'},
  'empty-students':{title:'Здесь пока нет учеников',text:'Добавьте первого ученика, чтобы заполнять расписание и назначать задания.',icon:UsersRound,link:'/students?new=1',action:'Добавить ученика',tone:'blue'},
  'empty-calendar':{title:'Расписание пока пустое',text:'Создайте занятие, и оно появится в календаре.',icon:CalendarDays,link:'/calendar?new=1',action:'Создать занятие',tone:'mint'},
  'empty-homework':{title:'Заданий пока нет',text:'Создайте первое задание для ученика.',icon:BookOpenCheck,link:'/homework?new=1',action:'Создать задание',tone:'blue'},
  'empty-files':{title:'Материалов пока нет',text:'Образец пустой библиотеки. Загрузка пока не подключена.',icon:FolderOpen,link:'/materials',action:'К материалам',tone:'blue'},
  'reset-password':{title:'Создание нового пароля',text:'Эта форма доступна по действующей ссылке для сброса. В демо нет активного запроса.',icon:LockKeyhole,link:'/preview/recovery',action:'Восстановление пароля',tone:'blue'},
  '500':{title:'Внутренняя ошибка сервера',text:'Пример экрана ошибки 500. Сам сайт сейчас не сломан.',icon:TriangleAlert,link:'/',action:'На главную',tone:'red'},
} as const;
function CreditIcon({size=24}:{size?:number}){return <CircleX size={size}/>;}
type StateId=keyof typeof photoStates;
export function PhotoStates() {
  const {state}=useParams();
  if(!isStaticPreview)return <NotFoundPage/>;
  if(!state)return <div className="feature-page"><PageHeader title="Экраны и состояния" description="Просмотр дополнительных макетов TutorSpace. Они не меняют данные." action={<Mascot className="heading-mascot"/>}/>
    <div className="module-grid">{Object.entries(photoStates).map(([id,item])=><Link className="panel state-index-row" key={id} to={`/preview/states/${id}`}><item.icon size={21}/>{item.title}</Link>)}</div></div>;
  const item=Object.hasOwn(photoStates,state)?photoStates[state as StateId]:null;
  if(!item)return <NotFoundPage/>;
  if(state==='500')return <PhotoError server/>;
  if(state==='denied'||state==='limit')return <div className={`feature-page photo-example-state photo-example-${state}`}>
    <section className="photo-state">
      <div className="state-art"><Mascot variant={state==='denied'?'lock':'laptop'}/>{state==='limit'&&<span className="state-icon state-yellow"><Crown size={31}/></span>}</div>
      <h1>{item.title}</h1>
      {state==='denied'?<p>У вас нет прав для просмотра этой страницы.<br/>Обратитесь к администратору или используйте другой аккаунт.</p>:<><p>Вы использовали все возможности Free-плана:<br/>16 из 16 учеников. Чтобы продолжать работу<br/>без ограничений, перейдите на Pro.</p>
        <div className="panel photo-plan-perks"><ul>{['Неограниченное число учеников','Расширенная аналитика и отчёты','Хранение материалов до 100 ГБ','Приоритетная поддержка'].map(t=><li key={t}><CircleCheck size={18}/>{t}</li>)}</ul><div><Crown size={34}/><strong>TutorSpace Pro</strong><span>от <b>499 ₽</b>/мес</span></div></div></>}
      <div className="photo-state-actions">{state==='denied'?<><Link className="button button-primary" to="/"><House size={19}/> На главную</Link><Link to="/preview/login" className="button button-secondary">Войти в другой аккаунт</Link></>:<><Link className="button button-primary" to="/pro"><Crown size={19}/> Перейти на Pro</Link><Link className="button button-secondary" to="/preview/free">Позже</Link></>}</div>
      <Link className="text-link photo-state-demo" to="/preview/states">Демо-состояние · все примеры</Link>
    </section>
  </div>;
  return <div className="feature-page"><Link className="text-link" to="/preview/states"><ArrowLeft size={16}/> Все состояния</Link>
    <section className="panel module-card module-empty unavailable-view photo-state">
      <div className="state-art"><Mascot/><span className={`state-icon state-${item.tone}`}><item.icon size={28}/></span></div>
      <StatusPill tone="blue">Образец интерфейса</StatusPill>
      <h1>{item.title}</h1><p>{item.text}</p>
      <Link className="button button-primary" to={item.link}>{item.action}</Link>
    </section>
  </div>;
}
