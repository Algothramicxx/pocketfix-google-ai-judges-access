import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  TextInputProps,
} from 'react-native';

interface AppInputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  rightIcon?: React.ReactNode;
  isPassword?: boolean;
}

export default function AppInput({
  label,
  error,
  hint,
  rightIcon,
  isPassword = false,
  ...props
}: AppInputProps) {
  const [focused, setFocused] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const borderColor = error ? '#DC2626' : focused ? '#2563EB' : '#E5E7EB';

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.inputRow,
          { borderColor, borderWidth: focused ? 2 : 1.5 },
        ]}
      >
        <TextInput
          style={styles.input}
          placeholderTextColor="#9CA3AF"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          secureTextEntry={isPassword && !showPass}
          {...props}
        />
        {isPassword ? (
          <TouchableOpacity
            onPress={() => setShowPass((v) => !v)}
            style={styles.iconBtn}
          >
            <Text style={styles.iconText}>{showPass ? '🙈' : '👁'}</Text>
          </TouchableOpacity>
        ) : rightIcon ? (
          <View style={styles.iconBtn}>{rightIcon}</View>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {hint && !error ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 52,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: '#111827',
    paddingVertical: 0,
  },
  iconBtn: {
    paddingLeft: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconText: { fontSize: 18 },
  error: { fontSize: 12, color: '#DC2626', marginTop: 4, marginLeft: 2 },
  hint: { fontSize: 12, color: '#9CA3AF', marginTop: 4, marginLeft: 2 },
});
