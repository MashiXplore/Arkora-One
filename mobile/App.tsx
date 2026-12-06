// mobile/App.tsx
// Punto de entrada de Arkora Móvil (React Native + Expo): Todos los módulos del sistema + logos configurables

import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { AuthProvider, useMobileAuth } from './src/context/AuthContext';
import { LoginScreen } from './src/components/modules/auth/LoginScreen';
import { InicioScreen } from './src/components/modules/inicio/InicioScreen';
import { EquiposScreen } from './src/components/modules/equipos/EquiposScreen';
import { FuncionariosScreen } from './src/components/modules/funcionarios/FuncionariosScreen';
import { OrdenesScreen } from './src/components/modules/ordenes/OrdenesScreen';
import { InformesScreen } from './src/components/modules/informes/InformesScreen';
import { MasAdminScreen } from './src/components/modules/admin/MasAdminScreen';
import {
  AgenteArkoraScreen,
  BitacoraScreen,
  IncidenciasScreen,
  ReportesScreen,
  VisitasScreen,
} from './src/components/modules/extras/ExtraModulesScreens';
import { ScannerModal } from './src/components/ScannerModal';
import { MToastHost, mobileToast } from './src/components/ui/MobilePrimitives';
import { COLORS, RADII } from './src/theme/tokens';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 15_000,
    },
  },
});

type ScreenId =
  | 'inicio'
  | 'equipos'
  | 'ordenes'
  | 'informes'
  | 'modulos'
  | 'funcionarios'
  | 'incidencias'
  | 'visitas'
  | 'agente'
  | 'bitacora'
  | 'reportes'
  | 'admin';

const EXTRA_MODULES: {
  id: ScreenId;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
}[] = [
  { id: 'funcionarios', label: 'Funcionarios', icon: 'people-outline', color: COLORS.primary },
  { id: 'incidencias', label: 'Incidencias', icon: 'alert-circle-outline', color: COLORS.warning },
  { id: 'visitas', label: 'Visitas a Agencias', icon: 'business-outline', color: COLORS.purple },
  { id: 'agente', label: 'Agente Arkora', icon: 'hardware-chip-outline', color: COLORS.success },
  { id: 'bitacora', label: 'Bitácora Técnica', icon: 'journal-outline', color: COLORS.primary },
  { id: 'reportes', label: 'Reportes KPI', icon: 'bar-chart-outline', color: COLORS.purple },
  { id: 'admin', label: 'Administración & Cuenta', icon: 'settings-outline', color: COLORS.textPrimary },
];

const SCREEN_TITLES: Record<ScreenId, string> = {
  inicio: 'Inicio',
  equipos: 'Equipos TI',
  ordenes: 'Órdenes de Servicio',
  informes: 'Informes Técnicos',
  modulos: 'Módulos Arkora',
  funcionarios: 'Funcionarios',
  incidencias: 'Incidencias',
  visitas: 'Visitas a Agencias',
  agente: 'Agente Arkora',
  bitacora: 'Bitácora Técnica',
  reportes: 'Reportes',
  admin: 'Administración',
};

function MainShell() {
  const { ready, user, isAdmin, mobileConfig, systemConfig } = useMobileAuth();
  const [activeScreen, setActiveScreen] = useState<ScreenId>('inicio');
  const [globalScanOpen, setGlobalScanOpen] = useState(false);
  const [scannedAssetTag, setScannedAssetTag] = useState<string | undefined>(undefined);

  if (!ready) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  const bottomTabs: {
    id: ScreenId;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    visible: boolean;
  }[] = [
    { id: 'inicio', label: 'Inicio', icon: 'grid-outline', visible: true },
    {
      id: 'equipos',
      label: 'Equipos',
      icon: 'laptop-outline',
      visible: mobileConfig.modulos.equipos,
    },
    {
      id: 'ordenes',
      label: 'Órdenes',
      icon: 'construct-outline',
      visible: mobileConfig.modulos.ordenes,
    },
    {
      id: 'informes',
      label: 'Informes',
      icon: 'document-text-outline',
      visible: mobileConfig.modulos.informes,
    },
    { id: 'modulos', label: 'Módulos', icon: 'apps-outline', visible: true },
  ];

  const visibleBottomTabs = bottomTabs.filter((t) => t.visible);
  const isSubModule = EXTRA_MODULES.some((m) => m.id === activeScreen);
  const logoPrincipal =
    systemConfig?.institucion?.logoSistema ||
    systemConfig?.institucion?.logoInformes ||
    null;

  return (
    <SafeAreaView style={styles.shell} edges={['top', 'bottom']}>
      {/* Barra superior corporativa con logo institucional configurado */}
      <View style={styles.navbar}>
        <View style={styles.navBrand}>
          {isSubModule ? (
            <Pressable
              onPress={() => setActiveScreen('modulos')}
              style={styles.backBtn}
              hitSlop={8}
            >
              <Ionicons name="arrow-back" size={20} color={COLORS.primary} />
            </Pressable>
          ) : logoPrincipal ? (
            <Image
              source={{ uri: logoPrincipal }}
              style={styles.navLogoImg}
              resizeMode="contain"
            />
          ) : (
            <View style={styles.navBadge}>
              <Text style={styles.navBadgeLetter}>A</Text>
            </View>
          )}
          <Text style={styles.navTitle}>{SCREEN_TITLES[activeScreen]}</Text>
        </View>
        <Text style={styles.navRole}>{user.role}</Text>
      </View>

      {/* Contenido de pantalla */}
      <View style={styles.body}>
        {activeScreen === 'inicio' && (
          <InicioScreen
            onNavigateTab={(tab, tag) => {
              if (tag) setScannedAssetTag(tag);
              setActiveScreen(tab as ScreenId);
            }}
            onOpenGlobalScanner={() => setGlobalScanOpen(true)}
          />
        )}
        {activeScreen === 'equipos' && (
          <EquiposScreen
            externalScanTag={scannedAssetTag}
            onClearExternalScan={() => setScannedAssetTag(undefined)}
          />
        )}
        {activeScreen === 'ordenes' && <OrdenesScreen />}
        {activeScreen === 'informes' && <InformesScreen />}
        {activeScreen === 'funcionarios' && <FuncionariosScreen />}
        {activeScreen === 'incidencias' && <IncidenciasScreen />}
        {activeScreen === 'visitas' && <VisitasScreen />}
        {activeScreen === 'agente' && <AgenteArkoraScreen />}
        {activeScreen === 'bitacora' && <BitacoraScreen />}
        {activeScreen === 'reportes' && <ReportesScreen />}
        {activeScreen === 'admin' && <MasAdminScreen />}

        {activeScreen === 'modulos' && (
          <ScrollView contentContainerStyle={styles.hubGrid}>
            {EXTRA_MODULES.filter(
              (m) => m.id !== 'funcionarios' || mobileConfig.modulos.funcionarios
            ).map((mod) => (
              <Pressable
                key={mod.id}
                onPress={() => setActiveScreen(mod.id)}
                style={styles.hubCard}
              >
                <View style={[styles.hubIcon, { backgroundColor: `${mod.color}18` }]}>
                  <Ionicons name={mod.icon} size={22} color={mod.color} />
                </View>
                <Text style={styles.hubLabel}>
                  {mod.id === 'admin' && !isAdmin ? 'Mi Cuenta' : mod.label}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Barra inferior de pestañas */}
      <View style={styles.tabBar}>
        {visibleBottomTabs.map((t) => {
          const active =
            activeScreen === t.id || (t.id === 'modulos' && isSubModule);
          return (
            <Pressable
              key={t.id}
              onPress={() => setActiveScreen(t.id)}
              style={styles.tabItem}
            >
              {active && <View style={styles.activeTopIndicator} />}
              <Ionicons
                name={t.icon}
                size={20}
                color={active ? COLORS.primary : COLORS.textSecondary}
              />
              <Text
                style={[
                  styles.tabLabel,
                  active && { color: COLORS.primary, fontWeight: '800' },
                ]}
                numberOfLines={1}
              >
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <ScannerModal
        visible={globalScanOpen}
        onClose={() => setGlobalScanOpen(false)}
        onScanned={(code) => {
          setGlobalScanOpen(false);
          setScannedAssetTag(code);
          setActiveScreen('equipos');
          mobileToast.info(`Buscando activo: ${code}`);
        }}
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StatusBar style="dark" />
          <MainShell />
          <MToastHost />
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.canvas,
  },
  shell: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  navbar: {
    height: 50,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: 6,
    backgroundColor: COLORS.primaryTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLogoImg: {
    width: 28,
    height: 28,
    borderRadius: 4,
  },
  navBadge: {
    width: 28,
    height: 28,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBadgeLetter: {
    color: COLORS.white,
    fontWeight: '900',
    fontSize: 13,
  },
  navTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  navRole: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  body: {
    flex: 1,
    backgroundColor: COLORS.canvas,
  },
  hubGrid: {
    padding: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  hubCard: {
    width: '48.3%',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.card,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    alignItems: 'center',
    gap: 10,
  },
  hubIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  tabBar: {
    height: 58,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    flexDirection: 'row',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    position: 'relative',
  },
  activeTopIndicator: {
    position: 'absolute',
    top: 0,
    width: 28,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
});
