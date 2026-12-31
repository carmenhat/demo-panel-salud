# Demo: panel de salud

Marca la automatización que ha dejado de ejecutarse, aunque no haya dado ningún error.

**[Abrir la demo](https://carmenhat.github.io/demo-panel-salud/#es)** · [README in English](README.en.md)

![Una copia de seguridad deja de hacerse y el panel la marca al pasar 26 horas](docs/img/recorrido.gif)

> Hecha desde cero, con una oficina y unas automatizaciones inventadas. No contiene código, datos ni nombres de ninguna empresa.

## El problema

Una automatización que falla da un error y se ve. La que deja de ejecutarse no da nada. Y como ya nadie hace ese trabajo a mano, nadie la echa de menos hasta que llega la consecuencia.

## Qué se puede hacer

- **Callar una automatización**, o hacer que dé error, y dejar pasar las horas.
- **Comparar dos vigilantes**: el que solo mira errores y el que mira quién lleva demasiado sin decir nada.
- **Cambiar el límite** de 26 horas y ver cuántas falsas alarmas daría.
- **Hacer fallar al propio panel** de cuatro maneras.

## Cómo funciona

```mermaid
flowchart LR
    A[Automatización] -->|al terminar| B[(Una fila:<br/>nombre, hora, resultado,<br/>duración, detalle)]
    B --> C{¿Último latido<br/>hace más de 26 h?}
    C -->|sí| D[Callada]
    C -->|no| E{¿Dice ERROR?}
    E -->|sí| F[Con error]
    E -->|no| G[Al día]
```

El panel no tiene una lista de automatizaciones. En el de verdad, para que aparezca una nueva basta con que empiece a latir.

## ¿Y si el que falla es el panel?

El panel no ve lo que pasa: ve lo que cada automatización cuenta que pasó.

| Fallo | Qué lo para |
|---|---|
| La hoja guarda 8:38 en vez de 08:38 | La hora se lee con cero inicial y sin él |
| Llega un latido con fecha futura | No cuenta como último latido |
| Alguien cambia el orden de las pestañas | El mantenimiento fija el orden |
| No hay trabajo que hacer | Se late siempre, también sin trabajo |

Los tres primeros me han pasado. Cada caso ejecuta las dos versiones del código; el resultado no está escrito de antemano.

## Qué hay aquí

| Archivo | Qué hace |
|---|---|
| [`src/health.js`](src/health.js) | Las reglas: cómo se lee un latido y cuándo se marca. **Es lo que merece la pena leer** |
| [`src/office.js`](src/office.js) | La oficina inventada, sus horarios y el cálculo de falsas alarmas |
| [`src/failures.js`](src/failures.js) | Los cuatro fallos del panel, con el código de antes y el de ahora |
| [`src/app.js`](src/app.js) | La pantalla |
| [`src/texts.js`](src/texts.js) | Los textos, en español e inglés |
| [`tests/health.test.js`](tests/health.test.js) | Trece pruebas de las reglas |
| [`docs/DECISIONES.md`](docs/DECISIONES.md) | Por qué está hecho así, y en qué se diferencia del de verdad |

## Stack

HTML, CSS y JavaScript, sin dependencias ni compilación. Se publica con GitHub Pages.

Para verla en local, abre `index.html`. Para ejecutar las pruebas hace falta Node.js 18 o posterior:

```
node --test
```

## Qué no es

No es una herramienta de monitorización lista para usar. Las automatizaciones son simuladas y el tiempo avanza cuando tú quieres.

Última actualización: 31/12/2026
