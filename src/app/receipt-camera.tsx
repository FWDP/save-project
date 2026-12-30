import { scanReceiptWithAi } from '@/lib/api';
import { receiptDraftFields } from '@/lib/receipt-draft';
import { useFinanceStore } from '@/store/finance-store';
import { Text } from '@/components/accessible-text';
import { persistReceipt } from '@/lib/receipt-file';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useExpenseDraftStore } from '@/store/expense-draft-store';
import { useThemedStyles, type FinanceColors } from '@/constants/finance-theme';

function ReceiptCameraScreen() {
  const router = useRouter();
  const styles = useThemedStyles(makeStyles);
  const camera = useRef<CameraView>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [capturing, setCapturing] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const { categories } = useFinanceStore();
  const { draft, patchDraft } = useExpenseDraftStore();

  const capture = async () => {
    if (!camera.current || capturing) return;
    setCapturing(true);
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.8, shutterSound: false });
      if (photo?.uri) setPhotoUri(photo.uri);
    } catch {
      Alert.alert(
        'Photo unavailable',
        'Could not take the photo. Please retry.',
      );
    } finally {
      setCapturing(false);
    }
  };
  if (!permission)
    return (
      <View style={styles.permission}>
        <Text style={styles.permissionText}>Checking camera permission…</Text>
      </View>
    );
  if (!permission.granted)
    return (
      <View style={styles.permission}>
        <Text style={styles.permissionTitle}>Camera access is required</Text>
        <Text style={styles.permissionText}>
          Receipt photos are sent to an external AI service for reading. Saved photos and financial records stay on this device.
        </Text>
        <Pressable
          style={styles.permissionButton}
          onPress={() =>
            permission.canAskAgain
              ? requestPermission()
              : Linking.openSettings()
          }
        >
          <Text style={styles.permissionButtonText}>Allow Camera</Text>
        </Pressable>
        <Pressable onPress={() => router.back()}>
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </View>
    );

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {photoUri ? (
        <Image
          source={{ uri: photoUri }}
          cachePolicy="none"
          style={styles.preview}
          contentFit="contain"
        />
      ) : (
        <CameraView ref={camera} style={styles.preview} facing="back" />
      )}
      {photoUri ? (
        <View style={styles.confirmBar}>
          <Pressable
            disabled={analyzing}
            style={styles.confirmButton}
            onPress={() => setPhotoUri(null)}
          >
            <Text style={styles.confirmText}>Retry</Text>
          </Pressable>
          <Pressable
            disabled={analyzing}
            style={[styles.confirmButton, styles.confirmButtonPrimary]}
            onPress={async () => {
              if (analyzing) return;
              setAnalyzing(true);
              try {
                const localUri = await persistReceipt(photoUri, 'image/jpeg');
                patchDraft({ receiptUri: localUri, receiptMimeType: 'image/jpeg' });
                try {
                  const choices = categories.filter(c => c.type === draft.type);
                  const parsed = await scanReceiptWithAi(localUri, 'image/jpeg', choices.map(c => c.name));
                  if (useExpenseDraftStore.getState().draft.receiptUri !== localUri) return;
                  patchDraft({
                    ...receiptDraftFields(parsed, choices),
                    receiptStatus: '✓ Receipt scanned. Review the filled fields before saving.',
                  });
                } catch (error) {
                  if (useExpenseDraftStore.getState().draft.receiptUri !== localUri) return;
                  const message = error instanceof Error ? error.message : 'Could not read the receipt.';
                  patchDraft({ receiptStatus: `AI pre-fill unavailable: ${message} Photo attached; enter details manually or retry.` });
                  Alert.alert('Receipt scan unavailable', message);
                }
                router.dismissTo('/expense-add');
              } catch {
                Alert.alert(
                  'Attachment failed',
                  'Could not store the receipt. Please retry.',
                );
              } finally {
                setAnalyzing(false);
              }
            }}
          >
            {analyzing ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <ActivityIndicator size="small" color="#ffffff" />
                <Text style={styles.confirmText}>Reading receipt…</Text>
              </View>
            ) : (
              <Text style={styles.confirmText}>Use Photo</Text>
            )}
          </Pressable>
        </View>
      ) : (
        <View style={styles.captureBar}>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.captureCancel}>Cancel</Text>
          </Pressable>
          <Pressable
            accessibilityLabel="Take receipt photo"
            disabled={capturing}
            style={styles.shutterOuter}
            onPress={capture}
          >
            <View style={styles.shutterInner} />
          </Pressable>
          <View style={styles.spacer} />
        </View>
      )}
    </SafeAreaView>
  );
}

const makeStyles = (c: FinanceColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  preview: { flex: 1, backgroundColor: '#000' },
  confirmBar: {
    height: 86,
    backgroundColor: 'rgba(18,18,18,0.92)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  confirmButton: { flex: 1, alignItems: 'center', padding: 18 },
  confirmButtonPrimary: { backgroundColor: 'rgba(59, 130, 246, 0.4)', borderRadius: 8, marginHorizontal: 8 },
  confirmText: { color: '#fff', fontSize: 20, fontWeight: '700' },
  captureBar: {
    height: 104,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 24,
  },
  captureCancel: { color: '#fff', fontSize: 16, width: 70 },
  spacer: { width: 70 },
  shutterOuter: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#fff',
  },
  permission: {
    flex: 1,
    backgroundColor: c.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
    gap: 18,
  },
  permissionTitle: { color: c.text, fontSize: 22, fontWeight: '800' },
  permissionText: { color: c.textSecondary, textAlign: 'center', lineHeight: 21 },
  permissionButton: {
    backgroundColor: c.accent,
    borderRadius: 10,
    paddingHorizontal: 24,
    paddingVertical: 13,
  },
  permissionButtonText: { color: c.accentText, fontWeight: '800' },
  cancelText: { color: c.textSecondary },
});

export default function AccountPage() { return <ReceiptCameraScreen />; }
