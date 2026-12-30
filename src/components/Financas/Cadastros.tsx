// Cartões e áreas: criar, editar, apagar e definir o teto de cada área.
import { ImagePlus, Plus, Trash2 } from 'lucide-react';
import { enviarImagem } from './enviarImagem';
import { cartoes, salvarCartao } from '../../data/financas';
import { Cartao } from '../Cartao/Cartao';
import { todasPessoas } from '../Pessoas/Pessoas';
import { SeletorCor } from '../SeletorCor/SeletorCor';

export function Cartoes() {
  const pessoas = todasPessoas();
  return (
    <Cartao titulo="Meus cartões">
      <p className="fin__nota">Toque no cartão para pôr a imagem dele. Use a imagem do app ou do site do banco. Se for foto do seu, cubra o número e o código de trás.</p>
      <ul className="fin__cadastro">
        {cartoes().map(({ id, dados }) => (
          <li key={id}>
            <label className="plastico" title="Trocar a imagem do cartão" style={{ background: `linear-gradient(135deg, ${dados.cor}, color-mix(in srgb, ${dados.cor} 55%, #000))` }}>
              {dados.imagem ? <img src={dados.imagem} alt={dados.nome} /> : <>{dados.nome}<ImagePlus size={18} aria-hidden /></>}
              <input type="file" accept="image/*" hidden aria-label={`Imagem de ${dados.nome}`} onChange={(e) => void enviarImagem(e, (imagem) => void salvarCartao(id, { ...dados, imagem }))} />
            </label>
            {dados.imagem && <button type="button" className="fin__apagar" onClick={() => void salvarCartao(id, { ...dados, imagem: undefined })}>Tirar imagem</button>}
            <div className="fin__campos">
              <SeletorCor rotulo={`Cor de ${dados.nome}`} valor={dados.cor} aoMudar={(cor) => void salvarCartao(id, { ...dados, cor })} />
              <input value={dados.nome} maxLength={24} className="fin__nome" aria-label="Nome do cartão" onChange={(e) => void salvarCartao(id, { ...dados, nome: e.target.value })} />
              <select value={dados.usadoPor ?? ''} aria-label={`Quem usa ${dados.nome}`} onChange={(e) => void salvarCartao(id, { ...dados, usadoPor: e.target.value || undefined })}>
                <option value="">Eu uso</option>
                {pessoas.map((p) => <option key={p.id} value={p.id}>{p.dados.nome} usa</option>)}
              </select>
              <button type="button" aria-label={`Apagar ${dados.nome}`} onClick={() => window.confirm(`Apagar o cartão “${dados.nome}”? Os gastos continuam anotados.`) && void salvarCartao(id, { ...dados, oculto: true })}><Trash2 size={16} aria-hidden /></button>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" className="fin__novo" onClick={() => void salvarCartao(crypto.randomUUID(), { nome: 'Novo cartão', cor: '#4a6a8a' })}><Plus size={16} aria-hidden /> Novo cartão</button>
    </Cartao>
  );
}
