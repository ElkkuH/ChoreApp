export const colors = {
  primary: {
    main: '#e59f71ff', // sinopia
    light: 'rgb(255 208 177)', // buff
    dark: 'rgb(127 58 58)', // night (for contrast)
    contrast: '#ffffffff', // white
  },
  secondary: {
    main: '#F5D5C9', // emerald
    light: '#e59f71ff', // buff
    dark: 'rgb(35 48 104)', // sinopia
    contrast: '#0c0c0cff', // night
  },
  error: {
    main: '#F44336',
    light: '#E57373',
    dark: '#D32F2F',
    contrast: '#ffffffff',
  },
  warning: {
    main: '#e59f71ff', // buff
    light: '#ffd8b0', // lighter buff
    dark: '#ba5a31ff', // sinopia
    contrast: '#0c0c0cff', // night
  },
  success: {
    main: '#69dc9eff', // emerald
    light: '#b6f2d6', // lighter emerald
    dark: '#1e9c5d', // darker emerald
    contrast: '#0c0c0cff', // night
  },
  grey: {
    50: '#f7f7f7',
    100: '#ededed',
    200: '#dcdcdc',
    300: '#bdbdbd',
    400: '#9e9e9e',
    500: '#757575',
    600: '#616161',
    700: '#424242',
    800: '#212121',
    900: '#0c0c0cff', // night
  },
  text: {
    primary: '#ba5a31ff', // night
    secondary: '#e59f71ff', // sinopia
    disabled: '#bdbdbd',
  },
  background: {
    default: '#ffffff', // white
    paper: 'rgb(255 216 166)', // very light grey
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const typography = {
  fontFamily: {
    regular: 'Outfit-Regular',
    medium: 'Outfit-Medium',
    semiBold: 'Outfit-SemiBold',
    bold: 'Outfit-Bold',
  },
  fontSize: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  lineHeight: {
    xs: 16,
    sm: 20,
    md: 24,
    lg: 28,
    xl: 32,
    xxl: 36,
    xxxl: 40,
  },
};

export const borderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  round: 9999,
};

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.18,
    shadowRadius: 1.0,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.30,
    shadowRadius: 4.65,
    elevation: 8,
  },
};

export const theme = {
  colors,
  spacing,
  typography,
  borderRadius,
  shadows,
}; 