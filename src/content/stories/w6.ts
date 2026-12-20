/* World 6 — El Jardín del Arcoíris. Guardian: el Hada Iris (fairy). Predicament: fog. Letter N. */
import { ask, cast, narrate, say, scene, story } from './dsl'

export const w6Arrival = story('w6-arrival', 'Un jardín sin colores', [
  scene('rainbow-garden', [cast('lumi', 'sad', 'left'), cast('companion', 'surprised', 'center')], [
    narrate('¡Qué tristeza! El Jardín del Arcoíris está completamente gris.'),
    narrate('La niebla de Borrón ha borrado sus siete colores.'),
    say('companion', '¡Hala, qué niebla tan espesa! ¡Voy a ver qué hay dentro!', 'cheer'),
    say('lumi', '¡{pet}, no entres en la niebla!', 'worried'),
  ]),
  scene('rainbow-garden', [cast('lumi', 'worried', 'left'), cast('companion', 'sad', 'center', 'fog')], [
    narrate('Demasiado tarde. La niebla envuelve a {pet} y le roba todos sus colores.', 'whoosh'),
    say('companion', '¡Estoy gris! ¡Gris de la cabeza a los pies! ¡Qué aburrimiento!', 'sad'),
  ]),
  scene('rainbow-garden', [cast('lumi', 'happy', 'left'), cast('companion', 'sad', 'center', 'fog'), cast('fairy', 'worried', 'right')], [
    say('fairy', 'Soy el Hada Iris. Un arcoíris tiene 7 colores y una semana tiene 7 días.', 'worried'),
    say('fairy', 'Tengo 7 parterres y cada uno lleva 7 colores. ¡Sin la tabla del 7 no sé cuántos botes necesito!', 'sad'),
    narrate('—La tabla del 7 es la más difícil… —dice {child} en voz bajita.'),
    say('lumi', '¿{cg:Segura|Seguro}? Mira bien… ¡ya te sabes casi toda!', 'happy'),
    say('fairy', 'Si pintas mi jardín con la tabla del 7, el cristal rosa será tuyo.', 'talk'),
    say('lumi', 'Los parterres del jardín están partidos en partes iguales. ¡Son fracciones!', 'happy'),
    say('companion', '¡Y píntame a mí también, porfa! ¡Con muchos colores!', 'sad'),
  ]),
])

export const w6Mid = story('w6-mid', 'La rima del arcoíris', [
  scene('rainbow-garden', [cast('companion', 'sad', 'left', 'fog'), cast('fairy', 'happy', 'center'), cast('borron', 'happy', 'right')], [
    say('borron', '¡Ji, ji! ¿Siete por siete? ¡Esa no se la sabe nadie!', 'happy'),
    say('fairy', '¡Claro que sí! Siete por siete, cuarenta y nueve…', 'happy'),
    ask('Hay 49 botes en siete filas iguales. Tapamos una fila de siete. ¿Cuántos se ven?', ['48', '42', '35'], 1, 'Se ven 42. Destapamos los siete y volvemos a 49. ¡Y el arcoíris llueve!', 'fairy'),
    say('borron', 'Vaya… Todos se saben rimas menos yo.', 'sad', 'whoosh'),
    say('companion', '¡Mira! ¡La punta de mi nariz ya es de color rosa!', 'happy'),
  ]),
])

export const w6Rescue = story('w6-rescue', 'Siete colores', [
  scene('rainbow-garden', [cast('lumi', 'happy', 'left'), cast('companion', 'surprised', 'center', 'fog'), cast('fairy', 'cheer', 'right')], [
    say('fairy', '¡Mi jardín vuelve a tener colores! Cuarenta y nueve botes: justo los que hacían falta.', 'cheer'),
    narrate('Una lluvia de colores cae sobre {pet}: rojo, naranja, amarillo, verde, azul, añil y violeta.', 'rescue'),
  ]),
  scene('rainbow-garden', [cast('lumi', 'happy', 'left'), cast('companion', 'cheer', 'center'), cast('fairy', 'happy', 'right')], [
    say('companion', '¡Vuelvo a tener mis colores! ¡Gracias, {child}! ¡Eres {cg:una artista|un artista}!', 'cheer'),
    say('fairy', 'Para ti, el cristal rosa. ¡Que tu vida tenga siempre siete colores!', 'happy', 'crystal'),
    say('lumi', 'La letra del jardín es la N.', 'cheer', 'sparkle'),
    say('companion', '¿Una N? ¡Como Numeria!', 'think'),
  ]),
])
