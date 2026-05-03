import React from 'react';
import { TouchableOpacity, TouchableOpacityProps, Text } from 'react-native';

interface AppButtonProps extends TouchableOpacityProps {
  title: string;
  variant?: 'primary' | 'secondary' | 'tertiary';
}

export const AppButton: React.FC<AppButtonProps> = ({ title, variant = 'primary', className = '', ...props }) => {
  let btnStyle = '';
  let textStyle = '';

  switch (variant) {
    case 'primary':
      btnStyle = 'bg-secondary rounded-2xl py-3 px-6 items-center justify-center shadow-sm';
      textStyle = 'text-surface font-semibold text-base';
      break;
    case 'secondary':
      btnStyle = 'bg-surface border border-border rounded-2xl py-3 px-6 items-center justify-center';
      textStyle = 'text-textPrimary font-semibold text-base';
      break;
    case 'tertiary':
      btnStyle = 'py-2 px-4 items-center justify-center';
      textStyle = 'text-primary font-medium text-base';
      break;
  }

  return (
    <TouchableOpacity className={`${btnStyle} ${className}`} activeOpacity={0.8} {...props}>
      <Text className={textStyle}>{title}</Text>
    </TouchableOpacity>
  );
};
