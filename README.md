# 3DHub — Hub de Impresión 3D (PWA Local-First)

**3DHub** es una aplicación web instalable (**PWA**) diseñada para centralizar todo tu flujo de impresión 3D desde que descubres una idea hasta que la imprimes y registras resultados.

## Funcionalidades incluidas

- **Hub de Búsqueda Multi-Portal y Atajos:** busca a la vez en Printables, MakerWorld, Thangs, Thingiverse, Cults3D, Yeggi y MyMiniFactory con presets (*Favoritos*, *Gratis*, *Todos*) y administra tus propios atajos y herramientas.
- **Gestor Visual de Proyectos (Kanban + Galería):** organiza proyectos por estado (`Idea → Por preparar → En cola → Imprimiendo → Terminado` + `Pausado`), filtros combinables, captura rápida por URL con detección automática de plataforma, múltiples enlaces por proyecto y pegado de portadas con `Ctrl+V`.
- **Lista de Piezas y Hardware (BOM):** separa piezas 3D a imprimir, insumos externos (tornillos, imanes, insertos) y tareas de post-procesado.
- **Visor 3D Integrado y Gestión de Archivos Locales:** arrastra `.stl`, `.3mf` y `.gcode` (almacenados localmente en `IndexedDB`), inspecciónalos en 3D con `Three.js`, cuadrícula sincronizada con tu impresora, medidas `X × Y × Z mm`, lectura de metadatos `.gcode` y captura de portada en 1 clic.
- **Bitácora Técnica y Herramientas de Taller:** registro de impresiones con descuento automático de filamento, calculadora de costos y presupuestos, inventario de bobinas, perfiles de impresora y estadísticas.
- **Respaldo Portátil:** exporta e importa toda tu biblioteca en `.json` ligero o `.zip` completo (incluyendo tus archivos 3D).
- **Extensión de Chrome (`extension/`):** guarda modelos en 1 clic desde cualquier portal hacia tu instancia local o de Vercel.

## Desarrollo local

```bash
npm install
npm run dev
```

## Pruebas y build de producción

```bash
npm test
npm run build
```

## Despliegue en Vercel

El proyecto incluye `vercel.json` configurado para Vite + PWA:

1. Sube este repositorio a GitHub.
2. Impórtalo en [Vercel](https://vercel.com) (detecta Vite automáticamente) o ejecuta `npx vercel --prod`.

## Créditos y licencia

Este proyecto se distribuye bajo licencia **MIT**. Incluye módulos de parseo de URLs, validación STL, encabezados G-code y fórmulas de costo adaptados de [Printventory](https://github.com/TechJeeper/Printventory) (MIT License, Copyright © 2026 Printventory).
