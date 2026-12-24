import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { Path } from 'react-native-svg';
import { LevelNode } from '../src/components/course/LevelNode';
import { ThemeProvider } from '../src/shared/theme/ThemeProvider';

let activeTree: ReactTestRenderer.ReactTestRenderer | undefined;

afterEach(() => {
  ReactTestRenderer.act(() => {
    activeTree?.unmount();
  });
  activeTree = undefined;
});

async function renderNode(
  element: React.ReactElement,
): Promise<ReactTestRenderer.ReactTestRenderer> {
  await ReactTestRenderer.act(() => {
    activeTree = ReactTestRenderer.create(
      <ThemeProvider>{element}</ThemeProvider>,
    );
  });
  return activeTree!;
}

test('renders eight real SVG progress arcs for the active level', async () => {
  const onPress = jest.fn();
  const tree = await renderNode(
    <LevelNode
      status="active"
      icon="ا"
      onPress={onPress}
      testID="active-level-node"
    />,
  );

  expect(tree.root.findAllByType(Path)).toHaveLength(8);
  const button = tree.root
    .findAllByProps({ testID: 'active-level-node' })
    .find(node => typeof node.props.onPress === 'function');
  expect(button).toBeTruthy();
  button!.props.onPress();
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('does not render progress arcs for locked or completed levels', async () => {
  const lockedTree = await renderNode(
    <LevelNode status="locked" icon="🔒" disabled />,
  );
  expect(lockedTree.root.findAllByType(Path)).toHaveLength(0);

  ReactTestRenderer.act(() => {
    activeTree?.unmount();
  });

  const completedTree = await renderNode(
    <LevelNode status="completed" icon="✓" />,
  );
  expect(completedTree.root.findAllByType(Path)).toHaveLength(0);
});
