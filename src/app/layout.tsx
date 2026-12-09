import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'What You See Is What You Do Is What You Get',
  description: 'Invisible paragraphs, repeated selections, and the geometry left behind by copying. An adaptation of What You See Is What You Get by Jonas Lund (2012).',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
