/** As divisões de dentro de uma aba. */
export function Sub<T extends string>({ opcoes, atual, mudar }: { opcoes: readonly (readonly [T, string])[]; atual: T; mudar: (id: T) => void }) {
  return (
    <div className="fin__sub" role="tablist">
      {opcoes.map(([id, rotulo]) => <button key={id} type="button" role="tab" aria-selected={atual === id} onClick={() => mudar(id)}>{rotulo}</button>)}
    </div>
  );
}
