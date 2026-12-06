import overviewPro from '../assets/reference/overview-pro.webp?inline';
import overviewFree from '../assets/reference/overview-free.webp?inline';
import homework from '../assets/reference/homework.webp?inline';
import compact from '../assets/reference/student-compact.webp?inline';
import notes from '../assets/reference/student-notes.webp?inline';
import progress from '../assets/reference/student-progress.webp?inline';
import calendar from '../assets/reference/calendar-week.webp?inline';
import access from '../assets/reference/access-denied.webp?inline';
import limit from '../assets/reference/free-limit.webp?inline';
import login from '../assets/reference/sign-in.webp?inline';
import setup from '../assets/reference/setup.webp?inline';
import teacher from '../assets/reference/teacher-avatar.webp?inline';
import directory from '../assets/reference/student-directory.webp?inline';
import addStudent from '../assets/reference/student-add.webp?inline';
import addLesson from '../assets/reference/lesson-add.webp?inline';

const assets = {
  overviewPro: [overviewPro, 254, 186],
  overviewFree: [overviewFree, 245, 178],
  homework: [homework, 273, 140],
  compact: [compact, 192, 155],
  notes: [notes, 335, 211],
  progress: [progress, 222, 155],
  calendar: [calendar, 248, 139],
  access: [access, 376, 247],
  limit: [limit, 359, 172],
  login: [login, 131, 205],
  setup: [setup, 135, 79],
  directory: [directory, 426, 157],
  addStudent: [addStudent, 458, 290],
  addLesson: [addLesson, 492, 173],
} as const;

export type ReferenceArtName = keyof typeof assets;

export function ReferenceArt({ name, className = '' }: { name: ReferenceArtName; className?: string }) {
  const [src, width, height] = assets[name];
  return <img className={`tutor-mascot ref-art ref-art-${name} ${className}`} src={src} width={width} height={height} alt="" aria-hidden="true" draggable={false}/>;
}

export function ReferenceTeacher({ className = '' }: { className?: string }) {
  return <img className={`demo-portrait ref-art-teacher ${className}`} src={teacher} width={49} height={49} alt="" aria-hidden="true" draggable={false}/>;
}
