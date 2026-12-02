import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import Svg, { Path, G, Circle } from 'react-native-svg';
import { supabase } from '../../services/supabase';
import { MODUL_BELAJAR } from '../../data/modulBelajar';
import { getUserAdventureStats, getUserProfile } from '../../services/progressService';
import { resetGameProgressMemory } from '../../utils/gameProgress';
import {
  STATUS_MODUL,
  getModuleStatus,
  loadBelajarProgress,
  resetBelajarProgressMemory,
} from '../../services/belajarProgressService';
import CourseListScreen from '../courses/CourseListScreen';
import ProfileScreen from '../profile/ProfileScreen';
import MascotHead from '../../components/ui/MascotHead';
import {
  IconBook,
  IconCheck,
  IconCodeChip,
  IconGamepad,
  IconHome,
  IconSprout,
  IconUser,
} from '../../components/ui/Icons';

function BerandaFoliageBackdrop() {
  return (
    <View style={styles.foliageLayer} pointerEvents="none">
      {/* Daun sudut kanan atas */}
      <View style={styles.foliageTopRight}>
        <Svg width={145} height={135} viewBox="0 0 145 135">
          <G opacity={0.32}>
            <Path d="M155 -5 C110 5, 88 34, 100 74 C132 58, 152 30, 155 -5 Z" fill="#86EFAC" />
            <Path d="M128 -12 C86 -10, 52 14, 56 50 C92 48, 120 24, 128 -12 Z" fill="#BBF7D0" />
            <Path d="M142 6 L104 60 M118 4 L70 40" stroke="#16A34A" strokeWidth={2} strokeLinecap="round" opacity={0.45} />
          </G>
        </Svg>
      </View>

      {/* Daun sisi tengah kiri */}
      <View style={styles.foliageMidLeft}>
        <Svg width={86} height={86} viewBox="0 0 80 80">
          <G transform="rotate(34 40 40)" opacity={0.32}>
            <Path d="M40 6 C58 18, 68 42, 40 72 C12 42, 22 18, 40 6 Z" fill="#BBF7D0" />
            <Path d="M40 14 L40 72 M40 32 L52 24 M40 46 L27 37" stroke="#22C55E" strokeWidth={2} strokeLinecap="round" fill="none" />
          </G>
        </Svg>
      </View>

      {/* Semak daun bawah kiri & kanan */}
      <View style={styles.foliageBottomLeft}>
        <Svg width={150} height={125} viewBox="0 0 150 125">
          <G opacity={0.32}>
            <Path d="M-10 130 C-4 84, 22 58, 58 64 C46 98, 24 122, -10 130 Z" fill="#4ADE80" opacity={0.65} />
            <Path d="M10 132 C30 92, 64 78, 94 90 C76 118, 44 132, 10 132 Z" fill="#86EFAC" />
            <Circle cx="82" cy="68" r="3" fill="#FDE047" opacity={0.65} />
          </G>
        </Svg>
      </View>

      <View style={styles.foliageBottomRight}>
        <Svg width={150} height={125} viewBox="0 0 150 125">
          <G opacity={0.32}>
            <Path d="M160 130 C154 84, 128 58, 92 64 C104 98, 126 122, 160 130 Z" fill="#4ADE80" opacity={0.65} />
            <Path d="M140 132 C120 92, 86 78, 56 90 C74 118, 106 132, 140 132 Z" fill="#86EFAC" />
            <Circle cx="68" cy="70" r="3" fill="#FDE047" opacity={0.65} />
          </G>
        </Svg>
      </View>
    </View>
  );
}

export default function Dashboard() {
  const navigation = useNavigation();
  const route = useRoute();

  // State
  const [profile, setProfile] = useState(null);
  const [belajarProgress, setBelajarProgress] = useState({
    completedLessons: [],
    completedExerciseSets: {},
    lastPosition: {},
  });
  const [stats, setStats] = useState({ totalStars: 0, completedLessonsCount: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('Beranda'); // Beranda | Belajar | Permainan | Profil
  const [modalInfo, setModalInfo] = useState(null);

  useEffect(() => {
    const requestedTab = route?.params?.screen;
    if (requestedTab && ['Beranda', 'Belajar', 'Permainan', 'Profil'].includes(requestedTab)) {
      setActiveTab(requestedTab);
    }
  }, [route?.params?.screen]);

  // Load all dashboard data from Supabase / services
  const loadDashboardData = useCallback(async () => {
    try {
      // 1. Ambil session user
      const { data: { user } } = await supabase.auth.getUser();

      if (user) {
        // Ambil data profile & progress (termasuk bintang permainan & modul belajar)
        const [prof, userStats, moduleProg] = await Promise.all([
          getUserProfile(user.id),
          getUserAdventureStats(user.id),
          loadBelajarProgress(user.id),
        ]);
        const baseProfile = prof || {
          full_name: user.email?.split('@')[0] || 'Jek',
          streak: 0,
          xp: 0,
        };
        const effectiveXp = Math.max(baseProfile.xp || 0, userStats.earnedModuleXp || 0);
        setProfile({ ...baseProfile, xp: effectiveXp });
        setStats(userStats);
        if (moduleProg) {
          setBelajarProgress(moduleProg);
        }
      } else {
        // Demo profile jika belum login
        const [guestStats, moduleProg] = await Promise.all([
          getUserAdventureStats(null),
          loadBelajarProgress(null),
        ]);
        setProfile({ full_name: 'Jek', streak: 0, xp: guestStats.earnedModuleXp || 0 });
        setStats(guestStats);
        if (moduleProg) {
          setBelajarProgress(moduleProg);
        }
      }
    } catch (err) {
      console.warn('loadDashboardData error:', err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [loadDashboardData])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadDashboardData();
  };

  const handleLogout = async () => {
    Alert.alert('Konfirmasi Keluar', 'Apakah kamu yakin ingin keluar dari MangKiCode?', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Keluar',
        style: 'destructive',
        onPress: async () => {
          await supabase.auth.signOut();
          resetGameProgressMemory();
          resetBelajarProgressMemory();
          navigation.replace('Login');
        },
      },
    ]);
  };

  // Helper sapaan nama user (ambil nama panggilan)
  const getFirstName = () => {
    if (!profile?.full_name) return 'Jek';
    return profile.full_name.trim().split(' ')[0];
  };

  const completedLessonIds = belajarProgress?.completedLessons || [];
  const totalModules = MODUL_BELAJAR.length;
  const completedModulesCount = MODUL_BELAJAR.filter(
    m => getModuleStatus(m, MODUL_BELAJAR, belajarProgress) === STATUS_MODUL.SELESAI
  ).length;
  const allModulesDone = completedModulesCount >= totalModules;

  const activeModule =
    MODUL_BELAJAR.find(m => {
      const st = getModuleStatus(m, MODUL_BELAJAR, belajarProgress);
      return st === STATUS_MODUL.SEDANG_DIPELAJARI || st === STATUS_MODUL.TERSEDIA;
    }) || MODUL_BELAJAR[totalModules - 1];

  const currentModuleNumber = allModulesDone ? totalModules : activeModule.urutan;
  const totalLessons = activeModule.pelajaran.length;
  const currentLesson =
    activeModule.pelajaran.find(p => !completedLessonIds.includes(p.id)) ||
    activeModule.pelajaran[totalLessons - 1];

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2F7D46" />
        <Text style={styles.loadingText}>Menyiapkan petualanganmu...</Text>
      </View>
    );
  }

  // Render view berdasarkan tab yang dipilih
  const renderTabContent = () => {
    if (activeTab === 'Profil') {
      return (
      <ProfileScreen
      profile={profile}
      stats={stats}
        onLogout={handleLogout}
        onProfileUpdated={updatedProfile => setProfile(updatedProfile)}
        />
      );
    }
    if (activeTab === 'Belajar') {
      return <CourseListScreen navigation={navigation} />;
    }

    if (activeTab === 'Permainan') {
      return (
        <View style={styles.tabCenterContent}>
          <MascotHead width={90} height={90} />
          <Text style={styles.tabHeading}>Teka-Teki & Game Kode</Text>
          <Text style={styles.gameSub}>
            Tantang kemampuan logikamu dengan game koding mini yang menyenangkan!
          </Text>
          <TouchableOpacity
            style={styles.btnPrimaryYellow}
            activeOpacity={0.85}
            onPress={() => navigation.navigate('LevelMap')}
          >
            <Text style={styles.btnPrimaryYellowText}>Mulai Tantangan</Text>
          </TouchableOpacity>
        </View>
      );
    }

    // TAB UTAMA: Beranda
    return (
      <View style={styles.berandaWrapper}>
        <BerandaFoliageBackdrop />

        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#2F7D46']} />}
        >
          {/* ── 1. HEADER (Halo, Jek! & Streak pill) ────────────────── */}
          <View style={styles.topHeaderRow}>
            <View style={styles.greetingCol}>
              <Text style={styles.greetingTitle}>Halo, {getFirstName()}!</Text>
              <Text style={styles.greetingSubtitle}>
                Pisang berikutnya ada di Modul {activeModule.urutan}.
              </Text>
            </View>

            {/* Streak Badge Pill */}
            <View style={styles.streakBadge}>
              <IconSprout size={16} color="#15803D" />
              <Text style={styles.streakText}>{profile?.streak ?? 0} hari</Text>
            </View>
          </View>

          {/* ── 2. HERO CARD HIJAU HUTAN (Mulai petualanganmu) ─────── */}
          <View style={styles.heroCard}>
            <View style={styles.heroDecorCircleOne} />
            <View style={styles.heroDecorCircleTwo} />

            {/* Daun dekoratif halus di sudut hero */}
            <View style={styles.heroLeafCorner} pointerEvents="none">
              <Svg width={90} height={90} viewBox="0 0 90 90">
                <G opacity={0.18}>
                  <Path d="M90 0 C54 6, 34 28, 42 62 C68 50, 84 26, 90 0 Z" fill="#86EFAC" />
                  <Path d="M70 -6 C38 -4, 18 16, 22 42 C48 40, 66 20, 70 -6 Z" fill="#BBF7D0" />
                </G>
              </Svg>
            </View>

            {/* Maskot Kepala di Pojok Kanan Atas */}
            <View style={styles.mascotCornerWrapper}>
              <MascotHead width={78} height={78} />
            </View>

            <View style={styles.heroPill}>
              <Text style={styles.heroPillText}>MULAI PETUALANGANMU</Text>
            </View>
            <Text style={styles.heroTitle}>{activeModule.judul}</Text>
            <View style={styles.heroProgressPill}>
              <Text style={styles.heroProgress}>
                {allModulesDone
                  ? `Modul ${totalModules} dari ${totalModules} • Selesai ✓`
                  : `Modul ${currentModuleNumber} dari ${totalModules}`}
              </Text>
            </View>

            {/* Tombol Kuning: Lanjutkan Belajar */}
            <TouchableOpacity
              style={styles.heroActionBtn}
              activeOpacity={0.85}
              onPress={() => setActiveTab('Belajar')}
            >
              <Text style={styles.heroActionBtnText}>Lanjutkan Belajar</Text>
            </TouchableOpacity>
          </View>

          {/* ── 3. JEJAK PETUALANGANMU ─────────────────────────────── */}
          <View style={styles.sectionWrap}>
            <Text style={styles.sectionHeading}>Jejak petualanganmu</Text>

            <View style={styles.trailCard}>
              {/* Trail / Road Stepper */}
              <View style={styles.trailContainer}>
                {/* Node 1: Kotak Kuning / Gold (Level saat ini) */}
                <View style={styles.trailActiveBox}>
                  <View style={styles.trailActiveInner} />
                </View>

                {/* Garis Penghubung & Bulatan Stepper */}
                <View style={styles.trailTrackLine} />

                <View style={styles.trailCirclesRow}>
                  {[...Array(8)].map((_, i) => (
                    <View
                      key={i}
                      style={[
                        styles.trailCircleNode,
                        i < stats.completedLessonsCount ? styles.trailCircleCompleted : null,
                      ]}
                    />
                  ))}
                </View>
              </View>

              <Text style={styles.trailCaption}>
                {stats.completedLessonsCount > 0 || stats.totalStars > 0 ? 'Luar biasa!' : 'Petualangan baru dimulai!'} {stats.totalStars} bintang terkumpul.
              </Text>
            </View>
          </View>

          {/* ── 4. MISI HARI INI ───────────────────────────────────── */}
          <View style={styles.sectionWrap}>
            <Text style={styles.sectionHeading}>Misi hari ini</Text>

            <View style={styles.missionCard}>
              <View style={styles.missionInfoCol}>
                <Text style={styles.missionTitle}>Selesaikan materi</Text>
                <Text style={styles.missionCourseName}>
                  Modul {activeModule.urutan}: {activeModule.judul}
                </Text>
                <Text style={styles.missionTopic}>
                  Topik: {currentLesson?.judul || 'Apa itu Algoritma?'}
                </Text>
              </View>

              <TouchableOpacity
                style={styles.missionBtn}
                activeOpacity={0.85}
                onPress={() => setActiveTab('Belajar')}
              >
                <Text style={styles.missionBtnText}>Mulai Belajar</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* ── 5. AKSES CEPAT ─────────────────────────────────────── */}
          <View style={styles.sectionWrap}>
            <Text style={styles.sectionHeading}>Akses cepat</Text>

            <View style={styles.quickAccessRow}>
              {MODUL_BELAJAR.map(mod => {
                const modStatus = getModuleStatus(mod, MODUL_BELAJAR, belajarProgress);
                const isDone = modStatus === STATUS_MODUL.SELESAI;
                return (
                  <TouchableOpacity
                    key={mod.id}
                    style={styles.quickChip}
                    activeOpacity={0.8}
                    onPress={() =>
                      setModalInfo({
                        title: `Modul ${mod.urutan}: ${mod.judul}`,
                        desc: `${mod.deskripsi}\n\n${mod.pelajaran.length} pelajaran • ±${mod.estimasiMenit} menit`,
                      })
                    }
                  >
                    {isDone ? (
                      <IconCheck size={14} color="#1E5E3A" />
                    ) : (
                      <IconCodeChip size={15} color="#475569" />
                    )}
                    <Text style={styles.quickChipText}>{mod.judul}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Spacer bawah agar tidak terhalang navbar */}
          <View style={styles.bottomSpacer} />
        </ScrollView>
      </View>
    );
  };

  return (
    <View style={styles.rootContainer}>
      <StatusBar backgroundColor="#FAF9F5" barStyle="dark-content" />

      {/* Konten Tab */}
      <View style={styles.mainContent}>{renderTabContent()}</View>

      {/* ── 6. BOTTOM NAVIGATION BAR ─────────────────────────────── */}
      <View style={styles.bottomNav}>
        {/* Tab 1: Beranda */}
        <TouchableOpacity
          style={styles.navItem}
          activeOpacity={0.7}
          onPress={() => setActiveTab('Beranda')}
        >
          {activeTab === 'Beranda' ? (
            <View style={styles.activeIconPill}>
              <IconHome size={22} color="#1E5E3A" filled={true} />
            </View>
          ) : (
            <IconHome size={22} color="#9CA3AF" filled={false} />
          )}
          <Text style={[styles.navLabel, activeTab === 'Beranda' && styles.navLabelActive]}>
            Beranda
          </Text>
        </TouchableOpacity>

        {/* Tab 2: Belajar */}
        <TouchableOpacity
          style={styles.navItem}
          activeOpacity={0.7}
          onPress={() => setActiveTab('Belajar')}
        >
          {activeTab === 'Belajar' ? (
            <View style={styles.activeIconPill}>
              <IconBook size={22} color="#1E5E3A" />
            </View>
          ) : (
            <IconBook size={22} color="#9CA3AF" />
          )}
          <Text style={[styles.navLabel, activeTab === 'Belajar' && styles.navLabelActive]}>
            Belajar
          </Text>
        </TouchableOpacity>

        {/* Tab 3: Permainan */}
        <TouchableOpacity
          style={styles.navItem}
          activeOpacity={0.7}
          onPress={() => navigation.navigate('LevelMap')}
        >
          {activeTab === 'Permainan' ? (
            <View style={styles.activeIconPill}>
              <IconGamepad size={22} color="#1E5E3A" />
            </View>
          ) : (
            <IconGamepad size={22} color="#9CA3AF" />
          )}
          <Text style={[styles.navLabel, activeTab === 'Permainan' && styles.navLabelActive]}>
            Permainan
          </Text>
        </TouchableOpacity>

        {/* Tab 4: Profil */}
        <TouchableOpacity
          style={styles.navItem}
          activeOpacity={0.7}
          onPress={() => {
            setActiveTab('Profil');
            loadDashboardData();
          }}
        >
          {activeTab === 'Profil' ? (
            <View style={styles.activeIconPill}>
              <IconUser size={22} color="#1E5E3A" />
            </View>
          ) : (
            <IconUser size={22} color="#9CA3AF" />
          )}
          <Text style={[styles.navLabel, activeTab === 'Profil' && styles.navLabelActive]}>
            Profil
          </Text>
        </TouchableOpacity>
      </View>

      {/* Modal Popup Info Aksi */}
      {modalInfo && (
        <Modal transparent animationType="fade" visible={!!modalInfo}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              <Text style={styles.modalTitle}>{modalInfo.title}</Text>
              <Text style={styles.modalDesc}>{modalInfo.desc}</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setModalInfo(null)}
              >
                <Text style={styles.modalCloseBtnText}>Mengerti</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  rootContainer: {
    flex: 1,
    backgroundColor: '#FAF9F5',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF9F5',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#666666',
    fontWeight: '500',
  },
  mainContent: {
    flex: 1,
  },
  berandaWrapper: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#FAF9F5',
  },
  foliageLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  foliageTopRight: {
    position: 'absolute',
    top: 10,
    right: -12,
  },
  foliageMidLeft: {
    position: 'absolute',
    top: '46%',
    left: -26,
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
    paddingHorizontal: 20,
    paddingTop: 48,
    paddingBottom: 24,
  },
  bottomSpacer: {
    height: 32,
  },

  // ── 1. HEADER ──────────────────────────────────────────────────
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  greetingCol: {
    flex: 1,
  },
  greetingTitle: {
    fontFamily: 'FeatherBold',
    fontSize: 27,
    color: '#1E5E3A',
    letterSpacing: 0.2,
  },
  greetingSubtitle: {
    fontSize: 13.5,
    color: '#64748B',
    fontWeight: '500',
    marginTop: 4,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF9C3',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#FACC15',
    gap: 6,
  },
  streakText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#166534',
  },

  // ── 2. HERO CARD ───────────────────────────────────────────────
  heroCard: {
    backgroundColor: '#1E5E3A',
    borderRadius: 28,
    paddingTop: 22,
    paddingBottom: 20,
    paddingHorizontal: 22,
    position: 'relative',
    overflow: 'hidden',
    marginBottom: 24,
    shadowColor: '#1E5E3A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 5,
  },
  heroDecorCircleOne: {
    position: 'absolute',
    top: -32,
    left: -26,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  heroDecorCircleTwo: {
    position: 'absolute',
    bottom: -42,
    right: -24,
    width: 115,
    height: 115,
    borderRadius: 58,
    backgroundColor: 'rgba(250, 204, 21, 0.08)',
  },
  heroLeafCorner: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
  mascotCornerWrapper: {
    position: 'absolute',
    top: 10,
    right: 14,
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
    fontSize: 24,
    color: '#FFFFFF',
    letterSpacing: 0.3,
    maxWidth: '72%',
    marginBottom: 10,
  },
  heroProgressPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#164E2F',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    marginBottom: 16,
  },
  heroProgress: {
    fontSize: 12.5,
    color: '#D1FAE5',
    fontWeight: '700',
  },
  heroActionBtn: {
    backgroundColor: '#FACC15',
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 4,
    borderBottomColor: '#CA8A04',
  },
  heroActionBtnText: {
    fontFamily: 'FeatherBold',
    fontSize: 16,
    color: '#422006',
    letterSpacing: 0.3,
  },

  // ── 3. JEJAK PETUALANGANMU ─────────────────────────────────────
  sectionWrap: {
    marginBottom: 22,
  },
  sectionHeading: {
    fontFamily: 'FeatherBold',
    fontSize: 17,
    color: '#1E293B',
    marginBottom: 12,
  },
  trailCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderBottomWidth: 3.5,
    borderBottomColor: '#CBD5E1',
  },
  trailContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    height: 32,
    marginBottom: 4,
  },
  trailActiveBox: {
    width: 24,
    height: 24,
    backgroundColor: '#FACC15',
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#78350F',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  trailActiveInner: {
    width: 8,
    height: 8,
    backgroundColor: '#EAB308',
    borderRadius: 2,
  },
  trailTrackLine: {
    position: 'absolute',
    left: 20,
    right: 10,
    height: 2,
    backgroundColor: '#EAD9AA',
    zIndex: 1,
  },
  trailCirclesRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginLeft: 14,
    zIndex: 2,
  },
  trailCircleNode: {
    width: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: '#D8C7A3',
  },
  trailCircleCompleted: {
    backgroundColor: '#FACC15',
    borderColor: '#78350F',
  },
  trailCaption: {
    fontSize: 12.5,
    color: '#71717A',
    fontWeight: '500',
    marginTop: 6,
  },

  // ── 4. MISI HARI INI ───────────────────────────────────────────
  missionCard: {
    backgroundColor: '#FEF9C3',
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#FDE047',
    borderBottomWidth: 4,
    borderBottomColor: '#EAB308',
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  missionInfoCol: {
    flex: 1,
    paddingRight: 12,
  },
  missionTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#854D0E',
    marginBottom: 2,
  },
  missionCourseName: {
    fontFamily: 'FeatherBold',
    fontSize: 15,
    color: '#292524',
    marginBottom: 4,
  },
  missionTopic: {
    fontSize: 12,
    color: '#78716C',
    fontWeight: '500',
  },
  missionBtn: {
    backgroundColor: '#1E5E3A',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: '#164E2F',
  },
  missionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // ── 5. AKSES CEPAT ─────────────────────────────────────────────
  quickAccessRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderBottomWidth: 3,
    borderBottomColor: '#CBD5E1',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 6,
  },
  quickChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },

  // ── 6. BOTTOM NAVIGATION BAR ───────────────────────────────────
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingVertical: 8,
    paddingBottom: 12,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  activeIconPill: {
    backgroundColor: '#FEF08A',
    paddingHorizontal: 18,
    paddingVertical: 4,
    borderRadius: 16,
    marginBottom: 2,
  },
  navLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: '#9CA3AF',
    marginTop: 2,
  },
  navLabelActive: {
    fontWeight: '700',
    color: '#1E5E3A',
  },

  // ── OTHER TABS ─────────────────────────────────────────────────
  tabContentScroll: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 48,
  },
  tabCenterContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  tabHeading: {
    fontFamily: 'FeatherBold',
    fontSize: 22,
    color: '#1E5E3A',
    marginBottom: 6,
    textAlign: 'center',
  },
  tabSubheading: {
    fontSize: 13.5,
    color: '#666666',
    marginBottom: 20,
    textAlign: 'center',
  },
  gameSub: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 24,
    lineHeight: 20,
  },
  btnPrimaryYellow: {
    backgroundColor: '#F5B82E',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 18,
    borderBottomWidth: 4,
    borderBottomColor: '#D99B00',
  },
  btnPrimaryYellowText: {
    fontFamily: 'FeatherBold',
    fontSize: 15,
    color: '#262626',
  },

  // Course card di tab Belajar
  courseCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  courseBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginBottom: 8,
  },
  courseBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2F7D46',
  },
  courseTitle: {
    fontFamily: 'FeatherBold',
    fontSize: 18,
    color: '#1E293B',
    marginBottom: 6,
  },
  courseDesc: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
    marginBottom: 12,
  },
  courseFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
  },
  courseLessonsCount: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  courseAction: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#2F7D46',
  },

  // Profil tab
  profileHeaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 24,
  },
  profileName: {
    fontFamily: 'FeatherBold',
    fontSize: 22,
    color: '#1E293B',
    marginTop: 12,
  },
  profileUsername: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 16,
  },
  profileStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  profileStatItem: {
    alignItems: 'center',
  },
  profileStatVal: {
    fontFamily: 'FeatherBold',
    fontSize: 18,
    color: '#1E293B',
  },
  profileStatLbl: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  profileDivider: {
    width: 1,
    height: 28,
    backgroundColor: '#E2E8F0',
  },
  btnLogout: {
    backgroundColor: '#FEE2E2',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 40,
  },
  btnLogoutText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#EF4444',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
  },
  modalBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    width: '100%',
  },
  modalTitle: {
    fontFamily: 'FeatherBold',
    fontSize: 20,
    color: '#1E293B',
    marginBottom: 10,
  },
  modalDesc: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
    marginBottom: 20,
  },
  modalCloseBtn: {
    backgroundColor: '#2F7D46',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  modalCloseBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
