import React, { useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ImageBackground,
  Image,
  Animated,
  Easing,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../routing/types';

const MEDIA = {
  backdrop: require('../media/hub_backdrop.png'),
  mark: require('../media/brand_mark.png'),
} as const;

type Props = NativeStackScreenProps<AppStackParamList, 'Hub'>;

type HubItem = {
  id: string;
  title: string;
  subtitle: string;
  route: keyof AppStackParamList;
};

const HUB_ITEMS: HubItem[] = [
  { id: 'wt', title: 'Word Trail', subtitle: 'Solve & continue', route: 'WordTrail' },
  { id: 'ss', title: 'Story Shelf', subtitle: 'Read chapters', route: 'StoryShelf' },
  { id: 'sc', title: 'Sanctuary', subtitle: 'Build your space', route: 'Sanctuary' },
  { id: 'qc', title: 'Quick Check', subtitle: 'Short boosters', route: 'QuickCheck' },
];

export default function HubScreen({ navigation }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const compact = height <= 700;
  const tiny = height <= 620;

  const intro = useRef(new Animated.Value(0)).current;
  const card = useRef(new Animated.Value(0)).current;

  const itemAnims = useRef(HUB_ITEMS.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const a = Animated.timing(intro, {
      toValue: 1,
      duration: 520,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    const b = Animated.timing(card, {
      toValue: 1,
      duration: 440,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    });

    const c = Animated.stagger(
      90,
      itemAnims.map(v =>
        Animated.timing(v, {
          toValue: 1,
          duration: 340,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        })
      )
    );

    Animated.sequence([a, b, c]).start();
  }, [intro, card, itemAnims]);

  const ui = useMemo(() => {
    const contentW = Math.min(392, Math.round(width * (tiny ? 0.92 : compact ? 0.88 : 0.84)));
    const gridGap = tiny ? 10 : 12;
    const tileW = Math.floor((contentW - gridGap) / 2);
    const tileH = tiny ? 76 : compact ? 84 : 92;

    const topPad = Math.max(10, insets.top + (tiny ? 10 : compact ? 16 : 22));
    const bottomPad = Math.max(18, insets.bottom + (tiny ? 10 : 16));

    const markW = Math.min(340, Math.round(width * (tiny ? 0.78 : 0.82)));
    const markH = Math.round(markW * 0.38);

    return { contentW, gridGap, tileW, tileH, topPad, bottomPad, markW, markH };
  }, [width, compact, tiny, insets.top, insets.bottom]);

  const headerStyle = {
    opacity: intro,
    transform: [
      {
        translateY: intro.interpolate({
          inputRange: [0, 1],
          outputRange: [-14, 0],
        }),
      },
      {
        scale: intro.interpolate({
          inputRange: [0, 1],
          outputRange: [0.98, 1],
        }),
      },
    ],
  } as const;

  const cardStyle = {
    opacity: card,
    transform: [
      {
        translateY: card.interpolate({
          inputRange: [0, 1],
          outputRange: [16, 0],
        }),
      },
    ],
  } as const;

  const tileAnim = (v: Animated.Value) =>
    ({
      opacity: v,
      transform: [
        {
          translateY: v.interpolate({
            inputRange: [0, 1],
            outputRange: [14, 0],
          }),
        },
      ],
    }) as const;

  const pressScale = (pressed: boolean) => (pressed ? 0.988 : 1);

  const renderTile = (it: HubItem, v: Animated.Value) => (
    <Animated.View key={it.id} style={tileAnim(v)}>
      <Pressable
        onPress={() => navigation.navigate(it.route)}
        style={({ pressed }) => [
          s.tileOuter,
          {
            width: ui.tileW,
            height: ui.tileH,
            transform: [{ scale: pressScale(pressed) }],
            opacity: pressed ? 0.96 : 1,
          },
        ]}
      >
        <View style={s.tileInner}>
          <Text style={[s.tileTitle, { fontSize: tiny ? 15 : 16 }]} numberOfLines={1}>
            {it.title}
          </Text>
          <Text style={[s.tileSub, { fontSize: tiny ? 12 : 13 }]} numberOfLines={1}>
            {it.subtitle}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );

  return (
    <ImageBackground source={MEDIA.backdrop} style={s.bg} resizeMode="cover">
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <View style={[s.wrap, { paddingTop: ui.topPad, paddingBottom: ui.bottomPad }]}>
          <View style={{ width: ui.contentW }}>
            <Animated.View style={[s.header, headerStyle]}>
              <Image source={MEDIA.mark} style={{ width: ui.markW, height: ui.markH }} resizeMode="contain" />
              <Text style={[s.tagline, { marginTop: tiny ? 6 : 8 }]}>Choose a path and continue gently.</Text>
            </Animated.View>

            <Animated.View style={[s.card, cardStyle]}>
              <Text style={[s.cardTitle, { fontSize: tiny ? 14 : 15 }]}>Today</Text>
              <Text style={[s.cardBody, { fontSize: tiny ? 13 : 14 }]}>
                Word puzzles, short reads, and a small place to improve — all in one calm flow.
              </Text>
            </Animated.View>

            <View style={{ height: tiny ? 12 : 14 }} />

            <View style={[s.grid, { gap: ui.gridGap }]}>
              {renderTile(HUB_ITEMS[0], itemAnims[0])}
              {renderTile(HUB_ITEMS[1], itemAnims[1])}
              {renderTile(HUB_ITEMS[2], itemAnims[2])}
              {renderTile(HUB_ITEMS[3], itemAnims[3])}
            </View>
          </View>

          <View style={{ flex: 1 }} />
        </View>
      </SafeAreaView>
    </ImageBackground>
  );
}

const s = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#000' },
  safe: { flex: 1 },

  wrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },

  header: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  tagline: {
    color: 'rgba(255,255,255,0.78)',
    textAlign: 'center',
    fontWeight: '700',
    letterSpacing: 0.2,
    textShadowColor: 'rgba(0,0,0,0.35)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },

  card: {
    marginTop: 14,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.34)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },

  cardTitle: {
    color: 'rgba(255,255,255,0.86)',
    fontWeight: '900',
    letterSpacing: 0.2,
    marginBottom: 6,
  },

  cardBody: {
    color: 'rgba(255,255,255,0.76)',
    fontWeight: '600',
    lineHeight: 18,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  tileOuter: {
    borderRadius: 14,
    backgroundColor: '#8D4516',
    borderWidth: 1,
    borderColor: 'rgba(255,214,164,0.25)',
    shadowColor: '#000',
    shadowOpacity: 0.34,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
    overflow: 'hidden',
  },

  tileInner: {
    flex: 1,
    margin: 3,
    borderRadius: 12,
    backgroundColor: '#F08A22',
    borderWidth: 1,
    borderColor: 'rgba(255,230,190,0.28)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    justifyContent: 'center',
  },

  tileTitle: {
    color: '#FFE5C6',
    fontWeight: '900',
    letterSpacing: 0.2,
    textShadowColor: 'rgba(0,0,0,0.32)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },

  tileSub: {
    marginTop: 4,
    color: 'rgba(20,10,0,0.65)',
    fontWeight: '800',
    letterSpacing: 0.15,
  },
});
