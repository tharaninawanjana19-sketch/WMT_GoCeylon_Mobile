import React from 'react';
import { Text, TextProps } from 'react-native';

interface AppTextProps extends TextProps {
  variant?: 'h1' | 'h2' | 'h3' | 'body1' | 'body2' | 'caption';
}

export const AppText: React.FC<AppTextProps> = ({ variant = 'body1', className = '', style, children, ...props }) => {
  let baseStyle = '';
  switch (variant) {
    case 'h1':
      baseStyle = 'text-[28px] font-bold text-textPrimary';
      break;
    case 'h2':
      baseStyle = 'text-[22px] font-semibold text-textPrimary';
      break;
    case 'h3':
      baseStyle = 'text-[18px] font-semibold text-textPrimary';
      break;
    case 'body1':
      baseStyle = 'text-[16px] font-normal text-textPrimary';
      break;
    case 'body2':
      baseStyle = 'text-[14px] font-normal text-textSecondary';
      break;
    case 'caption':
      baseStyle = 'text-[12px] font-medium text-textSecondary';
      break;
  }

  return (
    <Text className={`${baseStyle} ${className}`} style={style} {...props}>
      {children}
    </Text>
  );
};
