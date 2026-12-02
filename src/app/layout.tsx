import type { Metadata } from 'next';
import { Prompt } from 'next/font/google';
import { AuthProvider } from '@/context/AuthContext';
import SplashScreen from '@/components/SplashScreen';
import './globals.css';

const prompt = Prompt({
  weight: ['300', '400', '500', '600', '700'],
  subsets: ['thai', 'latin'],
  variable: '--font-prompt',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Cre8Cal — แอปดูแลสุขภาพ & คำนวณแคลอรี่ด้วย AI',
  description:
    'ถ่ายรูปอาหารให้ AI คำนวณแคลอรี่ ปฏิทินเช็กอินสุขภาพรายวัน แผนสุขภาพจาก AI และสรุปผลร่างกายรายเดือน โดย Cre8Cal',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={prompt.variable}>
      <body className="antialiased selection:bg-emerald-200 selection:text-emerald-950">
        <AuthProvider>
          <SplashScreen />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
