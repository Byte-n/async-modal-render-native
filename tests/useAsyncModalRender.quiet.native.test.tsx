import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { AsyncModalRenderCancelError, useAsyncModalRender } from '../src';
import { DefaultPropsModal, ErrorCancelModal, TestModal } from './helpers/modals';

describe('useAsyncModalRender quiet and destroy flows', () => {
  it('renderQuiet resolves undefined on cancel', async () => {
    const onResult = jest.fn();
    const onError = jest.fn();
    const App = () => {
      const { renderQuiet, holder } = useAsyncModalRender();
      return (
        <View>
          <Pressable
            testID="open-modal"
            onPress={() => {
              renderQuiet(TestModal, { title: 'Quiet Modal' }).then(onResult).catch(onError);
            }}
          >
            <Text>Open</Text>
          </Pressable>
          {holder}
        </View>
      );
    };

    const screen = render(<App />);
    fireEvent.press(screen.getByTestId('open-modal'));
    fireEvent.press(screen.getByTestId('cancel-button'));

    await waitFor(() => expect(onResult).toHaveBeenCalledWith(undefined));
    expect(onError).not.toHaveBeenCalled();
  });

  it('renderQuiet calls provided onCancel and resolves value on OK', async () => {
    const onResult = jest.fn();
    const onCancel = jest.fn();
    const App = () => {
      const { renderQuiet, holder } = useAsyncModalRender();
      return (
        <View>
          <Pressable
            testID="open-cancel"
            onPress={() => {
              renderQuiet(TestModal, { title: 'Quiet Cancel', onCancel }).then(onResult);
            }}
          >
            <Text>Open Cancel</Text>
          </Pressable>
          <Pressable
            testID="open-ok"
            onPress={() => {
              renderQuiet(TestModal, { title: 'Quiet OK' }).then(onResult);
            }}
          >
            <Text>Open OK</Text>
          </Pressable>
          {holder}
        </View>
      );
    };

    const screen = render(<App />);
    fireEvent.press(screen.getByTestId('open-cancel'));
    fireEvent.press(screen.getByTestId('cancel-button'));
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(undefined));
    expect(onCancel).toHaveBeenCalledWith();

    fireEvent.press(screen.getByTestId('open-ok'));
    fireEvent.press(screen.getByTestId('ok-button'));
    await waitFor(() => expect(onResult).toHaveBeenCalledWith('confirmed'));
  });

  it('rejects with custom cancel error when modal provides one', async () => {
    const onError = jest.fn();
    const onCancel = jest.fn();
    const App = () => {
      const { render: renderModal, holder } = useAsyncModalRender();
      return (
        <View>
          <Pressable
            testID="open-modal"
            onPress={() => {
              renderModal(ErrorCancelModal, { title: 'Custom Error', onCancel }).catch(onError);
            }}
          >
            <Text>Open</Text>
          </Pressable>
          {holder}
        </View>
      );
    };

    const screen = render(<App />);
    fireEvent.press(screen.getByTestId('open-modal'));
    fireEvent.press(screen.getByTestId('cancel-button'));

    await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: 'custom cancel' })));
    expect(onCancel).toHaveBeenCalledWith(expect.objectContaining({ message: 'custom cancel' }));
  });

  it('destroyModal can be called twice without throwing', async () => {
    const App = () => {
      const { render: renderModal, holder } = useAsyncModalRender();
      const promiseRef = React.useRef<ReturnType<typeof renderModal> | null>(null);
      return (
        <View>
          <Pressable
            testID="open-modal"
            onPress={() => {
              promiseRef.current = renderModal(TestModal, { title: 'Destroy' });
              promiseRef.current.catch(() => {});
            }}
          >
            <Text>Open</Text>
          </Pressable>
          <Pressable
            testID="destroy-modal"
            onPress={() => {
              promiseRef.current?.destroyModal();
              promiseRef.current?.destroyModal();
            }}
          >
            <Text>Destroy</Text>
          </Pressable>
          {holder}
        </View>
      );
    };

    const screen = render(<App />);
    fireEvent.press(screen.getByTestId('open-modal'));
    expect(screen.getByTestId('test-modal')).toBeTruthy();
    expect(() => fireEvent.press(screen.getByTestId('destroy-modal'))).not.toThrow();
    await waitFor(() => expect(screen.queryByTestId('test-modal')).toBeNull());
  });
});
