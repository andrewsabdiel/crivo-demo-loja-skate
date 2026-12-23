import type { ReactNode } from "react";

// Ícones de traço (24 × 24) e o skate de perfil do menu-corrimão. Todos decorativos: o nome fica no controle.

const traco = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function Icone({ tamanho = 20, largura, children }: { tamanho?: number; largura?: number; children: ReactNode }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true" focusable="false" {...traco} strokeWidth={largura ?? traco.strokeWidth}>
      {children}
    </svg>
  );
}

export function IconeSacola({ tamanho, largura }: { tamanho?: number; largura?: number }) {
  return (
    <Icone tamanho={tamanho} largura={largura}>
      <path d="M5 8h14l-1.2 12.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z" />
      <path d="M9 8V6.5a3 3 0 0 1 6 0V8" />
    </Icone>
  );
}
export function IconeFechar() {
  return <Icone><path d="M6 6l12 12M18 6L6 18" /></Icone>;
}
export function IconeMenos() {
  return <Icone tamanho={18}><path d="M5 12h14" /></Icone>;
}
export function IconeMais() {
  return <Icone tamanho={18}><path d="M12 5v14M5 12h14" /></Icone>;
}
export function IconeMenu() {
  return <Icone tamanho={18}><path d="M4 8h16M4 16h16" /></Icone>;
}
export function IconeCerto() {
  return <Icone><path d="M5 12.5l4.5 4.5L19 7.5" /></Icone>;
}
export function IconeLoja() {
  return (
    <Icone tamanho={24}>
      <path d="M4 10v10h16V10" />
      <path d="M3 10l2-6h14l2 6z" />
      <path d="M10 20v-5h4v5" />
    </Icone>
  );
}
export function IconeCasa() {
  return (
    <Icone tamanho={24}>
      <path d="M4 11l8-7 8 7v9H4z" />
      <path d="M10 20v-5h4v5" />
    </Icone>
  );
}
export function IconeMensagem() {
  return (
    <Icone tamanho={22}>
      <path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z" />
      <path d="M9 9.5c.3 2.4 2.1 4.4 4.8 5" />
    </Icone>
  );
}
export function IconeSeta() {
  return <Icone tamanho={18}><path d="M5 12h14M13 6l6 6-6 6" /></Icone>;
}

/** Skate pequeno de perfil (shape com kicks, trucks e rodas), na cor do texto. */
export function SkatePerfil({ largura = 52 }: { largura?: number }) {
  return (
    <svg viewBox="0 0 60 20" width={largura} height={(largura * 20) / 60} aria-hidden="true" focusable="false" style={{ overflow: "visible" }}>
      <path d="M2.5,3.5 C4.5,7.2 8,8 12,8 H48 C52,8 55.5,7.2 57.5,3.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M13,9.5 h8 l-2,3.5 h-4 z M39,9.5 h8 l-2,3.5 h-4 z" fill="currentColor" />
      <circle cx="17" cy="16" r="3.3" fill="currentColor" />
      <circle cx="43" cy="16" r="3.3" fill="currentColor" />
    </svg>
  );
}
