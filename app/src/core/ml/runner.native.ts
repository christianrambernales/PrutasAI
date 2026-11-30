import type { OnDeviceInferenceRunner } from './runner';

/**
 * Native (Android/iOS) LiteRT runtime requires a native module (e.g.
 * `react-native-fast-tflite`) and custom dev/release build. Until that native
 * module is installed, native stays honestly unavailable.
 */
export const onDeviceInferenceRunner: OnDeviceInferenceRunner = {
  available: false,
  async predictFruit() {
    throw new Error('On-device LiteRT inference is not available on this native build.');
  },
  async predictDisease() {
    throw new Error('On-device LiteRT inference is not available on this native build.');
  },
};
