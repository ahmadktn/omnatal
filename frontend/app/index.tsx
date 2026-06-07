import { Redirect } from 'expo-router';
import { useAuthStore } from '@/store/authStore';

export default function Index() {
  const { isLoggedIn, role } = useAuthStore();

  if (isLoggedIn) {
    if (role === 'chw') {
      return <Redirect href="/(chw)/" />;
    } else {
      return <Redirect href="/(patient)/(tabs)/" />;
    }
  }

  return <Redirect href="/splash" />;
}
