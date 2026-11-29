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
import { supabase } from '../../services/supabase';
import MascotHead from '../../components/ui/MascotHead';
import { IconSprout } from '../../components/ui/Icons';

const SETTINGS_KEY = '@mangkicode_profile_settings_v1';
const GREEN = '#1E5E3A';
const GREEN_LIGHT = '#E8F5E9';
const CREAM = '#FAF9F5';

function SettingRow({ title, description, value, onValueChange }) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingTextWrap}>
        <Text style={styles.settingTitle}>{title}</Text>
        <Text style={styles.settingDescription}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#D6D3D1', true: '#86B99A' }}
        thumbColor={value ? GREEN : '#F5F5F4'}
      />
    </View>
  );
}

export default function ProfileScreen({
  profile,
  stats,
  totalLessons,
  onLogout,
  onProfileUpdated,
}){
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
        if (mounted && raw) setSettings(current => ({ ...current, ...JSON.parse(raw) }));
      })
      .catch(() => {});
    return () => { mounted = false; };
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
      Alert.alert('Username tidak valid', 'Gunakan 3–20 karakter berupa huruf, angka, titik, atau garis bawah.');
      return;
    }

    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        Alert.alert('Belum masuk', 'Silakan masuk ke akun terlebih dahulu untuk menyimpan perubahan profil.');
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
      if (error) throw error;

      onProfileUpdated?.({ ...profile, ...updates });
      setEditVisible(false);
      Alert.alert('Berhasil', 'Profil kamu berhasil diperbarui.');
    } catch (err) {
      const message = err?.message || 'Terjadi kesalahan saat menyimpan profil.';
      Alert.alert('Gagal menyimpan', message.includes('duplicate') || message.includes('unique')
        ? 'Username tersebut sudah digunakan. Coba username lain.'
        : message);
    } finally {
      setSaving(false);
    }
  };

  const completed = stats?.completedLessonsCount || 0;
  const stars = stats?.totalStars || 0;
  const total = totalLessons || 0;
  
  const progressPercentage =
  total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0;
  const xp = profile?.xp || 0;
  const streak = profile?.streak || 0;
  const name = profile?.full_name || 'Pengguna MangKi';
  const badges = [
    { title: 'Langkah Pertama', detail: 'Selesaikan pelajaran pertamamu', unlocked: completed >= 1, icon: '🌱' },
    { title: 'Pembelajar Aktif', detail: 'Selesaikan 5 pelajaran', unlocked: completed >= 5, icon: '📚' },
    { title: 'Kolektor Bintang', detail: 'Kumpulkan 10 bintang', unlocked: stars >= 10, icon: '⭐' },
    { title: 'Konsisten', detail: 'Bangun streak belajar 3 hari', unlocked: streak >= 3, icon: '🔥' },
  ];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.pageHeading}>
        <Text style={styles.eyebrow}>AKUN SAYA</Text>
        <Text style={styles.pageTitle}>Profil Petualang</Text>
        <Text style={styles.pageSubtitle}>Lihat perjalanan dan pencapaian belajarmu.</Text>
      </View>

      <View style={styles.heroCard}>
        <View style={styles.avatarWrap}>
          <MascotHead width={86} height={86} />
        </View>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.username}>{profile?.username ? `@${profile.username}` : 'Penjelajah MangKiCode'}</Text>
        <TouchableOpacity style={styles.editButton} onPress={() => setEditVisible(true)} activeOpacity={0.8}>
          <Text style={styles.editButtonText}>✎  Edit Profil</Text>
        </TouchableOpacity>
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{xp}</Text>
            <Text style={styles.statLabel}>Total XP</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{streak}</Text>
            <Text style={styles.statLabel}>Hari Streak</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{stars}</Text>
            <Text style={styles.statLabel}>Bintang</Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeadingRow}>
          <Text style={styles.sectionTitle}>Progres Belajar</Text>
          <Text style={styles.sectionMeta}>{completed} pelajaran selesai</Text>
        </View>
        <View style={styles.progressCard}>
          <View style={styles.progressTop}>
            <View style={styles.progressIcon}><IconSprout size={22} color={GREEN} /></View>
            <View style={styles.progressText}>
              <Text style={styles.progressTitle}>Terus bertumbuh!</Text>
              <Text style={styles.progressDesc}>Setiap pelajaran membawamu selangkah lebih dekat menjadi jago coding.</Text>
            </View>
          </View>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPercentage}%` }]} />
          </View>
          <Text style={styles.progressFoot}>
          {completed} dari {total} pelajaran • {progressPercentage}% selesai
          </Text>
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeadingRow}>
          <Text style={styles.sectionTitle}>Koleksi Pencapaian</Text>
          <Text style={styles.sectionMeta}>{badges.filter(item => item.unlocked).length}/{badges.length} terbuka</Text>
        </View>
        <View style={styles.badgesGrid}>
          {badges.map(item => (
            <View key={item.title} style={[styles.badgeCard, !item.unlocked && styles.badgeLocked]}>
              <View style={[styles.badgeIcon, !item.unlocked && styles.badgeIconLocked]}>
                <Text style={styles.badgeEmoji}>{item.unlocked ? item.icon : '🔒'}</Text>
              </View>
              <Text style={[styles.badgeTitle, !item.unlocked && styles.mutedText]}>{item.title}</Text>
              <Text style={styles.badgeDetail}>{item.detail}</Text>
              <Text style={[styles.badgeStatus, item.unlocked ? styles.unlockedText : styles.mutedText]}>
                {item.unlocked ? '✓ Terbuka' : 'Belum terbuka'}
              </Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Pengaturan Belajar</Text>
        <View style={styles.settingsCard}>
          <SettingRow title="Efek suara" description="Suara saat menekan tombol dan menyelesaikan aktivitas" value={settings.sound} onValueChange={v => updateSetting('sound', v)} />
          <View style={styles.separator} />
          <SettingRow title="Musik latar" description="Musik saat menjelajahi aplikasi" value={settings.music} onValueChange={v => updateSetting('music', v)} />
          <View style={styles.separator} />
          <SettingRow title="Pengingat belajar" description="Ingatkan saya untuk belajar secara rutin" value={settings.reminder} onValueChange={v => updateSetting('reminder', v)} />
        </View>
        <Text style={styles.settingsNote}>Preferensi disimpan pada perangkat ini. Pengaturan suara dan musik tersimpan sebagai preferensi; penerapannya pada audio aplikasi dapat dihubungkan oleh tim pada tahap integrasi audio.</Text>
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={onLogout} activeOpacity={0.8}>
        <Text style={styles.logoutText}>Keluar dari Akun</Text>
      </TouchableOpacity>
      <Text style={styles.versionText}>MangKiCode • Belajar coding jadi petualangan</Text>

      <Modal visible={editVisible} transparent animationType="fade" onRequestClose={() => setEditVisible(false)}>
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
            <Text style={styles.helperText}>Username 3–20 karakter: huruf, angka, titik, atau garis bawah.</Text>
            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelButton} onPress={() => setEditVisible(false)} disabled={saving}>
                <Text style={styles.cancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.saveButton, saving && styles.disabledButton]} onPress={saveProfile} disabled={saving}>
                {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveText}>Simpan</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: CREAM },
  content: { paddingHorizontal: 20, paddingTop: 48, paddingBottom: 36 },
  pageHeading: { marginBottom: 18 },
  eyebrow: { color: '#8A9B82', fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  pageTitle: { color: GREEN, fontSize: 25, fontWeight: '800', marginTop: 4 },
  pageSubtitle: { color: '#78716C', fontSize: 13, marginTop: 5 },
  heroCard: { backgroundColor: '#FFFFFF', borderRadius: 24, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: '#E8E5DC', elevation: 2, shadowColor: '#1E5E3A', shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } },
  avatarWrap: { width: 108, height: 108, borderRadius: 54, backgroundColor: '#F0F7E9', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#D7E8CE' },
  name: { color: '#292524', fontSize: 21, fontWeight: '800', marginTop: 12 },
  username: { color: '#8A8A82', fontSize: 12, marginTop: 3 },
  editButton: { backgroundColor: GREEN_LIGHT, paddingHorizontal: 18, paddingVertical: 9, borderRadius: 18, marginTop: 14 },
  editButtonText: { color: GREEN, fontSize: 12, fontWeight: '700' },
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', width: '100%', borderTopWidth: 1, borderTopColor: '#F0EEE8', marginTop: 20, paddingTop: 16 },
  stat: { alignItems: 'center', flex: 1 },
  statValue: { color: GREEN, fontSize: 19, fontWeight: '800' },
  statLabel: { color: '#8A8A82', fontSize: 11, marginTop: 3 },
  statDivider: { width: 1, height: 30, backgroundColor: '#E7E5E4' },
  section: { marginTop: 24 },
  sectionHeadingRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 11 },
  sectionTitle: { color: '#292524', fontSize: 16, fontWeight: '800' },
  sectionMeta: { color: '#8A8A82', fontSize: 11, fontWeight: '600' },
  progressCard: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: '#E8E5DC' },
  progressTop: { flexDirection: 'row', alignItems: 'center' },
  progressIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: GREEN_LIGHT, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  progressText: { flex: 1 },
  progressTitle: { color: '#292524', fontSize: 14, fontWeight: '800' },
  progressDesc: { color: '#78716C', fontSize: 11, lineHeight: 16, marginTop: 3 },
  progressTrack: { height: 9, borderRadius: 8, backgroundColor: '#E7E5E4', overflow: 'hidden', marginTop: 17 },
  progressFill: { height: '100%', borderRadius: 8, backgroundColor: '#65A875' },
  progressFoot: { color: '#8A8A82', fontSize: 10, marginTop: 7 },
  badgesGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  badgeCard: { width: '48.3%', minHeight: 156, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E8E5DC', borderRadius: 17, padding: 12, marginBottom: 10 },
  badgeLocked: { backgroundColor: '#F5F4F0' },
  badgeIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFF7D6', alignItems: 'center', justifyContent: 'center', marginBottom: 9 },
  badgeIconLocked: { backgroundColor: '#E7E5E4' },
  badgeEmoji: { fontSize: 21 },
  badgeTitle: { color: '#292524', fontSize: 12, fontWeight: '800' },
  badgeDetail: { color: '#8A8A82', fontSize: 10, lineHeight: 14, marginTop: 4, minHeight: 28 },
  badgeStatus: { fontSize: 10, fontWeight: '700', marginTop: 7 },
  unlockedText: { color: GREEN },
  mutedText: { color: '#A8A29E' },
  settingsCard: { backgroundColor: '#FFFFFF', borderRadius: 18, paddingHorizontal: 15, borderWidth: 1, borderColor: '#E8E5DC', marginTop: 11 },
  settingRow: { minHeight: 68, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10 },
  settingTextWrap: { flex: 1, paddingRight: 10 },
  settingTitle: { color: '#292524', fontSize: 13, fontWeight: '700' },
  settingDescription: { color: '#8A8A82', fontSize: 10, lineHeight: 14, marginTop: 3 },
  separator: { height: 1, backgroundColor: '#F0EEE8' },
  settingsNote: { color: '#A8A29E', fontSize: 10, lineHeight: 15, marginTop: 8 },
  logoutButton: { backgroundColor: '#FEE9E7', borderRadius: 15, alignItems: 'center', paddingVertical: 14, marginTop: 26 },
  logoutText: { color: '#B9382F', fontSize: 13, fontWeight: '800' },
  versionText: { color: '#A8A29E', fontSize: 10, textAlign: 'center', marginTop: 16 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(20, 30, 22, 0.48)', justifyContent: 'center', paddingHorizontal: 22 },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 22, padding: 21 },
  modalTitle: { color: GREEN, fontSize: 20, fontWeight: '800', marginBottom: 18 },
  inputLabel: { color: '#44403C', fontSize: 12, fontWeight: '700', marginBottom: 7, marginTop: 9 },
  input: { backgroundColor: '#FAF9F5', borderWidth: 1, borderColor: '#E7E5E4', borderRadius: 12, paddingHorizontal: 13, paddingVertical: 11, color: '#292524', fontSize: 13 },
  helperText: { color: '#A8A29E', fontSize: 10, marginTop: 6 },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 22 },
  cancelButton: { paddingHorizontal: 17, paddingVertical: 11, borderRadius: 12, backgroundColor: '#F5F5F4', marginRight: 9 },
  cancelText: { color: '#57534E', fontSize: 12, fontWeight: '700' },
  saveButton: { minWidth: 92, alignItems: 'center', paddingHorizontal: 18, paddingVertical: 11, borderRadius: 12, backgroundColor: GREEN },
  saveText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  disabledButton: { opacity: 0.6 },
});
