// app/src/core/config/__tests__/cropMatrix.test.ts
import {
  CROP_DISEASE_MATRIX,
  DISEASE_CONFIDENCE_THRESHOLD,
  FRUIT_CONFIDENCE_THRESHOLD,
  SUPPORTED_CROPS,
  getTemplateForClass,
  isValidClassForCrop,
} from '../cropMatrix';
import { assessSeverity } from '../../severity';

describe('Thesis Table 3.3.6 crop and disease matrix (P1-13, C3, C9, C11)', () => {
  it('supports only banana, mango, and papaya and sets 90% fruit / 80% disease confidence thresholds', () => {
    expect(SUPPORTED_CROPS).toEqual(['banana', 'mango', 'papaya']);
    expect(FRUIT_CONFIDENCE_THRESHOLD).toBe(0.9);
    expect(DISEASE_CONFIDENCE_THRESHOLD).toBe(0.8);
  });

  it('enforces exact disease classes per crop from Table 3.3.6', () => {
    expect(CROP_DISEASE_MATRIX.mango).toEqual([
      'anthracnose', 'scab', 'fruit_rot', 'stem_end_rot', 'healthy',
    ]);
    expect(CROP_DISEASE_MATRIX.banana).toEqual([
      'anthracnose', 'fruit_rot', 'healthy',
    ]);
    expect(CROP_DISEASE_MATRIX.papaya).toEqual([
      'anthracnose', 'black_spot', 'ring_spot', 'healthy',
    ]);
  });

  it('rejects out-of-scope diseases such as sigatoka or banana ring_spot', () => {
    expect(isValidClassForCrop('banana', 'sigatoka')).toBe(false);
    expect(isValidClassForCrop('banana', 'ring_spot')).toBe(false);
    expect(isValidClassForCrop('papaya', 'fruit_rot')).toBe(false);
    expect(isValidClassForCrop('mango', 'black_spot')).toBe(false);
  });

  it('maps classes to disease, awareness, or healthy result templates', () => {
    expect(getTemplateForClass('mango', 'anthracnose')).toBe('disease');
    expect(getTemplateForClass('mango', 'fruit_rot')).toBe('awareness');
    expect(getTemplateForClass('mango', 'stem_end_rot')).toBe('awareness');
    expect(getTemplateForClass('banana', 'healthy')).toBe('healthy');
    expect(getTemplateForClass('banana', 'scab')).toBeNull();
  });

  it('grades severity as mild, moderate, or severe', () => {
    expect(assessSeverity({ width: 10, height: 10 }, { width: 100, height: 100 })).toEqual({
      severity: 'mild',
      percent: 1,
    });
  });
});
