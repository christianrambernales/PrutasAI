import React from 'react';
import { Platform, View, ViewStyle } from 'react-native';
import { COLORS } from '../tokens';

/**
 * Icons drawn from layout primitives so the app carries no icon or SVG
 * dependency. The name/size/colour API is the contract the screens use — the
 * drawing can be swapped for real vector paths later without touching them.
 */

export type IconName =
  | 'home' | 'cloud' | 'cloudRain' | 'chat' | 'history' | 'camera' | 'gear'
  | 'chevronRight' | 'chevronLeft' | 'chevronDown' | 'arrowLeft' | 'close'
  | 'check' | 'plus' | 'search' | 'send' | 'sparkle' | 'warning' | 'info'
  | 'refresh' | 'trash' | 'download' | 'pin' | 'droplet' | 'mountain' | 'sun'
  | 'leaf' | 'thermometer' | 'trendingDown' | 'wifi' | 'wifiOff' | 'globe'
  | 'shield' | 'package' | 'file' | 'calendar' | 'image' | 'menu' | 'moreHorizontal'
  | 'monitoring' | 'account' | 'user' | 'logout' | 'mail' | 'lock' | 'flip' | 'flash' | 'flashOff'
  | 'eye' | 'eyeOff' | 'records' | 'table' | 'chart' | 'layers';

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
}

const S = (style: ViewStyle, key: string | number) => <View key={key} style={style} />;

/** A rounded stroke of the given length and thickness. */
const bar = (
  key: string | number,
  color: string,
  w: number,
  h: number,
  style: ViewStyle = {},
): React.ReactElement =>
  S({ position: 'absolute', backgroundColor: color, width: w, height: h, borderRadius: Math.min(w, h) / 2, ...style }, key);

/** An outlined circle. */
const ring = (
  key: string | number,
  color: string,
  d: number,
  t: number,
  style: ViewStyle = {},
): React.ReactElement =>
  S({ position: 'absolute', width: d, height: d, borderRadius: d / 2, borderWidth: t, borderColor: color, ...style }, key);

const disc = (key: string | number, color: string, d: number, style: ViewStyle = {}): React.ReactElement =>
  S({ position: 'absolute', width: d, height: d, borderRadius: d / 2, backgroundColor: color, ...style }, key);

const triangle = (
  key: string | number,
  color: string,
  w: number,
  h: number,
  style: ViewStyle = {},
): React.ReactElement =>
  S({
    position: 'absolute', width: 0, height: 0, backgroundColor: 'transparent',
    borderLeftWidth: w / 2, borderRightWidth: w / 2, borderBottomWidth: h,
    borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: color,
    ...style,
  }, key);

/** Two adjacent borders on a rotated square — the classic chevron. */
const chevron = (key: string | number, color: string, s: number, t: number, deg: number, style: ViewStyle = {}) =>
  S({
    position: 'absolute', width: s, height: s,
    borderRightWidth: t, borderBottomWidth: t, borderColor: color,
    borderTopWidth: 0, borderLeftWidth: 0,
    transform: [{ rotate: `${deg}deg` }], ...style,
  }, key);

function draw(name: IconName, s: number, c: string): React.ReactElement[] {
  const t = Math.max(1.5, s * 0.085); // stroke weight
  const mid = s / 2;
  switch (name) {
    case 'user':
    case 'account':
      return [
        ring('head', c, s * 0.32, t, { left: s * 0.34, top: s * 0.08 }),
        S({ position: 'absolute', width: s * 0.7, height: s * 0.4, left: s * 0.15, top: s * 0.52, borderWidth: t, borderColor: c, borderTopLeftRadius: s * 0.3, borderTopRightRadius: s * 0.3, borderBottomLeftRadius: t, borderBottomRightRadius: t }, 'body'),
      ];
    case 'monitoring':
      return [
        bar('l', c, s * 0.18, t, { left: s * 0.06, top: mid - t / 2 }),
        bar('u1', c, s * 0.24, t, { left: s * 0.18, top: s * 0.38, transform: [{ rotate: '-58deg' }] }),
        bar('d', c, s * 0.48, t, { left: s * 0.24, top: s * 0.48, transform: [{ rotate: '68deg' }] }),
        bar('u2', c, s * 0.28, t, { left: s * 0.48, top: s * 0.56, transform: [{ rotate: '-60deg' }] }),
        bar('r', c, s * 0.2, t, { left: s * 0.72, top: mid - t / 2 }),
      ];
    case 'mail':
      return [
        S({ position: 'absolute', width: s * 0.86, height: s * 0.64, left: s * 0.07, top: s * 0.18, borderWidth: t, borderColor: c, borderRadius: t * 2 }, 'envelope'),
        chevron('fold', c, s * 0.4, t, 45, { left: s * 0.3, top: s * 0.08 }),
      ];
    case 'lock':
      return [
        ring('loop', c, s * 0.44, t, { left: s * 0.28, top: s * 0.06 }),
        S({ position: 'absolute', width: s * 0.7, height: s * 0.5, left: s * 0.15, top: s * 0.4, borderWidth: t, borderColor: c, borderRadius: t * 2 }, 'body'),
        bar('key', c, t, s * 0.15, { left: mid - t / 2, top: s * 0.57 }),
      ];
    case 'logout':
      return [
        S({ position: 'absolute', width: s * 0.45, height: s * 0.8, left: s * 0.08, top: s * 0.1, borderWidth: t, borderColor: c, borderRadius: t, borderRightWidth: 0 }, 'door'),
        bar('arrow', c, s * 0.6, t, { left: s * 0.3, top: mid - t / 2 }),
        chevron('tip', c, s * 0.26, t, -45, { left: s * 0.6, top: s * 0.37 }),
      ];
    case 'flip':
      return [
        S({
          position: 'absolute',
          width: s * 0.72,
          height: s * 0.72,
          left: s * 0.14,
          top: s * 0.14,
          borderRadius: s * 0.36,
          borderWidth: t,
          borderColor: c,
          borderLeftColor: 'transparent',
        }, 'arc'),
        bar('ah', c, s * 0.24, t, { left: s * 0.22, top: s * 0.33, transform: [{ rotate: '12deg' }] }),
        bar('av', c, t, s * 0.24, { left: s * 0.22, top: s * 0.11 }),
      ];
    case 'flash':
    case 'flashOff':
      return [
        bar('a', c, s * 0.55, t * 1.3, { left: s * 0.2, top: s * 0.28, transform: [{ rotate: '-55deg' }] }),
        bar('b', c, s * 0.45, t * 1.3, { left: s * 0.27, top: mid }),
        bar('c', c, s * 0.55, t * 1.3, { left: s * 0.25, top: s * 0.72, transform: [{ rotate: '-55deg' }] }),
        ...(name === 'flashOff'
          ? [bar('slash', c, s * 0.92, t, { left: s * 0.04, top: mid - t / 2, transform: [{ rotate: '45deg' }] })]
          : []),
      ];
    case 'home':
      return [
        S({ position: 'absolute', width: s * 0.62, height: s * 0.62, left: s * 0.19, top: s * 0.02,
          borderWidth: t, borderColor: c, borderRadius: t, transform: [{ rotate: '45deg' }] }, 'r'),
        S({ position: 'absolute', left: s * 0.16, top: s * 0.42, width: s * 0.68, height: s * 0.46,
          borderWidth: t, borderColor: c, borderTopWidth: 0, borderBottomLeftRadius: t * 1.5, borderBottomRightRadius: t * 1.5 }, 'b'),
        S({ position: 'absolute', left: s * 0.38, top: s * 0.58, width: s * 0.24, height: s * 0.3,
          borderWidth: t, borderColor: c, borderBottomWidth: 0 }, 'd'),
      ];
    case 'cloud':
    case 'cloudRain':
      return [
        ring('a', c, s * 0.4, t, { left: s * 0.1, top: s * 0.22 }),
        ring('b', c, s * 0.52, t, { left: s * 0.34, top: s * 0.1 }),
        bar('c', c, s * 0.62, t, { left: s * 0.19, top: s * 0.55 }),
        S({ position: 'absolute', left: s * 0.19, top: s * 0.52, width: s * 0.62, height: s * 0.14, backgroundColor: 'transparent' }, 'g'),
        ...(name === 'cloudRain'
          ? [bar('r1', c, t, s * 0.2, { left: s * 0.3, top: s * 0.72 }),
             bar('r2', c, t, s * 0.2, { left: s * 0.48, top: s * 0.78 }),
             bar('r3', c, t, s * 0.2, { left: s * 0.66, top: s * 0.72 })]
          : []),
      ];
    case 'chat':
      return [
        S({ position: 'absolute', left: s * 0.1, top: s * 0.14, width: s * 0.8, height: s * 0.6,
          borderWidth: t, borderColor: c, borderRadius: s * 0.22 }, 'b'),
        S({ position: 'absolute', left: s * 0.24, top: s * 0.66, width: s * 0.18, height: s * 0.18,
          borderWidth: t, borderColor: c, borderTopWidth: 0, borderRightWidth: 0,
          transform: [{ rotate: '-45deg' }] }, 't'),
      ];
    case 'history':
      return [
        ring('r', c, s * 0.86, t, { left: s * 0.07, top: s * 0.07 }),
        bar('h', c, t, s * 0.24, { left: mid - t / 2, top: s * 0.26 }),
        bar('m', c, s * 0.2, t, { left: mid - t / 2, top: mid - t / 2, transform: [{ translateX: s * 0.08 }] }),
      ];
    case 'camera':
      return [
        S({ position: 'absolute', left: s * 0.06, top: s * 0.26, width: s * 0.88, height: s * 0.58,
          borderWidth: t, borderColor: c, borderRadius: s * 0.16 }, 'b'),
        S({ position: 'absolute', left: s * 0.34, top: s * 0.12, width: s * 0.32, height: s * 0.16,
          borderWidth: t, borderColor: c, borderBottomWidth: 0, borderTopLeftRadius: t, borderTopRightRadius: t }, 'h'),
        ring('l', c, s * 0.32, t, { left: s * 0.34, top: s * 0.38 }),
      ];
    case 'gear': {
      // Eight teeth on a hub. Each tooth is a short bar inside a full-size
      // rotated box, so it orbits the centre — the same trick the sun icon
      // uses, and it avoids a masking disc that would assume a background
      // colour. The old drawing was two rings and four bars at the compass
      // points, which reads as a crosshair rather than a gear.
      const teeth = [0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
        <View
          key={`tooth${deg}`}
          style={{ position: 'absolute', width: s, height: s, transform: [{ rotate: `${deg}deg` }] }}
        >
          <View
            style={{
              position: 'absolute',
              left: mid - t * 0.9,
              top: s * 0.02,
              width: t * 1.8,
              height: s * 0.17,
              borderRadius: t * 0.5,
              backgroundColor: c,
            }}
          />
        </View>
      ));
      return [
        ...teeth,
        ring('body', c, s * 0.62, t, { left: s * 0.19, top: s * 0.19 }),
        ring('hub', c, s * 0.24, t, { left: s * 0.38, top: s * 0.38 }),
      ];
    }
    case 'chevronRight':
      return [chevron('c', c, s * 0.36, t, -45, { left: s * 0.28, top: s * 0.32 })];
    case 'chevronLeft':
      return [chevron('c', c, s * 0.36, t, 135, { left: s * 0.36, top: s * 0.32 })];
    case 'chevronDown':
      return [chevron('c', c, s * 0.36, t, 45, { left: s * 0.32, top: s * 0.28 })];
    case 'arrowLeft':
      return [
        chevron('c', c, s * 0.32, t, 135, { left: s * 0.14, top: mid - s * 0.16 }),
        bar('b', c, s * 0.62, t, { left: s * 0.2, top: mid - t / 2 }),
      ];
    case 'close':
      return [
        bar('a', c, s * 0.74, t, { left: s * 0.13, top: mid - t / 2, transform: [{ rotate: '45deg' }] }),
        bar('b', c, s * 0.74, t, { left: s * 0.13, top: mid - t / 2, transform: [{ rotate: '-45deg' }] }),
      ];
    case 'check':
      return [
        bar('a', c, s * 0.3, t, { left: s * 0.14, top: s * 0.56, transform: [{ rotate: '45deg' }] }),
        bar('b', c, s * 0.56, t, { left: s * 0.32, top: s * 0.48, transform: [{ rotate: '-50deg' }] }),
      ];
    case 'plus':
      return [
        bar('a', c, s * 0.66, t, { left: s * 0.17, top: mid - t / 2 }),
        bar('b', c, t, s * 0.66, { left: mid - t / 2, top: s * 0.17 }),
      ];
    case 'menu':
      return [
        bar('a', c, s * 0.74, t, { left: s * 0.13, top: s * 0.22 }),
        bar('b', c, s * 0.74, t, { left: s * 0.13, top: mid - t / 2 }),
        bar('c', c, s * 0.74, t, { left: s * 0.13, top: s * 0.72 }),
      ];
    case 'search':
      return [
        ring('r', c, s * 0.6, t, { left: s * 0.08, top: s * 0.08 }),
        bar('h', c, s * 0.3, t, { left: s * 0.6, top: s * 0.68, transform: [{ rotate: '45deg' }] }),
      ];
    case 'send':
      return [triangle('t', c, s * 0.72, s * 0.8, { left: s * 0.14, top: s * 0.1, transform: [{ rotate: '90deg' }] })];
    case 'sparkle':
      return [
        S({ position: 'absolute', left: s * 0.2, top: s * 0.2, width: s * 0.6, height: s * 0.6,
          backgroundColor: c, borderRadius: t, transform: [{ rotate: '45deg' }] }, 'a'),
        S({ position: 'absolute', left: s * 0.28, top: s * 0.28, width: s * 0.44, height: s * 0.44,
          backgroundColor: c, borderRadius: t }, 'b'),
      ];
    case 'warning':
      return [
        S({ position: 'absolute', left: s * 0.04, top: s * 0.12, width: s * 0.92, height: s * 0.76,
          borderWidth: t, borderColor: c, borderRadius: t * 1.2, transform: [{ rotate: '0deg' }],
          borderTopWidth: 0, borderLeftWidth: 0, borderRightWidth: 0 }, 'base'),
        S({ position: 'absolute', left: s * 0.16, top: s * 0.1, width: s * 0.62, height: s * 0.62,
          borderLeftWidth: t, borderTopWidth: t, borderColor: c, transform: [{ rotate: '45deg' }],
          borderTopLeftRadius: t }, 'v'),
        bar('l', c, t, s * 0.22, { left: mid - t / 2, top: s * 0.4 }),
        disc('d', c, t * 1.1, { left: mid - t * 0.55, top: s * 0.7 }),
      ];
    case 'info':
      return [
        ring('r', c, s * 0.86, t, { left: s * 0.07, top: s * 0.07 }),
        bar('l', c, t, s * 0.24, { left: mid - t / 2, top: s * 0.44 }),
        disc('d', c, t * 1.1, { left: mid - t * 0.55, top: s * 0.28 }),
      ];
    case 'refresh':
      return [
        S({ position: 'absolute', left: s * 0.1, top: s * 0.1, width: s * 0.8, height: s * 0.8,
          borderRadius: s * 0.4, borderWidth: t, borderColor: c, borderTopColor: 'transparent',
          transform: [{ rotate: '-40deg' }] }, 'r'),
        triangle('t', c, s * 0.3, s * 0.26, { left: s * 0.56, top: 0, transform: [{ rotate: '110deg' }] }),
      ];
    case 'trash':
      return [
        S({ position: 'absolute', left: s * 0.2, top: s * 0.26, width: s * 0.6, height: s * 0.62,
          borderWidth: t, borderColor: c, borderTopWidth: 0,
          borderBottomLeftRadius: t * 2, borderBottomRightRadius: t * 2 }, 'b'),
        bar('l', c, s * 0.8, t, { left: s * 0.1, top: s * 0.22 }),
        S({ position: 'absolute', left: s * 0.36, top: s * 0.08, width: s * 0.28, height: s * 0.14,
          borderWidth: t, borderColor: c, borderBottomWidth: 0 }, 'h'),
      ];
    case 'download':
      return [
        bar('l', c, t, s * 0.46, { left: mid - t / 2, top: s * 0.08 }),
        chevron('c', c, s * 0.28, t, 45, { left: s * 0.36, top: s * 0.36 }),
        S({ position: 'absolute', left: s * 0.14, top: s * 0.68, width: s * 0.72, height: s * 0.22,
          borderWidth: t, borderColor: c, borderTopWidth: 0,
          borderBottomLeftRadius: t * 1.6, borderBottomRightRadius: t * 1.6 }, 'b'),
      ];
    case 'pin':
      return [
        S({ position: 'absolute', left: s * 0.18, top: s * 0.06, width: s * 0.64, height: s * 0.64,
          borderWidth: t, borderColor: c, borderRadius: s * 0.32, borderBottomRightRadius: 0,
          transform: [{ rotate: '45deg' }] }, 'p'),
        ring('i', c, s * 0.24, t, { left: s * 0.38, top: s * 0.26 }),
      ];
    case 'droplet':
      return [
        S({ position: 'absolute', left: s * 0.2, top: s * 0.16, width: s * 0.6, height: s * 0.6,
          borderWidth: t, borderColor: c, borderRadius: s * 0.3, borderTopRightRadius: 0,
          transform: [{ rotate: '-45deg' }] }, 'd'),
      ];
    case 'mountain':
      // Solid, not hollowed with a background-coloured triangle: these icons
      // sit on surface, surfaceAlt and tinted cards alike, so nothing may
      // assume the colour behind it.
      return [triangle('a', c, s * 0.86, s * 0.68, { left: s * 0.07, top: s * 0.18 })];
    case 'sun': {
      // Each ray is a short bar inside a full-size rotated box, so it orbits
      // the centre instead of crossing it — no masking disc required.
      const rays = [0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
        <View
          key={`ray${deg}`}
          style={{ position: 'absolute', width: s, height: s, transform: [{ rotate: `${deg}deg` }] }}
        >
          <View
            style={{
              position: 'absolute',
              left: mid - t / 2,
              top: 0,
              width: t,
              height: s * 0.15,
              borderRadius: t / 2,
              backgroundColor: c,
            }}
          />
        </View>
      ));
      return [...rays, ring('r', c, s * 0.44, t, { left: s * 0.28, top: s * 0.28 })];
    }
    case 'leaf':
      return [
        S({ position: 'absolute', left: s * 0.16, top: s * 0.1, width: s * 0.68, height: s * 0.68,
          borderWidth: t, borderColor: c, borderRadius: s * 0.34,
          borderBottomLeftRadius: 0, transform: [{ rotate: '0deg' }] }, 'l'),
        bar('s', c, s * 0.5, t, { left: s * 0.06, top: s * 0.66, transform: [{ rotate: '-40deg' }] }),
      ];
    case 'thermometer':
      return [
        S({ position: 'absolute', left: s * 0.38, top: s * 0.06, width: s * 0.24, height: s * 0.56,
          borderWidth: t, borderColor: c, borderRadius: s * 0.12, borderBottomWidth: 0 }, 'b'),
        ring('r', c, s * 0.36, t, { left: s * 0.32, top: s * 0.56 }),
      ];
    case 'trendingDown':
      return [
        bar('a', c, s * 0.56, t, { left: s * 0.06, top: s * 0.38, transform: [{ rotate: '28deg' }] }),
        bar('b', c, s * 0.34, t, { left: s * 0.5, top: s * 0.6, transform: [{ rotate: '-32deg' }] }),
        bar('c', c, s * 0.26, t, { left: s * 0.66, top: s * 0.72 }),
        bar('d', c, t, s * 0.26, { left: s * 0.86, top: s * 0.5 }),
      ];
    case 'wifi':
    case 'wifiOff': {
      const arc = (k: string, d: number, top: number) =>
        S({ position: 'absolute', width: d, height: d, borderRadius: d / 2, borderWidth: t,
          borderColor: c, borderBottomColor: 'transparent', borderLeftColor: 'transparent',
          borderRightColor: 'transparent', left: (s - d) / 2, top }, k);
      return [
        arc('a1', s * 0.92, s * 0.06),
        arc('a2', s * 0.62, s * 0.24),
        arc('a3', s * 0.32, s * 0.42),
        disc('d', c, t * 1.2, { left: mid - t * 0.6, top: s * 0.76 }),
        ...(name === 'wifiOff'
          ? [bar('slash', c, s * 0.96, t, { left: s * 0.02, top: mid - t / 2, transform: [{ rotate: '45deg' }] })]
          : []),
      ];
    }
    case 'globe':
      return [
        ring('r', c, s * 0.86, t, { left: s * 0.07, top: s * 0.07 }),
        S({ position: 'absolute', left: s * 0.28, top: s * 0.07, width: s * 0.44, height: s * 0.86,
          borderWidth: t, borderColor: c, borderRadius: s * 0.22 }, 'e'),
        bar('h', c, s * 0.86, t, { left: s * 0.07, top: mid - t / 2 }),
      ];
    case 'shield':
      return [
        S({ position: 'absolute', left: s * 0.16, top: s * 0.08, width: s * 0.68, height: s * 0.8,
          borderWidth: t, borderColor: c, borderTopLeftRadius: t * 1.5, borderTopRightRadius: t * 1.5,
          borderBottomLeftRadius: s * 0.34, borderBottomRightRadius: s * 0.34 }, 's'),
      ];
    case 'package':
      return [
        S({ position: 'absolute', left: s * 0.12, top: s * 0.2, width: s * 0.76, height: s * 0.68,
          borderWidth: t, borderColor: c, borderRadius: t * 1.4 }, 'b'),
        bar('l', c, s * 0.76, t, { left: s * 0.12, top: s * 0.42 }),
        bar('v', c, t, s * 0.46, { left: mid - t / 2, top: s * 0.42 }),
      ];
    case 'file':
      return [
        S({ position: 'absolute', left: s * 0.18, top: s * 0.06, width: s * 0.64, height: s * 0.88,
          borderWidth: t, borderColor: c, borderRadius: t * 1.4 }, 'b'),
        bar('l1', c, s * 0.34, t, { left: s * 0.33, top: s * 0.4 }),
        bar('l2', c, s * 0.34, t, { left: s * 0.33, top: s * 0.58 }),
      ];
    case 'calendar':
      return [
        S({ position: 'absolute', left: s * 0.1, top: s * 0.16, width: s * 0.8, height: s * 0.76,
          borderWidth: t, borderColor: c, borderRadius: t * 1.4 }, 'b'),
        bar('h', c, s * 0.8, t, { left: s * 0.1, top: s * 0.38 }),
        bar('p1', c, t, s * 0.2, { left: s * 0.3, top: s * 0.04 }),
        bar('p2', c, t, s * 0.2, { left: s * 0.66, top: s * 0.04 }),
      ];
    case 'image':
      return [
        S({ position: 'absolute', left: s * 0.1, top: s * 0.14, width: s * 0.8, height: s * 0.72,
          borderWidth: t, borderColor: c, borderRadius: t * 1.6 }, 'b'),
        disc('s', c, s * 0.16, { left: s * 0.26, top: s * 0.3 }),
        triangle('m', c, s * 0.5, s * 0.3, { left: s * 0.34, top: s * 0.5 }),
      ];
    case 'moreHorizontal':
      return [
        disc('a', c, t * 1.3, { left: s * 0.16, top: mid - t * 0.65 }),
        disc('b', c, t * 1.3, { left: mid - t * 0.65, top: mid - t * 0.65 }),
        disc('c', c, t * 1.3, { left: s * 0.84 - t * 1.3, top: mid - t * 0.65 }),
      ];
    case 'eye':
    case 'eyeOff':
      return [
        S({
          position: 'absolute',
          left: s * 0.08,
          top: s * 0.24,
          width: s * 0.84,
          height: s * 0.52,
          borderWidth: t,
          borderColor: c,
          borderRadius: s * 0.36,
        }, 'outer'),
        ring('pupil', c, s * 0.28, t, { left: s * 0.36, top: s * 0.36 }),
        ...(name === 'eyeOff'
          ? [bar('slash', c, s * 0.88, t, { left: s * 0.06, top: mid - t / 2, transform: [{ rotate: '-35deg' }] })]
          : []),
      ];
    case 'records':
      return [
        S({
          position: 'absolute',
          left: s * 0.16,
          top: s * 0.12,
          width: s * 0.68,
          height: s * 0.78,
          borderWidth: t,
          borderColor: c,
          borderRadius: t * 1.5,
        }, 'sheet'),
        bar('r1', c, s * 0.36, t, { left: s * 0.32, top: s * 0.34 }),
        bar('r2', c, s * 0.36, t, { left: s * 0.32, top: s * 0.52 }),
        bar('r3', c, s * 0.24, t, { left: s * 0.32, top: s * 0.7 }),
      ];
    case 'table':
      return [
        S({
          position: 'absolute',
          left: s * 0.1,
          top: s * 0.14,
          width: s * 0.8,
          height: s * 0.72,
          borderWidth: t,
          borderColor: c,
          borderRadius: t * 1.4,
        }, 'grid'),
        bar('h1', c, s * 0.8, t, { left: s * 0.1, top: s * 0.38 }),
        bar('h2', c, s * 0.8, t, { left: s * 0.1, top: s * 0.62 }),
        bar('v1', c, t, s * 0.48, { left: s * 0.44, top: s * 0.38 }),
      ];
    case 'chart':
      return [
        bar('axisY', c, t, s * 0.74, { left: s * 0.14, top: s * 0.12 }),
        bar('axisX', c, s * 0.76, t, { left: s * 0.14, top: s * 0.84 }),
        bar('b1', c, s * 0.14, s * 0.28, { left: s * 0.28, top: s * 0.52 }),
        bar('b2', c, s * 0.14, s * 0.48, { left: s * 0.48, top: s * 0.32 }),
        bar('b3', c, s * 0.14, s * 0.38, { left: s * 0.68, top: s * 0.42 }),
      ];
    case 'layers':
      return [
        S({
          position: 'absolute',
          left: s * 0.22,
          top: s * 0.14,
          width: s * 0.56,
          height: s * 0.32,
          borderWidth: t,
          borderColor: c,
          borderRadius: t,
          transform: [{ rotate: '45deg' }, { scaleY: 0.65 }],
        }, 'top'),
        bar('mid', c, s * 0.66, t, { left: s * 0.17, top: s * 0.58 }),
        bar('bot', c, s * 0.66, t, { left: s * 0.17, top: s * 0.76 }),
      ];
    default:
      return [ring('r', c, s * 0.8, t, { left: s * 0.1, top: s * 0.1 })];
  }
}

function drawWebSvg(name: IconName, size: number, color: string): React.ReactNode | null {
  const Svg = 'svg' as unknown as React.ComponentType<Record<string, unknown>>;
  const Path = 'path' as unknown as React.ComponentType<Record<string, unknown>>;
  const Polygon = 'polygon' as unknown as React.ComponentType<Record<string, unknown>>;
  const Line = 'line' as unknown as React.ComponentType<Record<string, unknown>>;
  const Rect = 'rect' as unknown as React.ComponentType<Record<string, unknown>>;
  const Circle = 'circle' as unknown as React.ComponentType<Record<string, unknown>>;
  const Polyline = 'polyline' as unknown as React.ComponentType<Record<string, unknown>>;

  const isCameraStroke = name === 'flash' || name === 'flashOff' || name === 'image' || name === 'flip';
  const svgProps = {
    viewBox: '0 0 24 24',
    width: size,
    height: size,
    fill: 'none',
    stroke: color,
    strokeWidth: isCameraStroke ? 2.2 : 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  switch (name) {
    case 'home':
      return (
        <Svg {...svgProps}>
          <Path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
          <Polyline points="9 22 9 12 15 12 15 22" />
        </Svg>
      );
    case 'monitoring':
      return (
        <Svg {...svgProps}>
          <Polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </Svg>
      );
    case 'camera':
      return (
        <Svg {...svgProps}>
          <Path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
          <Circle cx="12" cy="13" r="4" />
        </Svg>
      );
    case 'chat':
      return (
        <Svg {...svgProps}>
          <Path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </Svg>
      );
    case 'account':
    case 'user':
      return (
        <Svg {...svgProps}>
          <Path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <Circle cx="12" cy="7" r="4" />
        </Svg>
      );
    case 'menu':
      return (
        <Svg {...svgProps}>
          <Line x1="3" y1="12" x2="21" y2="12" />
          <Line x1="3" y1="6" x2="21" y2="6" />
          <Line x1="3" y1="18" x2="21" y2="18" />
        </Svg>
      );
    case 'plus':
      return (
        <Svg {...svgProps}>
          <Line x1="12" y1="5" x2="12" y2="19" />
          <Line x1="5" y1="12" x2="19" y2="12" />
        </Svg>
      );
    case 'close':
      return (
        <Svg {...svgProps}>
          <Line x1="18" y1="6" x2="6" y2="18" />
          <Line x1="6" y1="6" x2="18" y2="18" />
        </Svg>
      );
    case 'send':
      return (
        <Svg {...svgProps}>
          <Line x1="22" y1="2" x2="11" y2="13" />
          <Polygon points="22 2 15 22 11 13 2 9 22 2" />
        </Svg>
      );
    case 'trash':
      return (
        <Svg {...svgProps}>
          <Polyline points="3 6 5 6 21 6" />
          <Path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </Svg>
      );
    case 'chevronRight':
      return (
        <Svg {...svgProps}>
          <Polyline points="9 18 15 12 9 6" />
        </Svg>
      );
    case 'chevronLeft':
      return (
        <Svg {...svgProps}>
          <Polyline points="15 18 9 12 15 6" />
        </Svg>
      );
    case 'chevronDown':
      return (
        <Svg {...svgProps}>
          <Polyline points="6 9 12 15 18 9" />
        </Svg>
      );
    case 'arrowLeft':
      return (
        <Svg {...svgProps}>
          <Line x1="19" y1="12" x2="5" y2="12" />
          <Polyline points="12 19 5 12 12 5" />
        </Svg>
      );
    case 'check':
      return (
        <Svg {...svgProps}>
          <Polyline points="20 6 9 17 4 12" />
        </Svg>
      );
    case 'search':
      return (
        <Svg {...svgProps}>
          <Circle cx="11" cy="11" r="8" />
          <Line x1="21" y1="21" x2="16.65" y2="16.65" />
        </Svg>
      );
    case 'refresh':
      return (
        <Svg {...svgProps}>
          <Polyline points="23 4 23 10 17 10" />
          <Path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
        </Svg>
      );
    case 'info':
      return (
        <Svg {...svgProps}>
          <Circle cx="12" cy="12" r="10" />
          <Line x1="12" y1="16" x2="12" y2="12" />
          <Line x1="12" y1="8" x2="12.01" y2="8" />
        </Svg>
      );
    case 'warning':
      return (
        <Svg {...svgProps}>
          <Path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
          <Line x1="12" y1="9" x2="12" y2="13" />
          <Line x1="12" y1="17" x2="12.01" y2="17" />
        </Svg>
      );
    case 'eye':
      return (
        <Svg {...svgProps}>
          <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
          <Circle cx="12" cy="12" r="3" />
        </Svg>
      );
    case 'eyeOff':
      return (
        <Svg {...svgProps}>
          <Path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
          <Line x1="1" y1="1" x2="23" y2="23" />
        </Svg>
      );
    case 'droplet':
      return (
        <Svg {...svgProps}>
          <Path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
        </Svg>
      );
    case 'layers':
      return (
        <Svg {...svgProps}>
          <Polygon points="12 2 2 7 12 12 22 7 12 2" />
          <Polyline points="2 17 12 22 22 17" />
          <Polyline points="2 12 12 17 22 12" />
        </Svg>
      );
    case 'table':
      return (
        <Svg {...svgProps}>
          <Rect x="3" y="3" width="18" height="18" rx="2" />
          <Line x1="3" y1="9" x2="21" y2="9" />
          <Line x1="9" y1="21" x2="9" y2="9" />
        </Svg>
      );
    case 'chart':
      return (
        <Svg {...svgProps}>
          <Line x1="18" y1="20" x2="18" y2="10" />
          <Line x1="12" y1="20" x2="12" y2="4" />
          <Line x1="6" y1="20" x2="6" y2="14" />
        </Svg>
      );
    case 'wifiOff':
      return (
        <Svg {...svgProps}>
          <Line x1="1" y1="1" x2="23" y2="23" />
          <Path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" />
          <Path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" />
          <Path d="M10.71 5.05A16 16 0 0 1 22.58 9" />
          <Path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88" />
          <Path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
          <Line x1="12" y1="20" x2="12.01" y2="20" />
        </Svg>
      );
    case 'globe':
      return (
        <Svg {...svgProps}>
          <Circle cx="12" cy="12" r="10" />
          <Line x1="2" y1="12" x2="22" y2="12" />
          <Path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
        </Svg>
      );
    case 'shield':
      return (
        <Svg {...svgProps}>
          <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </Svg>
      );
    case 'leaf':
      return (
        <Svg {...svgProps}>
          <Path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10z" />
          <Path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
        </Svg>
      );
    case 'thermometer':
      return (
        <Svg {...svgProps}>
          <Path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
        </Svg>
      );
    case 'sun':
      return (
        <Svg {...svgProps}>
          <Circle cx="12" cy="12" r="5" />
          <Line x1="12" y1="1" x2="12" y2="3" />
          <Line x1="12" y1="21" x2="12" y2="23" />
          <Line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
          <Line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
          <Line x1="1" y1="12" x2="3" y2="12" />
          <Line x1="21" y1="12" x2="23" y2="12" />
          <Line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
          <Line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
        </Svg>
      );
    case 'cloud':
      return (
        <Svg {...svgProps}>
          <Path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" />
        </Svg>
      );
    case 'cloudRain':
      return (
        <Svg {...svgProps}>
          <Line x1="16" y1="13" x2="16" y2="21" />
          <Line x1="8" y1="13" x2="8" y2="21" />
          <Line x1="12" y1="15" x2="12" y2="23" />
          <Path d="M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25" />
        </Svg>
      );
    case 'calendar':
      return (
        <Svg {...svgProps}>
          <Rect x="3" y="4" width="18" height="18" rx="2" />
          <Line x1="16" y1="2" x2="16" y2="6" />
          <Line x1="8" y1="2" x2="8" y2="6" />
          <Line x1="3" y1="10" x2="21" y2="10" />
        </Svg>
      );
    case 'history':
      return (
        <Svg {...svgProps}>
          <Circle cx="12" cy="12" r="10" />
          <Polyline points="12 6 12 12 16 14" />
        </Svg>
      );
    case 'records':
      return (
        <Svg {...svgProps}>
          <Path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <Polyline points="14 2 14 8 20 8" />
          <Line x1="16" y1="13" x2="8" y2="13" />
          <Line x1="16" y1="17" x2="8" y2="17" />
        </Svg>
      );
    case 'pin':
      return (
        <Svg {...svgProps}>
          <Path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
          <Circle cx="12" cy="10" r="3" />
        </Svg>
      );
    case 'mail':
      return (
        <Svg {...svgProps}>
          <Path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
          <Polyline points="22 6 12 13 2 6" />
        </Svg>
      );
    case 'lock':
      return (
        <Svg {...svgProps}>
          <Rect x="3" y="11" width="18" height="11" rx="2" />
          <Path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </Svg>
      );
    case 'logout':
      return (
        <Svg {...svgProps}>
          <Path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
          <Polyline points="16 17 21 12 16 7" />
          <Line x1="21" y1="12" x2="9" y2="12" />
        </Svg>
      );
    case 'mountain':
      return (
        <Svg {...svgProps}>
          <Path d="M8 3l4 8 5-5 5 15H2L8 3z" />
        </Svg>
      );
    case 'package':
      return (
        <Svg {...svgProps}>
          <Path d="M16.5 9.4l-9-5.19M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
          <Polyline points="3.27 6.96 12 12.01 20.73 6.96" />
          <Line x1="12" y1="22.08" x2="12" y2="12" />
        </Svg>
      );
    case 'download':
      return (
        <Svg {...svgProps}>
          <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <Polyline points="7 10 12 15 17 10" />
          <Line x1="12" y1="15" x2="12" y2="3" />
        </Svg>
      );
    case 'flash':
      return (
        <Svg {...svgProps}>
          <Polygon points="10 3 19 3 13.5 11 18.5 11 6.5 21 10 12 5.5 12 10 3" />
        </Svg>
      );
    case 'flashOff':
      return (
        <Svg {...svgProps}>
          <Polygon points="10 3 19 3 13.5 11 18.5 11 6.5 21 10 12 5.5 12 10 3" />
          <Line x1="3" y1="3" x2="21" y2="21" />
        </Svg>
      );
    case 'image':
      return (
        <Svg {...svgProps}>
          <Rect x="3" y="3" width="18" height="18" rx="5" />
          <Circle cx="15.5" cy="8.5" r="1.5" />
          <Polyline points="3.5 17 9.5 11.5 14 16 20.5 10" />
        </Svg>
      );
    case 'flip':
      return (
        <Svg {...svgProps}>
          <Path d="M6 8a8 8 0 1 1-1.5 6" />
          <Polyline points="6 3.5 6 8.5 11 9.5" />
        </Svg>
      );
    default:
      return null;
  }
}

export function Icon({ name, size = 22, color = COLORS.text }: IconProps) {
  if (Platform.OS === 'web') {
    const webSvg = drawWebSvg(name, size, color);
    if (webSvg) {
      return <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>{webSvg}</View>;
    }
  }
  return <View style={{ width: size, height: size }}>{draw(name, size, color)}</View>;
}
