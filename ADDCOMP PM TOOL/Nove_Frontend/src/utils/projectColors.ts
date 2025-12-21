const GOLDEN_ANGLE = 137.508;

export interface ColorFamily {
  palette: Record<number, string>;
  project: string;
  workPackage: string;
  task: string;
  taskText: string;
  text: string;
  hue: number;
}

export interface ProjectColorShades {
  project: string;
  workPackage: string;
  task: string;
  taskText: string;
  text: string;
  hue: number;
}

const hslToHex = (h: number, s: number, l: number): string => {
  s /= 100;
  l /= 100;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};

const hexToHsl = (hex: string): { h: number; s: number; l: number } => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return { h: 0, s: 70, l: 45 };
  
  let r = parseInt(result[1], 16) / 255;
  let g = parseInt(result[2], 16) / 255;
  let b = parseInt(result[3], 16) / 255;
  
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
};

export const generateUniqueHue = (index: number, startHue: number = 0): number => {
  return (startHue + index * GOLDEN_ANGLE) % 360;
};

export const getProjectColorShades = (hue: number): ProjectColorShades => {
  return {
    project: hslToHex(hue, 70, 45),
    workPackage: hslToHex(hue, 60, 55),
    task: hslToHex(hue, 50, 85),
    taskText: hslToHex(hue, 70, 35),
    text: '#ffffff',
    hue,
  };
};

export const getColorShadesFromHex = (hexColor: string): ProjectColorShades => {
  const { h } = hexToHsl(hexColor);
  return getProjectColorShades(h);
};

export const stringToColor = (str: string): string => {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = Math.abs(hash) % 360;
  return hslToHex(hue, 70, 45);
};

export const getColorFamily = (color: string): ColorFamily => {
  const { h } = hexToHsl(color || '#1976d2');
  const shades = getProjectColorShades(h);
  
  return {
    palette: {
      50: hslToHex(h, 40, 95),
      100: hslToHex(h, 50, 85),
      200: hslToHex(h, 55, 75),
      300: hslToHex(h, 60, 65),
      400: hslToHex(h, 65, 55),
      500: hslToHex(h, 70, 50),
      600: hslToHex(h, 70, 45),
      700: hslToHex(h, 70, 35),
      800: hslToHex(h, 70, 25),
      900: hslToHex(h, 70, 15),
    },
    ...shades,
  };
};

export const getProjectColor = (projectColor: string | undefined, projectName: string): string => {
  if (projectColor) {
    const { h } = hexToHsl(projectColor);
    return hslToHex(h, 70, 45);
  }
  return stringToColor(projectName || 'Project');
};

export const getWorkPackageColor = (projectColor: string | undefined, projectName: string): string => {
  const baseColor = projectColor || stringToColor(projectName || 'Project');
  const { h } = hexToHsl(baseColor);
  return hslToHex(h, 60, 55);
};

export const getTaskColor = (projectColor: string | undefined, projectName: string): string => {
  const baseColor = projectColor || stringToColor(projectName || 'Project');
  const { h } = hexToHsl(baseColor);
  return hslToHex(h, 50, 85);
};

export const getTaskTextColor = (projectColor: string | undefined, projectName: string): string => {
  const baseColor = projectColor || stringToColor(projectName || 'Project');
  const { h } = hexToHsl(baseColor);
  return hslToHex(h, 70, 35);
};

export const getNextUniqueColor = (existingProjects: { color?: string; name?: string }[]): string => {
  const usedHues = new Set<number>();
  
  existingProjects.forEach(project => {
    const color = project.color || (project.name ? stringToColor(project.name) : null);
    if (color) {
      const { h } = hexToHsl(color);
      usedHues.add(Math.round(h / 10) * 10);
    }
  });
  
  const projectCount = existingProjects.length;
  let newHue = generateUniqueHue(projectCount);
  
  let attempts = 0;
  while (usedHues.has(Math.round(newHue / 10) * 10) && attempts < 36) {
    newHue = generateUniqueHue(projectCount + attempts + 1);
    attempts++;
  }
  
  return hslToHex(newHue, 70, 45);
};

export const GROUP_COLORS = Array.from({ length: 24 }, (_, i) => {
  const hue = generateUniqueHue(i, 200);
  return hslToHex(hue, 65, 50);
});

export const PROJECT_COLOR_PALETTES: Record<string, Record<number, string>> = {};
for (let i = 0; i < 12; i++) {
  const hue = generateUniqueHue(i);
  const key = `palette_${i}`;
  PROJECT_COLOR_PALETTES[key] = {
    50: hslToHex(hue, 40, 95),
    100: hslToHex(hue, 50, 85),
    200: hslToHex(hue, 55, 75),
    300: hslToHex(hue, 60, 65),
    400: hslToHex(hue, 65, 55),
    500: hslToHex(hue, 70, 50),
    600: hslToHex(hue, 70, 45),
    700: hslToHex(hue, 70, 35),
    800: hslToHex(hue, 70, 25),
    900: hslToHex(hue, 70, 15),
  };
}

export const COLOR_FAMILY_KEYS = Object.keys(PROJECT_COLOR_PALETTES);
