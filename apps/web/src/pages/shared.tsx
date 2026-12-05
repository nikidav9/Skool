import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import type { AuthPayload } from '../../../../packages/contracts/src/index';
import { Button } from '../components/ui';

export { Button };
export type { AuthPayload };

export function CreateLink({ to, children }: { to: string; children: string }) {
  return <Link className="button button-primary button-md link-button" to={`${to}${to.includes('?') ? '&' : '?'}new=1`}><Plus size={17} /><span>{children}</span></Link>;
}

export function ViewAll({ to, children = 'Смотреть всё' }: { to: string; children?: string }) {
  return <Link className="text-link" to={to}>{children}<ArrowRight size={15} /></Link>;
}

export function CurrencyLabel({ value }: { value: string }) {
  return <span className="currency-label">{value}</span>;
}
