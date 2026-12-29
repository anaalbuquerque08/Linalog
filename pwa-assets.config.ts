import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

const fundo = { resizeOptions: { background: '#c4704f' } };

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, ...fundo },
    apple: { ...minimal2023Preset.apple, ...fundo },
  },
  images: ['public/icone.svg'],
});
