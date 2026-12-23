import { useEffect, useRef, useState } from 'react';
import { Pressable, SafeAreaView, StatusBar, StyleSheet, Text, View } from 'react-native';

type Platform = { id: number; x: number; y: number; width: number };
type Game = { x: number; y: number; vy: number; platforms: Platform[]; score: number; alive: boolean };

const PLAYER_SIZE = 38;
const PLATFORM_HEIGHT = 12;
const START_JUMP = -660;

function makeGame(width: number, height: number): Game {
  const platforms: Platform[] = [{ id: 0, x: width / 2 - 42, y: height - 90, width: 84 }];
  let y = height - 180;
  let id = 1;
  while (y > -height * 1.8) {
    const platformWidth = 62 + Math.random() * 22;
    platforms.push({ id: id++, x: 16 + Math.random() * Math.max(1, width - platformWidth - 32), y, width: platformWidth });
    y -= 92 + Math.random() * 32;
  }
  return { x: width / 2 - PLAYER_SIZE / 2, y: height - 140, vy: START_JUMP, platforms, score: 0, alive: true };
}

export default function HomeScreen() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [game, setGame] = useState<Game | null>(null);
  const [direction, setDirection] = useState(0);
  const gameRef = useRef<Game | null>(null);
  const directionRef = useRef(0);

  useEffect(() => {
    if (size.width < 1 || size.height < 1) return;
    const initial = makeGame(size.width, size.height);
    gameRef.current = initial;
    setGame(initial);
  }, [size]);

  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  useEffect(() => {
    const timer = setInterval(() => {
      const current = gameRef.current;
      if (!current?.alive || size.width < 1) return;
      const dt = 1 / 30;
      const previousBottom = current.y + PLAYER_SIZE;
      current.x += directionRef.current * 300 * dt;
      if (current.x < -PLAYER_SIZE / 2) current.x = size.width - PLAYER_SIZE / 2;
      if (current.x > size.width - PLAYER_SIZE / 2) current.x = -PLAYER_SIZE / 2;
      current.vy += 1500 * dt;
      current.y += current.vy * dt;

      if (current.vy > 0) {
        for (const platform of current.platforms) {
          const overlaps = current.x + PLAYER_SIZE - 5 > platform.x && current.x + 5 < platform.x + platform.width;
          if (overlaps && previousBottom <= platform.y + 3 && current.y + PLAYER_SIZE >= platform.y) {
            current.y = platform.y - PLAYER_SIZE;
            current.vy = START_JUMP;
            break;
          }
        }
      }

      const cameraLine = size.height * 0.4;
      if (current.y < cameraLine) {
        const shift = cameraLine - current.y;
        current.y = cameraLine;
        current.platforms.forEach((platform) => { platform.y += shift; });
        current.score += Math.floor(shift);
        current.platforms = current.platforms.filter((platform) => platform.y < size.height + 30);
        let highest = Math.min(...current.platforms.map((platform) => platform.y));
        while (highest > -100) {
          const platformWidth = 62 + Math.random() * 22;
          highest -= 92 + Math.random() * 32;
          current.platforms.push({ id: Date.now() + Math.random(), x: 16 + Math.random() * Math.max(1, size.width - platformWidth - 32), y: highest, width: platformWidth });
        }
      }
      if (current.y > size.height + 10) current.alive = false;
      setGame({ ...current, platforms: current.platforms.map((platform) => ({ ...platform })) });
    }, 1000 / 30);
    return () => clearInterval(timer);
  }, [size]);

  const restart = () => {
    const next = makeGame(size.width, size.height);
    gameRef.current = next;
    setGame(next);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="light-content" />
      <View style={styles.header}>
        <View><Text style={styles.kicker}>ВЫШЕ ОБЛАКОВ</Text><Text style={styles.title}>ПРЫГ-СKОК</Text></View>
        <View style={styles.scoreBox}><Text style={styles.scoreLabel}>СЧЁТ</Text><Text style={styles.score}>{Math.floor((game?.score ?? 0) / 10)}</Text></View>
      </View>

      <View style={styles.playfield} onLayout={(event) => setSize(event.nativeEvent.layout)}>
        <View style={[styles.sun, { top: size.height * 0.09 }]} />
        <View style={[styles.cloud, { top: size.height * 0.18, left: 18 }]}><Text style={styles.cloudText}>☁</Text></View>
        <View style={[styles.cloud, { top: size.height * 0.48, right: 12 }]}><Text style={styles.cloudText}>☁</Text></View>
        {game?.platforms.map((platform) => (
          <View key={platform.id} style={[styles.platform, { left: platform.x, top: platform.y, width: platform.width }]} />
        ))}
        {game?.alive && <View style={[styles.player, { left: game.x, top: game.y }]}><Text style={styles.playerFace}>•ᴗ•</Text></View>}
        {!game?.alive && (
          <View style={styles.gameOver}>
            <Text style={styles.overTitle}>Упс!</Text>
            <Text style={styles.overCopy}>Ты набрал {Math.floor((game?.score ?? 0) / 10)} очков</Text>
            <Pressable onPress={restart} style={styles.playButton}><Text style={styles.playButtonText}>ЕЩЁ РАЗ ↻</Text></Pressable>
          </View>
        )}
        {!game?.alive && <View style={styles.tint} pointerEvents="none" />}
      </View>

      <View style={styles.controls}>
        <Text style={styles.controlHint}>ДЕРЖИ КНОПКУ, ЧТОБЫ ДВИГАТЬСЯ</Text>
        <View style={styles.buttons}>
          <Pressable onPressIn={() => setDirection(-1)} onPressOut={() => setDirection(0)} style={({ pressed }) => [styles.controlButton, pressed && styles.controlPressed]}><Text style={styles.arrow}>←</Text></Pressable>
          <Text style={styles.autoJump}>АВТОПРЫЖОК ✦</Text>
          <Pressable onPressIn={() => setDirection(1)} onPressOut={() => setDirection(0)} style={({ pressed }) => [styles.controlButton, pressed && styles.controlPressed]}><Text style={styles.arrow}>→</Text></Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#11172b', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 8 },
  header: { height: 76, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kicker: { color: '#91a5d5', fontSize: 10, fontWeight: '800', letterSpacing: 2.5 },
  title: { color: '#fff5dd', fontSize: 24, fontWeight: '900', letterSpacing: 1 },
  scoreBox: { minWidth: 76, alignItems: 'center', backgroundColor: '#222b47', borderColor: '#394568', borderWidth: 1, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 7 },
  scoreLabel: { color: '#9eadd0', fontSize: 9, fontWeight: '800', letterSpacing: 1.5 },
  score: { color: '#ffd166', fontSize: 22, fontWeight: '900' },
  playfield: { flex: 1, overflow: 'hidden', borderRadius: 26, backgroundColor: '#d9f0ff', borderWidth: 3, borderColor: '#f4f8ff' },
  sun: { position: 'absolute', right: 24, width: 62, height: 62, borderRadius: 31, backgroundColor: '#ffd166', opacity: 0.85 },
  cloud: { position: 'absolute', width: 64, height: 34 },
  cloudText: { color: '#fff', fontSize: 48, lineHeight: 40 },
  platform: { position: 'absolute', height: PLATFORM_HEIGHT, borderRadius: 8, backgroundColor: '#55bd88', borderColor: '#249263', borderWidth: 2, borderBottomWidth: 5 },
  player: { position: 'absolute', width: PLAYER_SIZE, height: PLAYER_SIZE, borderRadius: 19, backgroundColor: '#ff7b72', borderWidth: 3, borderColor: '#fff3de', alignItems: 'center', justifyContent: 'center', elevation: 4 },
  playerFace: { fontSize: 14, fontWeight: '900', color: '#512b50', marginTop: -2 },
  controls: { height: 116, justifyContent: 'center', gap: 12 },
  controlHint: { color: '#8998bc', textAlign: 'center', fontSize: 9, fontWeight: '800', letterSpacing: 1.6 },
  buttons: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  controlButton: { width: 76, height: 58, borderRadius: 19, borderWidth: 1, borderColor: '#414f73', backgroundColor: '#222b47', alignItems: 'center', justifyContent: 'center' },
  controlPressed: { backgroundColor: '#38476e', transform: [{ scale: 0.96 }] },
  arrow: { color: '#fff5dd', fontSize: 32, fontWeight: '700', marginTop: -4 },
  autoJump: { color: '#ffd166', fontSize: 10, fontWeight: '900', letterSpacing: 1.5 },
  tint: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(17,23,43,0.28)' },
  gameOver: { position: 'absolute', zIndex: 2, top: '34%', alignSelf: 'center', alignItems: 'center', padding: 22, width: '82%', backgroundColor: '#18213b', borderRadius: 24, borderWidth: 1, borderColor: '#394568' },
  overTitle: { color: '#fff5dd', fontWeight: '900', fontSize: 30 },
  overCopy: { color: '#b8c5e1', marginTop: 4, marginBottom: 18, fontWeight: '600' },
  playButton: { backgroundColor: '#ffd166', borderRadius: 15, paddingVertical: 13, paddingHorizontal: 24 },
  playButtonText: { color: '#342743', fontWeight: '900', letterSpacing: 1 },
});
