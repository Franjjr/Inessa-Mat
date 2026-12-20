import type { CharacterId } from '@/types'

type Motif =
  'leaf' | 'flower' | 'drop' | 'note' | 'star' | 'heart' | 'flake' | 'fish' | 'shell' | 'flame' | 'gem' | 'moon'
type Gift = [string, Motif, string]
type Memory = { host: Exclude<CharacterId, 'companion' | 'narrator'>; prompt: string; gifts: [Gift, Gift] }

export const memories: Record<string, Memory> = {
  w1: {
    host: 'owl',
    prompt: '¡Uh, uh! Se hace de noche. ¿Qué dejamos para que las hadas encuentren el camino?',
    gifts: [
      ['Hojas luminosas', 'leaf', 'Las hojas se encienden al pisarlas. ¡Hasta las orugas han salido a pasear!'],
      ['Flores farolillo', 'flower', 'Cada flor guarda una luciérnaga. Las hadas ya ven el camino hasta casa.'],
    ],
  },
  w2: {
    host: 'frog',
    prompt: '¡Croac! La orilla está muy callada. ¿Cómo llamamos a mis renacuajos?',
    gifts: [
      [
        'Gotas de lluvia',
        'drop',
        '¡Plin, plan! Cada gota toca el río como un tambor. Los renacuajos saltan al compás.',
      ],
      ['Una canción', 'note', '¡Do, re, croac! Los renacuajos asoman la cabeza y cantan conmigo.'],
    ],
  },
  w3: {
    host: 'ladybug',
    prompt: '¡Seis patitas y ni un paso de baile! ¿Qué hacemos en la fiesta de la cueva?',
    gifts: [
      ['Baile de estrellas', 'star', 'Las estrellas giran en el techo. ¡Mis seis patitas dan vueltas sin tropezar!'],
      ['Un coro', 'note', 'Las mariquitas cantan y el eco responde. ¡Parece que somos el doble!'],
    ],
  },
  w4: {
    host: 'polarbear',
    prompt: '¡Brrr! El chocolate está listo. ¿Cómo decoramos las tazas de nuestros invitados?',
    gifts: [
      ['Copos de azúcar', 'flake', 'Los copos flotan un instante. ¡Hay una ventisca diminuta en mi taza!'],
      ['Corazones de nata', 'heart', '¡Me ha quedado un bigote de nata! ¿También tienes uno?'],
    ],
  },
  w5: {
    host: 'octopus',
    prompt: 'Tengo ocho brazos y solo una idea. ¡Abramos un teatro bajo el agua! ¿Quién sale primero?',
    gifts: [
      ['Peces bailarines', 'fish', 'Los peces dibujan ochos con la cola. Aplaudo con mis ocho brazos.'],
      ['Conchas cantoras', 'shell', 'Las conchas se abren y cantan como las olas. ¡Otra, otra!'],
    ],
  },
  w6: {
    host: 'fairy',
    prompt: 'Una nube se ha llevado el color del sendero. ¿Cómo lo pintamos?',
    gifts: [
      ['Un jardín de flores', 'flower', 'Las abejas siguen los pétalos y dibujan un arcoíris en el aire.'],
      ['Una lluvia de colores', 'drop', 'Cada charco tiene un color distinto. ¡Al saltar mezclo dos y aparece otro!'],
    ],
  },
  w7: {
    host: 'dragon',
    prompt: '¡Achís! He apagado el horno de la forja. ¿Qué ponemos en la entrada para guiar a los artesanos?',
    gifts: [
      ['Llamas pequeñas', 'flame', 'Soplo con cuidado. Las llamitas se saludan y el camino se vuelve naranja.'],
      ['Gemas brillantes', 'gem', 'Las gemas reflejan la luz del volcán. ¡Ahora puedo estornudar sin apagar nada!'],
    ],
  },
  w8: {
    host: 'queen',
    prompt: 'El castillo abre sus puertas. ¿Qué brillará en las banderas para recordar nuestra aventura?',
    gifts: [
      ['Lunas de oro', 'moon', 'Las lunas se mecen con el viento. Esta noche habrá cuentos en todas las torres.'],
      ['Corazones', 'heart', 'Cada corazón representa una amistad. Hasta Borrón ha cosido uno en su capa.'],
    ],
  },
}

export function giftKey(grade: number, id: string, choice: number, when = Date.now()) {
  return `recuerdo:${grade}:${id}:${when}:${choice}`
}
export function souvenir(flags: Record<string, boolean>, grade: number, id: string) {
  const prefix = `recuerdo:${grade}:${id}:`
  const key = Object.keys(flags)
    .filter((k) => flags[k] && k.startsWith(prefix))
    .sort()
    .at(-1)
  return key ? memories[id]?.gifts[Number(key.split(':').at(-1))] : undefined
}
