export interface StructureMeta {
  label: string;
  type: string;
}

export const STRUCTURE_META: Record<string, StructureMeta> = {
  'Femur.r': { label: 'Femur', type: 'Bone' },
  'Tibia.r': { label: 'Tibia', type: 'Bone' },
  'Fibula.r': { label: 'Fibula', type: 'Bone' },
  'Patella.r': { label: 'Patella', type: 'Bone' },
  'Hip bone.r': { label: 'Hip bone', type: 'Bone' },
  'Vastus lateralis muscle.r': { label: 'Vastus lateralis', type: 'Muscle' },
  'Vastus medialis muscle.r': { label: 'Vastus medialis', type: 'Muscle' },
  'Tibialis anterior muscle.r': { label: 'Tibialis anterior', type: 'Muscle' },
  'Fascia lata.r': { label: 'Fascia lata', type: 'Fascia' },
  'Iliotibial tract.r': { label: 'Iliotibial tract', type: 'Fascia' },
  'Femoral artery.r': { label: 'Femoral artery', type: 'Artery' },
  'Popliteal artery.r': { label: 'Popliteal artery', type: 'Artery' },
  'Great saphenous vein.r': { label: 'Great saphenous vein', type: 'Vein' },
  'Femoral vein.r': { label: 'Femoral vein', type: 'Vein' },
  'Schiatic nerve.r': { label: 'Sciatic nerve', type: 'Nerve' },
  'Femoral nerve.r': { label: 'Femoral nerve', type: 'Nerve' },
  'Tibial nerve.r': { label: 'Tibial nerve', type: 'Nerve' },
  'Common fibular nerve.r': { label: 'Common fibular nerve', type: 'Nerve' },
};

export const TYPE_COLORS: Record<string, string> = {
  Bone: '#cdb98f',
  Muscle: '#e0857a',
  Fascia: '#e6cf7e',
  Nerve: '#f0dd79',
  Artery: '#e0726a',
  Vein: '#6f8fe0',
  Ligament: '#bcd07e',
  Bursa: '#9ad0c0',
  Unknown: '#9aa3b5',
};

export const HIGHLIGHT_COLOR = '#43e35b';

const SIDE_SUFFIX = /\s*\.[rl]$/i;

export function prettyName(raw: string): string {
  return String(raw)
    .replace(SIDE_SUFFIX, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const TYPE_KEYWORDS: [string, string[]][] = [
  ['Muscle', ['muscle', 'vastus', 'gastrocnemius', 'soleus', 'femoris', 'semitendinosus', 'semimembranosus', 'gluteus', 'sartorius', 'gracilis', 'adductor', 'pectineus', 'tensor fasciae', 'rectus', 'tibialis', 'fibularis', 'peroneus', 'popliteus', 'plantaris', 'piriformis', 'gemellus', 'iliacus', 'psoas', 'extensor', 'flexor', 'abductor', 'lumbrical', 'interossei', 'quadriceps']],
  ['Nerve', ['nerve', 'plexus', 'rami', 'ramus']],
  ['Artery', ['artery', 'arteries', 'arterial', 'aorta']],
  ['Vein', ['vein', 'venous']],
  ['Fascia', ['fascia', 'tract', 'septum', 'aponeurosis', 'retinaculum']],
  ['Ligament', ['ligament']],
  ['Bursa', ['bursa', 'sheath', 'recess']],
  ['Bone', ['bone', 'femur', 'tibia', 'fibula', 'patella', 'phalanx', 'metatarsal', 'calcaneus', 'talus', 'cuboid', 'cuneiform', 'navicular', 'sacrum', 'coccyx', 'vertebra', 'sesamoid']],
];

export function inferType(raw: string): string {
  const n = String(raw).toLowerCase();
  for (const [type, kws] of TYPE_KEYWORDS) {
    if (kws.some((k) => n.includes(k))) return type;
  }
  return 'Unknown';
}

export function metaFor(name: string | null | undefined): StructureMeta {
  if (!name) return { label: '', type: 'Unknown' };
  return STRUCTURE_META[name] || { label: prettyName(name), type: inferType(name) };
}

export const KNEE_MESHES = new Set<string>([
  'Patella.r', 'Femur.r', 'Tibia.r',
  'Art cart of femur distal end.r', 'Art cart of patella.r',
  'Art cart of tibia proximal end.r', 'Anterior cruciate ligament.r',
  'Posterior cruciate ligament.r', 'Lateral meniscus.r', 'Medial meniscus.r',
  'Synovial membranes of knee.r', 'Articular capsule of knee joint.r',
  'Lateral patellar retinaculum (horizontal part).r',
  'Lateral patellar retinaculum (vertical part).r',
  'Medial patellar retinaculum (horizontal part).r',
  'Medial patellar retinaculum (vertical part).r',
  'Fibular collateral ligament.r', 'Infrapatellar fat pad.r',
  'Quadriceps common tendon and patellar ligament.r',
]);

export interface AnatomySection {
  icon: string;
  title: string;
  color: string;
  text: string;
}

export const ANATOMY_SECTIONS: AnatomySection[] = [
  { icon: '🦴', title: 'Bones', color: '#cdb98f', text: 'Formed by the distal femur, proximal tibia, and patella. The patella glides in the femoral trochlear groove during flexion and extension.' },
  { icon: '🔗', title: 'Ligaments', color: '#bcd07e', text: 'ACL, PCL, MCL and LCL stabilise the joint, preventing abnormal translation and rotation under load.' },
  { icon: '🩻', title: 'Menisci', color: '#9ad0c0', text: 'C-shaped fibrocartilage pads that absorb shock and improve congruency between the femoral condyles and the tibial plateau.' },
  { icon: '💧', title: 'Synovial joint', color: '#7aa0e8', text: 'The largest synovial joint in the body — synovial fluid lubricates and nourishes the articular cartilage.' },
  { icon: '📐', title: 'Range of motion', color: '#e0857a', text: 'Flexion 0–135°, full extension (close-packed / most stable), and slight axial rotation when flexed.' },
];
