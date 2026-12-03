import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Location from 'expo-location';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, BackHandler, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { fetchWeather } from './src/api/weather';
import DetailGrid from './src/components/DetailGrid';
import ForecastList from './src/components/ForecastList';
import HomeScreen from './src/screens/HomeScreen';
import SearchScreen from './src/screens/SearchScreen';
import { card, colors } from './src/theme';
import { deg, describe } from './src/utils';

const DEFAULT_CITY = {
  id: 'bhopal', name: 'Bhopal', region: 'Madhya Pradesh, India', latitude: 23.2599, longitude: 77.4126,
};

const TABS = [
  ['home', 'Home', 'home-variant'],
  ['search', 'Search', 'magnify'],
  ['details', 'Details', 'chart-box-outline'],
  ['forecast', 'Forecast', 'calendar-month'],
];

export default function App() {
  const [tab, setTab] = useState('home');
  const [city, setCity] = useState(DEFAULT_CITY);
  const [data, setData] = useState(null); // { city, weather }
  const [loading, setLoading] = useState(true);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState('');
  const latest = useRef(0);
  const locateJob = useRef(0);

  const load = useCallback(async (target) => {
    const id = ++latest.current;
    setLoading(true);
    setError('');
    try {
      const weather = await fetchWeather(target);
      if (id === latest.current) setData({ city: target, weather });
    } catch (e) {
      if (id === latest.current) setError(e.message);
    } finally {
      if (id === latest.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(city);
  }, [city, load]);

  // Android back button returns to Home before closing the app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (tab === 'home') return false;
      setTab('home');
      return true;
    });
    return () => sub.remove();
  }, [tab]);

  function selectCity(next) {
    locateJob.current++; // a manual choice wins over a pending GPS lookup
    setLocating(false);
    setCity({ ...next });
    setTab('home');
  }

  async function useMyLocation() {
    const job = ++locateJob.current;
    setLocating(true);
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) {
        Alert.alert('Location permission denied', 'You can still search for any city.');
        return;
      }
      let timer;
      const pos = await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 15000); }),
      ]).finally(() => clearTimeout(timer));
      const { latitude, longitude } = pos.coords;
      let place;
      try {
        [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
      } catch {
        // The name is optional; coordinates are enough for the weather.
      }
      if (job !== locateJob.current) return;
      setCity({
        id: 'gps',
        name: place?.city || place?.district || place?.subregion || 'My Location',
        region: [place?.region, place?.country].filter(Boolean).join(', '),
        latitude,
        longitude,
      });
    } catch {
      if (job === locateJob.current) {
        Alert.alert('Could not get location', 'Turn on GPS and try again, or search for a city.');
      }
    } finally {
      if (job === locateJob.current) setLocating(false);
    }
  }

  function renderBody() {
    if (tab === 'search') return <SearchScreen onSelect={selectCity} />;
    // Never show one city's numbers under another city's request.
    if (!data || data.city !== city) {
      if (loading || !error) return <ActivityIndicator size="large" color={colors.blue} style={{ marginTop: 80 }} />;
      return <ErrorCard message={error} onRetry={() => load(city)} />;
    }
    const { weather } = data;
    const info = describe(weather.current.code, weather.current.isDay);
    return (
      <View style={{ gap: 16 }}>
        {!!error && <ErrorCard message={`${error} Showing older data.`} onRetry={() => load(city)} />}
        {tab === 'home' && (
          <HomeScreen city={data.city} weather={weather} onLocate={useMyLocation} locating={locating} />
        )}
        {tab === 'details' && (
          <>
            <Text style={styles.heading}>Weather details · {data.city.name}</Text>
            <View style={styles.summary}>
              <MaterialCommunityIcons name={info.icon} size={60} color={colors.blue} />
              <View style={{ flex: 1 }}>
                <Text style={styles.big}>{deg(weather.current.temp)}C</Text>
                <Text style={styles.muted}>{info.label}</Text>
              </View>
            </View>
            <DetailGrid current={weather.current} />
          </>
        )}
        {tab === 'forecast' && (
          <>
            <Text style={styles.heading}>Next 3 days · {data.city.name}</Text>
            <ForecastList days={weather.nextDays} />
          </>
        )}
        <Text style={styles.credit}>Weather data by Open-Meteo.com</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <SafeAreaView style={styles.screen} edges={['top']}>
        <View style={styles.header}>
          <MaterialCommunityIcons name="weather-partly-cloudy" size={28} color={colors.white} />
          <Text style={styles.title}>MAUSAM</Text>
        </View>
        <ScrollView
          key={tab}
          style={styles.body}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={tab === 'search' ? undefined : (
            <RefreshControl refreshing={loading && !!data} onRefresh={() => load(city)} colors={[colors.blue]} />
          )}
        >
          {renderBody()}
        </ScrollView>
        <SafeAreaView edges={['bottom']} style={styles.tabs}>
          {TABS.map(([key, label, icon]) => {
            const color = tab === key ? colors.blue : colors.muted;
            return (
              <Pressable key={key} style={styles.tab} onPress={() => setTab(key)} accessibilityRole="tab">
                <MaterialCommunityIcons name={icon} size={25} color={color} />
                <Text style={[styles.tabText, { color }]}>{label}</Text>
              </Pressable>
            );
          })}
        </SafeAreaView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function ErrorCard({ message, onRetry }) {
  return (
    <View style={styles.errorCard}>
      <Text style={styles.errorText}>{message}</Text>
      <Pressable onPress={onRetry} style={styles.retry}>
        <Text style={styles.retryText}>Retry</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navy },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingVertical: 14 },
  title: { color: colors.white, fontSize: 22, fontWeight: '800', letterSpacing: 3 },
  body: { flex: 1, backgroundColor: colors.pale },
  content: { padding: 16, paddingBottom: 28, width: '100%', maxWidth: 560, alignSelf: 'center' },
  tabs: { flexDirection: 'row', backgroundColor: colors.white },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  tabText: { fontSize: 11, fontWeight: '600', marginTop: 2 },
  heading: { fontSize: 18, fontWeight: '700', color: colors.navy },
  summary: { ...card, flexDirection: 'row', alignItems: 'center', gap: 16 },
  big: { fontSize: 36, fontWeight: '700', color: colors.navy },
  muted: { color: colors.muted, fontSize: 15 },
  credit: { textAlign: 'center', color: colors.muted, fontSize: 12 },
  errorCard: { ...card, alignItems: 'center', gap: 12 },
  errorText: { color: colors.error, textAlign: 'center' },
  retry: { backgroundColor: colors.blue, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 10 },
  retryText: { color: colors.white, fontWeight: '700' },
});
