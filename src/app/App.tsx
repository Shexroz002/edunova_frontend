import { RouterProvider } from 'react-router';
import { router } from './routes';
import { TelegramGate } from './TelegramGate';

export default function App() {
  return (
    <TelegramGate>
      <RouterProvider router={router} />
    </TelegramGate>
  );
}
