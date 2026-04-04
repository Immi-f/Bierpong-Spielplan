import { CupIcon } from './CupIcon';

export function Header({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="text-center py-6">
      <div className="flex items-center justify-center gap-3 mb-2">
        <CupIcon size={36} />
        <h1 className="text-4xl font-bold text-gold-light tracking-tight">{title}</h1>
        <CupIcon size={36} />
      </div>
      {subtitle && <p className="text-gold/60 text-lg">{subtitle}</p>}
    </div>
  );
}
