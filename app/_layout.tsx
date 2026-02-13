import { Stack } from 'expo-router';
import { StoreProvider } from '../lib/StoreContext';

export default function RootLayout() {
  return (
    <StoreProvider>
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Mizan' }} />
      </Stack>
    </StoreProvider>
  );
}
