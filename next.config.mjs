/** @type {import('next').NextConfig} */
const nextConfig = {
  // Polices lues par le rapport PDF : à embarquer avec la fonction sur Vercel
  outputFileTracingIncludes: { "/api/rapports/[format]": ["./polices/*.ttf"] },
};
export default nextConfig;
