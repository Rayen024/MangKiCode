import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import Svg, { Path, Circle, G } from 'react-native-svg';
import { GAME_LEVELS } from '../../data/gameLevels';
import {
  getLevelStarsMap,
  getTotalStars,
  getUnlockedMaxLevel,
  syncGameProgressFromSupabase,
} from '../../utils/gameProgress';
import MascotHead from '../../components/ui/MascotHead';
import {
  IconChevronLeft,
  IconChevronRight,
  IconLock,
  IconStar,
  IconCheckCircle,
} from '../../components/ui/Icons';

function JungleLeaf({ size = 84, color = '#86EFAC', veinColor = '#22C55E', opacity = 0.45, rotation = 0 }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80">
      <G transform={`rotate(${rotation} 40 40)`} opacity={opacity}>
        <Path
          d="M40 6 C58 18, 68 42, 40 72 C12 42, 22 18, 40 6 Z"
          fill={color}
        />
        <Path
          d="M40 14 L40 72 M40 28 L52 20 M40 40 L55 31 M40 52 L51 44 M40 32 L27 23 M40 44 L25 35 M40 55 L29 47"
          stroke={veinColor}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
      </G>
    </Svg>
  );
}

function JungleFoliageBackdrop() {
  return (
    <View style={styles.foliageLayer} pointerEvents="none">
      {/* Rimbunan Daun Atas Kiri */}
      <View style={styles.foliageTopLeft}>
        <Svg width={150} height={140} viewBox="0 0 150 140">
          <G opacity={0.38}>
            <Path d="M-10 -5 C35 5, 58 35, 45 78 C12 62, -8 32, -10 -5 Z" fill="#86EFAC" />
            <Path d="M18 -12 C62 -10, 96 15, 92 52 C54 50, 26 26, 18 -12 Z" fill="#BBF7D0" />
            <Path d="M-14 28 C25 32, 50 62, 34 102 C2 86, -16 58, -14 28 Z" fill="#4ADE80" opacity={0.65} />
            <Path d="M4 6 L42 64 M28 4 L78 42" stroke="#16A34A" strokeWidth={2} strokeLinecap="round" opacity={0.45} />
          </G>
        </Svg>
      </View>

      {/* Rimbunan Daun Atas Kanan */}
      <View style={styles.foliageTopRight}>
        <Svg width={150} height={140} viewBox="0 0 150 140">
          <G opacity={0.38}>
            <Path d="M160 -5 C115 5, 92 35, 105 78 C138 62, 158 32, 160 -5 Z" fill="#86EFAC" />
            <Path d="M132 -12 C88 -10, 54 15, 58 52 C96 50, 124 26, 132 -12 Z" fill="#BBF7D0" />
            <Path d="M164 32 C125 36, 102 64, 118 104 C150 88, 166 60, 164 32 Z" fill="#4ADE80" opacity={0.65} />
            <Path d="M146 6 L108 64 M122 4 L72 42" stroke="#16A34A" strokeWidth={2} strokeLinecap="round" opacity={0.45} />
          </G>
        </Svg>
      </View>

      {/* Daun Sisi Tengah Kiri & Kanan */}
      <View style={styles.foliageMidLeft}>
        <JungleLeaf size={92} color="#BBF7D0" veinColor="#22C55E" opacity={0.42} rotation={38} />
      </View>
      <View style={styles.foliageMidRight}>
        <JungleLeaf size={96} color="#86EFAC" veinColor="#16A34A" opacity={0.34} rotation={-42} />
      </View>

      {/* Semak Daun Bawah Kiri */}
      <View style={styles.foliageBottomLeft}>
        <Svg width={170} height={150} viewBox="0 0 170 150">
          <G opacity={0.4}>
            <Path d="M-12 156 C-6 104, 24 72, 66 78 C54 118, 28 148, -12 156 Z" fill="#4ADE80" opacity={0.7} />
            <Path d="M12 158 C34 114, 72 96, 108 112 C86 144, 52 158, 12 158 Z" fill="#86EFAC" />
            <Path d="M-16 120 C12 86, 46 84, 72 110 C42 128, 10 132, -16 120 Z" fill="#BBF7D0" />
            <Circle cx="94" cy="84" r="4" fill="#FDE047" opacity={0.7} />
            <Circle cx="46" cy="58" r="3" fill="#FACC15" opacity={0.6} />
          </G>
        </Svg>
      </View>

      {/* Semak Daun Bawah Kanan */}
      <View style={styles.foliageBottomRight}>
        <Svg width={170} height={150} viewBox="0 0 170 150">
          <G opacity={0.4}>
            <Path d="M182 156 C176 104, 146 72, 104 78 C116 118, 142 148, 182 156 Z" fill="#4ADE80" opacity={0.7} />
            <Path d="M158 158 C136 114, 98 96, 62 112 C84 144, 118 158, 158 158 Z" fill="#86EFAC" />
            <Path d="M186 120 C158 86, 124 84, 98 110 C128 128, 160 132, 186 120 Z" fill="#BBF7D0" />
            <Circle cx="74" cy="86" r="4" fill="#FDE047" opacity={0.7} />
            <Circle cx="122" cy="56" r="3" fill="#FACC15" opacity={0.6} />
          </G>
        </Svg>
      </View>
    </View>
  );
}

function TrailConnector({ width, fromX, toX, unlocked }) {
  const height = 42;
  const midY = height / 2;
  const midX = (fromX + toX) / 2;
  const d = `M ${fromX} 0 C ${fromX} ${midY}, ${toX} ${midY}, ${toX} ${height}`;

  return (
    <View style={[styles.trailConnectorWrap, { width, height }]}>
      <Svg width={width} height={height}>
        <Path
          d={d}
          stroke={unlocked ? '#BBF7D0' : '#E7E0D3'}
          strokeWidth={10}
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d={d}
          stroke={unlocked ? '#2F7D46' : '#C7BEB0'}
          strokeWidth={4}
          strokeDasharray="7 6"
          strokeLinecap="round"
          fill="none"
        />
        <Circle
          cx={midX}
          cy={midY}
          r={4.5}
          fill={unlocked ? '#FACC15' : '#D6CEC2'}
          stroke={unlocked ? '#1E5E3A' : '#A8A29E'}
          strokeWidth={1.5}
        />
      </Svg>
    </View>
  );
}

export default function LevelMapScreen({ navigation }) {
  const { width: screenWidth } = useWindowDimensions();
  const trackWidth = Math.min(screenWidth - 36, 420);
  const leftX = trackWidth * 0.25;
  const rightX = trackWidth * 0.75;
  const centerX = trackWidth * 0.5;

  const [starsMap, setStarsMap] = useState({});
  const [totalStars, setTotalStars] = useState(0);
  const [unlockedMaxLevel, setUnlockedMaxLevel] = useState(1);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      const loadProgress = async () => {
        setStarsMap(getLevelStarsMap());
        setTotalStars(getTotalStars());
        setUnlockedMaxLevel(getUnlockedMaxLevel(GAME_LEVELS.length));

        await syncGameProgressFromSupabase();

        if (isActive) {
          setStarsMap(getLevelStarsMap());
          setTotalStars(getTotalStars());
          setUnlockedMaxLevel(getUnlockedMaxLevel(GAME_LEVELS.length));
        }
      };

      loadProgress();

      return () => {
        isActive = false;
      };
    }, [])
  );

  const maxStars = GAME_LEVELS.length * 3;
  const completedCount = GAME_LEVELS.filter(
    (lvl) => Number(starsMap[lvl.id]) > 0
  ).length;
  const starPct = maxStars > 0 ? Math.round((totalStars / maxStars) * 100) : 0;
  const allCompleted = completedCount === GAME_LEVELS.length;

  const reversedLevels = [...GAME_LEVELS].reverse();

  const handlePlayLevel = (levelId) => {
    navigation.navigate('Gameplay', { levelId });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar backgroundColor="#FAF9F5" barStyle="dark-content" />

      {/* ── TOP HEADER BAR ───────────────────────────────────────── */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            activeOpacity={0.75}
            style={styles.backBtn}
            accessibilityLabel="Kembali ke beranda"
          >
            <IconChevronLeft size={20} color="#1E5E3A" />
          </TouchableOpacity>
          <View>
            <Text style={styles.title}>Permainan</Text>
            <Text style={styles.subtitle}>Peta petualangan logika</Text>
          </View>
        </View>

        <View style={styles.starBadge}>
          <IconStar size={15} color="#EAB308" filled={true} />
          <Text style={styles.starBadgeText}>
            {totalStars}/{maxStars}
          </Text>
        </View>
      </View>

      <View style={styles.mapBody}>
        <JungleFoliageBackdrop />

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
        {/* ── HERO BANNER PETUALANGAN ────────────────────────────── */}
        <View style={styles.heroCard}>
          <View style={styles.heroDecorCircleOne} />
          <View style={styles.heroDecorCircleTwo} />

          <View style={styles.heroMascotWrap}>
            <MascotHead width={82} height={82} />
          </View>

          <View style={styles.heroPill}>
            <Text style={styles.heroPillText}>BLOK CODING GAME</Text>
          </View>

          <Text style={styles.heroTitle}>Peta Menuju Pisang</Text>
          <Text style={styles.heroSubtitle}>
            Susun blok perintah untuk bantu MangKi melewati sarang lebah! 🍌
          </Text>

          <View style={styles.heroStatsBox}>
            <View style={styles.heroStatsRow}>
              <View style={styles.heroStatItem}>
                <Text style={styles.heroStatVal}>
                  {completedCount} / {GAME_LEVELS.length}
                </Text>
                <Text style={styles.heroStatLbl}>Level Selesai</Text>
              </View>

              <View style={styles.heroDivider} />

              <View style={styles.heroStatItem}>
                <View style={styles.heroStarValRow}>
                  <IconStar size={16} color="#FACC15" filled={true} />
                  <Text style={styles.heroStatVal}>{totalStars}</Text>
                </View>
                <Text style={styles.heroStatLbl}>Bintang Terkumpul</Text>
              </View>
            </View>

            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${starPct}%` }]} />
            </View>
          </View>

          <TouchableOpacity
            style={styles.heroPlayBtn}
            activeOpacity={0.85}
            onPress={() => handlePlayLevel(unlockedMaxLevel)}
          >
            <Text style={styles.heroPlayBtnText}>
              {allCompleted
                ? `Mainkan Ulang Level ${unlockedMaxLevel}`
                : `Lanjut Level ${unlockedMaxLevel}`}
            </Text>
            <IconChevronRight size={18} color="#422006" />
          </TouchableOpacity>
        </View>

        {/* ── JUDUL PETA JALUR ───────────────────────────────────── */}
        <View style={styles.mapHeaderRow}>
          <Text style={styles.mapHeading}>Jalur Tantangan</Text>
          <Text style={styles.mapMeta}>
            {unlockedMaxLevel} dari {GAME_LEVELS.length} level terbuka
          </Text>
        </View>

        {/* ── TUJUAN AKHIR: PISANG EMAS ──────────────────────────── */}
        <View style={[styles.trackStage, { width: trackWidth }]}>
          <View style={styles.goalCard}>
            <View style={styles.goalIconWrap}>
              <Text style={styles.goalEmoji}>🍌</Text>
            </View>
            <View style={styles.goalTextCol}>
              <Text style={styles.goalEyebrow}>MISI AKHIR</Text>
              <Text style={styles.goalTitle}>Pisang Emas</Text>
              <Text style={styles.goalDesc}>
                {allCompleted
                  ? 'Semua tantangan berhasil ditaklukkan!'
                  : `Selesaikan ${GAME_LEVELS.length} level untuk meraihnya`}
              </Text>
            </View>
          </View>

          {/* Konektor dari Pisang Emas ke Level paling atas */}
          <TrailConnector
            width={trackWidth}
            fromX={centerX}
            toX={leftX}
            unlocked={allCompleted}
          />

          {/* ── DAFTAR NODE LEVEL BERLIKU ────────────────────────── */}
          {reversedLevels.map((lvl, index) => {
            const isUnlocked = lvl.id <= unlockedMaxLevel;
            const isCurrent = lvl.id === unlockedMaxLevel && !allCompleted;
            const earnedStars = Number(starsMap[lvl.id]) || 0;
            const isDone = earnedStars > 0;
            const isNodeOnLeft = index % 2 === 0;
            const currentX = isNodeOnLeft ? leftX : rightX;
            const nextLvl = reversedLevels[index + 1];
            const nextX = index % 2 === 0 ? rightX : leftX;

            const nodeSection = (
              <View style={styles.nodeColumn}>
                {isCurrent && (
                  <View style={styles.currentMascotTag}>
                    <MascotHead width={26} height={26} />
                    <Text style={styles.currentMascotText}>Main!</Text>
                  </View>
                )}

                <TouchableOpacity
                  disabled={!isUnlocked}
                  activeOpacity={0.82}
                  onPress={() => handlePlayLevel(lvl.id)}
                  accessibilityRole={isUnlocked ? 'button' : 'none'}
                  accessibilityLabel={`${lvl.title}, ${lvl.topic}`}
                  style={[
                    styles.nodeOuterRing,
                    isCurrent
                      ? styles.nodeRingCurrent
                      : isDone
                      ? styles.nodeRingDone
                      : isUnlocked
                      ? styles.nodeRingUnlocked
                      : styles.nodeRingLocked,
                  ]}
                >
                  <View
                    style={[
                      styles.nodeCircle,
                      isCurrent
                        ? styles.nodeCurrent
                        : isDone
                        ? styles.nodeDone
                        : isUnlocked
                        ? styles.nodeUnlocked
                        : styles.nodeLocked,
                    ]}
                  >
                    {isUnlocked ? (
                      <Text style={styles.nodeNumber}>{lvl.id}</Text>
                    ) : (
                      <IconLock size={22} color="#64748B" />
                    )}
                  </View>
                </TouchableOpacity>

                {/* Indikator 1-3 Bintang */}
                <View
                  style={[
                    styles.starsPill,
                    !isUnlocked && styles.starsPillLocked,
                  ]}
                >
                  {[1, 2, 3].map((sIdx) => (
                    <IconStar
                      key={sIdx}
                      size={14}
                      color={sIdx <= earnedStars ? '#FACC15' : '#CBD5E1'}
                      filled={sIdx <= earnedStars}
                    />
                  ))}
                </View>
              </View>
            );

            const cardSection = (
              <View style={styles.cardColumn}>
                <TouchableOpacity
                  disabled={!isUnlocked}
                  activeOpacity={0.85}
                  onPress={() => handlePlayLevel(lvl.id)}
                  style={[
                    styles.levelCard,
                    isCurrent
                      ? styles.levelCardCurrent
                      : isDone
                      ? styles.levelCardDone
                      : isUnlocked
                      ? styles.levelCardUnlocked
                      : styles.levelCardLocked,
                  ]}
                >
                  <View style={styles.levelCardTopRow}>
                    <View
                      style={[
                        styles.levelTag,
                        isCurrent
                          ? styles.levelTagCurrent
                          : isDone
                          ? styles.levelTagDone
                          : !isUnlocked && styles.levelTagLocked,
                      ]}
                    >
                      <Text
                        style={[
                          styles.levelTagText,
                          isCurrent
                            ? styles.levelTagTextCurrent
                            : isDone
                            ? styles.levelTagTextDone
                            : !isUnlocked && styles.levelTagTextLocked,
                        ]}
                      >
                        LEVEL {lvl.id}
                      </Text>
                    </View>

                    {isDone ? (
                      <IconCheckCircle size={15} color="#15803D" />
                    ) : isCurrent ? (
                      <View style={styles.activeDot} />
                    ) : null}
                  </View>

                  <Text
                    style={[
                      styles.levelTopicTitle,
                      !isUnlocked && styles.textLocked,
                    ]}
                    numberOfLines={2}
                  >
                    {lvl.topic}
                  </Text>

                  <Text
                    style={[
                      styles.levelMetaText,
                      !isUnlocked && styles.textLockedSub,
                    ]}
                    numberOfLines={1}
                  >
                    {isUnlocked
                      ? `Target ${lvl.targetBlocks} blok`
                      : `Tuntaskan Level ${lvl.id - 1}`}
                  </Text>
                </TouchableOpacity>
              </View>
            );

            return (
              <View key={lvl.id} style={styles.levelBlock}>
                <View
                  style={isNodeOnLeft ? styles.trailLeafLeft : styles.trailLeafRight}
                  pointerEvents="none"
                >
                  <JungleLeaf
                    size={54}
                    color={isUnlocked ? '#BBF7D0' : '#E7E5E4'}
                    veinColor={isUnlocked ? '#22C55E' : '#A8A29E'}
                    opacity={isUnlocked ? 0.55 : 0.45}
                    rotation={isNodeOnLeft ? -28 : 28}
                  />
                </View>

                <View style={styles.zigZagRow}>
                  {isNodeOnLeft ? (
                    <>
                      {nodeSection}
                      {cardSection}
                    </>
                  ) : (
                    <>
                      {cardSection}
                      {nodeSection}
                    </>
                  )}
                </View>

                {nextLvl && (
                  <TrailConnector
                    width={trackWidth}
                    fromX={currentX}
                    toX={nextX}
                    unlocked={lvl.id <= unlockedMaxLevel}
                  />
                )}
              </View>
            );
          })}

          {/* Konektor ke Garis Mulai */}
          <TrailConnector
            width={trackWidth}
            fromX={reversedLevels.length % 2 === 1 ? leftX : rightX}
            toX={centerX}
            unlocked={true}
          />

          <View style={styles.startPill}>
            <Text style={styles.startPillText}>🌿 TITIK AWAL PETUALANGAN</Text>
          </View>
        </View>
      </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF9F5',
  },

  // ── HEADER ───────────────────────────────────────────────────────
  header: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF9F5',
    borderBottomWidth: 1,
    borderBottomColor: '#EDE8DC',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  title: {
    fontFamily: 'FeatherBold',
    fontSize: 20,
    color: '#1E293B',
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  starBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF9C3',
    borderWidth: 1.5,
    borderColor: '#FACC15',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },
  starBadgeText: {
    fontFamily: 'FeatherBold',
    fontSize: 13,
    color: '#854D0E',
  },

  // ── MAP BACKDROP & SCROLL CONTENT ────────────────────────────────
  mapBody: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#FAF9F5',
  },
  foliageLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  foliageTopLeft: {
    position: 'absolute',
    top: -6,
    left: -10,
  },
  foliageTopRight: {
    position: 'absolute',
    top: -6,
    right: -10,
  },
  foliageMidLeft: {
    position: 'absolute',
    top: '42%',
    left: -28,
  },
  foliageMidRight: {
    position: 'absolute',
    top: '36%',
    right: -28,
  },
  foliageBottomLeft: {
    position: 'absolute',
    bottom: -10,
    left: -10,
  },
  foliageBottomRight: {
    position: 'absolute',
    bottom: -10,
    right: -10,
  },
  scrollArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 36,
    alignItems: 'center',
  },

  // ── HERO BANNER ──────────────────────────────────────────────────
  heroCard: {
    width: '100%',
    backgroundColor: '#1E5E3A',
    borderRadius: 26,
    paddingTop: 20,
    paddingBottom: 18,
    paddingHorizontal: 18,
    marginBottom: 22,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#1E5E3A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 5,
  },
  heroDecorCircleOne: {
    position: 'absolute',
    top: -32,
    right: -24,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  heroDecorCircleTwo: {
    position: 'absolute',
    bottom: -40,
    left: -30,
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(250, 204, 21, 0.08)',
  },
  heroMascotWrap: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
  heroPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#2A7A4E',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 8,
  },
  heroPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#86EFAC',
    letterSpacing: 0.6,
  },
  heroTitle: {
    fontFamily: 'FeatherBold',
    fontSize: 23,
    color: '#FFFFFF',
    maxWidth: '72%',
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 12.5,
    color: '#D1FAE5',
    lineHeight: 18,
    fontWeight: '500',
    maxWidth: '74%',
    marginBottom: 14,
  },
  heroStatsBox: {
    backgroundColor: '#164E2F',
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    marginBottom: 14,
  },
  heroStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  heroStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  heroStarValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  heroStatVal: {
    fontFamily: 'FeatherBold',
    fontSize: 17,
    color: '#FFFFFF',
  },
  heroStatLbl: {
    fontSize: 11,
    color: '#A7F3D0',
    fontWeight: '600',
    marginTop: 2,
  },
  heroDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  progressTrack: {
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FACC15',
    borderRadius: 6,
  },
  heroPlayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FACC15',
    borderRadius: 15,
    paddingVertical: 12,
    borderBottomWidth: 4,
    borderBottomColor: '#CA8A04',
  },
  heroPlayBtnText: {
    fontFamily: 'FeatherBold',
    fontSize: 15,
    color: '#422006',
  },

  // ── MAP SECTION HEADER ───────────────────────────────────────────
  mapHeaderRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    paddingHorizontal: 4,
  },
  mapHeading: {
    fontFamily: 'FeatherBold',
    fontSize: 17,
    color: '#1E293B',
  },
  mapMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },

  // ── WINDING TRAIL STAGE ──────────────────────────────────────────
  trailConnectorWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  trackStage: {
    alignItems: 'center',
  },
  goalCard: {
    width: '86%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: '#FEF9C3',
    borderWidth: 2,
    borderColor: '#FACC15',
    borderBottomWidth: 5,
    borderBottomColor: '#EAB308',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: '#EAB308',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 3,
  },
  goalIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#FEF08A',
    borderWidth: 1.5,
    borderColor: '#FACC15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalEmoji: {
    fontSize: 26,
  },
  goalTextCol: {
    flex: 1,
  },
  goalEyebrow: {
    fontSize: 10,
    fontWeight: '900',
    color: '#A16207',
    letterSpacing: 0.8,
  },
  goalTitle: {
    fontFamily: 'FeatherBold',
    fontSize: 17,
    color: '#713F12',
  },
  goalDesc: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#854D0E',
    marginTop: 1,
  },

  // ── LEVEL ZIG-ZAG ROW ────────────────────────────────────────────
  levelBlock: {
    width: '100%',
    alignItems: 'center',
    position: 'relative',
  },
  trailLeafLeft: {
    position: 'absolute',
    left: -10,
    top: 16,
  },
  trailLeafRight: {
    position: 'absolute',
    right: -10,
    top: 16,
  },
  zigZagRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
  },
  nodeColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cardColumn: {
    flex: 1,
    paddingHorizontal: 4,
  },
  currentMascotTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#F59E0B',
    borderRadius: 16,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginBottom: 6,
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  currentMascotText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#B45309',
  },
  nodeOuterRing: {
    width: 78,
    height: 78,
    borderRadius: 39,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
  },
  nodeRingCurrent: {
    backgroundColor: '#FEF9C3',
    borderColor: '#FACC15',
    shadowColor: '#F59E0B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 5,
  },
  nodeRingDone: {
    backgroundColor: '#DCFCE7',
    borderColor: '#4ADE80',
  },
  nodeRingUnlocked: {
    backgroundColor: '#E8F5E9',
    borderColor: '#86EFAC',
  },
  nodeRingLocked: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
  },
  nodeCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 4,
  },
  nodeCurrent: {
    backgroundColor: '#2F7D46',
    borderBottomColor: '#164E2F',
  },
  nodeDone: {
    backgroundColor: '#15803D',
    borderBottomColor: '#14532D',
  },
  nodeUnlocked: {
    backgroundColor: '#2F7D46',
    borderBottomColor: '#1E5E3A',
  },
  nodeLocked: {
    backgroundColor: '#CBD5E1',
    borderBottomColor: '#94A3B8',
  },
  nodeNumber: {
    fontFamily: 'FeatherBold',
    fontSize: 22,
    color: '#FFFFFF',
  },
  starsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#EDE8DC',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
    marginTop: -10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  starsPillLocked: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },

  // ── LEVEL INFO CARD ──────────────────────────────────────────────
  levelCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  levelCardCurrent: {
    backgroundColor: '#FFFEF5',
    borderColor: '#F59E0B',
    borderWidth: 2,
  },
  levelCardDone: {
    backgroundColor: '#F8FCF8',
    borderColor: '#86EFAC',
  },
  levelCardUnlocked: {
    borderColor: '#2F7D46',
  },
  levelCardLocked: {
    backgroundColor: '#F8FAFC',
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    opacity: 0.8,
  },
  levelCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  levelTag: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
  },
  levelTagCurrent: {
    backgroundColor: '#FEF08A',
  },
  levelTagDone: {
    backgroundColor: '#DCFCE7',
  },
  levelTagLocked: {
    backgroundColor: '#E2E8F0',
  },
  levelTagText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#475569',
    letterSpacing: 0.5,
  },
  levelTagTextCurrent: {
    color: '#854D0E',
  },
  levelTagTextDone: {
    color: '#166534',
  },
  levelTagTextLocked: {
    color: '#94A3B8',
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F59E0B',
  },
  levelTopicTitle: {
    fontFamily: 'FeatherBold',
    fontSize: 14,
    color: '#1E293B',
    lineHeight: 18,
    marginBottom: 3,
  },
  levelMetaText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  textLocked: {
    color: '#94A3B8',
  },
  textLockedSub: {
    color: '#94A3B8',
  },

  // ── START PILL ───────────────────────────────────────────────────
  startPill: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1.5,
    borderColor: '#86EFAC',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
  },
  startPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#166534',
    letterSpacing: 0.5,
  },
});
