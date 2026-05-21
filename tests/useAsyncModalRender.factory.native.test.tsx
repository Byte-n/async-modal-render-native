import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { useAsyncModalRender } from '../src';
import { PersistentModal, TestModal } from './helpers/modals';

describe('useAsyncModalRender factories', () => {
  it('renderFactory.destroyModal removes all factory-created instances', async () => {
    const App = () => {
      const { renderFactory, holder } = useAsyncModalRender();
      const factoryRef = React.useRef<ReturnType<typeof renderFactory> | null>(null);
      if (!factoryRef.current) {
        factoryRef.current = renderFactory(TestModal, { title: 'Factory Modal' });
      }
      return (
        <View>
          <Pressable
            testID="open-twice"
            onPress={() => {
              factoryRef.current?.().catch(() => {});
              factoryRef.current?.().catch(() => {});
            }}
          >
            <Text>Open Twice</Text>
          </Pressable>
          <Pressable testID="destroy-all" onPress={() => factoryRef.current?.destroyModal()}>
            <Text>Destroy All</Text>
          </Pressable>
          {holder}
        </View>
      );
    };

    const screen = render(<App />);
    fireEvent.press(screen.getByTestId('open-twice'));
    expect(screen.getAllByTestId('test-modal')).toHaveLength(2);
    fireEvent.press(screen.getByTestId('destroy-all'));
    await waitFor(() => expect(screen.queryAllByTestId('test-modal')).toHaveLength(0));
  });

  it('renderQuietFactory and renderPersistentFactory delegate to renderFactory', async () => {
    const onResult = jest.fn();
    const App = () => {
      const { renderQuietFactory, renderPersistentFactory, holder } = useAsyncModalRender();
      const quietFactoryRef = React.useRef<ReturnType<typeof renderQuietFactory> | null>(null);
      const persistentFactoryRef = React.useRef<ReturnType<typeof renderPersistentFactory> | null>(null);
      if (!quietFactoryRef.current) {
        quietFactoryRef.current = renderQuietFactory(TestModal, { title: 'Quiet Factory' });
      }
      if (!persistentFactoryRef.current) {
        persistentFactoryRef.current = renderPersistentFactory(PersistentModal, { title: 'Persistent Factory' }, { persistent: 'factory-p', openField: 'open' });
      }
      return (
        <View>
          <Pressable testID="open-quiet-factory" onPress={() => quietFactoryRef.current?.().then(onResult)}>
            <Text>Open Quiet</Text>
          </Pressable>
          <Pressable testID="open-persistent-factory" onPress={() => persistentFactoryRef.current?.().catch(() => {})}>
            <Text>Open Persistent</Text>
          </Pressable>
          {holder}
        </View>
      );
    };

    const screen = render(<App />);
    fireEvent.press(screen.getByTestId('open-quiet-factory'));
    fireEvent.press(screen.getByTestId('cancel-button'));
    await waitFor(() => expect(onResult).toHaveBeenCalledWith(undefined));

    fireEvent.press(screen.getByTestId('open-persistent-factory'));
    expect(screen.getByTestId('persistent-modal')).toBeTruthy();
  });
});
