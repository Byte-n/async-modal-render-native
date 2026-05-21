import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { AsyncModalRenderCancelError, useAsyncModalRender } from '../src';
import { DefaultPropsModal, ErrorCancelModal, TestModal } from './helpers/modals';

describe('useAsyncModalRender render flows', () => {
  it('renders a modal through holder and resolves with onOk value', async () => {
    const onResult = jest.fn();
    const App = () => {
      const { render: renderModal, holder } = useAsyncModalRender();
      return (
        <View>
          <Pressable
            testID="open-modal"
            onPress={async () => {
              onResult(await renderModal(TestModal, { title: 'Hook Modal', message: 'Hello' }));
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

    expect(screen.getByTestId('modal-title')).toHaveTextContent('Hook Modal');
    expect(screen.getByTestId('modal-message')).toHaveTextContent('Hello');

    fireEvent.press(screen.getByTestId('ok-button'));
    await waitFor(() => expect(onResult).toHaveBeenCalledWith('confirmed'));
    expect(screen.queryByTestId('test-modal')).toBeNull();
  });

  it('renders a modal without props using default props', async () => {
    const onResult = jest.fn();
    const App = () => {
      const { render: renderModal, holder } = useAsyncModalRender();
      return (
        <View>
          <Pressable testID="open-default" onPress={() => renderModal(DefaultPropsModal).then(onResult)}>
            <Text>Open</Text>
          </Pressable>
          {holder}
        </View>
      );
    };

    const screen = render(<App />);
    fireEvent.press(screen.getByTestId('open-default'));
    fireEvent.press(screen.getByTestId('default-ok-button'));
    await waitFor(() => expect(onResult).toHaveBeenCalledWith('default-confirmed'));
  });

  it('rejects with AsyncModalRenderCancelError on cancel', async () => {
    const onError = jest.fn();
    const onCancel = jest.fn();
    const App = () => {
      const { render: renderModal, holder } = useAsyncModalRender();
      return (
        <View>
          <Pressable
            testID="open-modal"
            onPress={() => {
              renderModal(TestModal, { title: 'Cancel Modal', onCancel }).catch(onError);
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

    await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.any(AsyncModalRenderCancelError)));
    expect(onCancel).toHaveBeenCalledWith(expect.any(AsyncModalRenderCancelError));
    expect(screen.queryByTestId('test-modal')).toBeNull();
  });
});
