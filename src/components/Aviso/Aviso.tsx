import { TriangleAlert, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import './Aviso.css';

const DURACAO_MS = 8000;

/** Avisos à mostra, para a mesma mensagem não aparecer duas vezes. */
const abertos = new Set<string>();
let pilha: HTMLDivElement | undefined;

/** A pilha é um popover, para ficar também por cima das janelas abertas. */
function subirPilha(): HTMLDivElement {
  if (!pilha) {
    pilha = document.createElement('div');
    pilha.className = 'avisos';
    pilha.popover = 'manual';
    document.body.append(pilha);
  }
  pilha.hidePopover();
  pilha.showPopover();
  return pilha;
}

function Cartaozinho({ texto }: { texto: string }) {
  const [onde, setOnde] = useState<HTMLElement>();

  useEffect(() => {
    if (abertos.has(texto)) return;
    abertos.add(texto);
    setOnde(subirPilha());
    const fim = setTimeout(() => {
      abertos.delete(texto);
      setOnde(undefined);
    }, DURACAO_MS);
    return () => {
      clearTimeout(fim);
      abertos.delete(texto);
    };
  }, [texto]);

  if (!onde) return null;
  return createPortal(
    <div className="aviso" role="alert">
      <span className="aviso__icone"><TriangleAlert size={18} aria-hidden /></span>
      <p>{texto}</p>
      <button type="button" aria-label="Fechar o aviso" onClick={() => setOnde(undefined)}><X size={16} aria-hidden /></button>
    </div>,
    onde,
  );
}

/** Notificação que aparece no canto e some sozinha. Sem texto, não mostra nada. */
export function Aviso({ texto }: { texto?: string | false }) {
  return texto ? <Cartaozinho key={texto} texto={texto} /> : null;
}
