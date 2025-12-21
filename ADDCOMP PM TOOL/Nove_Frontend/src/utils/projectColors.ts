export const PROJECT_COLOR_PALETTES: Record<string, Record<number, string>> = {
  teal: {
    50: '#f0fdfa', 100: '#ccfbf1', 200: '#99f6e4', 300: '#5eead4',
    400: '#2dd4bf', 500: '#14b8a6', 600: '#0d9488', 700: '#0f766e',
    800: '#115e59', 900: '#134e4a',
  },
  violet: {
    50: '#f5f3ff', 100: '#ede9fe', 200: '#ddd6fe', 300: '#c4b5fd',
    400: '#a78bfa', 500: '#8b5cf6', 600: '#7c3aed', 700: '#6d28d9',
    800: '#5b21b6', 900: '#4c1d95',
  },
  amber: {
    50: '#fffbeb', 100: '#fef3c7', 200: '#fde68a', 300: '#fcd34d',
    400: '#fbbf24', 500: '#f59e0b', 600: '#d97706', 700: '#b45309',
    800: '#92400e', 900: '#78350f',
  },
  rose: {
    50: '#fff1f2', 100: '#ffe4e6', 200: '#fecdd3', 300: '#fda4af',
    400: '#fb7185', 500: '#f43f5e', 600: '#e11d48', 700: '#be123c',
    800: '#9f1239', 900: '#881337',
  },
  sky: {
    50: '#f0f9ff', 100: '#e0f2fe', 200: '#bae6fd', 300: '#7dd3fc',
    400: '#38bdf8', 500: '#0ea5e9', 600: '#0284c7', 700: '#0369a1',
    800: '#075985', 900: '#0c4a6e',
  },
  emerald: {
    50: '#ecfdf5', 100: '#d1fae5', 200: '#a7f3d0', 300: '#6ee7b7',
    400: '#34d399', 500: '#10b981', 600: '#059669', 700: '#047857',
    800: '#065f46', 900: '#064e3b',
  },
  orange: {
    50: '#fff7ed', 100: '#ffedd5', 200: '#fed7aa', 300: '#fdba74',
    400: '#fb923c', 500: '#f97316', 600: '#ea580c', 700: '#c2410c',
    800: '#9a3412', 900: '#7c2d12',
  },
  indigo: {
    50: '#eef2ff', 100: '#e0e7ff', 200: '#c7d2fe', 300: '#a5b4fc',
    400: '#818cf8', 500: '#6366f1', 600: '#4f46e5', 700: '#4338ca',
    800: '#3730a3', 900: '#312e81',
  },
};

export const COLOR_FAMILY_KEYS = Object.keys(PROJECT_COLOR_PALETTES);

export const GROUP_COLORS = [
  '#579bfc', '#a25ddc', '#cab641', '#9d99b9', 
  '#ff7575', '#00c875', '#fdab3d', '#66ccff',
  '#ff6f91', '#6c5ce7', '#00d4aa', '#ffeaa7',
];

export interface ColorFamily {
  palette: Record<number, string>;
  project: string;
  workPackage: string;
  task: string;
  taskText: string;
  text: string;
}

export const stringToColor = (str: string): string => {
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  let color = '#';
  for (let i = 0; i < 3; i += 1) {
    const value = (hash >> (i * 8)) & 0xff;
    color += `00${value.toString(16)}`.slice(-2);
  }
  return color;
};

export const getColorFamily = (color: string): ColorFamily => {
  const normalizedColor = color?.toLowerCase() || '';
  
  for (const key of COLOR_FAMILY_KEYS) {
    const palette = PROJECT_COLOR_PALETTES[key];
    if (Object.values(palette).some(c => c.toLowerCase() === normalizedColor)) {
      return {
        palette,
        project: palette[600],
        workPackage: palette[500],
        task: palette[100],
        taskText: palette[700],
        text: '#ffffff',
      };
    }
  }
  
  const hash = (color || 'default').split('').reduce((acc, char) => char.charCodeAt(0) + ((acc << 5) - acc), 0);
  const familyKey = COLOR_FAMILY_KEYS[Math.abs(hash) % COLOR_FAMILY_KEYS.length];
  const palette = PROJECT_COLOR_PALETTES[familyKey];
  
  return {
    palette,
    project: palette[600],
    workPackage: palette[500],
    task: palette[100],
    taskText: palette[700],
    text: '#ffffff',
  };
};

export const getProjectColor = (projectColor: string | undefined, projectName: string): string => {
  const baseColor = projectColor || stringToColor(projectName || 'Project');
  const colorFamily = getColorFamily(baseColor);
  return colorFamily.project;
};

export const getWorkPackageColor = (projectColor: string | undefined, projectName: string): string => {
  const baseColor = projectColor || stringToColor(projectName || 'Project');
  const colorFamily = getColorFamily(baseColor);
  return colorFamily.workPackage;
};

export const getTaskColor = (projectColor: string | undefined, projectName: string): string => {
  const baseColor = projectColor || stringToColor(projectName || 'Project');
  const colorFamily = getColorFamily(baseColor);
  return colorFamily.task;
};

export const getTaskTextColor = (projectColor: string | undefined, projectName: string): string => {
  const baseColor = projectColor || stringToColor(projectName || 'Project');
  const colorFamily = getColorFamily(baseColor);
  return colorFamily.taskText;
};

export const getNextUniqueColor = (existingProjects: { color?: string; name?: string }[]): string => {
  const usedPalettes = new Set<string>();
  
  existingProjects.forEach(project => {
    const color = project.color || (project.name ? stringToColor(project.name) : null);
    if (!color) return;
    const normalizedColor = color.toLowerCase();
    for (const key of COLOR_FAMILY_KEYS) {
      const palette = PROJECT_COLOR_PALETTES[key];
      if (Object.values(palette).some(c => c.toLowerCase() === normalizedColor)) {
        usedPalettes.add(key);
        break;
      }
    }
    if (usedPalettes.size < COLOR_FAMILY_KEYS.length) {
      const colorFamily = getColorFamily(color);
      for (const key of COLOR_FAMILY_KEYS) {
        const palette = PROJECT_COLOR_PALETTES[key];
        if (palette[500] === colorFamily.workPackage || palette[600] === colorFamily.project) {
          usedPalettes.add(key);
          break;
        }
      }
    }
  });
  
  for (const key of COLOR_FAMILY_KEYS) {
    if (!usedPalettes.has(key)) {
      return PROJECT_COLOR_PALETTES[key][500];
    }
  }
  
  const index = existingProjects.length % COLOR_FAMILY_KEYS.length;
  return PROJECT_COLOR_PALETTES[COLOR_FAMILY_KEYS[index]][500];
};
