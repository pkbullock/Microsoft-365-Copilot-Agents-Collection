import { webDarkTheme, webLightTheme, type Theme } from '@fluentui/react-components';

export const mindweavePalette = {
  aubergine: '#3A0D47',
  twilight: '#170F2E',
  loom: '#5A1E6E',
  orchid: '#9C86B5',
  spark: '#FF6B1A',
  linen: '#F7F2F8',
  white: '#FFFFFF'
} as const;

export function designerTheme(dark: boolean): Theme {
  const palette = mindweavePalette;
  return {
    ...(dark ? webDarkTheme : webLightTheme),
    fontFamilyBase: '"Segoe UI", Aptos, Calibri, -apple-system, BlinkMacSystemFont, sans-serif',
    fontFamilyNumeric: '"Segoe UI", Aptos, Calibri, sans-serif',
    fontFamilyMonospace: 'Consolas, "Courier New", Courier, monospace',
    borderRadiusMedium: '10px',
    borderRadiusLarge: '16px',
    colorNeutralBackground1: dark ? palette.twilight : palette.white,
    colorNeutralBackground2: dark ? palette.aubergine : palette.linen,
    colorNeutralForeground1: dark ? palette.white : palette.aubergine,
    colorNeutralForeground2: dark ? palette.white : palette.loom,
    colorNeutralForeground3: dark ? palette.orchid : palette.loom,
    colorBrandBackground: palette.loom,
    colorBrandBackgroundHover: palette.aubergine,
    colorBrandBackgroundPressed: palette.twilight,
    colorBrandForeground1: dark ? palette.white : palette.loom,
    colorBrandForeground2: dark ? palette.white : palette.loom,
    colorBrandBackground2: palette.aubergine,
    colorBrandBackground2Hover: palette.twilight,
    colorBrandForegroundInverted: palette.white,
    colorBrandStroke1: dark ? palette.orchid : palette.loom,
    colorCompoundBrandBackground: dark ? palette.orchid : palette.loom,
    colorCompoundBrandBackgroundHover: dark ? palette.orchid : palette.aubergine,
    colorCompoundBrandBackgroundPressed: dark ? palette.loom : palette.twilight,
    colorCompoundBrandForeground1: dark ? palette.orchid : palette.loom,
    colorCompoundBrandForeground1Hover: dark ? palette.white : palette.aubergine,
    colorCompoundBrandForeground1Pressed: dark ? palette.orchid : palette.twilight,
    colorCompoundBrandStroke: dark ? palette.orchid : palette.loom,
    colorCompoundBrandStrokeHover: dark ? palette.white : palette.aubergine,
    colorCompoundBrandStrokePressed: dark ? palette.orchid : palette.twilight,
    colorPalettePeachBackground2: palette.spark,
    colorPalettePeachForeground2: palette.twilight
  };
}
