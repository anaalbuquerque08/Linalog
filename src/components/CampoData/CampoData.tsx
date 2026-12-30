import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import './CampoData.css';

const doisDigitos = (n: number) => String(n).padStart(2, '0');
const chave = (ano: number, mes: number, dia: number) => `${ano}-${doisDigitos(mes + 1)}-${doisDigitos(dia)}`;

interface Props {
  /** AAAA-MM-DD ou vazio. Sem `value`, o campo guarda sozinho (formulários). */
  value?: string;
  defaultValue?: string;
  name?: string;
  max?: string;
  onChange?: (data: string) => void;
}

/** Data com um calendário nas cores do app; o do navegador não deixa mudar o visual. */
export function CampoData({ value, defaultValue = '', name, max, onChange }: Props) {
  const [proprio, setProprio] = useState(defaultValue);
  const data = value ?? proprio;
  const [aberto, setAberto] = useState(false);
  const [anos, setAnos] = useState(false);
  const hoje = new Date().toLocaleDateString('sv');
  const [mostrado, setMostrado] = useState(() => (data || hoje).slice(0, 7));
  const ano = Number(mostrado.slice(0, 4));
  const mes = Number(mostrado.slice(5, 7)) - 1;

  const ir = (a: number, m: number) => {
    const d = new Date(a, m, 1);
    setMostrado(`${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}`);
  };
  const escolher = (d: string) => {
    setProprio(d);
    onChange?.(d);
    setAberto(false);
  };
  const ateAno = max ? Number(max.slice(0, 4)) : new Date().getFullYear() + 3;
  const vazios = new Date(ano, mes, 1).getDay();
  const dias = new Date(ano, mes + 1, 0).getDate();

  return (
    <span className="calendario">
      {name && <input type="hidden" name={name} value={data} />}
      <button type="button" className="calendario__campo" aria-expanded={aberto}
        onClick={() => { setMostrado((data || hoje).slice(0, 7)); setAnos(false); setAberto((v) => !v); }}>
        {data ? data.split('-').reverse().join('/') : 'Escolher a data'} <CalendarDays size={16} aria-hidden />
      </button>
      {aberto && (
        // Dentro de um <label>, um toque no vazio não pode apertar o botão de fora.
        <span className="calendario__quadro" onClick={(e) => e.preventDefault()}>
          <span className="calendario__topo">
            <button type="button" aria-label="Mês anterior" onClick={() => ir(ano, mes - 1)}><ChevronLeft size={18} aria-hidden /></button>
            <button type="button" className="calendario__titulo" aria-expanded={anos} onClick={() => setAnos((v) => !v)}>
              {new Date(ano, mes, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })} <ChevronDown size={14} aria-hidden />
            </button>
            <button type="button" aria-label="Mês seguinte" onClick={() => ir(ano, mes + 1)}><ChevronRight size={18} aria-hidden /></button>
          </span>
          {anos ? (
            <span className="calendario__anos">
              {Array.from({ length: 16 }, (_, i) => ateAno - i).map((a) => (
                <button key={a} type="button" aria-pressed={a === ano} onClick={() => { ir(a, mes); setAnos(false); }}>{a}</button>
              ))}
            </span>
          ) : (
            <span className="calendario__dias">
              {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <b key={i} aria-hidden>{d}</b>)}
              {Array.from({ length: vazios }, (_, i) => <i key={`v${i}`} />)}
              {Array.from({ length: dias }, (_, i) => {
                const d = chave(ano, mes, i + 1);
                return (
                  <button key={d} type="button" aria-pressed={d === data} aria-current={d === hoje ? 'date' : undefined} disabled={Boolean(max && d > max)} onClick={() => escolher(d)}>{i + 1}</button>
                );
              })}
            </span>
          )}
          <span className="calendario__pe">
            <button type="button" onClick={() => escolher('')} disabled={!data}>Limpar</button>
            <button type="button" onClick={() => escolher(hoje)}>Hoje</button>
          </span>
        </span>
      )}
    </span>
  );
}
