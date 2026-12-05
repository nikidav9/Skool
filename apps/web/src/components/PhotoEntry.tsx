import { useState } from 'react';
import { ArrowLeft, Check, ChevronRight, Eye, GraduationCap, LockKeyhole, Mail, UserRound, UsersRound } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Mascot } from './Mascot';
import { DemoPortrait } from './ReferenceParts';

const roles=[['teacher','Преподаватель','Вести учеников, занятия и прогресс',GraduationCap],['student','Ученик','Учиться, выполнять задания и следить за успехами',UserRound],['parent','Родитель','Отслеживать обучение ребёнка и оплату',UsersRound]] as const;

export function PhotoEntry({mode}:{mode:'login'|'register'|'recovery'}) {
  const [params,setParams]=useSearchParams();
  const [role,setRole]=useState<(typeof roles)[number][0]>('teacher');
  const [show,setShow]=useState(false);
  const step=params.get('step')??'role';
  const field=(label:string,type='text',Icon=UserRound)=><label className="pixel-entry-field"><Icon size={18}/><input aria-label={label} type={type} placeholder={label} readOnly/>{type==='password'&&<button className="icon-button" type="button" aria-label="Показать образец пароля" onClick={()=>setShow(v=>!v)} aria-pressed={show}><Eye size={16}/></button>}</label>;
  if(mode==='register'&&step==='role')return <div className="feature-page">
    <section className="pixel-entry-card pixel-entry-choose">
      <div className="pixel-entry-title"><Link to="/preview/login" className="icon-button" aria-label="Назад ко входу"><ArrowLeft size={19}/></Link><div><h1>Создание аккаунта</h1><p>Выберите, как вы будете использовать платформу</p></div><span className="pixel-steps" aria-label="Шаг 1 из 3"><i>1</i><i>2</i><i>3</i></span></div>
      <div className="pixel-role-tiles">{roles.map(([id,title,body,Icon])=><button type="button" key={id} onClick={()=>setRole(id)} aria-pressed={role===id}><Icon size={43}/><strong>{title}</strong><span>{body}</span>{role===id&&<Check className="role-picked" size={17}/>}</button>)}</div>
      <button type="button" className="button button-primary pixel-entry-next" onClick={()=>setParams({step:'credentials',role})}>Продолжить <ChevronRight size={16}/></button>
    </section>
  </div>;
  if(mode==='register'&&step==='profile')return <div className="feature-page"><section className="pixel-entry-card pixel-entry-config">
    <div className="pixel-entry-title"><Link to={`/preview/register?step=credentials&role=${role}`} className="icon-button" aria-label="Назад"><ArrowLeft size={19}/></Link><div><h1>Настройка профиля</h1><p>Расскажите немного о себе</p></div><Mascot/></div>
    <div className="pixel-entry-profile"><DemoPortrait name="Алексей Иванов"/><div><label className="field"><span>ФИО</span><input value={params.get('role')==='parent'?'Ирина Петрова':params.get('role')==='student'?'София Петрова':'Алексей Иванов'} readOnly/></label><label className="field"><span>Предметы</span><input value="Математика, Физика" readOnly/></label><label className="field"><span>Кратко о себе</span><textarea value="Опытный преподаватель, готовлю к ЕГЭ." readOnly rows={3}/></label></div></div>
    <Link to={params.get('role')==='student'?'/preview/student':params.get('role')==='parent'?'/preview/parent':'/'} className="button button-primary pixel-entry-next">Завершить просмотр настройки</Link>
    <p className="module-note">Демо: профиль не создаётся.</p>
  </section></div>;
  const recovery=mode==='recovery';
  return <div className="feature-page"><section className={`pixel-entry-card pixel-entry-fields pixel-entry-${mode}`}>
    <div className="pixel-entry-form">
      <h1>{recovery?'Восстановление пароля':mode==='register'?'Регистрация':'Вход в аккаунт'}</h1>
      <p>{recovery?'Введите email, на который зарегистрирован ваш аккаунт':mode==='register'?'Создайте аккаунт и начните работу с TutorSpace':'Продолжайте работу в TutorSpace'}</p>
      {mode==='register'&&field('Ваше имя')}
      {field(mode==='login'?'Email или телефон':'Email','email',Mail)}
      {!recovery&&(show?<label className="pixel-entry-field"><LockKeyhole size={18}/><input aria-label="Пароль" value="Пример пароля" readOnly/><button className="icon-button" aria-pressed="true" aria-label="Скрыть пример пароля" onClick={()=>setShow(false)}><Eye size={16}/></button></label>:field('Пароль','password',LockKeyhole))}
      {mode==='register'&&field('Подтвердите пароль','password',LockKeyhole)}
      {mode==='login'&&<div className="pixel-entry-actions"><label><input type="checkbox"/> Запомнить меня</label><Link to="/preview/recovery">Забыли пароль?</Link></div>}
      {mode==='register'?<Link className="button button-primary" to={`/preview/register?step=profile&role=${params.get('role')??'teacher'}`}>Посмотреть настройку профиля</Link>:<button className="button button-primary" type="button" onClick={()=>setParams({demo:'1'})}>{recovery?'Отправить письмо':'Войти'}</button>}
      {params.get('demo')==='1'&&<p className="module-note" role="status">{recovery?'Демо: письмо не отправлено.':'Демо: вход не выполняется.'}</p>}
      <div className="pixel-entry-actions">{mode==='login'?<span>Нет аккаунта? <Link to="/preview/register">Зарегистрироваться</Link></span>:<Link to="/preview/login">Вернуться к входу</Link>}</div>
    </div><Mascot variant={mode==='login'?'laptop':'homework'}/>
  </section></div>;
}
