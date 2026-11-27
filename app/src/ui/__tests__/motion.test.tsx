import React, { useState } from 'react';
import { AccessibilityInfo, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import {
  AnimatedProgressBar,
  ContentSwapView,
  ExpandableSection,
  isMotionInstant,
  RouteTransitionView,
  ScalePressable,
  setReducedMotionOverride,
  StaggeredItem,
  useReducedMotion,
} from '../motion';

describe('motion primitives', () => {
  afterEach(async () => {
    await act(async () => {
      setReducedMotionOverride(null);
    });
  });

  it('does not disable app animations just because OS AccessibilityInfo reports reduce motion (e.g. Windows MinAnimate=0), unless explicitly overridden', async () => {
    const prevEnv = process.env.NODE_ENV;
    const spy = jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);

    function Probe() {
      const reduced = useReducedMotion();
      return <Text testID="probe">{reduced ? 'reduced' : 'animated'}</Text>;
    }

    try {
      process.env.NODE_ENV = 'development';
      const { getByTestId } = await render(<Probe />);
      await act(async () => {
        await Promise.resolve();
      });
      expect(getByTestId('probe').props.children).toBe('animated');
      expect(isMotionInstant(false)).toBe(false);

      await act(async () => {
        setReducedMotionOverride(true);
      });
      expect(getByTestId('probe').props.children).toBe('reduced');
      expect(isMotionInstant(true)).toBe(true);
    } finally {
      process.env.NODE_ENV = prevEnv;
      spy.mockRestore();
    }
  });

  it('invokes onPress on ScalePressable without throwing or leaking timers in test env', async () => {
    const onPress = jest.fn();
    const { getByRole } = await render(
      <ScalePressable accessibilityRole="button" accessibilityLabel="Tap me" onPress={onPress}>
        <Text>Tap me</Text>
      </ScalePressable>,
    );
    await fireEvent.press(getByRole('button', { name: 'Tap me' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(isMotionInstant(false)).toBe(true);
    expect(isMotionInstant(true)).toBe(true);
  });

  it('preserves child state across in-screen re-renders when routeKey does not change', async () => {
    function Harness({ routeKey }: { routeKey: string }) {
      const [count, setCount] = useState(0);
      return (
        <RouteTransitionView routeKey={routeKey} direction="tab">
          <StaggeredItem index={0}>
            <ScalePressable
              accessibilityRole="button"
              accessibilityLabel="Increment"
              onPress={() => setCount(c => c + 1)}
            >
              <Text>{`Count: ${count}`}</Text>
            </ScalePressable>
          </StaggeredItem>
        </RouteTransitionView>
      );
    }

    const { getByText, getByRole, rerender } = await render(<Harness routeKey="home:root" />);
    await fireEvent.press(getByRole('button', { name: 'Increment' }));
    expect(getByText('Count: 1')).toBeTruthy();

    await rerender(<Harness routeKey="home:root" />);
    expect(getByText('Count: 1')).toBeTruthy();
  });

  it('renders ContentSwapView and ExpandableSection cleanly across state toggles', async () => {
    const { getByText, queryByText, rerender } = await render(
      <View>
        <ContentSwapView swapKey="mango">
          <Text>Mango Content</Text>
        </ContentSwapView>
        <ExpandableSection expanded={false}>
          <Text>Hidden Drawer</Text>
        </ExpandableSection>
      </View>,
    );

    expect(getByText('Mango Content')).toBeTruthy();
    expect(queryByText('Hidden Drawer')).toBeNull();

    await rerender(
      <View>
        <ContentSwapView swapKey="banana">
          <Text>Banana Content</Text>
        </ContentSwapView>
        <ExpandableSection expanded>
          <Text>Hidden Drawer</Text>
        </ExpandableSection>
      </View>,
    );

    expect(getByText('Banana Content')).toBeTruthy();
    expect(getByText('Hidden Drawer')).toBeTruthy();
  });

  it('clamps AnimatedProgressBar between 0% and 100%', async () => {
    const { getByTestId } = await render(
      <View>
        <AnimatedProgressBar testID="bar-over" percent={140} />
        <AnimatedProgressBar testID="bar-under" percent={-25} />
      </View>,
    );
    const overBar = getByTestId('bar-over');
    const underBar = getByTestId('bar-under');
    const overFill = overBar.children[0] as unknown as { props: { style?: StyleProp<ViewStyle> } };
    const underFill = underBar.children[0] as unknown as { props: { style?: StyleProp<ViewStyle> } };
    expect(StyleSheet.flatten(overFill.props.style)).toMatchObject({ width: '100%' });
    expect(StyleSheet.flatten(underFill.props.style)).toMatchObject({ width: '0%' });
  });
});
