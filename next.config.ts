import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Sin estas dos opciones, Next escribe un AGENTS.md en la raíz cada vez que arranca.
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
