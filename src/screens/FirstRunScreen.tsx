import React, { useMemo, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ImageBackground,
  Animated,
  Easing,
  useWindowDimensions,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../routing/types';

const ONB = [
  {
    id: 'a',
    art: require('../media/first_a.png'),
    copy: 'A quiet word journey begins.\nSmall pages. Warm light.\nA path made of letters.',
    cta: 'Start',
  },
  {
    id: 'b',
    art: require('../media/first_b.png'),
    copy: 'Solve short crosswords.\nEach answer opens the next step.\nNo rush — just focus.',
    cta: 'Continue',
  },
  {
    id: 'c',
    art: require('../media/first_c.png'),
    copy: 'Collect gentle progress.\nQuick checks add little boosts\nfor your cozy space.',
    cta: 'Next',
  },
  {
    id: 'd',
    art: require('../media/first_d.png'),
    copy: 'Read short chapters.\nSave moments you like.\nReturn anytime.',
    cta: 'Open Hub',
  },
] as const;

type Props = NativeStackScreenProps<AppStackParamList, 'FirstRun'>;

export default function FirstRunScreen({ navigation }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const compact = height <= 700;
  const [idx, setIdx] = useState(0);

  const fade = useRef(new Animated.Value(1)).current;
  const lift = useRef(new Animated.Value(0)).current;

  const page = ONB[idx];

  const ui = useMemo(() => {
    const font = Math.max(15, Math.min(22, Math.round(width * (compact ? 0.047 : 0.052))));
    const btnH = compact ? 56 : 64;
    const btnW = Math.min(328, Math.round(width * 0.74));
    const radius = 12;
    const bottomPad = Math.max(16, insets.bottom + (compact ? 10 : 18));
    const topDrop = compact ? 150 : 168;
    return { font, btnH, btnW, radius, bottomPad, topDrop };
  }, [width, compact, insets.bottom]);

  const runSwap = useCallback(
    (next: number) => {
      Animated.parallel([
        Animated.timing(fade, {
          toValue: 0,
          duration: 200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(lift, {
          toValue: 14,
          duration: 200,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setIdx(next);
        lift.setValue(10);
        fade.setValue(0);

        Animated.parallel([
          Animated.timing(fade, {
            toValue: 1,
            duration: 340,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(lift, {
            toValue: 0,
            duration: 340,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start();
      });
    },
    [fade, lift]
  );

  const onPrimary = () => {
    const last = idx === ONB.length - 1;
    if (last) {
      navigation.replace('Hub');
      return;
    }
    runSwap(idx + 1);
  };

  return (
    <ImageBackground source={page.art} style={s.bg} resizeMode="cover">
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <Animated.View style={[s.layer, { opacity: fade, transform: [{ translateY: lift }] }]}>
          <View style={[s.copyWrap, { paddingTop: ui.topDrop + Math.max(0, insets.top * 0.08) }]}>
            <Text
              style={[
                s.copy,
                {
                  fontSize: ui.font,
                  lineHeight: Math.round(ui.font * 1.34),
                  paddingHorizontal: Math.round(width * 0.09),
                },
              ]}
            >
              {page.copy}
            </Text>
          </View>

          <View style={[s.bottom, { paddingBottom: ui.bottomPad }]}>
            <Pressable
              onPress={onPrimary}
              accessibilityRole="button"
              style={({ pressed }) => [
                s.btn,
                { width: ui.btnW, height: ui.btnH, borderRadius: ui.radius },
                pressed && s.btnPressed,
              ]}
            >
              <Text style={[s.btnText, { fontSize: compact ? 16 : 17 }]}>{page.cta}</Text>
            </Pressable>
            <View style={s.dotsRow} pointerEvents="none">
              {ONB.map((p, i) => (
                <View key={p.id} style={[s.dot, i === idx ? s.dotOn : s.dotOff]} />
              ))}
            </View>
          </View>
        </Animated.View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const s = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#000' },
  safe: { flex: 1 },
  layer: { flex: 1 },

  copyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },

  copy: {
    textAlign: 'center',
    color: 'rgba(255,255,255,0.92)',
    ...Platform.select({
      ios: { fontWeight: '600' },
      android: { fontWeight: '600' },
    }),
    textShadowColor: 'rgba(0,0,0,0.52)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },

  bottom: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 12,
  },

  btn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7B4A18',
    borderWidth: 1,
    borderColor: 'rgba(255,214,130,0.42)',
    shadowColor: '#000',
    shadowOpacity: 0.33,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 7 },
    elevation: 7,
  },

  btnPressed: {
    transform: [{ scale: 0.985 }],
    opacity: 0.95,
  },

  btnText: {
    color: '#FFD6A4',
    fontWeight: '800',
    letterSpacing: 0.25,
    textShadowColor: 'rgba(0,0,0,0.34)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },

  dotsRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },

  dot: {
    width: 7,
    height: 7,
    borderRadius: 99,
  },

  dotOn: { backgroundColor: 'rgba(255,214,164,0.95)' },
  dotOff: { backgroundColor: 'rgba(255,255,255,0.22)' },
});
