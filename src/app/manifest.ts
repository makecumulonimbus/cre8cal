import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Cre8Cal — ผู้ช่วยดูแลสุขภาพ & คำนวณแคลอรี่ด้วย AI',
    short_name: 'Cre8Cal',
    description: 'บันทึกอาหาร สแกนฉลาก คำนวณแคลอรี่ น้ำตาล ออกกำลังกาย และสรุปสุขภาพรายวันด้วย AI',
    start_url: '/dashboard',
    display: 'standalone',
    background_color: '#F6F9FF',
    theme_color: '#F6F9FF',
    orientation: 'portrait',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
