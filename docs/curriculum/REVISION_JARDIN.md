# El jardín de Lumi · revisión de aprendizaje y uso

**Revisión inicial, anterior a las correcciones.** Para la implementación posterior consulta [la guía actualizada](TEMARIO_REPASITOS.md) y [las capturas nuevas](../repasitos-jardin.html).

Versión local `c665bc6` de `codex/aprendizaje-razonamiento`. [Recorrido visual de la versión examinada](../repasitos-jardin.html).

**Recomendación** — Mantener el jardín en pruebas. La niña puede completar misiones y recuperar el recorrido. Antes de usar el informe para decidir qué domina, conviene corregir la repetición de temas, la pérdida de información sobre ayudas y la relación de los talleres con cada tema.

## Tres cambios prioritarios

### 1. Evitar que pedir ayuda reduzca la variedad

Simulé 30 días consecutivos de 4.º, con cinco asignaturas, sin exámenes ni preferencias, una misión mixta diaria. Registré los dos extremos posibles de autonomía mediante `itinerary` y `entry`. Cada tema se identifica por asignatura e índice. Los ejercicios dentro de un mismo tema pueden variar.

| Minutos previstos por día | Temas distintos si acierta sola | Temas distintos si necesita ayuda en cada parada | Asignaturas en este último caso |
|---|---:|---:|---|
| 5 | 8 | 1 | Matemáticas |
| 10 | 16 | 2 | Matemáticas y Lengua |
| 20 | 32 | 4 | Todas salvo Historia |

El fallo es especialmente relevante para quien más necesita apoyo. Un tema con ayuda vence mañana y un repaso vencido siempre gana frente a las demás metas semanales. La sesión de cinco minutos puede quedarse indefinidamente en «Contar y avanzar». Ver [prioridades](../../src/world/garden/logic.ts#L73) y [repaso](../../src/world/mail/trail/progress.ts).

**Cambio propuesto** — Conservar el repaso pendiente y alternarlo con otra materia tras dos días en el mismo tema. Si vuelve a costar, cambiar de representación y ofrecer un ejemplo más sencillo. Respetar elecciones explícitas y exámenes. Comprobar que en diez sesiones mixtas de cinco minutos con ayuda aparecen las cinco materias y se vuelve a practicar la dificultad.

### 2. Conservar la ayuda al salir y explicar qué mide el informe

En una misión nueva de Matemáticas de 4.º pedí una pista y vi la solución de «Desde 18637 avanza 8 lugares». Guardé, recargué y volví al mismo enunciado. Escribí 18645 y resolví el segundo reto. El registro de los retos fue `ok, ok`. Pedí otra pista en el vivero. El taller registró `support`, pero el informe contabilizó **1 de 1 sin ayuda** y el historial general tenía cero sesiones.

La ayuda de un reto vive en [el componente de práctica](../../src/world/course/CourseScreen.tsx#L331) hasta avanzar. [La misión](../../src/world/garden/GardenScreen.tsx#L105) anota el resultado del tema al completar el segundo reto, antes del taller. El resumen general usa sesiones e intentos distintos de estas marcas.

**Cambio propuesto** — Guardar si vio la solución o pidió apoyo en cuanto ocurre. Mantener el logro y la flor. Para comprobar autonomía, ofrecer otro ejemplo equivalente. Mostrar por separado «Resolvió los dos retos sin pistas» y «Usó ayuda en el taller». Integrar el tiempo activo sin duplicarlo al reanudar. Probar también el cierre tras responder mal y antes de pulsar «Siguiente».

### 3. Hacer que el taller compruebe lo aprendido

Configuré seis temas para un examen de Ciencias de 4.º. Completé cuatro paradas con una recarga en la tercera. Investigar con variables, plantas con flor, adaptaciones y cadenas alimentarias terminaron las cuatro veces con el mismo imán y la misma respuesta, el clip de hierro. En la misión siguiente sí aparecieron primero los dos temas restantes.

[El taller](../../src/world/garden/Workshop.tsx) recibe la materia y el curso, sin el índice del tema. [El generador](../../src/world/garden/workshops.ts) tiene un experimento de Ciencias por curso. Matemáticas cambia cantidades en un mismo vivero. Lengua, Inglés e Historia rotan tres secuencias por curso y materia según flores y posición.

| Materia | Ejemplo de transferencia al taller |
|---|---|
| Ciencias | Elegir qué necesita la planta, predecir el cambio y comparar dos macetas. En una cadena alimentaria, retirar un eslabón y explicar el efecto. |
| Matemáticas | Elegir entre juntar, quitar y formar grupos antes del cálculo. Variar la incógnita y dejar el reparto para cuando se haya trabajado. En 4.º el generador de problemas ya puede elegir división desde el nivel inicial. |
| Lengua | Ordenar las pistas de una historia y señalar la frase que permite deducir el desenlace. |
| Inglés | Escuchar una indicación y colocar objetos. Cambiar los objetos y las posiciones en la repetición. |
| Historia | Ordenar hechos y elegir cuál explica el siguiente, con imágenes antes que fechas en los primeros cursos. |

En 1.º y 2.º empezaría con dos opciones visibles y una instrucción oral breve. En 3.º y 4.º pediría una predicción. En 5.º y 6.º añadiría un caso nuevo que obligue a justificarla. Hasta tener un taller específico, es preferible una aplicación breve del tema a repetir una actividad ajena cuatro veces.

## Otros hallazgos

| Situación comprobada | Mejora y criterio de aceptación |
|---|---|
| Anoté un examen de Matemáticas en el calendario escolar y otro de Ciencias en el plan del jardín para el mismo día. El jardín solo ofreció Ciencias. [Calendario](../../src/adult/child/SchoolExamsCard.tsx) y [plan](../../src/adult/child/GardenPlanner.tsx) guardan datos distintos. | Una fecha introducida una sola vez debe ser visible desde ambos recorridos. Identificar los temas pendientes cuando el examen supera cuatro paradas. |
| Dejé el jardín abierto y avancé el reloj al día siguiente del examen. Incluso al cambiar la duración seguía disponible hasta recargar. | Recalcular el día al volver a la pantalla y antes de iniciar una misión. Mantener la misión ya empezada. |
| Tras pulsar «Cerrar misión» y recargar inmediatamente, reapareció en 3 de 3 intentos. Esperando a ver «Empezar misión» se cerró en 2 de 2. | Mostrar que se está guardando, confirmar el cierre al terminar la escritura y probar interrupciones. No observé pérdida de temas terminados. |
| Tres prácticas autónomas repartidas en dos días activan el aviso de tres prácticas en días distintos. La función comprueba que haya más de un día. | Exigir tres fechas o indicar exactamente cuántos días hubo. |
| En 375 × 720, «Empezar misión» empezó a 753 px con cinco minutos y a 936 px con veinte. Hay una indicación de desplazamiento. Con letra grande, «Continuar» comenzó a 719 px. | Priorizar empezar o continuar antes de la lista completa. Comprobar que se ve sin desplazarse y que no tapa contenido. |
| La ilustración muestra hasta doce flores. Los capítulos vuelven a empezar tras seis misiones y la colección conserva los recuerdos iniciales. | Tras la sexta misión, ofrecer un cambio elegido por la niña que permanezca visible. Mostrar el recuento aunque se reduzcan distracciones. |

## Alcance y resultados

- Compilación local de producción y 110 pruebas automatizadas de jardín, curso, contenidos y correo superadas. Ocho recorridos Playwright superados en Chromium con cuatro tamaños y configuraciones de dispositivo. Los recorridos existentes cubren 2.º y 4.º.
- En pruebas adicionales de navegador preparé perfiles ficticios directamente en el paso de taller y completé las 30 combinaciones de materia y curso, con errores, pistas y rectificación. Sin desbordamiento horizontal en las pantallas medidas a 375 px con letra grande. Apareció el arcoíris al contribuir dos perfiles de 3.º y 4.º. Cada perfil empezó con su propio recuento.
- Generé 20 variantes por cada uno de los 624 temas usando los cinco niveles. Las 37.440 tarjetas tenían enunciado, respuesta y formato compatible. En las de opciones, la respuesta estaba presente y no había opciones idénticas. Esto comprueba la estructura. La exactitud didáctica de cada pregunta requiere revisión de contenido.
- Con la aplicación ya almacenada en el navegador, desconecté la red, recargué, dibujé en la pizarra, resolví los dos retos y terminé el vivero de 4.º. Al recargar apareció el segundo capítulo.
- Las simulaciones de treinta días son casos extremos para detectar fallos. No permiten estimar el comportamiento de las niñas. Quedan fuera la sincronización entre dispositivos reales, Safari físico, calidad de la voz, tiempos reales de resolución y comprensión observada.

## Prueba breve con las niñas

1. Abrir el jardín sin explicar dónde pulsar. Observar si identifican cómo empezar o continuar.
2. Dejar que elijan una materia. Antes de tocar una opción preguntar «¿Qué crees que va a pasar y por qué?». Observar si usan el dibujo para razonar.
3. Tras una pista, cambiar un dato o una situación y preguntar «¿Cómo lo harías ahora?». Anotar si pueden explicar el procedimiento sin ver la respuesta anterior.
4. Al día siguiente, preguntar qué recuerdan del tema y de la historia por separado. Registrar el tiempo real, dónde pidieron ayuda y qué elegirían repetir.

## Nueva comprobación tras las cinco fases

Se repitió la simulación de 4.º con cinco asignaturas, sin preferencias ni exámenes y con ayuda en cada parada. Cada sesión representa un día y cada combinación de tema y asignatura se cuenta una sola vez. Los resultados describen variedad de práctica. No miden aprendizaje real.

| Duración estimada | Temas antes | Temas después | Materias después |
|---|---:|---:|---:|
| 5 min | 1 | 15 | 5 |
| 10 min | 2 | 23 | 5 |
| 20 min | 4 | 43 | 5 |

La prueba de Ciencias ahora recorre Dos macetas, El viaje del polen, El cuaderno de campo sobre adaptaciones y En la pradera. Al volver al examen se ofrecen primero los dos temas restantes. Tras ver una solución, reanudar y pedir ayuda en el vivero, se registraron cero prácticas autónomas de una y un taller con ayuda. El control de inicio de cinco y veinte minutos quedó dentro de la pantalla de 375 × 720. La prueba de cierre con recarga inmediata se repitió tres veces, con tres cierres conservados.

Se mantienen pendientes la observación con las niñas, las voces en sus dispositivos y la sincronización entre dispositivos reales.
