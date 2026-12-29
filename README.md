# Linalog

Planner e diário pessoal (PWA), em React + Vite + TypeScript.

```
npm install
npm run dev       # desenvolvimento
npm run build     # verifica os tipos e gera dist/
npm run preview   # serve o build (é aqui que o modo offline funciona)
npm test          # testes da sincronização
npm run icones    # regera os ícones do app a partir de public/icone.svg
```

## Estrutura

- `src/app`: rotas, layout e lista de seções
- `src/components`: um componente por pasta, com seu CSS
- `src/sections`: uma pasta por seção, carregada sob demanda
- `src/theme`: variáveis globais e preferências visuais
- `src/data`: acesso aos dados

## Supabase

1. Crie um projeto em supabase.com.
2. No SQL Editor, rode o conteúdo de `supabase/esquema.sql`.
3. Copie `.env.example` para `.env.local` e preencha a URL e a chave pública.

Sem o `.env.local`, o app funciona só no aparelho.

Chaves de API nunca vão para o código.
