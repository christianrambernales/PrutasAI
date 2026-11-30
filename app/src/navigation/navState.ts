/**
 * Navigation is four tabs with a per-session stack of detail screens on top.
 * Kept as a pure reducer so the routing rules are testable without a renderer,
 * and so no navigation dependency is needed for an offline-first app.
 */

export type TabKey = 'home' | 'monitoring' | 'chat' | 'account';

export type CaptureTarget =
  | { type: 'baseline'; crop?: 'banana' | 'mango' | 'papaya'; label?: string }
  | { type: 'checkpoint'; sessionId: string; dayNumber: 5 | 10 }
  | { type: 'chatPhoto' };

export interface SavedResultAnalysis {
  photoUri: string;
  cropKey: 'banana' | 'mango' | 'papaya' | null;
  cropConfidencePct: number | null;
  diseaseKey: string | null;
  lesionPercent: number | null;
  bbox: { x: number; y: number; width: number; height: number } | null;
  boxes?: Array<{ x: number; y: number; width: number; height: number }>;
  gradCamUri: string | null;
}

export type Route =
  | { name: 'capture'; target?: CaptureTarget }
  /** A photo the user just took, before any pipeline has run on it. */
  | { name: 'captureResult'; scanId: string; photoUri: string; view?: 'summary' | 'photo' }
  | { name: 'result'; scanId: string; analysis?: SavedResultAnalysis }
  | { name: 'varietyInfo'; fruitKey: string }
  | { name: 'monitoring'; sessionId: string; dayNumber?: 5 | 10; stagedPhotoUri?: string }
  | { name: 'settings' }
  | { name: 'privacy' }
  | { name: 'modelStatus' }
  | { name: 'locationPicker' }
  | { name: 'account' }
  | { name: 'history' }
  | { name: 'climate' }
  | { name: 'login' }
  | { name: 'forgotPassword' }
  | { name: 'signup' }
  | { name: 'trash' }
  | { name: 'resetPassword' };

export interface NavState {
  tab: TabKey;
  stack: Route[];
}

export type NavAction =
  | { type: 'selectTab'; tab: TabKey }
  | { type: 'push'; route: Route }
  /** Swaps the top of the stack, so the camera does not sit behind its result. */
  | { type: 'replace'; route: Route }
  | { type: 'back' };

export const initialNav: NavState = { tab: 'home', stack: [] };

export function navReducer(state: NavState, action: NavAction): NavState {
  switch (action.type) {
    case 'selectTab':
      return { tab: action.tab, stack: [] };
    case 'push':
      return { ...state, stack: [...state.stack, action.route] };
    case 'replace':
      return state.stack.length === 0
        ? { ...state, stack: [action.route] }
        : { ...state, stack: [...state.stack.slice(0, -1), action.route] };
    case 'back':
      if (state.stack.length > 0) {
        return { ...state, stack: state.stack.slice(0, -1) };
      }
      if (state.tab !== 'home') {
        return initialNav;
      }
      return state;
  }
}

export function currentRoute(state: NavState): Route | null {
  return state.stack.length === 0 ? null : state.stack[state.stack.length - 1];
}

export function canGoBack(state: NavState): boolean {
  return state.stack.length > 0 || state.tab !== 'home';
}
