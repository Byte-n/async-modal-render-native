import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { AsyncModalRenderProvider, useAsyncModalRenderContext } from '../src';
import { TestModal } from './helpers/modals';

describe('AsyncModalRenderContext lifecycle strategies', () => {
  it('wraps context factories and quiet/persistent renderers with hook cleanup', async () => {
    const onResult = jest.fn();
    const Consumer = () => {
      const {
        renderFactory,
        renderQuiet,
        renderQuietFactory,
        renderPersistent,
        renderPersistentFactory,
      } = useAsyncModalRenderContext();
      const factoryRef = React.useRef<ReturnType<typeof renderFactory> | null>(null);
      const quietFactoryRef = React.useRef<ReturnType<typeof renderQuietFactory> | null>(null);
      const persistentFactoryRef = React.useRef<ReturnType<typeof renderPersistentFactory> | null>(null);
      const noOptionsFactoryRef = React.useRef<ReturnType<typeof renderFactory> | null>(null);
      if (!factoryRef.current) {
        factoryRef.current = renderFactory(TestModal, { title: 'Factory Context' }, { destroyStrategy: 'hook' });
      }
      if (!noOptionsFactoryRef.current) {
        noOptionsFactoryRef.current = renderFactory(TestModal, { title: 'No Options Factory Context' });
      }
      if (!quietFactoryRef.current) {
        quietFactoryRef.current = renderQuietFactory(TestModal, { title: 'Quiet Factory Context' }, { destroyStrategy: 'hook' });
      }
      if (!persistentFactoryRef.current) {
        persistentFactoryRef.current = renderPersistentFactory(TestModal, { title: 'Persistent Factory Context' }, { persistent: 'ctx-pf', openField: 'open', destroyStrategy: 'hook' });
      }
      return (
        <View>
          <Pressable testID="open-factory" onPress={() => factoryRef.current?.().then(onResult)}>
            <Text>Open Factory</Text>
          </Pressable>
          <Pressable testID="open-no-options-factory" onPress={() => noOptionsFactoryRef.current?.().then(onResult)}>
            <Text>Open No Options Factory</Text>
          </Pressable>
          <Pressable testID="open-quiet" onPress={() => renderQuiet(TestModal, { title: 'Quiet Context' }, { destroyStrategy: 'hook' }).then(onResult)}>
            <Text>Open Quiet</Text>
          </Pressable>
          <Pressable testID="open-quiet-factory" onPress={() => quietFactoryRef.current?.().then(onResult)}>
            <Text>Open Quiet Factory</Text>
          </Pressable>
          <Pressable testID="open-persistent" onPress={() => renderPersistent(TestModal, { title: 'Persistent Context' }, { persistent: 'ctx-p', openField: 'open', destroyStrategy: 'hook' }).then(onResult)}>
            <Text>Open Persistent</Text>
          </Pressable>
          <Pressable testID="open-persistent-factory" onPress={() => persistentFactoryRef.current?.().then(onResult)}>
            <Text>Open Persistent Factory</Text>
          </Pressable>
        </View>
      );
    };
    const App = () => {
      const [showConsumer, setShowConsumer] = React.useState(true);
      return (
        <AsyncModalRenderProvider>
          <Pressable testID="toggle-consumer" onPress={() => setShowConsumer((v) => !v)}>
            <Text>Toggle</Text>
          </Pressable>
          {showConsumer ? <Consumer /> : null}
        </AsyncModalRenderProvider>
      );
    };

    const screen = render(<App />);
    fireEvent.press(screen.getByTestId('open-no-options-factory'));
    fireEvent.press(screen.getByTestId('ok-button'));

    fireEvent.press(screen.getByTestId('open-factory'));
    fireEvent.press(screen.getByTestId('open-quiet'));
    fireEvent.press(screen.getByTestId('open-quiet-factory'));
    fireEvent.press(screen.getByTestId('open-persistent'));
    fireEvent.press(screen.getByTestId('open-persistent-factory'));
    expect(screen.getAllByTestId('test-modal')).toHaveLength(5);

    fireEvent.press(screen.getByTestId('toggle-consumer'));
    await waitFor(() => expect(screen.queryAllByTestId('test-modal')).toHaveLength(0));
  });

  it('keeps context strategy modals after caller unmount and ignores duplicate hook destroy', async () => {
    const Consumer = () => {
      const { render: renderModal, renderFactory } = useAsyncModalRenderContext();
      const hookPromiseRef = React.useRef<any>(null);
      const contextFactoryRef = React.useRef<ReturnType<typeof renderFactory> | null>(null);
      if (!contextFactoryRef.current) {
        contextFactoryRef.current = renderFactory(TestModal, { title: 'Context Factory Strategy' }, { destroyStrategy: 'context' });
      }
      return (
        <View>
          <Pressable
            testID="open-hook-double"
            onPress={() => {
              hookPromiseRef.current = renderModal(TestModal, { title: 'Hook Double Destroy' }, { destroyStrategy: 'hook' });
              hookPromiseRef.current.catch(() => {});
            }}
          >
            <Text>Open Hook</Text>
          </Pressable>
          <Pressable
            testID="destroy-hook-double"
            onPress={() => {
              hookPromiseRef.current?.destroyModal();
              hookPromiseRef.current?.destroyModal();
            }}
          >
            <Text>Destroy Hook Twice</Text>
          </Pressable>
          <Pressable testID="open-context-render" onPress={() => renderModal(TestModal, { title: 'Context Render Strategy' }, { destroyStrategy: 'context' }).catch(() => {})}>
            <Text>Open Context Render</Text>
          </Pressable>
          <Pressable testID="open-context-factory" onPress={() => contextFactoryRef.current?.().catch(() => {})}>
            <Text>Open Context Factory</Text>
          </Pressable>
        </View>
      );
    };
    const App = () => {
      const [showConsumer, setShowConsumer] = React.useState(true);
      return (
        <AsyncModalRenderProvider>
          <Pressable testID="toggle-consumer" onPress={() => setShowConsumer((v) => !v)}>
            <Text>Toggle</Text>
          </Pressable>
          {showConsumer ? <Consumer /> : null}
        </AsyncModalRenderProvider>
      );
    };

    const screen = render(<App />);
    fireEvent.press(screen.getByTestId('open-hook-double'));
    expect(screen.getByText('Hook Double Destroy')).toBeTruthy();
    fireEvent.press(screen.getByTestId('destroy-hook-double'));
    await waitFor(() => expect(screen.queryByText('Hook Double Destroy')).toBeNull());

    fireEvent.press(screen.getByTestId('open-context-render'));
    fireEvent.press(screen.getByTestId('open-context-factory'));
    expect(screen.getAllByTestId('test-modal')).toHaveLength(2);
    fireEvent.press(screen.getByTestId('toggle-consumer'));
    expect(screen.getAllByTestId('test-modal')).toHaveLength(2);
  });
});
