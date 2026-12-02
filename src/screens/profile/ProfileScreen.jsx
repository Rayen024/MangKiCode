import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Svg, { Path, G, Circle } from 'react-native-svg';
import { supabase } from '../../services/supabase';
import MascotHead from '../../components/ui/MascotHead';
import {
  IconCheckCircle,
  IconFlame,
  IconLock,
  IconSprout,
  IconStar,
} from '../../components/ui/Icons';

const SETTINGS_KEY = '@mangkicode_profile_settings_v1';
const GREEN = '#1E5E3A';
const CREAM = '#FAF9F5';

function ProfileFoliageBackdrop() {
  return (
    <View style={styles.foliageLayer} pointerEvents="none">
      {/* Daun sudut kanan atas */}
      <View style={styles.foliageTopRight}>
        <Svg width={150} height={140} viewBox="0 0 150 140">
          <G opacity={0.34}>
            <Path d="M160 -5 C115 5, 92 35, 105 78 C138 62, 158 32, 160 -5 Z" fill="#86EFAC" />
            <Path d="M132 -12 C88 -10, 54 15, 58 52 C96 50, 124 26, 132 -12 Z" fill="#BBF7D0" />
            <Path d="M146 6 L108 64 M122 4 L72 42" stroke="#16A34A" strokeWidth={2} strokeLinecap="round" opacity={0.45} />
          </G>
        </Svg>
      </View>

      {/* Daun sisi tengah kiri */}
      <View style={styles.foliageMidLeft}>
        <Svg width={90} height={90} viewBox="0 0 80 80">
          <G transform="rotate(34 40 40)" opacity={0.34}>
            <Path d="M40 6 C58 18, 68 42, 40 72 C12 42, 22 18, 40 6 Z" fill="#BBF7D0" />
            <Path d="M40 14 L40 72 M40 32 L52 24 M40 46 L27 37" stroke="#22C55E" strokeWidth={2} strokeLinecap="round" fill="none" />
          </G>
        </Svg>
      </View>

      {/* Semak daun bawah kiri & kanan */}
      <View style={styles.foliageBottomLeft}>
        <Svg width={160} height={135} viewBox="0 0 160 135">
          <G opacity={0.35}>
            <Path d="M-10 140 C-4 92, 24 64, 62 70 C50 106, 26 132, -10 140 Z" fill="#4ADE80" opacity={0.65} />
            <Path d="M12 142 C32 100, 68 84, 100 98 C80 128, 48 142, 12 142 Z" fill="#86EFAC" />
            <Circle cx="86" cy="74" r="3.5" fill="#FDE047" opacity={0.7} />
          </G>
        </Svg>
      </View>

      <View style={styles.foliageBottomRight}>
        <Svg width={160} height={135} viewBox="0 0 160 135">
          <G opacity={0.35}>
            <Path d="M170 140 C164 92, 136 64, 98 70 C110 106, 134 132, 170 140 Z" fill="#4ADE80" opacity={0.65} />
            <Path d="M148 142 C128 100, 92 84, 60 98 C80 128, 112 142, 148 142 Z" fill="#86EFAC" />
            <Circle cx="72" cy="76" r="3.5" fill="#FDE047" opacity={0.7} />
          </G>
        </Svg>
      </View>
    </View>
  );
}

function SettingRow({ emoji, title, description, value, onValueChange }) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingIconBox}>
        <Text style={styles.settingEmoji}>{emoji}</Text>
      </View>
      <View style={styles.settingTextWrap}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingDescription}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#D6D3D1', true: '#86EFAC' }}
        thumbColor={value ? GREEN : '#F5F5F4'}
      />
    </View>
  );
}

export default function ProfileScreen({
  profile,
  stats,
  onLogout,
  onProfileUpdated,
}) {
  const [editVisible, setEditVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [settings, setSettings] = useState({
    sound: true,
    music: false,
    reminder: true,
  });

  useEffect(() => {
    setFullName(profile?.full_name || '');
    setUsername(profile?.username || '');
  }, [profile]);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(SETTINGS_KEY)
      .then(raw => {
        if (mounted && raw) {
          setSettings(current => ({ ...current, ...JSON.parse(raw) }));
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const updateSetting = async (key, value) => {
    const next = { ...settings, [key]: value };
    setSettings(next);
    try {
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch (err) {
      Alert.alert('Pengaturan', 'Pengaturan belum dapat disimpan di perangkat.');
    }
  };

  const saveProfile = async () => {
    const cleanName = fullName.trim();
    const cleanUsername = username.trim().replace(/^@/, '');
    if (!cleanName) {
      Alert.alert('Nama belum diisi', 'Masukkan nama lengkap terlebih dahulu.');
      return;
    }
    if (cleanUsername && !/^[a-zA-Z0-9_.]{3,20}$/.test(cleanUsername)) {
      Alert.alert(
        'Username tidak valid',
        'Gunakan 3–20 karakter berupa huruf, angka, titik, atau garis bawah.'
      );
      return;
    }

    setSaving(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        Alert.alert(
          'Belum masuk',
          'Silakan masuk ke akun terlebih dahulu untuk menyimpan perubahan profil.'
        );
        return;
      }

      const updates = {
        full_name: cleanName,
        username: cleanUsername || null,
      };
      const { error } = await supabase
        .from('profiles')
        .update(updates)
        .eq('id', user.id);
      if (error) {
        throw error;
      }

      onProfileUpdated?.({ ...profile, ...updates });
      setEditVisible(false);
      Alert.alert('Berhasil', 'Profil kamu berhasil diperbarui.');
    } catch (err) {
      const message = err?.message || 'Terjadi kesalahan saat menyimpan profil.';
      Alert.alert(
        'Gagal menyimpan',
        message.includes('duplicate') || message.includes('unique')
          ? 'Username tersebut sudah digunakan. Coba username lain.'
          : message
      );
    } finally {
      setSaving(false);
    }
  };

  const completed = stats?.completedLessonsCount || 0;
  const stars = stats?.totalStars || 0;
  const xp = profile?.xp || 0;
  const streak = profile?.streak || 0;
  const name = profile?.full_name || 'Pengguna MangKi';

  const badges = [
    {
      title: 'Langkah Pertama',
      detail: 'Selesaikan pelajaran pertamamu',
      unlocked: completed >= 1,
      icon: '🌱',
    },
    {
      title: 'Pembelajar Aktif',
      detail: 'Selesaikan 5 pelajaran',
      unlocked: completed >= 5,
      icon: '📚',
    },
    {
      title: 'Kolektor Bintang',
      detail: 'Kumpulkan 10 bintang',
      unlocked: stars >= 10,
      icon: '⭐',
    },
    {
      title: 'Konsisten',
      detail: 'Bangun streak belajar 3 hari',
      unlocked: streak >= 3,
      icon: '🔥',
    },
  ];
  const unlockedCount = badges.filter(item => item.unlocked).length;

  return (
    <View style={styles.root}>
      <ProfileFoliageBackdrop />

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* ── HEADER HALAMAN ──────────────────────────────────────── */}
        <View style={styles.pageHeading}>
          <View style={styles.eyebrowPill}>
            <Text style={styles.eyebrow}>AKUN PETUALANG</Text>
          </View>
          <Text style={styles.pageTitle}>Profil Petualang</Text>
          <Text style={styles.pageSubtitle}>
            Pantau perjalanan, lencana, dan preferensi belajarmu.
          </Text>
        </View>

        {/* ── HERO KARTU PROFIL HUTAN ────────────────────────────── */}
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

          <View style={styles.avatarRing}>
            <View style={styles.avatarWrap}>
              <MascotHead width={78} height={78} />
            </View>
          </View>

          <Text style={styles.name}>{name}</Text>
          <View style={styles.usernamePill}>
            <Text style={styles.username}>
              {profile?.username ? `@${profile.username}` : 'Penjelajah MangKiCode'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.editButton}
            onPress={() => setEditVisible(true)}
            activeOpacity={0.85}
          >
            <Text style={styles.editButtonText}>✎  Edit Profil</Text>
          </TouchableOpacity>

          {/* Bar Statistik Terintegrasi */}
          <View style={styles.statsBox}>
            <View style={styles.stat}>
              <View style={styles.statValueRow}>
                <IconFlame size={16} color="#FACC15" />
                <Text style={styles.statValue}>{xp}</Text>
              </View>
              <Text style={styles.statLabel}>Total XP</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.stat}>
              <View style={styles.statValueRow}>
                <IconSprout size={16} color="#4ADE80" />
                <Text style={styles.statValue}>{streak}</Text>
              </View>
              <Text style={styles.statLabel}>Hari Streak</Text>
            </View>

            <View style={styles.statDivider} />

            <View style={styles.stat}>
              <View style={styles.statValueRow}>
                <IconStar size={16} color="#FACC15" filled={true} />
                <Text style={styles.statValue}>{stars}</Text>
              </View>
              <Text style={styles.statLabel}>Bintang</Text>
            </View>
          </View>
        </View>

        {/* ── KOLEKSI PENCAPAIAN ─────────────────────────────────── */}
        <View style={styles.section}>
          <View style={styles.sectionHeadingRow}>
            <Text style={styles.sectionTitle}>Koleksi Pencapaian</Text>
            <View style={styles.sectionMetaPill}>
              <Text style={styles.sectionMeta}>
                {unlockedCount}/{badges.length} terbuka
              </Text>
            </View>
          </View>

          <View style={styles.badgesGrid}>
            {badges.map(item => (
              <View
                key={item.title}
                style={[
                  styles.badgeCard,
                  item.unlocked ? styles.badgeUnlocked : styles.badgeLocked,
                ]}
              >
                <View style={styles.badgeTopRow}>
                  <View
                    style={[
                      styles.badgeIcon,
                      !item.unlocked && styles.badgeIconLocked,
                    ]}
                  >
                    {item.unlocked ? (
                      <Text style={styles.badgeEmoji}>{item.icon}</Text>
                    ) : (
                      <IconLock size={19} color="#94A3B8" />
                    )}
                  </View>

                  {item.unlocked && <IconCheckCircle size={17} color="#15803D" />}
                </View>

                <Text
                  style={[styles.badgeTitle, !item.unlocked && styles.mutedText]}
                >
                  {item.title}
                </Text>
                <Text style={styles.badgeDetail}>{item.detail}</Text>

                <View
                  style={[
                    styles.badgeStatusPill,
                    item.unlocked
                      ? styles.badgeStatusPillUnlocked
                      : styles.badgeStatusPillLocked,
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeStatus,
                      item.unlocked ? styles.unlockedText : styles.mutedText,
                    ]}
                  >
                    {item.unlocked ? '✓ Terbuka' : 'Terkunci'}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* ── PENGATURAN BELAJAR ─────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pengaturan Belajar</Text>
          <View style={styles.settingsCard}>
            <SettingRow
              emoji="🔊"
              title="Efek suara"
              description="Suara saat menekan tombol dan menyelesaikan aktivitas"
              value={settings.sound}
              onValueChange={v => updateSetting('sound', v)}
            />
            <View style={styles.separator} />
            <SettingRow
              emoji="🎵"
              title="Musik latar"
              description="Musik saat menjelajahi aplikasi"
              value={settings.music}
              onValueChange={v => updateSetting('music', v)}
            />
            <View style={styles.separator} />
            <SettingRow
              emoji="⏰"
              title="Pengingat belajar"
              description="Ingatkan saya untuk belajar secara rutin"
              value={settings.reminder}
              onValueChange={v => updateSetting('reminder', v)}
            />
          </View>
          <Text style={styles.settingsNote}>
            Preferensi disimpan pada perangkat ini. Pengaturan suara dan musik tersimpan sebagai preferensi; penerapannya pada audio aplikasi dapat dihubungkan oleh tim pada tahap integrasi audio.
          </Text>
        </View>

        {/* ── TOMBOL KELUAR ──────────────────────────────────────── */}
        <TouchableOpacity
          style={styles.logoutButton}
          onPress={onLogout}
          activeOpacity={0.85}
        >
          <Text style={styles.logoutText}>Keluar dari Akun</Text>
        </TouchableOpacity>
        <Text style={styles.versionText}>
          🌿 MangKiCode • Belajar coding jadi petualangan
        </Text>
      </ScrollView>

      {/* ── MODAL EDIT PROFIL ────────────────────────────────────── */}
      <Modal
        visible={editVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Profil</Text>
            <Text style={styles.inputLabel}>Nama lengkap</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Masukkan nama lengkap"
              placeholderTextColor="#A8A29E"
              maxLength={60}
            />
            <Text style={styles.inputLabel}>Username</Text>
            <TextInput
              style={styles.input}
              value={username}
              onChangeText={setUsername}
              placeholder="contoh: jek_coding"
              placeholderTextColor="#A8A29E"
              autoCapitalize="none"
              maxLength={20}
            />
            <Text style={styles.helperText}>
              Username 3–20 karakter: huruf, angka, titik, atau garis bawah.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setEditVisible(false)}
                disabled={saving}
              >
                <Text style={styles.cancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.saveButton, saving && styles.disabledButton]}
                onPress={saveProfile}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveText}>Simpan</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: CREAM,
    position: 'relative',
  },
  foliageLayer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  foliageTopRight: {
    position: 'absolute',
    top: 12,
    right: -12,
  },
  foliageMidLeft: {
    position: 'absolute',
    top: '44%',
    left: -28,
  },
  foliageBottomLeft: {
    position: 'absolute',
    bottom: -10,
    left: -12,
  },
  foliageBottomRight: {
    position: 'absolute',
    bottom: -10,
    right: -12,
  },
  container: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 44,
    paddingBottom: 36,
  },

  // ── PAGE HEADING ─────────────────────────────────────────────────
  pageHeading: {
    marginBottom: 16,
  },
  eyebrowPill: {
    alignSelf: 'flex-start',
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 12,
    marginBottom: 6,
  },
  eyebrow: {
    color: '#166534',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  pageTitle: {
    fontFamily: 'FeatherBold',
    color: '#1E293B',
    fontSize: 25,
  },
  pageSubtitle: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '500',
    marginTop: 3,
  },

  // ── HERO PROFIL HUTAN ────────────────────────────────────────────
  heroCard: {
    backgroundColor: GREEN,
    borderRadius: 26,
    paddingTop: 22,
    paddingBottom: 18,
    paddingHorizontal: 18,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: GREEN,
    shadowOpacity: 0.22,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  },
  heroDecorCircleOne: {
    position: 'absolute',
    top: -36,
    left: -30,
    width: 125,
    height: 125,
    borderRadius: 63,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  heroDecorCircleTwo: {
    position: 'absolute',
    bottom: -44,
    right: -28,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(250, 204, 21, 0.08)',
  },
  heroLeafCorner: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
  avatarRing: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: '#FACC15',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  avatarWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontFamily: 'FeatherBold',
    color: '#FFFFFF',
    fontSize: 22,
    marginTop: 12,
    textAlign: 'center',
  },
  usernamePill: {
    backgroundColor: '#2A7A4E',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 5,
  },
  username: {
    color: '#D1FAE5',
    fontSize: 12,
    fontWeight: '700',
  },
  editButton: {
    backgroundColor: '#FACC15',
    paddingHorizontal: 20,
    paddingVertical: 9,
    borderRadius: 14,
    marginTop: 14,
    borderBottomWidth: 3.5,
    borderBottomColor: '#CA8A04',
  },
  editButtonText: {
    fontFamily: 'FeatherBold',
    color: '#422006',
    fontSize: 13,
  },
  statsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: '#164E2F',
    borderRadius: 18,
    paddingVertical: 13,
    paddingHorizontal: 8,
    marginTop: 18,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  stat: {
    alignItems: 'center',
    flex: 1,
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statValue: {
    fontFamily: 'FeatherBold',
    color: '#FFFFFF',
    fontSize: 18,
  },
  statLabel: {
    color: '#A7F3D0',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },

  // ── PENCAPAIAN ───────────────────────────────────────────────────
  section: {
    marginTop: 24,
  },
  sectionHeadingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: 'FeatherBold',
    color: '#1E293B',
    fontSize: 17,
  },
  sectionMetaPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  sectionMeta: {
    color: '#166534',
    fontSize: 11.5,
    fontWeight: '700',
  },
  badgesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  badgeCard: {
    width: '48.3%',
    minHeight: 162,
    borderRadius: 20,
    padding: 13,
    marginBottom: 11,
  },
  badgeUnlocked: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#4ADE80',
    borderBottomWidth: 4,
    borderBottomColor: '#22C55E',
    shadowColor: '#22C55E',
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  badgeLocked: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
  },
  badgeTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 9,
  },
  badgeIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#FEF9C3',
    borderWidth: 1.5,
    borderColor: '#FACC15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeIconLocked: {
    backgroundColor: '#E2E8F0',
    borderColor: '#CBD5E1',
  },
  badgeEmoji: {
    fontSize: 21,
  },
  badgeTitle: {
    fontFamily: 'FeatherBold',
    color: '#1E293B',
    fontSize: 13,
  },
  badgeDetail: {
    color: '#64748B',
    fontSize: 11,
    lineHeight: 15,
    marginTop: 4,
    minHeight: 30,
  },
  badgeStatusPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9,
    marginTop: 8,
  },
  badgeStatusPillUnlocked: {
    backgroundColor: '#DCFCE7',
  },
  badgeStatusPillLocked: {
    backgroundColor: '#E2E8F0',
  },
  badgeStatus: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  unlockedText: {
    color: '#15803D',
  },
  mutedText: {
    color: '#94A3B8',
  },

  // ── PENGATURAN ───────────────────────────────────────────────────
  settingsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderBottomWidth: 4,
    borderBottomColor: '#CBD5E1',
    marginTop: 11,
  },
  settingRow: {
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  settingIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  settingEmoji: {
    fontSize: 17,
  },
  settingTextWrap: {
    flex: 1,
    paddingRight: 10,
  },
  settingTitle: {
    color: '#1E293B',
    fontSize: 13.5,
    fontWeight: '700',
  },
  settingDescription: {
    color: '#64748B',
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
  },
  separator: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  settingsNote: {
    color: '#94A3B8',
    fontSize: 10.5,
    lineHeight: 15,
    marginTop: 9,
  },

  // ── LOGOUT & FOOTER ──────────────────────────────────────────────
  logoutButton: {
    backgroundColor: '#FEE2E2',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#FECACA',
    borderBottomWidth: 3.5,
    borderBottomColor: '#F87171',
    alignItems: 'center',
    paddingVertical: 14,
    marginTop: 24,
  },
  logoutText: {
    fontFamily: 'FeatherBold',
    color: '#B91C1C',
    fontSize: 14,
  },
  versionText: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 16,
  },

  // ── MODAL EDIT PROFIL ────────────────────────────────────────────
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(20, 30, 22, 0.5)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  modalTitle: {
    fontFamily: 'FeatherBold',
    color: GREEN,
    fontSize: 21,
    marginBottom: 16,
  },
  inputLabel: {
    color: '#334155',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 7,
    marginTop: 9,
  },
  input: {
    backgroundColor: '#FAF9F5',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 13,
    paddingHorizontal: 13,
    paddingVertical: 11,
    color: '#1E293B',
    fontSize: 13.5,
  },
  helperText: {
    color: '#94A3B8',
    fontSize: 10.5,
    marginTop: 6,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 22,
  },
  cancelButton: {
    paddingHorizontal: 17,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    marginRight: 9,
  },
  cancelText: {
    color: '#475569',
    fontSize: 12.5,
    fontWeight: '700',
  },
  saveButton: {
    minWidth: 96,
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#2F7D46',
    borderBottomWidth: 3,
    borderBottomColor: GREEN,
  },
  saveText: {
    fontFamily: 'FeatherBold',
    color: '#FFFFFF',
    fontSize: 13,
  },
  disabledButton: {
    opacity: 0.6,
  },
});
