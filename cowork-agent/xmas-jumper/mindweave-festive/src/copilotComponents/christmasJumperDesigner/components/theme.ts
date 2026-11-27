import { webDarkTheme, webLightTheme, type Theme } from '@fluentui/react-components';

export const christmasPalette = {
  holly: '#B3122E',
  hollyDeep: '#8C0E24',
  berry: '#E23A4E',
  evergreen: '#0F5A3C',
  pine: '#0A3D2A',
  gold: '#E8B04B',
  goldLight: '#F6D58A',
  ice: '#9BD8EE',
  frost: '#EAF4F8',
  snow: '#FFFFFF',
  midnight: '#0B1A2E',
  night: '#10243D',
  nightRaised: '#16304F',
  ink: '#12233A'
} as const;

export function designerTheme(dark: boolean): Theme {
  const c = christmasPalette;
  return {
    ...(dark ? webDarkTheme : webLightTheme),
    fontFamilyBase: '"Segoe UI", Aptos, Calibri, -apple-system, BlinkMacSystemFont, sans-serif',
    fontFamilyNumeric: '"Segoe UI", Aptos, Calibri, sans-serif',
    fontFamilyMonospace: 'Consolas, "Courier New", Courier, monospace',
    borderRadiusMedium: '10px',
    borderRadiusLarge: '16px',
    colorNeutralBackground1: dark ? c.night : c.snow,
    colorNeutralBackground2: dark ? c.midnight : c.frost,
    colorNeutralForeground1: dark ? c.snow : c.ink,
    colorNeutralForeground2: dark ? '#DCE8F2' : '#24405C',
    colorNeutralForeground3: dark ? '#A9C3D8' : '#3E5A74',
    colorNeutralStroke2: dark ? '#24456A' : '#CFE2EC',
    colorBrandBackground: dark ? c.berry : c.holly,
    colorBrandBackgroundHover: dark ? '#EE5566' : c.hollyDeep,
    colorBrandBackgroundPressed: dark ? c.holly : '#6E0A1C',
    colorBrandBackgroundSelected: dark ? c.berry : c.holly,
    colorBrandForeground1: dark ? '#FF8E9B' : c.holly,
    colorBrandForeground2: dark ? '#FFB3BC' : c.hollyDeep,
    colorBrandForegroundLink: dark ? c.ice : c.evergreen,
    colorBrandForegroundLinkHover: dark ? c.snow : c.pine,
    colorBrandBackground2: c.midnight,
    colorBrandBackground2Hover: c.pine,
    colorBrandForegroundInverted: c.snow,
    colorBrandStroke1: dark ? c.gold : c.holly,
    colorBrandStroke2: dark ? '#7A5C22' : '#F2B8C1',
    colorCompoundBrandBackground: dark ? c.berry : c.holly,
    colorCompoundBrandBackgroundHover: dark ? '#EE5566' : c.hollyDeep,
    colorCompoundBrandBackgroundPressed: dark ? c.holly : '#6E0A1C',
    colorCompoundBrandForeground1: dark ? '#FF8E9B' : c.holly,
    colorCompoundBrandForeground1Hover: dark ? c.snow : c.hollyDeep,
    colorCompoundBrandForeground1Pressed: dark ? '#FF8E9B' : '#6E0A1C',
    colorCompoundBrandStroke: dark ? '#FF8E9B' : c.holly,
    colorCompoundBrandStrokeHover: dark ? c.snow : c.hollyDeep,
    colorCompoundBrandStrokePressed: dark ? '#FF8E9B' : '#6E0A1C',
    colorPalettePeachBackground2: c.gold,
    colorPalettePeachForeground2: c.midnight,
    colorPaletteGreenBackground3: c.evergreen,
    colorPaletteGreenForeground3: dark ? '#7FD6A8' : c.evergreen
  };
}
