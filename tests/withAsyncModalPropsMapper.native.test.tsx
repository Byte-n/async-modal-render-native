import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { useAsyncModalRender, withAsyncModalPropsMapper } from '../src';

describe('withAsyncModalPropsMapper', () => {
  it('withAsyncModalPropsMapper adapts non-standard callback prop names', async () => {
    interface CustomModalProps {
      title: string;
      confirm: (value: string) => void;
      close: () => void;
    }
    const CustomModal: React.FC<CustomModalProps> = ({ title, confirm }) => (
      <View testID="custom-modal">
        <Text>{title}</Text>
        <Pressable testID="confirm-button" onPress={() => confirm('mapped-confirmed')}>
          <Text>Confirm</Text>
        </Pressable>
      </View>
    );
    const MappedModal = withAsyncModalPropsMapper(CustomModal, ['confirm', 'close']);
    const onResult = jest.fn();

    const App = () => {
      const { render: renderModal, holder } = useAsyncModalRender();
      return (
        <View>
          <Pressable
            testID="open-modal"
            onPress={async () => {
              onResult(await renderModal(MappedModal, { title: 'Mapped' }));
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
    fireEvent.press(screen.getByTestId('confirm-button'));
    await waitFor(() => expect(onResult).toHaveBeenCalledWith('mapped-confirmed'));
  });

  it('withAsyncModalPropsMapper caches by component and mapped keys', () => {
    interface CustomModalProps {
      title: string;
      confirm: (value: string) => void;
      close: () => void;
    }
    const CustomModal: React.FC<CustomModalProps> = () => null;
    const OtherModal: React.FC<CustomModalProps> = () => null;

    const Mapped = withAsyncModalPropsMapper(CustomModal, ['confirm', 'close']);
    expect(withAsyncModalPropsMapper(CustomModal, ['confirm', 'close'])).toBe(Mapped);
    expect(withAsyncModalPropsMapper(CustomModal, ['close', 'confirm'] as any)).not.toBe(Mapped);
    expect(withAsyncModalPropsMapper(OtherModal, ['confirm', 'close'])).not.toBe(Mapped);
  });
});
