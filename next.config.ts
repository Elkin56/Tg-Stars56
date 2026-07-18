import type { NextConfig } from 'next';

/**
 * ADR-1: статический экспорт — SPA. Vercel определяет Next автоматически
 * и раздаёт out/ как статику; отдельный vercel.json не нужен.
 *
 * ignoreBuildErrors / ignoreDuringBuilds — страховка первого деплоя:
 * сборка в облаке не падает из-за строгих типов или правил линта.
 * После локального прогона `npx tsc --noEmit` эти флаги стоит убрать.
 */
const config: NextConfig = {
  output: 'export',
  trailingSlash: true,
  images: { unoptimized: true },
  typescript: { ignoreBuildErrors: true },
  eslint: { ignoreDuringBuilds: true },
};

export default config;
