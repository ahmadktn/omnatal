import { Dimensions, Platform, PixelRatio } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = 
  Dimensions.get('window');

// Base dimensions (designed for 390px wide iPhone)
const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

// Scale factors
export const scale = (size: number): number => {
  return Math.round(
    PixelRatio.roundToNearestPixel(
      (SCREEN_WIDTH / BASE_WIDTH) * size
    )
  );
};

export const verticalScale = (size: number): number => {
  return Math.round(
    PixelRatio.roundToNearestPixel(
      (SCREEN_HEIGHT / BASE_HEIGHT) * size
    )
  );
};

// Moderate scale — use for fonts and most sizes
// factor 0.3-0.5 is ideal for cross-platform
export const moderateScale = (
  size: number, 
  factor: number = 0.4
): number => {
  // Limit scaling on very large screens to maintain professional density
  const effectiveWidth = SCREEN_WIDTH > 800 ? 500 : SCREEN_WIDTH;
  const scaleValue = (effectiveWidth / BASE_WIDTH) * size;
  
  return Math.round(
    PixelRatio.roundToNearestPixel(
      size + (scaleValue - size) * factor
    )
  );
};

export const isSmallScreen = SCREEN_WIDTH < 375;
export const isLargeScreen = SCREEN_WIDTH >= 428;
export const isTablet = SCREEN_WIDTH >= 768;
export const isWeb = Platform.OS === 'web';

export const screenWidth = SCREEN_WIDTH;
export const screenHeight = SCREEN_HEIGHT;

// Responsive padding — more padding on larger screens
export const responsivePadding = isTablet 
  ? 32 
  : isLargeScreen 
    ? 20 
    : 16;

// Max content width for web/tablet
export const maxContentWidth = isTablet ? 600 : SCREEN_WIDTH;
