// All the letters: who gets each one, where the door is, what it says, what it pays and what it changes.

/**
 * at: the door. who/people: who opens it and what kind of folk. hours: a door that keeps lamp hours. after: letters
 * that must have had their answer before this one is written, whether they arrived or came too late.
 */
const list = [
  { id: 'miller', to: 'THE MILLER', place: 'The Great Mill, Windrow', people: 'hare', at: [606, 402], stamps: 12, change: 'canal-fills', words: 'Dear Miller, the ditch behind my house has been dry for nine years. Please open the sluice.' },
  { id: 'carter', to: 'THE CARTER', place: 'Bridge Street, Longspan', people: 'otter', at: [1058, 341], stamps: 12, change: 'dry-road', words: 'The dry canal is the only level road we have. Please keep the water out of it, and pave the rest.' },
  { id: 'bridge-keeper', to: 'THE BRIDGE-KEEPER', place: 'West Quay, Longspan', people: 'otter', at: [871, 338], stamps: 10, change: 'bridge-street', after: ['forester'], words: 'You can put it down now. We have all stopped quarrelling.' },
  { id: 'forester', to: 'THE FORESTER', place: 'Low Meadow, Helter', people: 'ram', at: [74, 424], stamps: 8, change: 'the-avenue', words: 'From overhead your wood looks like a wall. Could it be a door?' },
  { id: 'rope-maker', to: 'THE ROPE-MAKER', place: 'Quarry Floor, Tierwick', people: 'badger', at: [337, 332], stamps: 10, change: 'rope-crane-bridge', words: 'How long is a piece of string? Long enough to reach my sister, I hope. She lives above you.' },
  { id: 'station-master', to: 'THE STATION MASTER', place: 'Windrow Halt', people: 'mole', at: [562, 330], stamps: 9, change: 'rail-open', after: ['miller'], words: 'The cow has left the line. She asks to be remembered to you.' },
  { id: 'cowherd', to: 'THE COWHERD', place: 'Orchard Halt, Ringlet', people: 'pig', at: [568, 966], stamps: 9, change: 'green-lane', after: ['miller'], words: 'The cow wants her walk back, and so do I. Could the rails go, and the grass stay?' },
  { id: 'lamplighter', to: 'THE LAMPLIGHTER', place: 'Quill Yard, Inkwell', people: 'magpie', at: [158, 972], stamps: 14, change: 'inkwell-lights', hours: 'dark', after: ['forester'], words: 'I can see your town at night, or rather I cannot. Would you?' },
  { id: 'cider-maker', to: 'THE CIDER-MAKER', place: 'The Pear, Ringlet', people: 'pig', at: [472, 948], stamps: 12, change: 'pear-chimney', after: ['miller'], words: 'Your chimney is cold and my cup is empty. These facts are related.' },
  { id: 'compass-warden', to: 'THE COMPASS WARDEN', place: 'Needle Court, Quarters', people: 'heron', at: [808, 958], stamps: 12, change: 'stone-causeway', after: ['bridge-keeper'], words: 'Which way is north from here? I ask from directly above you.' },
  { id: 'pier-mason', to: 'THE PIER MASON', place: 'Pier Foot, Midmeet', people: 'mole', at: [1126, 1126], stamps: 15, change: 'rope-pear-viaduct', after: ['cider-maker'], words: 'We built our half. We can hear you on the other side of the keystone. Hello.' },
  { id: 'ink-boiler', to: 'THE INK-BOILER', place: 'Margin West', people: 'magpie', at: [147, 1257], stamps: 12, change: 'ink-chimney', after: ['lamplighter'], words: 'Sixteen bottles of blue, please, and one of the other blue.' },
  { id: 'shepherd', to: 'THE SHEPHERD', place: 'Sheepwash, Helter', people: 'ram', at: [1192, 269], stamps: 8, change: 'sheep-spell', after: ['forester'], words: 'My daughter is learning to read and we live on the ceiling. Could the flock help?' },
  { id: 'chalk-cutter', to: 'THE CHALK-CUTTER', place: 'Chalk Corner, Tierwick', people: 'badger', at: [453, 299], stamps: 9, change: 'chalk-hare', after: ['rope-maker'], words: 'The hill opposite us is very green and very empty. We have an idea.' },
  { id: 'smoker', to: 'THE FISH-SMOKER', place: 'East Quay, Longspan', people: 'otter', at: [1043, 338], stamps: 10, change: 'quay-chimney', after: ['bridge-keeper'], words: 'Two dozen kippers, and do not hurry. Slow smoke is best.' },
  { id: 'barn-aunt', to: 'AUNT BARLEY', place: 'Long Barns, Windrow', people: 'hare', at: [751, 363], stamps: 9, change: 'sun-field', hours: 'light', after: ['station-master'], words: 'It is grey under the viaduct. Plant something yellow where I can see it.' },
  { id: 'kiln-hand', to: 'THE KILN HAND', place: 'The Cutting, Midmeet', people: 'mole', at: [1119, 894], stamps: 11, change: 'cut-chimney', after: ['compass-warden'], words: 'Four thousand bricks. I am building a very small house very carefully.' },
  { id: 'map-binder', to: 'THE MAP-BINDER', place: 'Blotter Cross, Inkwell', people: 'magpie', at: [158, 899], stamps: 14, change: 'rope-quill-needle', after: ['lamplighter', 'compass-warden'], words: 'A map is only paper until somebody pulls the two ends together.' },
  { id: 'bee-keeper', to: 'THE BEE-KEEPER', place: 'Orchard Gate, Ringlet', people: 'pig', at: [411, 887], stamps: 10, change: 'blossom', hours: 'light', after: ['cider-maker'], words: 'The bees are awake and asking questions.' },
  { id: 'fruit-carter', to: 'THE FRUIT-CARTER', place: 'Margin South, Ringlet', people: 'pig', at: [477, 1297], stamps: 12, change: 'orchard-ride', after: ['cider-maker'], words: 'Going round your orchard takes longer than eating it.' },
  { id: 'boat-builder', to: 'THE BOAT-BUILDER', place: 'Ink Lock', people: 'magpie', at: [91, 654], stamps: 10, change: 'regatta', after: ['miller', 'forester'], words: 'Something level goes all the way round the world now. Is there anything with a sail to go on it?' },
  { id: 'lock-keeper', to: 'THE LOCK-KEEPER', place: 'Stone Lock, Quarters', people: 'heron', at: [771, 644], stamps: 10, change: 'west-bridge', after: ['smoker'], words: 'The shore road has a hole in it exactly the shape of my cart.' },
  { id: 'gilder', to: 'THE GILDER', place: 'North Mark, Quarters', people: 'heron', at: [808, 890], stamps: 13, change: 'pennants', after: ['compass-warden', 'barn-aunt'], words: 'We steer by your compass up here. It has gone rather dull.' },
  { id: 'poppy-man', to: 'THE POPPY MAN', place: 'Margin East, Quarters', people: 'heron', at: [813, 1269], stamps: 11, change: 'flower-star', after: ['gilder'], words: 'We have no stars, living inside. Could you grow one?' },
  { id: 'night-watch', to: 'THE NIGHT WATCH', place: 'Margin North, Midmeet', people: 'mole', at: [1119, 1277], stamps: 14, change: 'far-lights', hours: 'dark', after: ['pier-mason', 'ink-boiler'], words: 'The edge of the world is no place to leave unlit.' },
  { id: 'printer', to: 'THE PRINTER', place: 'The Last Page', people: 'magpie', at: [306, 1385], stamps: 30, change: 'last-page', after: ['night-watch', 'poppy-man', 'map-binder'], words: 'Everything on the map is true now, thanks to one person. Please add the name.' },
];

export const LETTERS = Object.fromEntries(list.map((letter) => [letter.id, { after: [], ...letter, around: letter.at[0], along: letter.at[1] }]));
export const LETTER_COUNT = list.length;

/** The four letters in the satchel on the first morning: the first is a short ride away, and two of them exclude each other. */
export const FIRST_LETTERS = ['forester', 'miller', 'carter', 'rope-maker'];
