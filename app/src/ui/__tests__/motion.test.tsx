import React, { useState } from 'react';
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';
import {
  AnimatedProgressBar,
  isMotionInstant,
  RouteTransitionView,
  ScalePressable,
} from '../motion';

describe('motion primitives', () => {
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
          <ScalePressable
            accessibilityRole="button"
            accessibilityLabel="Increment"
            onPress={() => setCount(c => c + 1)}
          >
            <Text>{`Count: ${count}`}</Text>
          </ScalePressable>
        </RouteTransitionView>
      );
    }

    const { getByText, getByRole, rerender } = await render(<Harness routeKey="home:root" />);
    await fireEvent.press(getByRole('button', { name: 'Increment' }));
    expect(getByText('Count: 1')).toBeTruthy();

    await rerender(<Harness routeKey="home:root" />);
    expect(getByText('Count: 1')).toBeTruthy();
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
    expect(overBar).toBeTruthy();
    expect(underBar).toBeTruthy();
    const overFill = overBar.children[0] as unknown as { props: { style?: StyleProp<ViewStyle> } };
    const underFill = underBar.children[0] as unknown as { props: { style?: StyleProp<ViewStyle> } };
    expect(StyleSheet.flatten(overFill.props.style)).toMatchObject({ width: '100%' });
    expect(StyleSheet.flatten(underFill.props.style)).toMatchObject({ width: '0%' });
  });
});
