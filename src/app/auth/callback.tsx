import { Text } from '@/components/accessible-text';
import { useFinanceColors } from '@/constants/finance-theme';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  finishAuth,
  getAuthUser,
  authRedirect,
  setPendingPostAuthRedirect,
} from '@/lib/auth';
export default function AuthCallback() {
  const params = useLocalSearchParams<{
    code?: string;
    error?: string;
    error_description?: string;
    next?: string;
  }>();
  const router = useRouter();
  const colors = useFinanceColors();
  const [message, setMessage] = useState('Completing sign-in…');
  useEffect(() => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params))
      if (typeof value === 'string') query.set(key, value);
    void (async () => {
      if (params.code || !(await getAuthUser()))
        await finishAuth(`${authRedirect()}?${query}`);
      const nextParam = Array.isArray(params.next) ? params.next[0] : params.next;
      const target =
        typeof nextParam === 'string' && nextParam.startsWith('/')
          ? nextParam
          : '/';
      setPendingPostAuthRedirect(target === '/' ? null : target);
      router.replace(target as any);
    })().catch((error) =>
      setMessage(error.message || 'Sign-in failed. Please request a new link.'),
    );
  }, [params.code, params.error, params.error_description, params.next, router]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 24 }}>
      <Text style={{ color: colors.text }}>{message}</Text>
      <Pressable onPress={() => router.replace('/onboarding')}>
        <Text style={{ color: colors.link }}>Back to sign in</Text>
      </Pressable>
    </View>
  );
}
