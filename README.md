# Jarvis Dashboard

Dashboard personal (Next.js 15 App Router + TypeScript + Tailwind + Framer Motion + Lucide).

```
npm install --legacy-peer-deps
npm run dev      # http://localhost:3100
```

## Actualizar datos sin tocar la UI
Toda la información sale de `public/jarvis-memory.json`. Jarvis solo tiene que reescribir ese archivo
(esquema en `lib/types.ts`); la UI lo relee cada 30 s y con el botón de sincronizar.
Los datos incluidos son un ejemplo armado a partir de lo que Jarvis ya sabe; reemplazalos por los reales.

## Estructura
- `app/` layout, estilos y página
- `components/Shell.tsx` sidebar, navegación, acento, buscador Ctrl+K
- `components/Boot.tsx` secuencia de arranque (1.8 s, se salta con click/tecla, una vez por sesión)
- `components/Views.tsx` Home, Mapa de memoria, Timeline, Proyectos
- `lib/` tipos, hook de lectura y utilidades
