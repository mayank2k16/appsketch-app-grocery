import { Redirect } from 'expo-router';

/**
 * Root index - always show splash first. Splash will then redirect to
 * login (if not authenticated) or tenant-selector -> home (if authenticated).
 */
export default function Index() {
  return <Redirect href="/splash" />;
}

