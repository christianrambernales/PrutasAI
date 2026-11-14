import en from '../i18n/en.json';
import fil from '../i18n/fil.json';
import { strings, STRING_REVIEW_STATUS } from '../i18n/strings';

describe('i18n dictionary key parity', () => {
  it('has identical keys in en and fil dictionaries', () => {
    const enKeys = Object.keys(en).sort();
    const filKeys = Object.keys(fil).sort();
    expect(enKeys).toEqual(filKeys);
  });

  it('includes all prototype v2 keys in en.json and fil.json', () => {
    const requiredPrototypeKeys = [
      'prototypeLocalOffline',
      'prototypeGreeting',
      'prototypeTagline',
      'prototypeTakeChoosePhoto',
      'prototypePhotoStorageBlurb',
      'prototypeCameraAction',
      'prototypeGalleryAction',
      'prototypeRecentActivity',
      'prototypeViewHistory',
      'prototypeCropProfiles',
      'prototypeEncyclopedia',
      'prototypeObservationPrompt',
      'prototypeObservationSub',
      'prototypeObsBetter',
      'prototypeObsSame',
      'prototypeObsWorse',
      'prototypeObsUnsure',
      'prototypeSaveObservation',
      'prototypeDemoTestButton',
      'prototypeIllustrativeNotice',
      'prototypeNoModelWeightsHeadline',
      'prototypeNoModelWeightsBlurb',
    ];

    for (const key of requiredPrototypeKeys) {
      expect(en).toHaveProperty(key);
      expect(fil).toHaveProperty(key);
      expect((en as Record<string, string>)[key]).toBeTruthy();
      expect((fil as Record<string, string>)[key]).toBeTruthy();
    }
  });

  it('includes all prototype v2 keys in strings.ts for both EN and FIL', () => {
    const enStrings = strings('EN');
    const filStrings = strings('FIL');

    const requiredPrototypeKeys = [
      'prototypeLocalOffline',
      'prototypeGreeting',
      'prototypeTagline',
      'prototypeTakeChoosePhoto',
      'prototypePhotoStorageBlurb',
      'prototypeCameraAction',
      'prototypeGalleryAction',
      'prototypeRecentActivity',
      'prototypeViewHistory',
      'prototypeCropProfiles',
      'prototypeEncyclopedia',
      'prototypeObservationPrompt',
      'prototypeObservationSub',
      'prototypeObsBetter',
      'prototypeObsSame',
      'prototypeObsWorse',
      'prototypeObsUnsure',
      'prototypeSaveObservation',
      'prototypeDemoTestButton',
      'prototypeIllustrativeNotice',
      'prototypeNoModelWeightsHeadline',
      'prototypeNoModelWeightsBlurb',
    ] as const;

    const enDict = enStrings as unknown as Record<string, unknown>;
    const filDict = filStrings as unknown as Record<string, unknown>;
    for (const key of requiredPrototypeKeys) {
      expect(enDict).toHaveProperty(key);
      expect(filDict).toHaveProperty(key);
      expect(enDict[key]).toBeTruthy();
      expect(filDict[key]).toBeTruthy();
    }
  });
});

describe('Dictionary parity, review flags, and plain language (P1-7, P1-8, C14)', () => {
  const enStrings = strings('EN');
  const filStrings = strings('FIL');

  it('has a review flag entry for every string key', () => {
    for (const key of Object.keys(enStrings) as Array<keyof typeof enStrings>) {
      expect(STRING_REVIEW_STATUS[key]).toBeDefined();
      expect(typeof STRING_REVIEW_STATUS[key].reviewed).toBe('boolean');
      if (STRING_REVIEW_STATUS[key].domain === 'agronomic') {
        expect(STRING_REVIEW_STATUS[key].reviewed).toBe(false);
      }
    }
  });

  it('contains no developer jargon (SQLite, YOLO, Geo-tag, Record ID, weights) or banned advice terms in user strings', () => {
    const forbidden = /\b(SQLite|YOLO|YOLOv11|Geo-tag|Record ID|weights|diagnosis|prescription|certified|DA-BPI|DA\/BPI|Sigatoka)\b/i;
    for (const val of Object.values(enStrings)) {
      if (typeof val === 'string') expect(val).not.toMatch(forbidden);
    }
    for (const val of Object.values(filStrings)) {
      if (typeof val === 'string') expect(val).not.toMatch(forbidden);
    }
    for (const val of Object.values(en)) {
      if (typeof val === 'string') expect(val).not.toMatch(forbidden);
    }
    for (const val of Object.values(fil)) {
      if (typeof val === 'string') expect(val).not.toMatch(forbidden);
    }
  });

  it('contains no parenthetical English code-switching in Filipino labels', () => {
    const codeSwitch = /\((Recent Activity|Start Monitoring|Sample Scenario|Moderate|Tentative Indication|Decision-Support|Guest|Cloud Ready|Optional|Pipeline Stages|Trash[^)]*|Location|Language|Camera|English)\)/i;
    for (const val of Object.values(filStrings)) {
      if (typeof val === 'string') expect(val).not.toMatch(codeSwitch);
    }
    for (const val of Object.values(fil)) {
      if (typeof val === 'string') expect(val).not.toMatch(codeSwitch);
    }
  });
});
