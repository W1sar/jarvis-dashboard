const pages = process.env.PAGES === "1";
/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  ...(pages ? { output: "export", basePath: "/jarvis-dashboard", distDir: ".next-pages", images: { unoptimized: true }, trailingSlash: true } : {}),
};
