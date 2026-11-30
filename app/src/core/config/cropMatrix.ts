/**
 * Thesis Table 3.3.6 Crop & Disease Applicability Matrix (P1-13, C2, C3, C9, C10).
 *
 * Single typed configuration source for supported crops, allowed disease classes,
 * result template routing, confidence gating, and botanical/pathogen metadata.
 * Variety classification is intentionally excluded.
 */

export const SUPPORTED_CROPS = ['banana', 'mango', 'papaya'] as const;

export type SupportedCrop = (typeof SUPPORTED_CROPS)[number];

export type DiseaseClassKey =
  | 'anthracnose'
  | 'black_spot'
  | 'ring_spot'
  | 'scab'
  | 'fruit_rot'
  | 'stem_end_rot'
  | 'healthy';

export type ResultTemplateKind = 'disease' | 'awareness' | 'healthy';

/** Minimum fruit detector confidence required before disease analysis proceeds. */
export const FRUIT_CONFIDENCE_THRESHOLD = 0.9;

/** Minimum disease detector confidence required before presenting a disease result. */
export const DISEASE_CONFIDENCE_THRESHOLD = 0.8;

/** Exact per-crop disease class scope from Thesis Table 3.3.6. */
export const CROP_DISEASE_MATRIX: Record<SupportedCrop, readonly DiseaseClassKey[]> = {
  mango: ['anthracnose', 'scab', 'fruit_rot', 'stem_end_rot', 'healthy'],
  banana: ['anthracnose', 'fruit_rot', 'healthy'],
  papaya: ['anthracnose', 'black_spot', 'ring_spot', 'healthy'],
};

const TEMPLATE_BY_CLASS: Record<DiseaseClassKey, ResultTemplateKind> = {
  anthracnose: 'disease',
  black_spot: 'disease',
  ring_spot: 'disease',
  scab: 'disease',
  fruit_rot: 'awareness',
  stem_end_rot: 'awareness',
  healthy: 'healthy',
};

export interface CropMetadata {
  key: SupportedCrop;
  scientificName: string;
  nameEn: string;
  nameFil: string;
  emoji: string;
}

export const CROP_METADATA: Record<SupportedCrop, CropMetadata> = {
  banana: {
    key: 'banana',
    scientificName: 'Musa spp.',
    nameEn: 'Banana',
    nameFil: 'Saging',
    emoji: '🍌',
  },
  mango: {
    key: 'mango',
    scientificName: 'Mangifera indica',
    nameEn: 'Mango',
    nameFil: 'Mangga',
    emoji: '🥭',
  },
  papaya: {
    key: 'papaya',
    scientificName: 'Carica papaya',
    nameEn: 'Papaya',
    nameFil: 'Papaya',
    emoji: '🍈',
  },
};

export interface DiseaseMetadata {
  key: DiseaseClassKey;
  scientificName: string | null;
  nameEn: string;
  nameFil: string;
  template: ResultTemplateKind;
}

export const DISEASE_METADATA: Record<DiseaseClassKey, DiseaseMetadata> = {
  anthracnose: {
    key: 'anthracnose',
    scientificName: 'Colletotrichum spp.',
    nameEn: 'Anthracnose',
    nameFil: 'Antraknos',
    template: 'disease',
  },
  black_spot: {
    key: 'black_spot',
    scientificName: 'Asperisporium caricae',
    nameEn: 'Black Spot',
    nameFil: 'Itim na Batik',
    template: 'disease',
  },
  ring_spot: {
    key: 'ring_spot',
    scientificName: 'Papaya ringspot virus (PRSV)',
    nameEn: 'Ring Spot',
    nameFil: 'Ring Spot',
    template: 'disease',
  },
  scab: {
    key: 'scab',
    scientificName: 'Elsinoe mangiferae',
    nameEn: 'Scab',
    nameFil: 'Langib',
    template: 'disease',
  },
  fruit_rot: {
    key: 'fruit_rot',
    scientificName: 'Lasiodiplodia / Phytophthora spp.',
    nameEn: 'Fruit Rot',
    nameFil: 'Pagkabulok ng Bunga',
    template: 'awareness',
  },
  stem_end_rot: {
    key: 'stem_end_rot',
    scientificName: 'Lasiodiplodia theobromae',
    nameEn: 'Stem-End Rot',
    nameFil: 'Pagkabulok sa Tangkay',
    template: 'awareness',
  },
  healthy: {
    key: 'healthy',
    scientificName: null,
    nameEn: 'Healthy',
    nameFil: 'Malusog',
    template: 'healthy',
  },
};

export function isSupportedCrop(crop: string): crop is SupportedCrop {
  return (SUPPORTED_CROPS as readonly string[]).includes(crop);
}

export function isValidClassForCrop(crop: SupportedCrop, cls: string): cls is DiseaseClassKey {
  const allowed = CROP_DISEASE_MATRIX[crop];
  return Array.isArray(allowed) && (allowed as readonly string[]).includes(cls);
}

export function getTemplateForClass(crop: SupportedCrop, cls: DiseaseClassKey): ResultTemplateKind | null {
  if (!isValidClassForCrop(crop, cls)) {
    return null;
  }
  return TEMPLATE_BY_CLASS[cls];
}

export function getSupportedClassesForCrop(crop: SupportedCrop): readonly DiseaseClassKey[] {
  return CROP_DISEASE_MATRIX[crop];
}

export function getCropMetadata(crop: SupportedCrop): CropMetadata {
  return CROP_METADATA[crop];
}

export function getDiseaseMetadata(cls: DiseaseClassKey): DiseaseMetadata {
  return DISEASE_METADATA[cls];
}

export function getCropScientificName(crop: SupportedCrop): string {
  return CROP_METADATA[crop].scientificName;
}

export function getDiseaseScientificName(cls: DiseaseClassKey): string | null {
  return DISEASE_METADATA[cls].scientificName;
}
