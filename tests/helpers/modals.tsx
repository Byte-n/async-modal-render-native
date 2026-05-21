import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { AsyncModalProps } from '../../src';

export interface TestModalProps extends AsyncModalProps {
  title: string;
  open?: boolean;
  message?: string;
}

export const TestModal: React.FC<TestModalProps> = ({ title, message, open = true, onOk, onCancel }) => {
  if (!open) return null;
  return (
    <View testID="test-modal">
      <Text testID="modal-title">{title}</Text>
      {message ? <Text testID="modal-message">{message}</Text> : null}
      <Pressable testID="ok-button" onPress={() => onOk?.('confirmed')}>
        <Text>OK</Text>
      </Pressable>
      <Pressable testID="cancel-button" onPress={() => onCancel?.()}>
        <Text>Cancel</Text>
      </Pressable>
    </View>
  );
};

export const DefaultPropsModal: React.FC<AsyncModalProps> = ({ onOk }) => (
  <View testID="default-props-modal">
    <Pressable testID="default-ok-button" onPress={() => onOk?.('default-confirmed')}>
      <Text>OK</Text>
    </Pressable>
  </View>
);

export const ErrorCancelModal: React.FC<TestModalProps> = ({ title, onCancel }) => (
  <View testID="test-modal">
    <Text testID="modal-title">{title}</Text>
    <Pressable testID="cancel-button" onPress={() => onCancel?.(new Error('custom cancel'))}>
      <Text>Cancel</Text>
    </Pressable>
  </View>
);

export interface PersistentModalProps extends AsyncModalProps {
  open?: boolean;
  title: string;
}

export const PersistentModal: React.FC<PersistentModalProps> = ({ open, title, onOk, onCancel }) => {
  const [count, setCount] = React.useState(0);
  if (!open) return null;
  return (
    <View testID="persistent-modal">
      <Text testID="modal-title">{title}</Text>
      <Text testID="count-value">{count}</Text>
      <Pressable testID="increment-button" onPress={() => setCount((c) => c + 1)}>
        <Text>Increment</Text>
      </Pressable>
      <Pressable testID="ok-button" onPress={() => onOk?.(count)}>
        <Text>OK</Text>
      </Pressable>
      <Pressable testID="cancel-button" onPress={() => onCancel?.()}>
        <Text>Cancel</Text>
      </Pressable>
    </View>
  );
};
