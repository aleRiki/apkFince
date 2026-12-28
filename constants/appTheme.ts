import { formatear } from '@/lib/moneda';

/** Colores de las banderas de Cuba y Uruguay: los mismos que la web (`web/app/globals.css`). */
export const appTheme = {
  colors: {
    primary: '#002A8F',
    accent: '#002A8F',
    background: '#EEF2FA',
    backgroundCard: '#FFFFFF',
    text: '#0B1F4D',
    textSecondary: '#55607A',
    success: '#006C10',
    warning: '#8A5A00',
    error: '#C8102E',
    info: '#006AA6',
    ingreso: '#006BB0',
    gasto: '#C8102E',
    barraIngreso: '#1A8FDC',
    barra: '#1A4FC4',
    carril: '#E3E8F2',
    linea: '#DFE4EE',
    borde: '#8B95AB',
    sol: '#FCD116',
    suave: '#E6ECF8',
    suaveError: '#FBE9EC',
    velo: 'rgba(11, 31, 77, 0.55)',
  },

  /** Color de cada tarjeta según la moneda de su cuenta. */
  tarjetas: { USD: '#002A8F', EUR: '#0072B1', CUP: '#C8102E', OTRA: '#0B1F4D' } as Record<string, string>,

  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 },
  borderRadius: { sm: 8, md: 12, lg: 16, xl: 20, full: 9999 },
};

export const formatCurrency = formatear;
