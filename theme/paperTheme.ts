import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

const brand = '#6750A4';

export function paperLightTheme(): MD3Theme {
  return {
    ...MD3LightTheme,
    colors: {
      ...MD3LightTheme.colors,
      primary: brand,
      primaryContainer: '#E8DEF8',
      secondary: '#625B71',
    },
  };
}

export function paperDarkTheme(): MD3Theme {
  return {
    ...MD3DarkTheme,
    colors: {
      ...MD3DarkTheme.colors,
      primary: '#D0BCFF',
      primaryContainer: '#4F378B',
      secondary: '#CCC2DC',
    },
  };
}
