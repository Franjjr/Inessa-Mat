# Mi temario de 1.º a 6.º

[Visor de temas, ejemplos y proyectos](../repasitos-temario.html)

## Cómo revisarlo en familia

En «Familia → Ver informe → Correo del bosque» se activan los talleres de Historia, Lengua e Inglés cuando la materia no tiene un selector propio. En 3.º, Lengua e Inglés se eligen en «Asignaturas». En «Temario → Avances y próximo tema» puedes proponer un tema por materia. Se mantiene como sugerencia hasta que la niña lo termine. El selector anterior de clases guiadas de Matemáticas sigue siendo independiente.

En el inicio infantil entra en «Mi temario» desde la asignatura o abre su taller y pulsa «Mi temario». «Hoy» lleva directamente al siguiente tema en Ciencias y en Matemáticas de 1.º, 5.º y 6.º. Para las demás materias se conservan también los recorridos anteriores. La aventura, las clases guiadas, la prueba inicial y los exámenes antiguos tienen sus propios contenidos y métricas. Practicar estos temas no cambia la nota de un examen.

| Materia | Temas por curso | Total | Qué observar |
| --- | --- | ---: | --- |
| Matemáticas | 30 hasta 4.º y 36 en 5.º y 6.º | 192 | ¿Explica por qué elige esa operación y comprueba el resultado? |
| Lengua | 18 | 108 | ¿Localiza la pista en el texto y escribe o cuenta algo propio? |
| Inglés | 18 | 108 | ¿Entiende el mensaje y puede usarlo en otra conversación? |
| Ciencias | 18 | 108 | ¿Distingue lo que esperaba de lo que ha observado? |
| Historia, geografía y convivencia | 18 | 108 | ¿Puede situar hechos y lugares y explicar de dónde sale un dato? |

Hay 90 proyectos, uno en cada trimestre de cada materia y curso. La niña marca si ha hecho el trabajo y si lo ha explicado. Es una declaración de realización. La calidad del trabajo oral, escrito o experimental requiere observarlo en casa.

Cada tema incluye un ejemplo y dos retos. Las cantidades de Matemáticas se generan al jugar. Las otras cuatro materias rotan ejemplos, alternativas y sentido de la pregunta dentro de un banco finito. Después de practicar tres temas de un trimestre, «Mezclar tres temas» permite repasarlos sin ver primero el ejemplo. Un error o pedir ayuda devuelve el tema al repaso del día siguiente. El intervalo tras prácticas independientes aumenta a 1, 3, 7 y 14 días. «Recordado» requiere al menos dos aciertos completos sin ayuda separados en el tiempo. Repetir el mismo día no aumenta ese nivel. Es un indicador de práctica, no una calificación escolar.

## Alcance curricular

El [Real Decreto 157/2022, artículo 10 y anexo II](https://www.boe.es/buscar/act.php?id=BOE-A-2022-3296) organiza los saberes básicos y criterios por ciclo. La secuencia de Repasitos por curso y trimestre es orientativa. Ciencias e Historia se reparten contenidos de Conocimiento del Medio. En Inglés se trabaja la primera lengua extranjera. Esta edición cubre las cinco materias de la aplicación. Quedan fuera las demás áreas escolares y la verificación con una programación autonómica, un centro o una editorial concretos.

Se han consultado también la [historia constitucional del Congreso](https://constitucion.congreso.es/otras-constituciones/constituciones-espanolas) y la [incorporación de España a las Comunidades Europeas](https://barcelona.spain.representation.ec.europa.eu/qui-som/espanya-la-ue_es).

## Mantenimiento

Las unidades están en `src/content/course`. Las claves guardadas incluyen curso, asignatura e índice. Mantener el orden de las unidades o migrar sus índices si cambia la secuencia. Los proyectos usan índices negativos. El perfil guarda el resultado y la fecha, sin respuestas escritas ni grabaciones. El visor HTML es una instantánea local para revisión.

## Revisión de las fases 1 a 3

[Visor de lecturas, variantes y ejemplos de seguimiento](../repasitos-razonamiento.html)

Las tres fases se integran en «Mi temario» para las cinco materias de 1.º a 6.º. El visor anterior recoge la primera versión. Para contrastar la nueva, utiliza el enlace de esta sección. Las sesiones antiguas, la aventura y las pruebas de nivel mantienen su funcionamiento.

### Acompañamiento

La app distingue el paso concreto que requirió otro intento o ayuda. Una equivocación en la elección del plan puede sugerir un dibujo en el próximo problema incluso si el cálculo posterior fue correcto. Una dificultad de reconstrucción devuelve una tarea más sencilla antes de pedir otra respuesta libre. La señal de una actividad describe lo que se observó en ella. Por ejemplo, contestar deprisa no permite saber si alguien leyó el enunciado.

En «Familia → Ver informe → Correo del bosque → Temario → Cómo acompañar» aparecen sugerencias basadas en las últimas ocho actividades terminadas de cada materia y curso. Los resultados se guardan por perfil en claves de progreso con prefijo `guia`, curso, materia, instante, día, índice y códigos de los pasos. Los índices negativos identifican cada una de las tres lecturas de forma independiente de las claves `curso` de los proyectos. El seguimiento nuevo no almacena las palabras escritas ni grabaciones.

### Variedad en los repasos

- Los 432 temas de Lengua, Ciencias, Historia e Inglés tienen una pista o situación alternativa para el primer repaso. En ocasiones se cambia la pregunta conservando el concepto de la respuesta. Conviene mantener el orden de las unidades al editar `src/content/course/transfer.ts`.
- En los 192 temas de Matemáticas se combinan el cálculo habitual, la comparación con una cantidad, la comprobación de una propuesta, la construcción con cifras y la elección de un intervalo.
- Las otras materias combinan asociación directa e inversa, comprobación, reconstrucción con fichas, escritura cuando procede y descarte. En 1.º y 2.º, al invertir el sentido de una pregunta o ante respuestas extensas, se ofrecen fichas en lugar de exigir escritura exacta.
- Los formatos rotan en sucesivas visitas. Si un paso costó trabajo, la siguiente práctica puede simplificarse. El banco de ejemplos es finito. En la escritura se compara con una forma esperada. Si la niña propone una formulación equivalente, puede usar la pista y comprobar la versión del tema.

### Leer y descubrir

Cada trimestre tiene una propuesta de lectura. Hay 72 textos y 18 itinerarios de problemas variables, con escenarios compartidos. El texto se puede escuchar. En Inglés se puede ocultar para practicar comprensión oral y recuperarlo cuando se desee. En Matemáticas se pide identificar cantidades, elegir el plan, localizar la frase que lo justifica y calcular. Las preguntas finales de conversación quedan abiertas para la familia.

Prueba sugerida en 4.º de Matemáticas, primer trimestre. Resuelve la primera pregunta, elige sumar de nuevo lo recibido y observa el esquema. Corrige el plan y termina el cálculo. Al volver a entrar en esa lectura debe aparecer la sugerencia de dibujar el problema en el paso de elegir el plan. Después prueba una lectura de Ciencias de otro perfil y comprueba que la ayuda es independiente.

## El jardín de Lumi · fases 4 a 9

[Ver el recorrido con capturas](../repasitos-jardin.html)

De 1.º a 6.º, la misión combina las asignaturas activas del perfil o permite escoger una. Para incluir Lengua, Inglés e Historia, comprueba los permisos y talleres del informe familiar. Cada cinco minutos estimados se propone una parada con un ejemplo, dos retos y un taller. La duración es orientativa. Cada taller toma el tema de la parada. Según el contenido propone plantar, elegir una operación, experimentar, asociar pistas o reconstruir una secuencia. Los formatos se reutilizan con contenido de cada tema.

El jardín tiene 18 capítulos. Tras la sexta flor se puede elegir un nido, un farol o un molinillo. A partir de la duodécima crecen los banderines y más adelante aparecen estrellas. La historia comienza otra vuelta al completar el capítulo 18. Para que aparezca el arcoíris, activa la colaboración en los dos perfiles de la misma familia y termina una misión con cada uno en la misma semana, desde el lunes. Cada perfil conserva sus flores y su propio progreso. Los caminos del sol y la luna elegidos al completar la última misión de cada perfil determinan la propuesta de juego en equipo.

En Familia → Ver informe → Correo del bosque, selecciona una asignatura y guarda sus días, objetivo semanal, temas y fecha de examen. La prioridad de examen empieza siete días antes y acaba al terminar ese día. Los cambios se aplican al iniciar otra misión. El informe cuenta días distintos de práctica y compara los últimos 30 días con los 30 anteriores a partir de las prácticas del temario y el jardín. Las señales de dificultad y facilidad orientan a la familia.

En Matemáticas de 3.º, las páginas 7 a 48 del cuaderno de Inessa sugieren práctica relacionada. Para otros libros, usa los títulos del índice, escritos o leídos desde una foto. La primera descarga del lector requiere conexión. Revisa el texto, elige los temas sugeridos y guarda el plan. Solo se guardan las selecciones y ajustes del plan. Una página por sí sola no identifica el contenido de un libro desconocido.

Para probar la reanudación, abre primero la app con conexión y espera a que se instale la caché. Entra en el jardín, completa el primer reto, guarda y sal. Desconecta la red, recarga y continúa. Se conserva el paso alcanzado. Los trazos de la pizarra y las respuestas a medio escribir son temporales. Las voces disponibles dependen del dispositivo.

### Qué cambia en el seguimiento

- La misión mixta ordena por examen próximo, tema pedido, día preferido, objetivos y última práctica. Dentro de cada materia el repaso conserva su fecha. Tras dos visitas al mismo tema, la siguiente parada abre espacio para cambiar. Cada tercera práctica da preferencia a un tema nuevo si queda alguno y la familia no ha acotado el temario.
- El calendario de exámenes del cole y el plan del jardín se muestran juntos. Los exámenes del cole abren su temario y sus simulacros originales. Los del jardín usan el catálogo por curso y preparan hasta cuatro temas por misión, empezando por los menos recientes. Los dos catálogos mantienen sus identificadores y sus resultados propios.
- Si se consulta una pista, se ve la solución o se rectifica un error, el reto conserva esa información al salir. Los dos retos se contabilizan aparte del taller. El informe de talleres recoge los nuevos registros desde esta actualización. El historial general usa el tiempo de juego por materia y cierra el tramo al salir o cambiar de asignatura.
- Para reproducir las comprobaciones principales, ejecuta `npm test -- src/world/garden` y `npx playwright test tests/e2e/jardin.spec.ts`. El caso de 2.º comprueba el informe después de ver una solución y reanudar. El de 3.º comprueba el móvil y el cierre. El de 4.º llega al laboratorio desde un plan de examen.
