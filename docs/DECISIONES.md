# Decisiones

Por qué la demo está hecha así. Fecha de todas: 31/12/2026.

## Lo que se decidió

| Decisión | Motivo |
|---|---|
| Vigilar por ausencia, no solo por error | Lo que deja de ejecutarse no puede avisar de que ha dejado de ejecutarse |
| Un solo límite, de 26 horas | Es sencillo y cubre las diarias, con dos horas de margen para los retrasos |
| Las mensuales quedan fuera a propósito | Con este límite darían falsa alarma casi todos los días, y un panel que se equivoca deja de mirarse |
| Se late siempre, también sin trabajo | Así el silencio solo puede significar una cosa |
| Lo que lleva demasiado callado sale como callado, aunque lo último fuera un error | Que no se ejecute es más urgente que un error antiguo |
| Los latidos con fecha futura no cuentan | El más reciente manda: uno falso taparía una parada real |
| Los latidos son filas de texto, como en una hoja | Los fallos al leer solo se ven si los datos llegan como llegan de verdad |
| La demo empieza con una ya callada | Es el caso en el que se ve para qué sirve |
| Scripts clásicos y no módulos | Así `index.html` funciona también abriéndolo con doble clic |

## Lo que no resuelve

- Una automatización que se ejecuta cada hora también tarda 26 en salir marcada. Con un límite propio para cada una se vería antes, a cambio de mantener una lista.
- Que lata no significa que haya hecho bien su trabajo. Solo dice que terminó.
- Si nadie abre el panel, nadie lo ve.

## En qué se diferencia del de verdad

| En la demo | En el de verdad |
|---|---|
| Automatizaciones simuladas | Automatizaciones en producción, cada una con su código |
| Los latidos viven en memoria | Una hoja de cálculo común, con su mantenimiento |
| El tiempo avanza con un botón | El panel lee la hoja cada vez que se abre |
| Seis automatizaciones fijas | Aparece cualquiera que empiece a latir |
