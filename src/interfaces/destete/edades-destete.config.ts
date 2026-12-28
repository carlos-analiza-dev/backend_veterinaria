export interface PoliticaDestete {
  edadMaximaDias: number | null;
  aplicaDestete: boolean;
  descripcion: string;
}

export const POLITICA_DESTETE: Record<string, PoliticaDestete> = {
  bovino: {
    edadMaximaDias: 270,
    aplicaDestete: true,
    descripcion: '9 meses',
  },
  porcino: {
    edadMaximaDias: 56,
    aplicaDestete: true,
    descripcion: '8 semanas',
  },
  caprino: {
    edadMaximaDias: 120,
    aplicaDestete: true,
    descripcion: '4 meses',
  },
  ovino: {
    edadMaximaDias: 120,
    aplicaDestete: true,
    descripcion: '4 meses',
  },
  equino: {
    edadMaximaDias: 240,
    aplicaDestete: true,
    descripcion: '8 meses',
  },
  avicola: {
    edadMaximaDias: null,
    aplicaDestete: false,
    descripcion: 'No aplica destete tradicional',
  },
  peces: {
    edadMaximaDias: null,
    aplicaDestete: false,
    descripcion: 'No aplica destete tradicional',
  },
};
