import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  Pressable,
  Image,
  Animated,
  Easing,
  useWindowDimensions,
  Share,
  Platform,
  ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../routing/types';

const MEDIA = {
  levelsBg: require('../media/wt_levels.png'),
  playBg: require('../media/wt_play.png'),
  winBg: require('../media/wt_win.png'),
  loseBg: require('../media/wt_lose.png'),
  guide: require('../media/guide_mark.png'),
  back: require('../media/back_arrow.png'),
} as const;

const STORE_PROGRESS = 'wt.core.progress.v1';
const STORE_PERFECT = 'wt.core.perfectRun.v1';
const STORE_UNLOCK_BOOST = 'wt.core.unlockBoost.v1';

type Props = NativeStackScreenProps<AppStackParamList, 'WordTrail'>;

type Mode = 'stages' | 'play' | 'result';

type WordPlacement = {
  id: 1 | 2 | 3;
  answer: string;
  clue: string;
  dir: 'H' | 'V';
  r: number;
  c: number;
};

type LevelConfig = {
  level: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
  startLabel: string;
  playTitle: string;
  grid: { rows: number; cols: number };
  words: WordPlacement[];
};

const LEVELS: LevelConfig[] = [
  {
    level: 1,
    startLabel: 'Open Stage 1',
    playTitle: 'Stage 1',
    grid: { rows: 7, cols: 7 },
    words: [
      { id: 1, answer: 'CARE', clue: 'Kind attention you give to someone', dir: 'V', r: 3, c: 2 },
      { id: 2, answer: 'CALM', clue: 'A gentle feeling of peace', dir: 'V', r: 0, c: 0 },
      { id: 3, answer: 'PATH', clue: 'A way you follow to move ahead', dir: 'H', r: 4, c: 1 },
    ],
  },
  {
    level: 2,
    startLabel: 'Open Stage 2',
    playTitle: 'Stage 2',
    grid: { rows: 7, cols: 7 },
    words: [
      { id: 1, answer: 'ROAD', clue: 'A route that connects places', dir: 'H', r: 4, c: 1 },
      { id: 2, answer: 'HOME', clue: 'A place that feels safe', dir: 'V', r: 3, c: 2 },
      { id: 3, answer: 'DOOR', clue: 'You open it to enter', dir: 'V', r: 1, c: 5 },
    ],
  },
  {
    level: 3,
    startLabel: 'Open Stage 3',
    playTitle: 'Stage 3',
    grid: { rows: 8, cols: 8 },
    words: [
      { id: 1, answer: 'STEP', clue: 'A small action forward', dir: 'V', r: 1, c: 4 },
      { id: 2, answer: 'NOTE', clue: 'A short message you write down', dir: 'H', r: 3, c: 3 },
      { id: 3, answer: 'MEMORY', clue: 'Something you keep from the past', dir: 'H', r: 5, c: 1 },
    ],
  },
  {
    level: 4,
    startLabel: 'Open Stage 4',
    playTitle: 'Stage 4',
    grid: { rows: 8, cols: 8 },
    words: [
      { id: 1, answer: 'IDEA', clue: 'A thought in your mind', dir: 'H', r: 3, c: 1 },
      { id: 2, answer: 'GATE', clue: 'You pass through it to enter', dir: 'V', r: 2, c: 1 },
      { id: 3, answer: 'READ', clue: 'What you do with a short story', dir: 'V', r: 2, c: 6 },
    ],
  },
  {
    level: 5,
    startLabel: 'Open Stage 5',
    playTitle: 'Stage 5',
    grid: { rows: 9, cols: 9 },
    words: [
      { id: 1, answer: 'LIGHT', clue: 'It helps you see in the dark', dir: 'V', r: 1, c: 6 },
      { id: 2, answer: 'PACE', clue: 'Your walking rhythm', dir: 'H', r: 5, c: 1 },
      { id: 3, answer: 'MAP', clue: 'It helps you find directions', dir: 'V', r: 3, c: 2 },
    ],
  },
  {
    level: 6,
    startLabel: 'Open Stage 6',
    playTitle: 'Stage 6',
    grid: { rows: 8, cols: 8 },
    words: [
      { id: 1, answer: 'TRAIL', clue: 'A path you follow outdoors', dir: 'H', r: 4, c: 1 },
      { id: 2, answer: 'RING', clue: 'A small circle you can wear', dir: 'V', r: 4, c: 2 },
      { id: 3, answer: 'LAMP', clue: 'A small warm light indoors', dir: 'V', r: 4, c: 5 },
    ],
  },
  {
    level: 7,
    startLabel: 'Open Stage 7',
    playTitle: 'Stage 7',
    grid: { rows: 9, cols: 9 },
    words: [
      { id: 1, answer: 'STONE', clue: 'A small piece of rock', dir: 'H', r: 4, c: 1 },
      { id: 2, answer: 'TORCH', clue: 'It lights a dark way', dir: 'V', r: 4, c: 2 },
      { id: 3, answer: 'NOTE', clue: 'You write it to remember', dir: 'V', r: 3, c: 3 },
    ],
  },
  {
    level: 8,
    startLabel: 'Open Stage 8',
    playTitle: 'Stage 8',
    grid: { rows: 8, cols: 8 },
    words: [
      { id: 1, answer: 'TALE', clue: 'A short story', dir: 'V', r: 3, c: 3 },
      { id: 2, answer: 'ECHO', clue: 'A sound that repeats', dir: 'V', r: 4, c: 5 },
      { id: 3, answer: 'GATE', clue: 'An entry you pass through', dir: 'H', r: 4, c: 2 },
    ],
  },
  {
    level: 9,
    startLabel: 'Open Stage 9',
    playTitle: 'Stage 9',
    grid: { rows: 8, cols: 8 },
    words: [
      { id: 1, answer: 'CAMP', clue: 'A place to sleep outdoors', dir: 'H', r: 4, c: 2 },
      { id: 2, answer: 'PACE', clue: 'Your steady walking speed', dir: 'V', r: 4, c: 5 },
      { id: 3, answer: 'MAP', clue: 'A guide for directions', dir: 'V', r: 4, c: 4 },
    ],
  },
  {
    level: 10,
    startLabel: 'Open Stage 10',
    playTitle: 'Stage 10',
    grid: { rows: 8, cols: 8 },
    words: [
      { id: 1, answer: 'HAPPY', clue: 'How you feel when it’s good', dir: 'H', r: 4, c: 1 },
      { id: 2, answer: 'PATH', clue: 'A way you follow to reach a goal', dir: 'V', r: 4, c: 3 },
      { id: 3, answer: 'ALLY', clue: 'Someone who supports you', dir: 'V', r: 4, c: 2 },
    ],
  },
];

type Cell = {
  key: string;
  r: number;
  c: number;
  blocked: boolean;
  correct?: string;
  number?: 1 | 2 | 3;
};

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

async function getBool(key: string) {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw === '1' || raw === 'true';
  } catch {
    return false;
  }
}

async function setBool(key: string, v: boolean) {
  try {
    await AsyncStorage.setItem(key, v ? '1' : '0');
  } catch {}
}

async function setUnlocked(n: number) {
  try {
    await AsyncStorage.setItem(STORE_PROGRESS, JSON.stringify({ unlocked: n }));
  } catch {}
}

async function getUnlocked(): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(STORE_PROGRESS);
    if (!raw) return 1;
    const p = JSON.parse(raw);
    return clamp(Number(p?.unlocked ?? 1), 1, 10);
  } catch {
    return 1;
  }
}

function buildGrid(level: LevelConfig) {
  const { rows, cols } = level.grid;
  const map: Record<string, Cell> = {};

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const key = `${r}:${c}`;
      map[key] = { key, r, c, blocked: true };
    }
  }

  for (const w of level.words) {
    for (let i = 0; i < w.answer.length; i++) {
      const rr = w.dir === 'H' ? w.r : w.r + i;
      const cc = w.dir === 'H' ? w.c + i : w.c;
      const key = `${rr}:${cc}`;
      const cell = map[key];
      if (!cell) continue;

      cell.blocked = false;

      const letter = w.answer[i].toUpperCase();
      if (cell.correct && cell.correct !== letter) {
        cell.blocked = true;
        continue;
      }

      cell.correct = letter;
      if (i === 0) cell.number = w.id;
    }
  }

  return Object.values(map);
}

function cellsForWord(level: LevelConfig, wordId: 1 | 2 | 3) {
  const w = level.words.find(x => x.id === wordId);
  if (!w) return [];
  const out: { key: string; correct: string }[] = [];
  for (let i = 0; i < w.answer.length; i++) {
    const rr = w.dir === 'H' ? w.r : w.r + i;
    const cc = w.dir === 'H' ? w.c + i : w.c;
    out.push({ key: `${rr}:${cc}`, correct: w.answer[i].toUpperCase() });
  }
  return out;
}

export default function WordTrailScreen({ navigation }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isSmall = height <= 740;
  const isTiny = height <= 670;
  const isMini = height <= 610;

  const [mode, setMode] = useState<Mode>('stages');
  const [unlocked, setUnlockedState] = useState<number>(1);
  const [currentLevel, setCurrentLevel] = useState<LevelConfig['level']>(1);

  const [perfectRun, setPerfectRun] = useState<boolean>(false);
  const [resultWin, setResultWin] = useState<boolean>(true);

  const level = useMemo(() => LEVELS.find(l => l.level === currentLevel)!, [currentLevel]);

  const [activeWord, setActiveWord] = useState<1 | 2 | 3>(1);
  const [fill, setFill] = useState<Record<string, string>>({});
  const [cursor, setCursor] = useState(0);

  const fade = useRef(new Animated.Value(1)).current;
  const slide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    navigation.setOptions({ gestureEnabled: false, headerShown: false });
  }, [navigation]);

  useEffect(() => {
    (async () => {
      const u = await getUnlocked();
      setUnlockedState(u);
      setCurrentLevel(u as any);
      const pr = await getBool(STORE_PERFECT);
      setPerfectRun(pr);
    })();
  }, []);

  const sizes = useMemo(() => {
    const topPad = Math.max(8, insets.top + 6);
    const titleSize = isMini ? 16 : isTiny ? 18 : isSmall ? 19 : 20;
    const btnW = Math.min(360, Math.round(width * (isMini ? 0.92 : 0.9)));
    const btnH = isMini ? 50 : isTiny ? 54 : 60;
    const btnR = 12;
    const safeTop = topPad;
    const safeBottom = Math.max(10, insets.bottom);
    const usableH = Math.max(320, height - safeTop - safeBottom);


    const gridShare = isMini ? 0.42 : isTiny ? 0.46 : 0.50;
    const panelShare = isMini ? 0.16 : isTiny ? 0.18 : 0.20;
    const kbShare = isMini ? 0.34 : isTiny ? 0.32 : 0.30;

    const gridAreaH = Math.floor(usableH * gridShare);
    const panelAreaH = Math.floor(usableH * panelShare);
    const kbAreaH = Math.floor(usableH * kbShare);

    const gridMaxW = Math.min(Math.round(width * (isMini ? 0.92 : 0.86)), 480);
    const gridMaxH = Math.max(140, gridAreaH);

    const gridMax = Math.min(gridMaxW, gridMaxH);
    const cellRaw = Math.floor(gridMax / Math.max(level.grid.rows, level.grid.cols));
    const cellMin = isMini ? 18 : isTiny ? 20 : 26;
    const cellMax = isMini ? 30 : isTiny ? 34 : 44;
    const cellSize = clamp(cellRaw, cellMin, cellMax);

    const gridW = level.grid.cols * cellSize;
    const gridH = level.grid.rows * cellSize;
    const gridPad = isMini ? 3 : isTiny ? 5 : 8;

    const panelW = Math.min(460, Math.round(width * (isMini ? 0.94 : isTiny ? 0.92 : 0.9)));
    const panelPadV = isMini ? 6 : isTiny ? 7 : 10;
    const panelPadH = isMini ? 9 : isTiny ? 10 : 12;
    const clueFont = isMini ? 10 : isTiny ? 11 : isSmall ? 13 : 15;
    const clueLine = Math.round(clueFont * 1.25);

    const panelMaxH = clamp(panelAreaH, isMini ? 88 : 98, isMini ? 120 : 150);
    const kbSidePad = isMini ? 6 : isTiny ? 8 : 10;
    const kbW = width - kbSidePad * 2;

    const keyGap = isMini ? 2 : 3;
    const keyH = clamp(Math.floor((kbAreaH - 70) / 3), isMini ? 26 : 30, isMini ? 32 : 40);
    const keyRadius = isMini ? 9 : 12;

    const keyW0 = Math.floor((kbW - keyGap * 9) / 10);
    const backspaceW0 = Math.floor(keyW0 * 1.35);
    const row2Side = Math.floor(keyW0 * 0.55);

    const row3W0 = backspaceW0 + keyGap + keyW0 * 7 + keyGap * 6;
    let keyW = keyW0;
    let backspaceW = backspaceW0;
    if (row3W0 > kbW) {
      keyW = Math.max(isMini ? 18 : 20, keyW0 - 2);
      backspaceW = Math.floor(keyW * 1.35);
    }

    const keyFont = isMini ? 11 : isTiny ? 13 : 15;
    const kActionH = isMini ? 34 : 40;
    const gap1 = isMini ? 6 : 10;
    const gap2 = isMini ? 6 : 10;

    return {
      topPad,
      titleSize,
      btnW,
      btnH,
      btnR,

      gridW,
      gridH,
      gridPad,
      cellSize,

      panelW,
      panelPadV,
      panelPadH,
      panelMaxH,
      clueFont,
      clueLine,

      kbSidePad,
      keyGap,
      keyW,
      keyH,
      keyRadius,
      backspaceW,
      row2Side,
      keyFont,
      kActionH,
      bottomSafe: safeBottom,

      gap1,
      gap2,
    };
  }, [width, height, insets.top, insets.bottom, isSmall, isTiny, isMini, level.grid.rows, level.grid.cols, level.words.length]);

  const gridCells = useMemo(() => buildGrid(level), [level]);
  const activeCells = useMemo(() => cellsForWord(level, activeWord), [level, activeWord]);

  const runTransition = (next: () => void) => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 0, duration: 120, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(slide, { toValue: 12, duration: 120, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    ]).start(() => {
      requestAnimationFrame(() => {
        next();
        fade.setValue(1);
        slide.setValue(0);
      });
    });
  };

  const exitToStages = () => runTransition(() => setMode('stages'));

  const safeGoBack = () => {
    try {
      if (navigation.canGoBack()) {
        navigation.goBack();
        return;
      }
    } catch {}
    navigation.navigate('Hub');
  };

  const startStage = async () => {
    const lvl = clamp(unlocked, 1, 10) as LevelConfig['level'];
    setCurrentLevel(lvl);
    setFill({});
    setActiveWord(1);
    setCursor(0);

    if (lvl === 1) {
      setPerfectRun(true);
      await setBool(STORE_PERFECT, true);
    } else {
      const pr = await getBool(STORE_PERFECT);
      setPerfectRun(pr);
    }

    runTransition(() => setMode('play'));
  };

  const checkWin = () => {
    for (const c of gridCells) {
      if (c.blocked) continue;
      const v = (fill[c.key] ?? '').toUpperCase();
      if (!v || v !== (c.correct ?? '').toUpperCase()) return false;
    }
    return true;
  };

  const finish = async () => {
    const win = checkWin();
    setResultWin(win);

    if (!win) {
      setPerfectRun(false);
      await setBool(STORE_PERFECT, false);
    }

    runTransition(() => setMode('result'));
  };

  const tryAgain = () => {
    setFill({});
    setActiveWord(1);
    setCursor(0);
    runTransition(() => setMode('play'));
  };

  const onPrimaryResultPress = async () => {
    if (!resultWin) {
      tryAgain();
      return;
    }

    if (currentLevel < 10) {
      const nextUnlocked = clamp(Math.max(unlocked, currentLevel + 1), 1, 10);
      setUnlockedState(nextUnlocked);
      await setUnlocked(nextUnlocked);
      runTransition(() => setMode('stages'));
      return;
    }

    await setBool(STORE_UNLOCK_BOOST, true);
    navigation.navigate('Sanctuary');
  };

  const doShare = async () => {
    const msg = resultWin
      ? `Word Trail — Stage ${currentLevel} complete.`
      : `Word Trail — I’m trying Stage ${currentLevel} again.`;
    try {
      await Share.share({ message: msg });
    } catch {}
  };

  const applyLetter = (ch: string) => {
    const cells = activeCells;
    if (!cells.length) return;

    let idx = clamp(cursor, 0, cells.length - 1);
    while (idx < cells.length && (fill[cells[idx].key] ?? '').length > 0) idx++;
    if (idx >= cells.length) idx = clamp(cursor, 0, cells.length - 1);

    const target = cells[idx];
    setFill(prev => ({ ...prev, [target.key]: ch.toUpperCase() }));
    setCursor(clamp(idx + 1, 0, cells.length));
  };

  const backspace = () => {
    const cells = activeCells;
    if (!cells.length) return;

    let idx = clamp(cursor - 1, 0, cells.length - 1);
    while (idx > 0 && !(fill[cells[idx].key] ?? '').length) idx--;

    const k = cells[idx].key;
    if ((fill[k] ?? '').length) {
      setFill(prev => ({ ...prev, [k]: '' }));
      setCursor(idx);
      return;
    }

    if (idx > 0) {
      const k2 = cells[idx - 1].key;
      setFill(prev => ({ ...prev, [k2]: '' }));
      setCursor(idx - 1);
    }
  };

  const openWord = (id: 1 | 2 | 3) => {
    setActiveWord(id);
    setCursor(0);
  };

  const Keyboard = () => {
    const row1 = 'QWERTYUIOP'.split('');
    const row2 = 'ASDFGHJKL'.split('');
    const row3 = 'ZXCVBNM'.split('');

    const Key = ({ label, onPress, w }: { label: string; onPress: () => void; w?: number }) => (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.key,
          {
            width: w,
            height: sizes.keyH,
            borderRadius: sizes.keyRadius,
            marginHorizontal: sizes.keyGap / 2,
          },
          pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] },
        ]}
      >
        <Text style={[styles.keyText, { fontSize: sizes.keyFont }]}>{label}</Text>
      </Pressable>
    );

    return (
      <View style={[styles.keyboard, { paddingHorizontal: sizes.kbSidePad, paddingBottom: sizes.bottomSafe }]}>
        <View style={[styles.kRow, { marginBottom: sizes.keyGap + 2 }]}>
          {row1.map(ch => (
            <Key key={ch} label={ch} w={sizes.keyW} onPress={() => applyLetter(ch)} />
          ))}
        </View>

        <View style={[styles.kRow, { marginBottom: sizes.keyGap + 2 }]}>
          <View style={{ width: sizes.row2Side }} />
          {row2.map(ch => (
            <Key key={ch} label={ch} w={sizes.keyW} onPress={() => applyLetter(ch)} />
          ))}
          <View style={{ width: sizes.row2Side }} />
        </View>

        <View style={[styles.kRow, { marginBottom: sizes.keyGap + 2 }]}>
          <Key label="⌫" w={sizes.backspaceW} onPress={backspace} />
          {row3.map(ch => (
            <Key key={ch} label={ch} w={sizes.keyW} onPress={() => applyLetter(ch)} />
          ))}
        </View>

        <View style={[styles.kRowActions, { marginTop: sizes.keyGap }]}>
          <Pressable
            onPress={finish}
            style={({ pressed }) => [styles.kAction, { height: sizes.kActionH }, pressed && { opacity: 0.92 }]}
          >
            <Text style={[styles.kActionText, { fontSize: sizes.keyFont }]}>{'Check'}</Text>
          </Pressable>

          <Pressable
            onPress={exitToStages}
            style={({ pressed }) => [styles.kAction, { height: sizes.kActionH }, pressed && { opacity: 0.92 }]}
          >
            <Text style={[styles.kActionText, { fontSize: sizes.keyFont }]}>{'Exit'}</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  const StagesView = () => {
    const intro = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      intro.setValue(0);
      Animated.timing(intro, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    }, [intro]);

    const startLabel = LEVELS[clamp(unlocked, 1, 10) - 1]?.startLabel ?? 'Open';

    return (
      <ImageBackground source={MEDIA.levelsBg} style={styles.bg} resizeMode="cover">
        <View pointerEvents="none" style={styles.bgDimLevels} />
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <View style={styles.full}>
            <View style={[styles.topBarFixed, { paddingTop: sizes.topPad }]}>
              <Pressable
                onPress={safeGoBack}
                style={({ pressed }) => [styles.topBackAbs, pressed && { opacity: 0.85 }]}
                hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
              >
                <Image source={MEDIA.back} style={styles.backIcon} resizeMode="contain" />
              </Pressable>
              <Text style={[styles.topTitle, { fontSize: sizes.titleSize + 1 }]}>Word Trail</Text>
              <View style={styles.topBackPlaceholder} />
            </View>

            <View style={styles.levelCenter}>
              <Animated.View
                style={{
                  opacity: intro,
                  transform: [
                    { translateY: intro.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) },
                    { scale: intro.interpolate({ inputRange: [0, 1], outputRange: [0.96, 1] }) },
                  ],
                }}
              >
                <Image
                  source={MEDIA.guide}
                  style={{ width: isMini ? 190 : isTiny ? 220 : 240, height: isMini ? 190 : isTiny ? 220 : 240 }}
                  resizeMode="contain"
                />
              </Animated.View>
            </View>

            <View style={[styles.bottomArea, { paddingBottom: Math.max(12, insets.bottom + 12) }]}>
              <Pressable
                onPress={startStage}
                style={({ pressed }) => [
                  styles.primaryBtnOuter,
                  { width: sizes.btnW, height: sizes.btnH, borderRadius: sizes.btnR },
                  pressed && { opacity: 0.95, transform: [{ scale: 0.99 }] },
                ]}
              >
                <View style={[styles.primaryBtnInner, { borderRadius: sizes.btnR - 2 }]}>
                  <Text style={[styles.primaryBtnText, { fontSize: isMini ? 16 : 17 }]}>{startLabel}</Text>
                </View>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </ImageBackground>
    );
  };

  const PlayView = () => {
    const gridW = sizes.gridW;
    const gridH = sizes.gridH;
    const pad = sizes.gridPad;

    return (
      <ImageBackground source={MEDIA.playBg} style={styles.bg} resizeMode="cover">
        <View pointerEvents="none" style={styles.bgDimPlay} />
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <ScrollView
            style={styles.full}
            contentContainerStyle={{
              flexGrow: 1,
              paddingBottom: Math.max(10, insets.bottom + 10),
            }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={[styles.topBarFixed, { paddingTop: sizes.topPad }]}>
              <View style={styles.topBackPlaceholder} />
              <Text style={[styles.topTitle, { fontSize: sizes.titleSize }]}>{level.playTitle}</Text>
              <View style={styles.topBackPlaceholder} />
            </View>

            <View style={[styles.playCenter, { paddingTop: sizes.gap1 }]}>
              <View style={[styles.gridOuter, { width: gridW + pad * 2, height: gridH + pad * 2, padding: pad }]}>
                <View style={[styles.gridWrap, { width: gridW, height: gridH }]}>
                  {gridCells.map(cell => {
                    if (cell.blocked) return null;

                    const size = sizes.cellSize;
                    const left = cell.c * size;
                    const top = cell.r * size;

                    const isActive = activeCells.some(x => x.key === cell.key);
                    const filled = (fill[cell.key] ?? '').toUpperCase();
                    const correct = (cell.correct ?? '').toUpperCase();
                    const ok = filled && filled === correct;

                    return (
                      <Pressable
                        key={cell.key}
                        onPress={() => {
                          const w = level.words.find(wd => cellsForWord(level, wd.id as any).some(x => x.key === cell.key));
                          if (w) openWord(w.id as any);
                        }}
                        style={[
                          styles.cell,
                          {
                            width: size,
                            height: size,
                            left,
                            top,
                            backgroundColor: isActive ? 'rgba(240,138,34,0.70)' : 'rgba(255,255,255,0.94)',
                            borderColor: isActive ? 'rgba(255,214,164,0.95)' : 'rgba(0,0,0,0.85)',
                            borderRadius: isMini ? 6 : 7,
                          },
                        ]}
                      >
                        {!!cell.number && (
                          <View style={styles.cellNumBadge}>
                            <Text style={styles.cellNum}>{cell.number}</Text>
                          </View>
                        )}
                        <Text style={[styles.cellText, { fontSize: isMini ? 13 : isTiny ? 15 : 17 }, ok && { color: '#2B1A08' }]}>
                          {filled || '·'}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            <View style={{ height: sizes.gap2 }} />

            <View
              style={[
                styles.panel,
                {
                  width: sizes.panelW,
                  paddingVertical: sizes.panelPadV,
                  paddingHorizontal: sizes.panelPadH,
                  maxHeight: sizes.panelMaxH,
                },
              ]}
            >
              <ScrollView
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled
                contentContainerStyle={{ paddingBottom: 2 }}
              >
                {level.words.map(w => {
                  const selected = w.id === activeWord;
                  return (
                    <Pressable
                      key={w.id}
                      onPress={() => openWord(w.id)}
                      style={({ pressed }) => [
                        styles.clueRow,
                        isMini && styles.clueRowMini,
                        selected && styles.clueRowSelected,
                        pressed && { opacity: 0.92 },
                      ]}
                    >
                      <Text
                        style={[
                          styles.clueText,
                          { fontSize: sizes.clueFont, lineHeight: sizes.clueLine },
                          selected && styles.clueTextSelected,
                        ]}
                      >
                        {w.clue}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={{ height: isMini ? 4 : 8 }} />
            <Keyboard />
          </ScrollView>
        </SafeAreaView>
      </ImageBackground>
    );
  };

  const ResultView = () => {
    const bgImg = resultWin ? MEDIA.winBg : MEDIA.loseBg;
    const title = resultWin ? 'STAGE CLEAR' : 'Try again';
    const sub = resultWin ? 'Nice work — keep going.' : 'Take a breath and try once more.';
    const primaryText = !resultWin ? 'Retry' : currentLevel < 10 ? 'Next Stage' : 'Go to Sanctuary';

    return (
      <ImageBackground source={bgImg} style={styles.bg} resizeMode="cover">
        <View pointerEvents="none" style={styles.bgDimResult} />
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <View style={styles.full}>
            <View style={[styles.topBarFixed, { paddingTop: sizes.topPad }]}>
              <Pressable
                onPress={() => runTransition(() => setMode('stages'))}
                style={({ pressed }) => [styles.topBackAbs, pressed && { opacity: 0.85 }]}
                hitSlop={{ top: 14, bottom: 14, left: 14, right: 14 }}
              >
                <Image source={MEDIA.back} style={styles.backIcon} resizeMode="contain" />
              </Pressable>
              <Text style={[styles.topTitle, { fontSize: sizes.titleSize + 1 }]}>Word Trail</Text>
              <View style={styles.topBackPlaceholder} />
            </View>

            <View style={{ alignItems: 'center', paddingTop: Math.max(16, insets.top + 12) }}>
              <Text style={[styles.resultTitle, isMini && { fontSize: 24, marginTop: 16 }]}>{title}</Text>
              <Text style={[styles.resultSub, isMini && { fontSize: 14, lineHeight: 20 }]}>{sub}</Text>
            </View>

            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: Math.max(14, insets.bottom + 14) }}>
              <Pressable
                onPress={onPrimaryResultPress}
                style={({ pressed }) => [
                  styles.primaryBtnOuter,
                  { width: sizes.btnW, height: sizes.btnH, borderRadius: 12 },
                  pressed && { opacity: 0.95, transform: [{ scale: 0.99 }] },
                ]}
              >
                <View style={[styles.primaryBtnInner, { borderRadius: 10 }]}>
                  <Text style={[styles.primaryBtnText, { fontSize: isMini ? 16 : 17 }]}>{primaryText}</Text>
                </View>
              </Pressable>

              <View style={{ height: isMini ? 10 : 12 }} />

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                <Pressable onPress={doShare} style={({ pressed }) => [styles.secondaryPill, isMini && styles.secondaryPillMini, pressed && { opacity: 0.9 }]}>
                  <Text style={[styles.secondaryPillText, isMini && { fontSize: 12 }]}>Share</Text>
                </Pressable>
                <Pressable onPress={() => runTransition(() => setMode('stages'))} style={({ pressed }) => [styles.secondaryPill, isMini && styles.secondaryPillMini, pressed && { opacity: 0.9 }]}>
                  <Text style={[styles.secondaryPillText, isMini && { fontSize: 12 }]}>Close</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </SafeAreaView>
      </ImageBackground>
    );
  };

  if (mode === 'stages') return <StagesView />;
  if (mode === 'play') return <PlayView />;
  return <ResultView />;
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#000' },
  safe: { flex: 1 },
  full: { flex: 1 },

  bgDimLevels: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.10)' },
  bgDimPlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.04)' },
  bgDimResult: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.14)' },

  topBarFixed: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    minHeight: 52,
    position: 'relative',
    zIndex: 20,
  },
  topBackAbs: {
    position: 'absolute',
    left: 14,
    top: 0,
    bottom: 0,
    width: 44,
    alignItems: 'flex-start',
    justifyContent: 'center',
    zIndex: 50,
  },
  topBackPlaceholder: { width: 44, height: 44 },

  topTitle: {
    color: '#FFD89B',
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },

  backIcon: { width: 22, height: 22 },

  levelCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  bottomArea: { alignItems: 'center', justifyContent: 'flex-end', paddingHorizontal: 20 },

  primaryBtnOuter: {
    backgroundColor: '#8D4516',
    borderWidth: 2,
    borderColor: '#612707',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
    overflow: 'hidden',
  },
  primaryBtnInner: {
    flex: 1,
    margin: 3,
    backgroundColor: '#F08A22',
    borderWidth: 2,
    borderColor: 'rgba(255,220,160,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFE5C6',
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.40)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
    letterSpacing: 0.2,
  },

  playCenter: { alignItems: 'center', justifyContent: 'center' },

  gridOuter: {
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,214,164,0.22)',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  gridWrap: { position: 'relative' },

  cell: {
    position: 'absolute',
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: {
    color: 'rgba(20,12,8,0.95)',
    fontWeight: '900',
    textShadowColor: 'rgba(255,255,255,0.20)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  cellNumBadge: {
    position: 'absolute',
    left: -6,
    top: -6,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(0,0,0,0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255,214,164,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellNum: { color: '#FFD89B', fontWeight: '900', fontSize: 10 },

  panel: {
    alignSelf: 'center',
    borderRadius: 14,
    backgroundColor: 'rgba(255,245,232,0.96)',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.22)',
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
    overflow: 'hidden',
  },
  clueRow: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
  },
  clueRowMini: { paddingVertical: 7, paddingHorizontal: 10, marginBottom: 6 },
  clueRowSelected: { backgroundColor: 'rgba(240,138,34,0.28)', borderColor: 'rgba(240,138,34,0.40)' },
  clueText: { color: 'rgba(20,12,8,0.96)', fontWeight: '900' },
  clueTextSelected: { color: 'rgba(35,18,10,1)' },

  keyboard: { width: '100%', backgroundColor: 'transparent', paddingTop: 4 },
  kRow: { flexDirection: 'row', justifyContent: 'center', width: '100%' },

  key: {
    backgroundColor: 'rgba(255,255,255,0.98)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.18)',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  keyText: { color: 'rgba(0,0,0,0.92)', fontWeight: '900' },

  kRowActions: { flexDirection: 'row', justifyContent: 'center' },
  kAction: {
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(141,69,22,0.92)',
    borderWidth: 1,
    borderColor: 'rgba(255,214,164,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 10,
    minWidth: 110,
  },
  kActionText: { color: '#FFE5C6', fontWeight: '900' },

  resultTitle: {
    color: 'rgba(255,255,255,0.95)',
    fontSize: 30,
    fontWeight: '900',
    marginTop: 28,
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  resultSub: {
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
    marginTop: 8,
    fontSize: 16,
    fontWeight: '800',
    paddingHorizontal: 22,
    lineHeight: 22,
    textShadowColor: 'rgba(0,0,0,0.55)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },

  secondaryPill: {
    width: 120,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(141,69,22,0.86)',
    borderWidth: 1,
    borderColor: 'rgba(255,214,164,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 10,
  },
  secondaryPillMini: { width: 110, height: 40, borderRadius: 20, marginHorizontal: 8 },
  secondaryPillText: { color: '#FFE5C6', fontWeight: '900' },
});
