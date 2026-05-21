import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { PersistentComponentConflictError, useAsyncModalRender } from '../src';
import { PersistentModal, TestModal, TestModalProps } from './helpers/modals';

describe('useAsyncModalRender persistence', () => {
  it('keeps persistent modal state when reopened and removes it with destroy', async () => {
    const App = () => {
      const { renderPersistent, destroy, holder } = useAsyncModalRender();
      return (
        <View>
          <Pressable
            testID="open-modal"
            onPress={() => {
              renderPersistent(PersistentModal, { title: 'Persistent' }, { persistent: 'p', openField: 'open' }).catch(() => {});
            }}
          >
            <Text>Open</Text>
          </Pressable>
          <Pressable testID="destroy-modal" onPress={() => destroy({ persistent: 'p' })}>
            <Text>Destroy</Text>
          </Pressable>
          {holder}
        </View>
      );
    };

    const screen = render(<App />);
    fireEvent.press(screen.getByTestId('open-modal'));
    fireEvent.press(screen.getByTestId('increment-button'));
    expect(screen.getByTestId('count-value')).toHaveTextContent('1');

    fireEvent.press(screen.getByTestId('ok-button'));
    await waitFor(() => expect(screen.queryByTestId('persistent-modal')).toBeNull());

    fireEvent.press(screen.getByTestId('open-modal'));
    expect(screen.getByTestId('count-value')).toHaveTextContent('1');

    fireEvent.press(screen.getByTestId('destroy-modal'));
    await waitFor(() => expect(screen.queryByTestId('persistent-modal')).toBeNull());
  });

  it('destroy filters persistent modals by key and visibility', async () => {
    const App = () => {
      const { render: renderModal, renderPersistent, destroy, holder } = useAsyncModalRender();
      return (
        <View>
          <Pressable testID="open-normal" onPress={() => renderModal(TestModal, { title: 'Normal' }).catch(() => {})}>
            <Text>Open Normal</Text>
          </Pressable>
          <Pressable testID="open-a" onPress={() => renderPersistent(PersistentModal, { title: 'A' }, { persistent: 'a', openField: 'open' }).catch(() => {})}>
            <Text>Open A</Text>
          </Pressable>
          <Pressable testID="open-b" onPress={() => renderPersistent(PersistentModal, { title: 'B' }, { persistent: 'b', openField: 'open' }).catch(() => {})}>
            <Text>Open B</Text>
          </Pressable>
          <Pressable testID="open-no-open-field" onPress={() => renderModal(TestModal, { title: 'No Open Field' }, { persistent: 'no-open-field' }).catch(() => {})}>
            <Text>Open No Field</Text>
          </Pressable>
          <Pressable testID="destroy-a" onPress={() => destroy({ persistent: 'a' })}>
            <Text>Destroy A</Text>
          </Pressable>
          <Pressable testID="destroy-visible" onPress={() => destroy({ visibility: 'visible' })}>
            <Text>Destroy Visible</Text>
          </Pressable>
          <Pressable testID="destroy-hidden" onPress={() => destroy({ visibility: 'hidden' })}>
            <Text>Destroy Hidden</Text>
          </Pressable>
          {holder}
        </View>
      );
    };

    const screen = render(<App />);
    fireEvent.press(screen.getByTestId('open-normal'));
    fireEvent.press(screen.getByTestId('open-a'));
    fireEvent.press(screen.getByTestId('open-b'));
    fireEvent.press(screen.getByTestId('open-no-open-field'));
    expect(screen.getAllByTestId('test-modal')).toHaveLength(2);
    expect(screen.getAllByTestId('persistent-modal')).toHaveLength(2);

    fireEvent.press(screen.getByTestId('destroy-a'));
    await waitFor(() => expect(screen.getAllByTestId('persistent-modal')).toHaveLength(1));
    expect(screen.getByText('B')).toBeTruthy();

    fireEvent.press(screen.getByTestId('destroy-hidden'));
    expect(screen.getByTestId('persistent-modal')).toBeTruthy();

    fireEvent.press(screen.getAllByTestId('ok-button')[1]);
    await waitFor(() => expect(screen.queryByTestId('persistent-modal')).toBeNull());
    fireEvent.press(screen.getByTestId('destroy-visible'));
    expect(screen.getAllByTestId('test-modal')).toHaveLength(2);

    fireEvent.press(screen.getByTestId('destroy-hidden'));
    fireEvent.press(screen.getByTestId('open-b'));
    expect(screen.getByTestId('count-value')).toHaveTextContent('0');
  });

  it('rejects persistent key reuse with a different component', async () => {
    const OtherModal: React.FC<TestModalProps> = ({ open = true }) => (open ? <View testID="other-modal" /> : null);
    const onError = jest.fn();
    const App = () => {
      const { renderPersistent, holder } = useAsyncModalRender();
      return (
        <View>
          <Pressable
            testID="open-first"
            onPress={() => {
              renderPersistent(TestModal, { title: 'A' }, { persistent: 'conflict', openField: 'open' }).catch(() => {});
            }}
          >
            <Text>Open First</Text>
          </Pressable>
          <Pressable
            testID="open-conflict"
            onPress={() => {
              const promise = renderPersistent(OtherModal, { title: 'B' }, { persistent: 'conflict', openField: 'open' });
              promise.destroyModal();
              promise.catch(onError);
            }}
          >
            <Text>Open Conflict</Text>
          </Pressable>
          {holder}
        </View>
      );
    };

    const screen = render(<App />);
    fireEvent.press(screen.getByTestId('open-first'));
    await waitFor(() => expect(screen.getByTestId('test-modal')).toBeTruthy());
    fireEvent.press(screen.getByTestId('open-conflict'));
    await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.any(PersistentComponentConflictError)));
  });
});
