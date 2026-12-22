import "./CaixaMontada.css";

// Caixa da montagem pronta, com a etiqueta em fita amarela. A tampa fecha ao aparecer;
// com movimento reduzido ela já aparece fechada. PROVISÓRIA: troca pela imagem realista da caixa quando houver.
export function CaixaMontada({ etiqueta }: { etiqueta: string }) {
  return (
    <figure className="monte-caixa">
      <div className="monte-caixa-cena" aria-hidden="true">
        <div className="monte-caixa-tampa" />
        <div className="monte-caixa-corpo">
          <span className="monte-caixa-fita">{etiqueta}</span>
        </div>
        <div className="monte-caixa-sombra" />
      </div>
      <figcaption className="so-leitor">Caixa fechada com a etiqueta {etiqueta}</figcaption>
    </figure>
  );
}
