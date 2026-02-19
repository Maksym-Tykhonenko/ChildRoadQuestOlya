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
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../routing/types';

const STORE_TOKENS = 'wt.quickcheck.tokens.v1';

const MEDIA = {
  bg: require('../media/wt_play.png'),
  guide: require('../media/guide_mark.png'),
  back: require('../media/back_arrow.png'),
  winBg: require('../media/wt_win.png'),
  loseBg: require('../media/wt_lose.png'),
} as const;

type Props = NativeStackScreenProps<AppStackParamList, 'QuickCheck'>;

type QA = {
  id: string;
  question: string;
  answers: [string, string, string];
  correctIndex: 0 | 1 | 2;
};

type Phase = 'start' | 'quiz' | 'result';

type ShuffledQ = {
  id: string;
  question: string;
  answers: string[];
  correctShuffledIndex: number;
};
const QUESTIONS_20: QA[] = [
  { id: 'q1', question: 'Where do you feel most at ease?', answers: ['In a rush', 'In a quiet place', 'In conflict'], correctIndex: 1 },
  { id: 'q2', question: 'What makes a space feel welcoming?', answers: ['Warmth', 'Tension', 'Harshness'], correctIndex: 0 },
  { id: 'q3', question: 'What do you protect when you truly care?', answers: ['Well-being', 'Distance', 'Noise'], correctIndex: 0 },
  { id: 'q4', question: 'What helps you recharge after a long day?', answers: ['Pressure', 'Comfort', 'Rushing'], correctIndex: 1 },

  { id: 'q5', question: 'What is a helpful response when someone struggles?', answers: ['Support them', 'Ignore it', 'Delay it'], correctIndex: 0 },
  { id: 'q6', question: 'What can show care without words?', answers: ['Judging', 'Listening', 'Leaving'], correctIndex: 1 },
  { id: 'q7', question: 'What keeps a connection strong?', answers: ['Trust', 'Fear', 'Control'], correctIndex: 0 },
  { id: 'q8', question: 'What matters in difficult moments?', answers: ['Patience', 'Noise', 'Rush'], correctIndex: 0 },

  { id: 'q9', question: 'What helps you move forward?', answers: ['A small step', 'Standing still', 'Only looking back'], correctIndex: 0 },
  { id: 'q10', question: 'What helps you keep going?', answers: ['Hope', 'Blame', 'Doubt'], correctIndex: 0 },
  { id: 'q11', question: 'What makes progress steadier?', answers: ['Small steps', 'Avoiding', 'Complaining'], correctIndex: 0 },
  { id: 'q12', question: 'What can guide you when the way is unclear?', answers: ['Light', 'Fear', 'Noise'], correctIndex: 0 },

  { id: 'q13', question: 'What do memories hold onto?', answers: ['Moments', 'Random things', 'Rules'], correctIndex: 0 },
  { id: 'q14', question: 'What can make a memory feel warm?', answers: ['Kindness', 'Distance', 'Coldness'], correctIndex: 0 },
  { id: 'q15', question: 'What often stays from the past?', answers: ['Feelings', 'Speed', 'Noise'], correctIndex: 0 },
  { id: 'q16', question: 'What helps you notice details?', answers: ['Attention', 'Rushing', 'Avoiding'], correctIndex: 0 },

  { id: 'q17', question: 'What builds trust over time?', answers: ['Honesty', 'Pressure', 'Control'], correctIndex: 0 },
  { id: 'q18', question: 'What can break trust quickly?', answers: ['Lies', 'Time', 'Care'], correctIndex: 0 },
  { id: 'q19', question: 'What connects people deeply?', answers: ['Care', 'Distance', 'Rules'], correctIndex: 0 },
  { id: 'q20', question: 'What helps you feel understood?', answers: ['Listening', 'Arguing', 'Leaving'], correctIndex: 0 },
];

function clamp(n: number, a: number, b: number) {
  return Math.max(a, Math.min(b, n));
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(arr: T[], rnd: () => number) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildSession(seed: number): ShuffledQ[] {
  const rnd = mulberry32(seed);
  const qOrder = shuffle(QUESTIONS_20, rnd);

  return qOrder.map(q => {
    const idxs = [0, 1, 2] as const;
    const shuffledIdxs = shuffle([...idxs], rnd);
    const shuffledAnswers = shuffledIdxs.map(i => q.answers[i]);
    const correctShuffledIndex = shuffledIdxs.indexOf(q.correctIndex);

    return {
      id: q.id,
      question: q.question,
      answers: shuffledAnswers,
      correctShuffledIndex,
    };
  });
}

async function getTokensTotal(): Promise<number> {
  try {
    const raw = await AsyncStorage.getItem(STORE_TOKENS);
    const v = raw ? Number(raw) : 0;
    return Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
  } catch {
    return 0;
  }
}

async function addTokens(delta: number): Promise<number> {
  const cur = await getTokensTotal();
  const next = Math.max(0, cur + Math.floor(delta));
  try {
    await AsyncStorage.setItem(STORE_TOKENS, String(next));
  } catch {}
  return next;
}

export default function QuickCheckScreen({ navigation }: Props) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const isTiny = height <= 670;
  const isMini = height <= 610;

  const TOP_LIFT = 10;

  const [phase, setPhase] = useState<Phase>('start');
  const [tokensTotal, setTokensTotal] = useState<number>(0);

  const [sessionQs, setSessionQs] = useState<ShuffledQ[]>([]);
  const [qIndex, setQIndex] = useState<number>(0);

  const [picked, setPicked] = useState<number | null>(null);
  const [locked, setLocked] = useState<boolean>(false);

  const [correctCount, setCorrectCount] = useState<number>(0);
  const [earnedThisRun, setEarnedThisRun] = useState<number>(0);

  const [imgError, setImgError] = useState<boolean>(false);

  const startFade = useRef(new Animated.Value(1)).current;
  const startPop = useRef(new Animated.Value(1)).current;

  const quizFade = useRef(new Animated.Value(1)).current;
  const quizPop = useRef(new Animated.Value(1)).current;

  const plus = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    navigation.setOptions({ headerShown: false, gestureEnabled: false });
  }, [navigation]);

  useEffect(() => {
    (async () => setTokensTotal(await getTokensTotal()))();
  }, []);

  const sizes = useMemo(() => {
    const safeTop = Math.max(10, insets.top + 8 - TOP_LIFT);
    const safeBottom = Math.max(8, insets.bottom);

    const titleSize = isMini ? 18 : isTiny ? 19 : 20;

    const guideSize = clamp(Math.round(width * (isMini ? 0.52 : isTiny ? 0.58 : 0.64)), 170, 320);
    const minHeroZoneH = clamp(Math.round(guideSize * 1.05), 190, 380);

    const cardW = Math.min(460, Math.round(width * (isMini ? 0.92 : 0.9)));
    const qBoxPadV = isMini ? 10 : 12;
    const qFont = isMini ? 14 : isTiny ? 15 : 16;

    const aFont = isMini ? 16 : isTiny ? 18 : 19;
    const btnH = isMini ? 48 : isTiny ? 54 : 58;
    const btnGap = isMini ? 10 : 12;

    const startBtnW = Math.min(360, Math.round(width * 0.84));
    const startBtnH = isMini ? 54 : 60;

    return {
      safeTop,
      safeBottom,
      titleSize,
      guideSize,
      minHeroZoneH,
      cardW,
      qBoxPadV,
      qFont,
      aFont,
      btnH,
      btnGap,
      startBtnW,
      startBtnH,
    };
  }, [width, insets.top, insets.bottom, isTiny, isMini]);

  const current = sessionQs[qIndex];

  const runStartAnim = () => {
    startFade.setValue(0);
    startPop.setValue(0.985);
    Animated.parallel([
      Animated.timing(startFade, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(startPop, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  };

  const runQuizAnim = () => {
    quizFade.setValue(0);
    quizPop.setValue(0.985);
    Animated.parallel([
      Animated.timing(quizFade, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(quizPop, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  };

  useEffect(() => {
    if (phase === 'start') runStartAnim();
    if (phase === 'quiz') runQuizAnim();
  }, [phase]);

  useEffect(() => {
    if (phase === 'quiz') runQuizAnim();
  }, [qIndex]);

  const goBack = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }
    navigation.navigate('Hub');
  };

  const startRun = () => {
    const seed = Date.now();
    const s = buildSession(seed);

    setSessionQs(s);
    setQIndex(0);

    setPicked(null);
    setLocked(false);

    setCorrectCount(0);
    setEarnedThisRun(0);

    setPhase('quiz');
  };

  const finishRun = () => setPhase('result');

  const answerPress = async (answerIndex: number) => {
    if (!current || locked) return;

    setLocked(true);
    setPicked(answerIndex);

    const isCorrect = answerIndex === current.correctShuffledIndex;

    if (isCorrect) {
      setCorrectCount(prev => prev + 1);
      setEarnedThisRun(prev => prev + 1);

      const nextTotal = await addTokens(1);
      setTokensTotal(nextTotal);

      plus.setValue(0);
      Animated.timing(plus, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }

    setTimeout(() => {
      const nextQ = qIndex + 1;
      if (nextQ < sessionQs.length) {
        setQIndex(nextQ);
        setPicked(null);
        setLocked(false);
      } else {
        setPicked(null);
        setLocked(false);
        finishRun();
      }
    }, 520);
  };

  const doShare = async () => {
    const total = sessionQs.length || 20;
    const msg = `Quick Check complete. Correct: ${correctCount}/${total}. Tokens earned: ${earnedThisRun}.`;
    try {
      await Share.share({ message: msg });
    } catch {}
  };

  const TopBar = () => (
    <View style={[styles.topBar, { paddingTop: sizes.safeTop }]}>
      <Pressable onPress={goBack} style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.85 }]}>
        <Image source={MEDIA.back} style={styles.backIcon} resizeMode="contain" />
      </Pressable>

      <View style={styles.topCenter}>
        <Text style={[styles.topTitle, { fontSize: sizes.titleSize }]}>Quick Check</Text>
        {phase === 'quiz' && (
          <Text style={styles.progressText}>
            {qIndex + 1}/{sessionQs.length || 20}
          </Text>
        )}
      </View>

      <View style={styles.topRight}>
        <Text style={styles.tokenText}>🪶 {tokensTotal}</Text>
      </View>
    </View>
  );

  const HeroFallback = () => (
    <View style={[styles.heroFallback, { width: sizes.guideSize, height: sizes.guideSize }]}>
      <Text style={styles.heroFallbackText}>?</Text>
    </View>
  );

  const StartView = () => (
    <ImageBackground source={MEDIA.bg} style={styles.bg} resizeMode="cover">
      <View pointerEvents="none" style={styles.dimStart} />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <TopBar />

        <View style={[styles.center, { minHeight: sizes.minHeroZoneH }]}>
          <Animated.View style={{ opacity: startFade, transform: [{ scale: startPop }], flexShrink: 0 }}>
            {imgError ? (
              <HeroFallback />
            ) : (
              <Image
                source={MEDIA.guide}
                style={{ width: sizes.guideSize, height: sizes.guideSize }}
                resizeMode="contain"
                fadeDuration={0}
                onError={() => setImgError(true)}
              />
            )}
          </Animated.View>
        </View>

        <View style={[styles.bottomStart, { paddingBottom: Math.max(14, sizes.safeBottom + 14) }]}>
          <Pressable
            onPress={startRun}
            style={({ pressed }) => [
              styles.primaryBtnOuter,
              { width: sizes.startBtnW, height: sizes.startBtnH, borderRadius: 14 },
              pressed && { opacity: 0.95, transform: [{ scale: 0.99 }] },
            ]}
          >
            <View style={[styles.primaryBtnInner, { borderRadius: 12 }]}>
              <Text style={styles.primaryBtnText}>Start</Text>
            </View>
          </Pressable>
        </View>
      </SafeAreaView>
    </ImageBackground>
  );

  const QuizView = () => {
    if (!current) return null;

    return (
      <ImageBackground source={MEDIA.bg} style={styles.bg} resizeMode="cover">
        <View pointerEvents="none" style={styles.dimQuiz} />
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <TopBar />

          <Animated.View style={[styles.quizWrap, { opacity: quizFade, transform: [{ scale: quizPop }] }]}>
            <View style={[styles.questionBox, { width: sizes.cardW, paddingVertical: sizes.qBoxPadV }]}>
              <Text style={[styles.questionText, { fontSize: sizes.qFont }]} numberOfLines={6}>
                {current.question}
              </Text>
            </View>

            <View style={{ height: sizes.btnGap }} />

            {current.answers.map((a, i) => {
              const wasPicked = picked === i;
              const correct = i === current.correctShuffledIndex;

              const afterPick =
                picked === null
                  ? null
                  : wasPicked
                  ? correct
                    ? styles.ansCorrect
                    : styles.ansWrong
                  : correct
                  ? styles.ansCorrectGhost
                  : styles.ansDim;

              return (
                <Pressable
                  key={`${current.id}_${i}`}
                  onPress={() => answerPress(i)}
                  disabled={locked}
                  style={({ pressed }) => [
                    styles.answerBtn,
                    { width: sizes.cardW, height: sizes.btnH },
                    afterPick,
                    pressed && !locked && { opacity: 0.92, transform: [{ scale: 0.995 }] },
                  ]}
                >
                  <Text style={[styles.answerText, { fontSize: sizes.aFont }]} numberOfLines={1}>
                    {a}
                  </Text>
                </Pressable>
              );
            })}
          </Animated.View>

          <Animated.View
            pointerEvents="none"
            style={[
              styles.plusOne,
              {
                opacity: plus,
                transform: [
                  { translateY: plus.interpolate({ inputRange: [0, 1], outputRange: [10, -18] }) },
                  { scale: plus.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1.05] }) },
                ],
                bottom: Math.max(14, sizes.safeBottom + 14),
              },
            ]}
          >
            <Text style={styles.plusOneText}>+1 🪶</Text>
          </Animated.View>
        </SafeAreaView>
      </ImageBackground>
    );
  };

  const ResultView = () => {
    const total = sessionQs.length || 20;
    const passed = correctCount >= 12;

    const bgImg = passed ? MEDIA.winBg : MEDIA.loseBg;
    const title = passed ? 'DONE' : 'Try again';
    const sub = passed
      ? `Correct: ${correctCount}/${total}\nTokens earned: ${earnedThisRun} 🪶`
      : `Correct: ${correctCount}/${total}\nTokens earned: ${earnedThisRun} 🪶\n\nTake a breath and retry.`;

    const primary = passed ? 'Back to Start' : 'Retry';

    const onPrimary = () => {
      if (passed) setPhase('start');
      else startRun();
    };

    return (
      <ImageBackground source={bgImg} style={styles.bg} resizeMode="cover">
        <View pointerEvents="none" style={styles.dimResult} />
        <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
          <View style={[styles.resultCenter, { paddingTop: Math.max(20, insets.top + 20 - TOP_LIFT) }]}>
            <Text style={styles.resultTitle}>{title}</Text>
            <Text style={styles.resultSub}>{sub}</Text>
          </View>

          <View style={[styles.resultBottom, { paddingBottom: Math.max(14, sizes.safeBottom + 14) }]}>
            <Pressable
              onPress={onPrimary}
              style={({ pressed }) => [
                styles.primaryBtnOuter,
                { width: Math.min(360, Math.round(width * 0.84)), height: isMini ? 56 : 60, borderRadius: 14 },
                pressed && { opacity: 0.95, transform: [{ scale: 0.99 }] },
              ]}
            >
              <View style={[styles.primaryBtnInner, { borderRadius: 12 }]}>
                <Text style={styles.primaryBtnText}>{primary}</Text>
              </View>
            </Pressable>

            <View style={{ height: 12 }} />

            <View style={styles.resultRow}>
              <Pressable onPress={doShare} style={({ pressed }) => [styles.secondaryPill, pressed && { opacity: 0.9 }]}>
                <Text style={styles.secondaryPillText}>Share</Text>
              </Pressable>
              <Pressable onPress={goBack} style={({ pressed }) => [styles.secondaryPill, pressed && { opacity: 0.9 }]}>
                <Text style={styles.secondaryPillText}>Exit</Text>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </ImageBackground>
    );
  };

  if (phase === 'start') return <StartView />;
  if (phase === 'quiz') return <QuizView />;
  return <ResultView />;
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: '#000' },
  safe: { flex: 1 },

  dimStart: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.10)' },
  dimQuiz: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.12)' },
  dimResult: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.14)' },

  topBar: {
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
  },
  backBtn: { width: 44, height: 44, alignItems: 'flex-start', justifyContent: 'center' },
  backIcon: { width: 22, height: 22 },

  topCenter: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topRight: { width: 84, alignItems: 'flex-end', justifyContent: 'center' },

  topTitle: {
    color: '#FFD89B',
    fontWeight: '900',
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },
  progressText: {
    marginTop: 2,
    color: 'rgba(255,255,255,0.72)',
    fontWeight: '900',
    fontSize: 12,
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 10,
  },
  tokenText: {
    color: '#FFE5B6',
    fontWeight: '900',
    fontSize: 14,
    textShadowColor: 'rgba(0,0,0,0.65)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  bottomStart: { alignItems: 'center', justifyContent: 'flex-end' },

  heroFallback: {
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 2,
    borderColor: 'rgba(255,214,130,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroFallbackText: {
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '900',
    fontSize: 42,
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 12,
  },

  quizWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 14 },

  questionBox: {
    borderRadius: 10,
    backgroundColor: 'rgba(245,236,225,0.96)',
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(120,85,55,0.65)',
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questionText: { color: 'rgba(25,16,10,0.95)', fontWeight: '900', textAlign: 'center' },

  answerBtn: {
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  answerText: { color: 'rgba(0,0,0,0.90)', fontWeight: '900' },

  ansCorrect: { backgroundColor: 'rgba(75,170,85,0.95)' },
  ansWrong: { backgroundColor: 'rgba(220,90,90,0.95)' },
  ansCorrectGhost: { backgroundColor: 'rgba(75,170,85,0.55)' },
  ansDim: { opacity: 0.55 },

  primaryBtnOuter: {
    backgroundColor: '#B64B12',
    borderWidth: 2,
    borderColor: '#7E2B08',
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
    backgroundColor: '#F28A1A',
    borderWidth: 2,
    borderColor: 'rgba(255,220,160,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFE5B6',
    fontWeight: '900',
    fontSize: 18,
    textShadowColor: 'rgba(0,0,0,0.40)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
    letterSpacing: 0.2,
  },

  resultCenter: { alignItems: 'center', justifyContent: 'flex-start' },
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
  resultBottom: { flex: 1, alignItems: 'center', justifyContent: 'flex-end' },
  resultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },

  secondaryPill: {
    width: 120,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(182,75,18,0.86)',
    borderWidth: 1,
    borderColor: 'rgba(255,214,130,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 10,
  },
  secondaryPillText: { color: '#FFE5B6', fontWeight: '900' },

  plusOne: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  plusOneText: {
    color: '#FFE5B6',
    fontWeight: '900',
    fontSize: 18,
    textShadowColor: 'rgba(0,0,0,0.75)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 14,
  },
});
