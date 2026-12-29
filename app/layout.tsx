import './globals.css';
import type { Metadata } from 'next';
import Providers from '@/components/Providers';
export const metadata: Metadata = { title: 'Agent Company', description: 'Aman, Max, Kai and future agents. One operating system.' };
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><Providers>{children}</Providers></body></html>}
