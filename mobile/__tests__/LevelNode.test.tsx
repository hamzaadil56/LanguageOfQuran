import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { StyleSheet } from 'react-native';
import { LevelNode } from '../src/components/course/LevelNode';
import { ThemeProvider } from '../src/shared/theme/ThemeProvider';
import { lightColors } from '../src/shared/theme/tokens';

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

test('renders the active lesson button without any surrounding arcs', async () => {
  const onPress = jest.fn();
  const tree = await renderNode(
    <LevelNode
      status="active"
      icon="ا"
      onPress={onPress}
      testID="active-level-node"
    />,
  );

  expect(
    tree.root.findAllByProps({ testID: 'level-node-progress-arcs' }),
  ).toHaveLength(0);

  const button = tree.root
    .findAllByProps({ testID: 'active-level-node' })
    .find(node => typeof node.props.onPress === 'function');
  expect(button).toBeTruthy();
  button!.props.onPress();
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('uses one solid, same-diameter disc per state without inner rings', async () => {
  const lockedTree = await renderNode(
    <LevelNode status="locked" icon="🔒" disabled testID="locked-level-node" />,
  );
  const lockedFace = StyleSheet.flatten(
    lockedTree.root.findByProps({
      testID: 'level-node-face-locked-level-node',
    }).props.style,
  );
  const lockedBase = StyleSheet.flatten(
    lockedTree.root.findByProps({
      testID: 'level-node-base-locked-level-node',
    }).props.style,
  );
  expect(lockedFace.width).toBe(lockedBase.width);
  expect(lockedFace.borderTopWidth).toBeUndefined();
  expect(lockedFace.backgroundColor).toBe(lightColors.nodeLockedFace);

  ReactTestRenderer.act(() => {
    activeTree?.unmount();
  });

  const completedTree = await renderNode(
    <LevelNode status="completed" icon="ا" testID="completed-level-node" />,
  );
  const completedFace = StyleSheet.flatten(
    completedTree.root.findByProps({
      testID: 'level-node-face-completed-level-node',
    }).props.style,
  );
  expect(completedFace.backgroundColor).toBe(lightColors.nodeCompletedFace);
});

test('keeps the active face solid instead of placing a white center inside it', async () => {
  const tree = await renderNode(
    <LevelNode status="active" icon="ا" testID="active-face-node" />,
  );
  const face = StyleSheet.flatten(
    tree.root.findByProps({ testID: 'level-node-face-active-face-node' }).props
      .style,
  );
  const base = StyleSheet.flatten(
    tree.root.findByProps({ testID: 'level-node-base-active-face-node' }).props
      .style,
  );

  expect(face.backgroundColor).toBe(lightColors.nodeActiveFace);
  expect(face.backgroundColor).not.toBe(lightColors.canvasSurface);
  expect(face.width).toBe(base.width);
  expect(face.borderTopWidth).toBeUndefined();
});

test('balances the Arabic glyph around the geometric center of the face', async () => {
  const tree = await renderNode(
    <LevelNode status="active" icon="ا" testID="centered-glyph-node" />,
  );
  const glyph = StyleSheet.flatten(
    tree.root.findByProps({
      testID: 'level-node-glyph-centered-glyph-node',
    }).props.style,
  );

  expect(glyph.fontSize).toBe(33);
  expect(glyph.lineHeight).toBe(54);
});
