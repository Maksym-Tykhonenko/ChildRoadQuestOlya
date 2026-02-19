import React, { useEffect, useMemo } from 'react';
import { View, StyleSheet, ImageBackground, Image, Platform } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../routing/types';
import { WebView } from 'react-native-webview';
const MEDIA = {
  backdrop: require('../media/launch_backdrop.png'),
  mark: require('../media/brand_mark.png'),
} as const;

type Props = NativeStackScreenProps<AppStackParamList, 'Launch'>;

export default function LaunchScreen({ navigation }: Props) {
  

  const loaderHtml = useMemo(() => {
    return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
<style>
  html, body { width:100%; height:100%; margin:0; background:transparent; overflow:hidden; }
  .stage { width:100%; height:100%; display:flex; align-items:center; justify-content:center; background:transparent; }
  .glyph { width:120px; height:120px; position:relative; }
  .a, .b, .c {
    border: 14px solid rgba(245,245,245,0.95);
    box-sizing: border-box;
    position: absolute;
    display: block;
    border-radius: 6px;
  }
  .a { width:120px; height:52px; top:68px; left:0; animation: a 3.6s 0.2s ease-in-out infinite; }
  .b { width:52px;  height:52px; top:0;  left:0; animation: b 3.6s 0.2s ease-in-out infinite; }
  .c { width:52px;  height:52px; top:0;  left:68px; animation: c 3.6s 0.2s ease-in-out infinite; }

  @keyframes a {
    0%   { width:120px; height:52px; top:68px; left:0; }
    18%  { width:52px;  height:52px; top:68px; left:0; }
    52%  { width:52px;  height:52px; top:68px; left:0; }
    76%  { width:52px;  height:120px; top:0;  left:0; }
    100% { width:52px;  height:52px; top:0;  left:0; }
  }

  @keyframes b {
    0%   { width:52px; height:52px; top:0; left:0; }
    46%  { width:120px; height:52px; top:0; left:0; }
    60%  { width:52px; height:52px; top:0; left:68px; }
    100% { width:52px; height:52px; top:0; left:68px; }
  }

  @keyframes c {
    0%   { width:52px; height:52px; top:0; left:68px; }
    24%  { width:52px; height:120px; top:0; left:68px; }
    38%  { width:52px; height:52px; top:68px; left:68px; }
    100% { width:120px; height:52px; top:68px; left:0; }
  }
</style>
</head>
<body>
  <div class="stage">
    <div class="glyph" aria-label="loading">
      <span class="a"></span>
      <span class="b"></span>
      <span class="c"></span>
    </div>
  </div>
</body>
</html>`;
  }, []);

  return (
    <ImageBackground source={MEDIA.backdrop} style={s.root} resizeMode="cover">
      <View style={s.brandLayer} pointerEvents="none">
        <Image source={MEDIA.mark} style={s.mark} resizeMode="contain" />
      </View>

      <View style={s.loaderLayer} pointerEvents="none">
        <WebView
          originWhitelist={['*']}
          source={{ html: loaderHtml }}
          style={s.web}
          scrollEnabled={false}
          javaScriptEnabled
          domStorageEnabled
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          containerStyle={s.webContainer}
          {...(Platform.OS === 'android' ? { androidLayerType: 'hardware' as const } : {})}
        />
      </View>
    </ImageBackground>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },

  brandLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ translateY: 36 }],
  },

  mark: {
    width: 228,
    height: 228,
  },

  loaderLayer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ translateY: 36 + 176 }],
  },

  webContainer: {
    backgroundColor: 'transparent',
  },

  web: {
    width: 152,
    height: 152,
    backgroundColor: 'transparent',
    opacity: 0.96,
  },
});
